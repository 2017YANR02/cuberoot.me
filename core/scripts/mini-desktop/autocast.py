"""Mini-only, user-session supervisor for a paired physical Studio Display."""
import ctypes as c
import json
import os
from pathlib import Path
import selectors
import select
import shlex
import socket
import struct
import subprocess
import sys
import tempfile
import time

sys.path.insert(0, str(Path(__file__).resolve().parent))
from relay import WINDOWS_SSH, windows_bridge

APP = Path(__file__).resolve().parents[2]
HOME = Path.home() / 'Library/Application Support/CubeRoot Mini/Studio'
PAUSE = HOME / 'paused'
DISABLE = HOME / 'disabled'
ALLOW_BOOK = HOME / 'allow-with-book'
WINDOWS_INPUT = HOME / 'windows-input'
CG = c.CDLL('/System/Library/Frameworks/CoreGraphics.framework/CoreGraphics')


def save(name, obj):
    stage = HOME / (name + '.new')
    stage.write_text(json.dumps(obj))
    stage.replace(HOME / name)


_last_status = None
_last_write = 0


def status(phase, fps=None, input_denied=False):
    global _last_status, _last_write
    now = time.monotonic()
    if (phase, fps, input_denied) == _last_status and now - _last_write < 8:
        return
    save('status.json', dict(phase=phase, fps=fps, inputDenied=input_denied, time=time.time()))
    _last_status, _last_write = (phase, fps, input_denied), now


def paired_display():
    target = json.loads((HOME / 'display.json').read_text())
    if len(target) != 3 or not target[2]:
        return False
    ids = (c.c_uint32 * 32)()
    n = c.c_uint32()
    if CG.CGGetOnlineDisplayList(32, ids, c.byref(n)) or not 0 < n.value < 32:
        return None
    for d in ids[:n.value]:
        if not CG.CGDisplayIsBuiltin(d) and [
            prop(d) & 0xffffffff for prop in (CG.CGDisplayVendorNumber,
                CG.CGDisplayModelNumber, CG.CGDisplaySerialNumber)
        ] == target:
            return True
    return False


def network(interface):
    result = subprocess.run(['/sbin/ifconfig', interface], capture_output=True, timeout=1, text=True)
    return result.stdout if result.returncode == 0 else ''


def topology():
    if os.stat('/dev/console').st_uid != os.getuid():
        return 'away'
    found = paired_display()
    if found is None:
        return 'waiting'
    if not found:
        return 'display'
    # An unknown Thunderbolt state never gives the Mini permission to take over.
    bridge = network('bridge0')
    connected = 'status: active' in bridge
    if connected and not ALLOW_BOOK.exists():
        return 'book'
    if not connected and 'status: inactive' not in bridge:
        return 'waiting'
    if DISABLE.exists():
        return 'disabled'
    if PAUSE.exists():
        return 'paused'
    wired = network('en0')
    if 'status: active' not in wired or 'inet 192.168.247.2 ' not in wired:
        return 'cable'
    return 'wired' if connected else 'ready'


# The Pro's independent Windows pointer also owns the sole receiver pipe.
# Borrow its existing projection lock only in independent mode. No preference
# changes on the Pro. EOF or missing heartbeats release it even on cable loss.
RESERVE = '''
import fcntl, os, select
from pathlib import Path
root = Path.home() / 'Library/Application Support/CubeRoot Devices'
def idle():
    return (root / 'mode').read_text().strip() == 'off'
if not idle():
    print('occupied')
    raise SystemExit
with (root / 'project.lock').open('r+') as lock:
    try:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except BlockingIOError:
        print('occupied')
        raise SystemExit
    if not idle():
        print('occupied')
        raise SystemExit
    print('reserved')
    while select.select([0], [], [], 20)[0] and os.read(0, 16) and idle():
        pass
'''


def cast(state):
    if state != 'wired':
        return session()
    command = ['/usr/bin/ssh', '-T', '-oBatchMode=yes', '-oStrictHostKeyChecking=yes',
               '-oConnectTimeout=4', '-oServerAliveInterval=2', '-oServerAliveCountMax=2',
               '-oControlPath=none', '-oClearAllForwardings=yes', 'cuberoot-macbook-cable',
               '/usr/bin/python3 -I -u -c ' + shlex.quote(RESERVE)]
    with subprocess.Popen(command, stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                          stderr=subprocess.DEVNULL, bufsize=0) as lease:
        try:
            if not select.select([lease.stdout], [], [], 7)[0]:
                return 'unreachable'
            reply = lease.stdout.readline(32).strip()
            if reply != b'reserved':
                return 'occupied' if reply == b'occupied' else 'unreachable'
            return session(lease=lease)
        finally:
            lease.stdin.close()
            try:
                lease.wait(1)
            except subprocess.TimeoutExpired:
                lease.kill()


def send(channel, start=False, receiver_input=False):
    payload = json.dumps(dict(action='ping', x=0, y=0, button=0, clicks=1, dx=0, dy=0,
                              key=0, flags=0, repeated=False, startWindows=start, receiverInput=receiver_input)).encode()
    channel.sendall(struct.pack('!I', len(payload)) + payload)


def receive(channel):
    def read(n):
        data = bytearray()
        while len(data) < n:
            block = channel.recv(n - len(data))
            if not block:
                raise EOFError()
            data.extend(block)
        return data
    size, = struct.unpack('!I', read(4))
    if not 0 < size <= 128:
        raise ValueError()
    return read(size).decode('ascii')


