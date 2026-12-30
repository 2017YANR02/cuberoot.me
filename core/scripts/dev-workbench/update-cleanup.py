"""Conservative, per-user cleanup of known updater outputs. No general app discovery."""
import datetime
import fcntl
import json
import os
from pathlib import Path
import plistlib
import re
import subprocess
import sys
import time

HOME = Path.home()
SUPPORT = HOME / 'Library/Application Support'
ROOT = SUPPORT / 'CubeRoot/UpdateCleanup'
TRASH = HOME / '.Trash'
LABEL = 'me.cuberoot.dev.update-cleanup'
PLIST = HOME / 'Library/LaunchAgents' / (LABEL + '.plist')
DOMAIN = 'gui/' + str(os.getuid())
LOG = ROOT / 'history.jsonl'
REPORT = ROOT / 'last.json'
PYTHON = '/usr/bin/python3'


def command(*args):
    return subprocess.check_output(args, stderr=subprocess.STDOUT, timeout=90).decode(errors='replace')


def version(value):
    if not re.fullmatch(r'[0-9]+(?:\.[0-9]+){2,3}', value):
        raise ValueError(value)
    return tuple(map(int, value.split('.')))


def bundle(path, identifier):
    if path.resolve() != path:
        raise ValueError(path)
    info = plistlib.loads((path / 'Contents/Info.plist').read_bytes())
    if info['CFBundleIdentifier'] != identifier:
        raise ValueError(path)
    return version(info['CFBundleShortVersionString'])


def verified(path, team):
    command('/usr/bin/codesign', '--verify', '--strict', '-R=anchor apple generic and certificate leaf[subject.OU] = "' + team + '"', path)


def identical_payload(source, installed):
    # The expanded update omits some framework symlinks and older frameworks.
    count = 0
    for base, dirs, files in os.walk(source, onerror=raise_error):
        for name in dirs + files:
            item = Path(base) / name
            other = installed / item.relative_to(source)
            if item.is_symlink():
                if not other.is_symlink() or os.readlink(item) != os.readlink(other):
                    return False
            elif item.is_dir():
                if not other.is_dir() or other.is_symlink():
                    return False
            else:
                if not item.is_file() or other.is_symlink() or not other.is_file():
                    return False
                with item.open('rb') as a, other.open('rb') as b:
                    while True:
                        data = a.read(1024 * 1024)
                        if data != b.read(1024 * 1024):
                            return False
                        if not data:
                            break
                count += 1
    return count > 0


def raise_error(error):
    raise error


def quark():
    source = SUPPORT / 'Quark/updates/Quark.app'
    installed = Path('/Applications/Quark.app')
    if not source.exists():
        return []
    active = version((SUPPORT / 'Quark/Last Version').read_text().strip())
    if any(bundle(p, 'com.quark.desktop') != active for p in (source, installed)):
        return None
    verified(installed, '6TFXDT6MK5')
    return [source] if identical_payload(source, installed) else None


def copilot():
    root = SUPPORT / 'Code/agent-host/computer-use-plugin'
    if not root.exists():
        return []
    versions = [p for p in root.iterdir() if re.fullmatch(r'\d+\.\d+\.\d+', p.name)]
    if len(versions) < 2:
        return []
    latest = max(versions, key=lambda p: version(p.name))
    platform = 'darwin-' + ('arm64' if os.uname().machine == 'arm64' else 'x64')
    active = latest / platform
    logs = sorted((SUPPORT / 'Code/logs').glob('*/agenthost.log'))
    if not logs or not (active / '.complete').is_file():
        return None
    registrations = [line for line in logs[-1].read_text(errors='replace').splitlines()
                     if 'Registering Computer Use built-in plugin:' in line]
    if not registrations or not registrations[-1].endswith(': ' + str(active)):
        return None
    for folder in versions:
        target = folder / platform
        app = target / 'Copilot Computer Use.app'
        if (folder.resolve() != folder or set(folder.iterdir()) != {target}
                or {p.name for p in target.iterdir()} != {'.complete', app.name, 'computer-use-mcp', 'mcp.json', 'plugin.json'}
                or any(p.is_symlink() for p in target.iterdir())
                or bundle(app, 'com.github.computeruse.service') != version(folder.name)):
            return None
        verified(app, 'VEKTX9H2N7')
    return [p for p in versions if version(p.name) < version(latest.name)]


def discord():
    root = SUPPORT / 'discord'
    if not root.exists():
        return []
    # Path.glob silently ignores macOS app-data permission failures.
    entries = list(root.iterdir())
    copies = [p / 'Discord.app' for p in entries if re.fullmatch(r'app-\d+\.\d+\.\d+', p.name)
              and (p / 'Discord.app').exists()]
    if not copies:
        return []
    installed = Path('/Applications/Discord.app')
    current = bundle(installed, 'com.hnc.Discord')
    state = root / 'install-state/app.toml'
    if (state.exists() and state.read_text().strip()) or any(p.name.endswith('.installing') for p in entries):
        return None
    hosts = re.findall(r'\[NATIVE INFO\] host ([0-9.]+),', (root / 'logs/renderer_js.log').read_text(errors='replace'))
    if not hosts or version(hosts[-1]) != current:
        return None
    verified(installed, '53Q6R32WPB')
    old = []
    for app in copies:
        v = bundle(app, 'com.hnc.Discord')
        if v != version(app.parent.name[4:]) or v > current:
            return None
        if v < current:
            verified(app, '53Q6R32WPB')
            old.append(app)
    return old


