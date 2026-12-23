"""CubeRoot Dev 的大显成绩预览和原地改名。扫描只读，应用时重新核对文件和序号。"""

import csv
import io
import json
import os
import re
import sys
from collections import Counter
from pathlib import Path

from ocr_timer import VIDEO_EXTENSIONS, _readDarkPanel, _recognizeFrame, extractLastFrames
from review import _write, move_video


TIME = re.compile(r"(?:[1-9][0-9]?_[0-5][0-9]|[1-5]?[0-9])\.[0-9]{2,3}")


def valid(value):
    return isinstance(value, str) and TIME.fullmatch(value) and value not in ("0.00", "0.000")


def stable_index(reads):
    """同一组采样内至少三帧一致，含后段相邻两帧，且没有并列读数。"""
    counts = Counter(v for v in reads if valid(v))
    for i in range(len(reads) - 1, max(0, len(reads) // 3 - 1), -1):
        v = reads[i]
        if (valid(v) and reads[i - 1] == v and counts[v] >= 3
                and all(n < counts[v] for other, n in counts.items() if other != v)):
            return i
    return None


def _before_crop(values, times, shortened):
    """镜头移出最后一位时，只接受前段实际读到的完整停表，不补猜数字。"""
    digits = shortened.replace(".", "")
    for j in range(3, len(values) - 1):
        full = values[j]
        if not valid(full) or full.replace(".", "")[:-1] != digits:
            continue
        if values[j - 3:j + 1] != [full] * 4 or times[j] - times[j - 3] < 0.14:
            continue
        rest = values[j + 1:]
        if rest.count(shortened) >= 2 and all(v in (None, shortened) for v in rest):
            return j
    return None


def _central_stop(path, oriented):
    """片尾有邻台干扰时，复读中央区域最后一段连续停表。"""
    times = []
    frames = extractLastFrames(path, 0.76, 42, timestamps=times)
    values = []
    for frame in frames:
        image = oriented(frame)
        w = image.shape[1]
        values.append(_readDarkPanel(image[:, w // 4:3 * w // 4]))
    last = next((i for i in reversed(range(len(values))) if values[i] is not None), -1)
    if last < 3 or not valid(values[last]):
        return None
    first = last
    while first and values[first - 1] == values[last]:
        first -= 1
    if last - first >= 3 and times[last] - times[first] >= 0.14:
        return values[last], times[last], values
    return None


def display_evidence(path, rotation=0):
    """取末尾密集帧，只建议重复且稳定的非零成绩，并把对应帧交给播放器。"""
    timestamps = []
    frames = extractLastFrames(path, 1.5, 12, timestamps=timestamps)
    if rotation is None and len(frames)>=3:
        from classify import YUNET_PATH
        if YUNET_PATH.is_file():
            from orient_videos import frameOrientation
            rotation = frameOrientation([frames[0], frames[len(frames)//2], frames[-1]]).rotation

    def oriented(frame):
        if not rotation:
            return frame
        import cv2
        from orient_videos import ROTATE_CODES
        return cv2.rotate(frame, ROTATE_CODES[rotation])

    reads = [_recognizeFrame(oriented(frame), strictSpacing=True) for frame in frames]
    end = timestamps[-1] if timestamps else None
    i = stable_index(reads)
    if i is not None:
        value = reads[i]
        parts = value.split("_")
        seconds = float(parts[-1]) + (60 * int(parts[0]) if len(parts) == 2 else 0)
        # 邻台的固定读数可能在主计时器走动时反复出现，累计三票并不能证明停表。
        if seconds > end + 0.15 and any(valid(v) and v != value for v in reads):
            del frames
            stop = _central_stop(path, oriented)
            if stop:
                return (*stop, end)
            return "", end, reads, end
        return value, timestamps[i], reads, end

    # 只补读失败片段。两个采样窗口会重叠，独立计票，不能重复计算同一帧。
    tail = [_readDarkPanel(oriented(frame)) for frame in frames[-6:]]
    # 大显灭屏前可能只在常规采样中留下两帧。同值后必须全为空，清零和其他台位的数字均不作补读。
    early = set()
    for window in (reads[-6:], tail):
        last = next((j for j in reversed(range(len(window))) if window[j] is not None), -1)
        if 0 < last < len(window) - 1 and valid(window[last]) and window[last] == window[last - 1]:
            early.add(window[last])
    # 同一显示器移出画面会使小数点错位，例如 30.454 只剩前四位时会被读成 3.045。
    if len(early) == 1:
        full = [_readDarkPanel(oriented(frame)) for frame in frames[:-6]] + tail
        j = _before_crop(full, timestamps, next(iter(early)))
        if j is not None:
            return full[j], timestamps[j], full, end
    narrow = set()
    if not early and not any(valid(v) for v in tail):
        narrow = {v for frame in frames[-4::2] if valid(v := _readDarkPanel(oriented(frame), narrow=True))}
    del frames
    candidates = {v for v in tail if valid(v)}
    if candidates:
        times = []
        dense = extractLastFrames(path, 0.55, 12, timestamps=times)
        values = [_readDarkPanel(oriented(frame)) for frame in dense]
        j = stable_index(values)
        if j is not None and values[j] in candidates and values.count(values[j]) >= 4:
            # 末段仍有多个矛盾读数时，即使错字各不相同，也不认作稳定停表。
            half = len(values) // 2
            conflicts = sum(1 for v in values[half:] if valid(v) and v != values[j])
            if j >= half and conflicts <= 1:
                return values[j], times[j], values, end
        del dense
    if len(early | narrow) == 1:
        # 用连续时间跨度排除正在走动的计时器，重叠窗口内的同一帧不重复计票。
        times = []
        dense = extractLastFrames(path, 1.05, 28, timestamps=times)
        values = [_readDarkPanel(oriented(frame), narrow=bool(narrow)) for frame in dense]
        j = stable_index(values)
        # 两个不同的持续读数可能来自相邻台位，不能只靠票数取胜。
        repeated = {v for v, n in Counter(values).items() if valid(v) and n >= 4}
        if (j is not None and repeated == (narrow or early) and values[j] in repeated
                and all(v is None for v in values[j + 1:])):
            first = j
            while first > 0 and values[first - 1] == values[j]:
                first -= 1
            if j - first >= 3 and times[j] - times[first] >= 0.14:
                return values[j], times[j], values, end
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
            done.append(move_video(src, dst))
        if manifest:
            path, original, updated = manifest
            if path.read_bytes() != original:
                raise ValueError("分类清单已变化，请重新识别")
            _write(path, updated)
    except BaseException:
        for undo in reversed(done):
            undo()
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
