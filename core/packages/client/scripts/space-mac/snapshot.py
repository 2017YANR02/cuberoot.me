"""Freeze the selected local assets on the same APFS volume, without copying GBs."""
import ctypes
import hashlib
import json
import os
from pathlib import Path
import stat
import sys

clone = ctypes.CDLL(None, use_errno=True).clonefile
clone.argtypes = (ctypes.c_char_p, ctypes.c_char_p, ctypes.c_uint32)
source, destination = (Path(arg).resolve(strict=True) for arg in sys.argv[1:])
for item, expected in json.load(sys.stdin).items():
    original = source / item
    if Path(item).is_absolute() or '..' in Path(item).parts or original.resolve(strict=True) != original:
        raise ValueError(item)
    target = destination / item
    target.parent.mkdir(parents=True, exist_ok=True)
    if clone(os.fsencode(original), os.fsencode(target), 0):
        code = ctypes.get_errno()
        raise OSError(code, os.strerror(code), str(target))
    # Hash the frozen bytes, not a source file that may be replaced during a
    # concurrent export. Blender texture names use the first 24 hex digits.
    info = target.lstat()
    if not stat.S_ISREG(info.st_mode) or info.st_size != expected['bytes']:
        raise ValueError('Invalid snapshot size: ' + item)
    if digest := expected.get('digest'):
        checksum = hashlib.sha256()
        with target.open('rb') as asset:
            for block in iter(lambda: asset.read(1024 * 1024), b''):
                checksum.update(block)
        if not checksum.hexdigest().startswith(digest):
            raise ValueError('SHA-256 mismatch: ' + item)
