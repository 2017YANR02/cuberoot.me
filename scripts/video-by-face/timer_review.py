"""CubeRoot Dev 的大显成绩预览和原地改名。扫描只读，应用时重新核对文件和序号。"""

import csv
import io
import json
import os
import re
import sys
from collections import Counter
from pathlib import Path

from ocr_timer import VIDEO_EXTENSIONS, _recognizeFrame, extractLastFrames
from review import _move, _write


TIME = re.compile(r"(?:[1-9][0-9]?_[0-5][0-9]|[1-5]?[0-9])\.[0-9]{2,3}")


def valid(value):
    return isinstance(value, str) and TIME.fullmatch(value) and value not in ("0.00", "0.000")


def display_evidence(path, rotation=0):
    """取末尾密集帧，只建议重复且稳定的非零成绩，并把对应帧交给播放器。"""
    timestamps = []
    frames = extractLastFrames(path, 1.5, 12, timestamps=timestamps)
    if rotation is None and len(frames)>=3:
        from classify import YUNET_PATH
        if YUNET_PATH.is_file():
            from orient_videos import frameOrientation
            rotation = frameOrientation([frames[0], frames[len(frames)//2], frames[-1]]).rotation
    if rotation:
        import cv2
        from orient_videos import ROTATE_CODES
        frames = (cv2.rotate(f, ROTATE_CODES[rotation]) for f in frames)
    reads = [_recognizeFrame(frame, strictSpacing=True) for frame in frames]
    counts = Counter(v for v in reads if valid(v))
    for i in range(len(reads) - 1, max(0, len(reads) // 3 - 1), -1):
        v = reads[i]
        if (valid(v) and reads[i - 1] == v and counts[v] >= 3
                and all(n < counts[v] for other, n in counts.items() if other != v)):
            return v, timestamps[i], reads, timestamps[-1]
    end = timestamps[-1] if timestamps else None
    return "", end, reads, end


def read_display(path):
    return display_evidence(path, rotation=None)[:2]


def clips(folder):
    entries = []
    for file in folder.iterdir():
        if (file.name.startswith(".") or file.is_symlink() or file.suffix.lower() not in VIDEO_EXTENSIONS
                or not file.is_file()):
            continue
        s = file.stat()
        stamp = f"{s.st_dev}-{s.st_ino}-{s.st_size}-{s.st_mtime_ns}"
        entries.append((s.st_mtime_ns, file.name, stamp))
    # 与 group-by-date.mts 使用相同的拍摄顺序。跳过未读出的片段也保留它的序号。
    return [dict(file=name, stamp=stamp, number=i)
            for i, (_, name, stamp) in enumerate(sorted(entries), 1)]


def manifest_update(folder, moves):
    path = folder.parent / "分类清单.csv"
    if not path.exists():
        return None
    if path.is_symlink():
        raise ValueError("分类清单是链接，请检查目录")
    original = path.read_bytes()
    rows = list(csv.reader(io.StringIO(original.decode("utf-8-sig"), newline="")))
    if not rows or rows[0][-1] not in ("分类副本相对路径", "视频相对路径"):
        raise ValueError("无法识别分类清单")
    mapping = {str(a.relative_to(folder.parent)): str(b.relative_to(folder.parent)) for a, b in moves}
    changed = False
    for row in rows[1:]:
        if row and row[-1] in mapping:
            row[-1] = mapping[row[-1]]
            changed = True
    if changed:
        out = io.StringIO(newline="")
        csv.writer(out).writerows(rows)
        return path, original, out.getvalue().encode("utf-8-sig")


def apply(folder, changes):
    current = {c["file"]: c for c in clips(folder)}
    moves = []
    for name, edit in changes.items():
        item = current.get(name)
        if not item or (item["stamp"], item["number"]) != (edit["stamp"], edit["number"]):
            raise ValueError(f"视频或顺序已变化，请重新识别 {name}")
        if not valid(edit["time"]):
            raise ValueError(f"请检查成绩 {name}")
        src = folder / name
        dst = folder / f'{item["number"]} {edit["time"]}{src.suffix}'
        if src != dst:
            if os.path.lexists(dst):
                raise FileExistsError(f"已有同名文件 {dst.name}")
            moves.append((src, dst))
    manifest = manifest_update(folder, moves)
    done = []
    try:
        for src, dst in moves:
            _move(src, dst)
            done.append((src, dst))
        if manifest:
            path, original, updated = manifest
            if path.read_bytes() != original:
                raise ValueError("分类清单已变化，请重新识别")
            _write(path, updated)
    except BaseException:
        for src, dst in reversed(done):
            _move(dst, src)
        raise
    return len(done)


def emit(**event):
    print(json.dumps(event, ensure_ascii=False), flush=True)


def main():
    folder = Path(sys.argv[2]).resolve(strict=True)
    if folder.name == "unknown" and (folder.parent / "分类清单.csv").exists():
        raise ValueError("请先复核未识别视频，再在选手文件夹里改名")
    if sys.argv[1] == "apply":
        emit(renamed=apply(folder, json.load(sys.stdin)))
    elif sys.argv[1] == "scan":
        entries = clips(folder)
        emit(total=len(entries))
        for item in entries:
            path = folder / item["file"]
            try:
                value, point = read_display(path)
            except Exception as exc:
                print(f"{path.name}: {exc}", file=sys.stderr)
                value, point = "", None
            emit(clip=dict(**item, time=value, point=point))


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        emit(error=str(error))
        sys.exit(1)