def identity(path):
    s = path.lstat()
    if path.resolve() != path or not path.is_dir() or s.st_uid != os.getuid():
        raise ValueError(path)
    return s.st_dev, s.st_ino, s.st_mtime_ns


def record(row):
    with LOG.open('a') as out:
        print(json.dumps(row, ensure_ascii=False), file=out, flush=True)
        os.fsync(out.fileno())


def move(name, paths, check, watched):
    keys = [identity(p) for p in paths]
    if any(time.time() - key[2] / 1e9 < 3600 for key in keys):
        return 'waiting'
    device = identity(TRASH)[0]
    mounts = command('/sbin/mount')
    if any(key[0] != device or str(p) in mounts for p, key in zip(paths, keys)):
        return 'held'
    if check() != paths:
        return 'held'
    opened = command('/usr/sbin/lsof', '-nP', '-Fn', '-u', str(os.getuid()))
    if not opened or any(str(p) in opened for p in watched + paths):
        return 'busy'
    batch = TRASH / ('CubeRoot-' + name + '-' + datetime.datetime.now().strftime('%Y%m%d-%H%M%S-%f'))
    batch.mkdir(mode=0o700)
    for i, (p, key) in enumerate(zip(paths, keys), 1):
        dest = batch / f'{i:02d}-{p.name}'
        row = dict(name=name, date=int(time.time()), src=str(p), dst=str(dest), dev=key[0], inode=key[1])
        record(dict(row, moved=False))
        if identity(p) != key or os.path.lexists(dest) or batch.resolve() != batch:
            return 'held'
        os.rename(p, dest)
        if identity(dest) != key:
            raise ValueError(dest)
        record(dict(row, moved=True))
    return 'moved'


def scan():
    rows = {}
    for name, check, watched in [
        ('Quark', quark, [Path('/Applications/Quark.app'), SUPPORT / 'Quark/updates']),
        ('Copilot', copilot, [Path('/Applications/Visual Studio Code.app'), SUPPORT / 'Code/agent-host/computer-use-plugin']),
        ('Discord', discord, [Path('/Applications/Discord.app'), SUPPORT / 'discord']),
    ]:
        try:
            paths = check()
            rows[name] = 'held' if paths is None else (move(name, paths, check, watched) if paths else 'clear')
        except PermissionError:
            rows[name] = 'denied'
        except (OSError, ValueError, KeyError, TypeError, subprocess.SubprocessError, plistlib.InvalidFileException):
            rows[name] = 'error'
    write(REPORT, json.dumps(dict(date=int(time.time()), rows=rows)).encode())


def write(path, data):
    import tempfile
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as f:
        f.write(data)
    os.replace(f.name, path)


def loaded():
    return subprocess.call(['/bin/launchctl', 'print', DOMAIN + '/' + LABEL],
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL) == 0


def configure(enable):
    worker = ROOT / 'update-cleanup.py'
    args = [PYTHON, '-I', str(worker), 'auto']
    if PLIST.is_symlink() or (PLIST.exists() and plistlib.loads(PLIST.read_bytes()).get('ProgramArguments') != args):
        raise ValueError(PLIST)
    if enable:
        write(worker, Path(__file__).read_bytes())
        PLIST.parent.mkdir(exist_ok=True)
        write(PLIST, plistlib.dumps(dict(Label=LABEL, ProgramArguments=args, StartInterval=3600,
                                       RunAtLoad=True, ProcessType='Background')))
        if not loaded():
            command('/bin/launchctl', 'bootstrap', DOMAIN, PLIST)
    else:
        if loaded():
            command('/bin/launchctl', 'bootout', DOMAIN + '/' + LABEL)
        PLIST.unlink(missing_ok=True)


def main(action):
    os.umask(0o077)
    ROOT.mkdir(parents=True, exist_ok=True, mode=0o700)
    identity(ROOT)
    if action != 'status':
        with (ROOT / 'lock').open('a') as lock:
            fcntl.flock(lock, fcntl.LOCK_EX)
            if action in ('enable', 'disable'):
                configure(action == 'enable')
            elif action == 'sync' and PLIST.is_file():
                write(ROOT / 'update-cleanup.py', Path(__file__).read_bytes())
            elif action == 'clean' or (action == 'auto' and PLIST.is_file()):
                scan()
    if action in ('auto', 'sync'):
        return
    result = json.loads(REPORT.read_bytes()) if REPORT.exists() else dict(date=0, rows={})
    history = []
    if LOG.exists():
        for line in LOG.read_text().splitlines():
            row = json.loads(line)
            if row['moved']:
                history.append(row)
    print(json.dumps(dict(result, enabled=PLIST.is_file() and loaded(), history=history[-10:][::-1])))


if __name__ == '__main__':
    main(sys.argv[1])
