"""Local CubeRoot archive. Run under the shared logrotate lock, after compression."""
import datetime
import os
from pathlib import Path
import re
import shutil
import stat
import subprocess
import sys
import tempfile

ARCHIVE = Path('/var/lib/cuberoot-log-archive')
SOURCES = {
    Path('/www/wwwlogs'): r'(?:(?:api|timing\.api|www|next|static|platform|blog|contests|toolkit|vite)\.)?cuberoot\.me(?:\.error)?',
    Path('/root/.pm2/logs'): r'core-api-(?:out|error)',
}
SUFFIX = r'\.log-(\d{8})\.gz'
GIB = 1024 ** 3
DAYS = 184


def store(source, dest):
    with os.fdopen(os.open(str(source), os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK), 'rb') as src:
        info = os.fstat(src.fileno())
        if not stat.S_ISREG(info.st_mode) or info.st_nlink != 1:
            raise ValueError('Unsafe source: ' + source.name)
        if dest.exists():
            old = dest.lstat()
            if not stat.S_ISREG(old.st_mode) or old.st_size != info.st_size:
                raise ValueError('Archive conflict: ' + dest.name)
            return False
        if shutil.disk_usage(str(dest.parent)).free < 2 * GIB + info.st_size:
            raise OSError('Archive paused: less than 2 GiB reserve')
        with tempfile.NamedTemporaryFile(dir=str(dest.parent)) as tmp:
            shutil.copyfileobj(src, tmp, 1024 * 1024)
            tmp.flush()
            os.fsync(tmp.fileno())
            if os.fstat(src.fileno()).st_mtime_ns != info.st_mtime_ns or tmp.tell() != info.st_size:
                raise OSError('Source changed: ' + source.name)
            subprocess.run(['/usr/bin/gzip', '-t', '--', tmp.name], check=True)
            os.link(tmp.name, str(dest))
        return True


def archive(folder, sources, today):
    if folder.resolve() != folder or folder.stat().st_uid != os.geteuid() or folder.stat().st_mode & 0o077:
        raise ValueError('Private archive directory required')
    cutoff = (today - datetime.timedelta(days=DAYS)).strftime('%Y%m%d')
    allowed = re.compile('(?:' + '|'.join(sources.values()) + ')' + SUFFIX)
    added = expired = errors = 0
    for path in folder.iterdir():
        match = allowed.fullmatch(path.name)
        if match and match[1] < cutoff and stat.S_ISREG(path.lstat().st_mode):
            path.unlink()
            expired += 1
    for root, pattern in sources.items():
        if root.resolve() != root:
            raise ValueError('Unsafe source directory')
        for path in sorted(root.iterdir()):
            match = re.fullmatch(pattern + SUFFIX, path.name)
            if not match or match[1] < cutoff:
                continue
            try:
                added += store(path, folder / path.name)
            except (OSError, ValueError, subprocess.CalledProcessError) as exc:
                print('Archive failed:', path.name, exc, file=sys.stderr)
                errors += 1
    free = shutil.disk_usage(str(folder)).free / GIB
    if free < 9:
        print('<4>CubeRoot disk below 9 GiB free: %.2f GiB' % free, file=sys.stderr)
    print('added=%d expired=%d errors=%d free=%.2fGiB' % (added, expired, errors, free))
    return errors


if __name__ == '__main__':
    sys.exit(bool(archive(ARCHIVE, SOURCES, datetime.datetime.utcnow().date())))