def session(check=False, lease=None):
    expected = 'wired' if lease else 'ready'
    with tempfile.TemporaryDirectory(prefix='cr-mini-', dir='/private/tmp') as folder:
        path = os.path.join(folder, 'session')
        with socket.socket(socket.AF_UNIX) as server:
            server.bind(path)
            server.listen(1)
            server.settimeout(8)
            subprocess.run(['/usr/bin/open', '-gn', str(APP), '--args', path,
                            'studio-check' if check else 'studio'], check=True, timeout=6)
            channel, _ = server.accept()
            with channel:
                channel.settimeout(5)
                first = receive(channel)
                if check:
                    return first == 'access 1 0'
                if first != 'armed':
                    return first if first in ('screen', 'busy', 'reverse', 'display') else 'retry'
                if topology() != expected or (lease and lease.poll() is not None):
                    return 'waiting'
                send(channel, start=True)
                server.settimeout(3)
                media, _ = server.accept()
                with media:
                    server.close()
                    os.unlink(path)
                    if topology() != expected or (lease and lease.poll() is not None):
                        return 'waiting'
                    bridge = windows_bridge(media)
                try:
                    return maintain(channel, bridge, expected, lease)
                finally:
                    if bridge.poll() is None:
                        bridge.terminate()
                        try:
                            bridge.wait(1)
                        except subprocess.TimeoutExpired:
                            bridge.kill()
                            bridge.wait()


def maintain(channel, bridge, expected, lease):
    deadline = time.monotonic() + 12
    mirror = (HOME / "mirror").exists()
    painted = input_denied = False
    check_at = ping_at = 0
    channel.settimeout(1)
    with selectors.DefaultSelector() as ready:
        ready.register(channel, selectors.EVENT_READ)
        while time.monotonic() < deadline:
            now = time.monotonic()
            if now >= check_at:
                state = topology()
                if state != expected:
                    return 'waiting'
                if lease:
                    if lease.poll() is not None:
                        return 'unreachable'
                    lease.stdin.write(b'.')
                if (HOME / "mirror").exists() != mirror:
                    return 'waiting'
                check_at = now + 1
            if now >= ping_at:
                send(channel, receiver_input=painted and WINDOWS_INPUT.exists())
                ping_at = now + 0.5
            if ready.select(0.25):
                reply = receive(channel)
                if reply == 'pause' or reply.startswith('mode '):
                    PAUSE.touch()
                    return 'paused'
                if reply == 'pointer unavailable':
                    # A permission failure must not interrupt the video stream.
                    input_denied = True
                    continue
                if reply == 'live' or reply.startswith('fps '):
                    painted = True
                    status('live', int(reply[4:]) if reply.startswith('fps ') else None, input_denied)
                    input_denied = False
                    deadline = time.monotonic() + 5
                else:
                    return 'retry'
            elif bridge.poll() is not None:
                break
    return 'retry'


ERRORS = (OSError, EOFError, ValueError, subprocess.SubprocessError)


def maintain_primary(worker, state):
    # Run independently of viewer sessions and of the Windows auto-cast toggle.
    if worker is not None and worker.poll() is not None:
        worker = None
    if state == 'waiting':  # transient display enumeration failure
        return worker
    if state != 'display' or (HOME / 'disable-headless-5k').exists():
        if worker is not None:
            worker.stdin.close()
        return None
    if worker is None:
        worker = subprocess.Popen([str(APP / 'Contents/Helpers/MiniPrimary')],
                                  stdin=subprocess.PIPE, bufsize=0)
    worker.stdin.write(b'.')
    return worker


def main():
    os.umask(0o077)
    HOME.mkdir(parents=True, mode=0o700, exist_ok=True)
    if (HOME / 'check').exists():
        (HOME / 'check').unlink()
        try:
            ok = session(check=True)
        except ERRORS:
            ok = False
        # Installation only. Confirm that this login agent can reach the
        # paired computer without occupying its single desktop receiver.
        try:
            check = subprocess.run(WINDOWS_SSH + [
                r'if exist "%LOCALAPPDATA%\CubeRootCross\CubeRootCross.exe" echo receiver-ready'
            ], stdin=subprocess.DEVNULL, capture_output=True, timeout=7)
            wired = check.returncode == 0 and check.stdout.strip() == b'receiver-ready'
        except ERRORS:
            wired = False
        save('check.json', dict(localSession=ok, wiredReceiver=wired, time=time.time()))
    primary = None
    previous = ''
    since = 0
    retry = 0
    backoff = 3
    last = ''
    while True:
        try:
            state = topology()
            try:
                primary = maintain_primary(primary, state)
            except OSError:
                primary = None
            now = time.monotonic()
            if previous != state:
                previous, since, retry, backoff = state, now, 0, 3
            # Brief display renegotiations and pulling the Ethernet cable
            # must not immediately undo the user's Stop command.
            if state in ('display', 'book') and now - since >= 4:
                PAUSE.unlink(missing_ok=True)
            available = state in ('ready', 'wired')
            if available and now - since >= 2 and now >= retry:
                status('connecting')
                started = time.monotonic()
                try:
                    last = cast(state)
                except ERRORS:
                    last = 'retry'
                if time.monotonic() - started > 20:
                    backoff = 3
                retry = time.monotonic() + backoff
                backoff = min(60, backoff * 2)
            elif not available or now < since + 2:
                last = 'disabled' if DISABLE.exists() else state
            status('ready' if last == 'wired' else last)
        except ERRORS:
            status('waiting')
        time.sleep(1 if previous in ('ready', 'wired') else 2)


if __name__ == '__main__':
    main()
