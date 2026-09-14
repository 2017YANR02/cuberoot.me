"""快速检测并无损校正 MP4/MOV 视频方向。

只修改视频轨的标准显示矩阵，不重编码画面或音频。方向判断复用
classify.py 已有的 YuNet 人脸检测模型。
"""

from __future__ import annotations

import argparse
import os
import shutil
import struct
import subprocess
import sys
import threading
import uuid
from concurrent.futures import ThreadPoolExecutor, as_completed
from dataclasses import dataclass
from pathlib import Path

import cv2
import numpy as np
from tqdm import tqdm

from classify import (
    VIDEO_EXTENSIONS,
    createDetector,
    ensureModels,
    extractFrames,
)


SUPPORTED_CONTAINERS = {".mp4", ".mov"}
TRASH_SCRIPT = Path(r"C:\Users\CubeRoot\.codex\bin\trash.ps1")
SAMPLE_FRAMES = 3
DETECTION_MAX_SIDE = 640
MIN_FACE_FRAMES = 2
MIN_SCORE_MARGIN = 0.35
MIN_SCORE_RATIO = 1.2
MAX_COMPUTE_THREADS = 14
MAX_WORKERS = 4

# 角度均为播放器显示前应逆时针旋转的角度，与 FFmpeg display_rotation 一致。
ROTATE_CODES = {
    0: None,
    90: cv2.ROTATE_90_COUNTERCLOCKWISE,
    180: cv2.ROTATE_180,
    270: cv2.ROTATE_90_CLOCKWISE,
}

# QuickTime/ISO BMFF tkhd 的 3x3 显示矩阵。前六项是 16.16 定点数，
# 最后一项是 2.30 定点数。这里无需平移，主流播放器会按旋转后边界显示。
DISPLAY_MATRICES = {
    0: (0x00010000, 0, 0, 0, 0x00010000, 0, 0, 0, 0x40000000),
    90: (0, -0x00010000, 0, 0x00010000, 0, 0, 0, 0, 0x40000000),
    180: (-0x00010000, 0, 0, 0, -0x00010000, 0, 0, 0, 0x40000000),
    270: (0, 0x00010000, 0, -0x00010000, 0, 0, 0, 0, 0x40000000),
}


@dataclass(frozen=True)
class OrientationResult:
    rotation: int | None
    scores: dict[int, float]
    face_counts: dict[int, int]
    reason: str


_threadLocal = threading.local()


def _getThreadDetector() -> cv2.FaceDetectorYN:
    """每个并发 worker 独占一个 YuNet，避免 OpenCV DNN 线程冲突。"""
    if not hasattr(_threadLocal, "detector"):
        _threadLocal.detector = createDetector()
    return _threadLocal.detector


def _resizeForDetection(frame: np.ndarray) -> np.ndarray:
    """缩小检测图，避免在 4K 帧上做四次完整推理。"""
    height, width = frame.shape[:2]
    scale = min(1.0, DETECTION_MAX_SIDE / max(height, width))
    if scale == 1.0:
        return frame
    return cv2.resize(
        frame,
        None,
        fx=scale,
        fy=scale,
        interpolation=cv2.INTER_AREA,
    )


def chooseRotation(
    scores: dict[int, float], faceCounts: dict[int, int]
) -> tuple[int | None, str]:
    """从四向检测分数中选方向；证据不足时不改文件。"""
    ordered = sorted(scores, key=scores.get, reverse=True)
    best, second = ordered[:2]

    if best == 0:
        return 0, "当前方向得分最高"
    if faceCounts[best] < MIN_FACE_FRAMES:
        return None, f"最佳方向仅 {faceCounts[best]} 帧检测到人脸"

    bestScore = scores[best]
    secondScore = scores[second]
    if bestScore - secondScore < MIN_SCORE_MARGIN:
        return None, "最佳方向与次佳方向分差不足"
    if secondScore > 0 and bestScore / secondScore < MIN_SCORE_RATIO:
        return None, "最佳方向优势不足"
    return best, f"{faceCounts[best]}/{SAMPLE_FRAMES} 帧支持"


def detectOrientation(videoPath: Path) -> OrientationResult:
    """快速采样三帧，比较 0/90/180/270 度的人脸检测得分。"""
    try:
        existingRotation = readDisplayRotation(videoPath)
    except (OSError, ValueError) as error:
        return OrientationResult(None, {}, {}, f"无法安全读取方向矩阵: {error}")
    if existingRotation is None:
        return OrientationResult(None, {}, {}, "不支持的显示矩阵，保持原样")
    if existingRotation in {90, 180, 270}:
        return OrientationResult(
            0,
            {rotation: 0.0 for rotation in ROTATE_CODES},
            {rotation: 0 for rotation in ROTATE_CODES},
            f"已有 {existingRotation}° 方向元数据",
        )

    frames = extractFrames(videoPath, count=SAMPLE_FRAMES)
    if not frames:
        return OrientationResult(None, {}, {}, "无法读取视频帧")

    detector = _getThreadDetector()
    scores = {rotation: 0.0 for rotation in ROTATE_CODES}
    faceCounts = {rotation: 0 for rotation in ROTATE_CODES}

    for frame in frames:
        base = _resizeForDetection(frame)
        for rotation, rotateCode in ROTATE_CODES.items():
            image = base if rotateCode is None else cv2.rotate(base, rotateCode)
            height, width = image.shape[:2]
            detector.setInputSize((width, height))
            _, faces = detector.detect(image)
            if faces is None or len(faces) == 0:
                continue
            scores[rotation] += float(np.max(faces[:, -1]))
            faceCounts[rotation] += 1

    rotation, reason = chooseRotation(scores, faceCounts)
    return OrientationResult(rotation, scores, faceCounts, reason)


def _iterBoxes(file, start: int, end: int):
    """遍历一个 ISO BMFF 容器内的直属 box。"""
    position = start
    while position + 8 <= end:
        file.seek(position)
        header = file.read(8)
        if len(header) != 8:
            break
        size, boxType = struct.unpack(">I4s", header)
        headerSize = 8
        if size == 1:
            extended = file.read(8)
            if len(extended) != 8:
                break
            size = struct.unpack(">Q", extended)[0]
            headerSize = 16
        elif size == 0:
            size = end - position

        if size < headerSize or position + size > end:
            raise ValueError(f"损坏的 MP4 box: {boxType!r} @ {position}")
        yield boxType, position, headerSize, size
        position += size


def _findVideoMatrixOffset(file) -> int:
    """定位视频轨 tkhd 中显示矩阵的文件偏移。"""
    file.seek(0, os.SEEK_END)
    fileSize = file.tell()

    for boxType, boxPos, boxHeader, boxSize in _iterBoxes(file, 0, fileSize):
        if boxType != b"moov":
            continue
        moovStart = boxPos + boxHeader
        moovEnd = boxPos + boxSize
        for childType, childPos, childHeader, childSize in _iterBoxes(
            file, moovStart, moovEnd
        ):
            if childType != b"trak":
                continue
            trakStart = childPos + childHeader
            trakEnd = childPos + childSize
            tkhd = None
            handler = None
            for trakType, trakPos, trakHeader, trakSize in _iterBoxes(
                file, trakStart, trakEnd
            ):
                if trakType == b"tkhd":
                    tkhd = (trakPos, trakHeader, trakSize)
                elif trakType == b"mdia":
                    mdiaStart = trakPos + trakHeader
                    mdiaEnd = trakPos + trakSize
                    for mdiaType, mdiaPos, mdiaHeader, _ in _iterBoxes(
                        file, mdiaStart, mdiaEnd
                    ):
                        if mdiaType == b"hdlr":
                            file.seek(mdiaPos + mdiaHeader + 8)
                            handler = file.read(4)
                            break
            if handler != b"vide" or tkhd is None:
                continue

            tkhdPos, tkhdHeader, tkhdSize = tkhd
            file.seek(tkhdPos + tkhdHeader)
            version = file.read(1)
            if not version:
                raise ValueError("tkhd 缺少版本字段")
            matrixOffset = tkhdPos + tkhdHeader + (40 if version[0] == 0 else 52)
            if matrixOffset + 36 > tkhdPos + tkhdSize:
                raise ValueError("tkhd 显示矩阵越界")
            return matrixOffset

    raise ValueError("没有找到 MP4/MOV 视频轨显示矩阵")


def readDisplayRotation(videoPath: Path) -> int | None:
    """读取正交旋转；平移只影响画面位置，不影响方向。"""
    with videoPath.open("rb") as file:
        offset = _findVideoMatrixOffset(file)
        file.seek(offset)
        matrix = struct.unpack(">9i", file.read(36))
    for rotation, expected in DISPLAY_MATRICES.items():
        if matrix[:6] == expected[:6] and matrix[8] == expected[8]:
            return rotation
    return None


def _moveToRecycleBin(path: Path) -> None:
    if not TRASH_SCRIPT.is_file():
        raise RuntimeError(f"找不到回收站脚本: {TRASH_SCRIPT}")
    completed = subprocess.run(
        ["pwsh", "-NoProfile", "-File", str(TRASH_SCRIPT), str(path)],
        check=False,
    )
    if completed.returncode != 0:
        raise RuntimeError(f"原片移入回收站失败: {path}")


def applyDisplayRotation(videoPath: Path, rotation: int) -> None:
    """经临时副本校验后替换原片；原片进入回收站，可恢复。"""
    if rotation not in DISPLAY_MATRICES or rotation == 0:
        raise ValueError(f"不支持的旋转角度: {rotation}")
    if videoPath.suffix.lower() not in SUPPORTED_CONTAINERS:
        raise ValueError("快速无损方向校正只支持 MP4/MOV")

    currentRotation = readDisplayRotation(videoPath)
    if currentRotation is None:
        raise ValueError("原片使用了无法安全合成的非标准显示矩阵")
    if currentRotation != 0:
        raise ValueError(f"原片已有 {currentRotation}° 方向元数据，拒绝重复修改")

    tempPath = videoPath.with_name(
        f".{videoPath.name}.{uuid.uuid4().hex}.orientation-tmp"
    )
    try:
        shutil.copy2(videoPath, tempPath)
        with tempPath.open("r+b") as file:
            matrixOffset = _findVideoMatrixOffset(file)
            file.seek(matrixOffset)
            original = struct.unpack(">9i", file.read(36))
            matrix = list(DISPLAY_MATRICES[rotation])
            # 随画面旋转已有平移，保留原片的位置变换。
            x, y = original[6:8]
            matrix[6] = (x * matrix[0] + y * matrix[3]) // 65536
            matrix[7] = (x * matrix[1] + y * matrix[4]) // 65536
            file.seek(matrixOffset)
            file.write(struct.pack(">9i", *matrix))
            file.flush()
            os.fsync(file.fileno())

        if readDisplayRotation(tempPath) != rotation:
            raise RuntimeError("方向矩阵写入后校验失败")

        originalStat = videoPath.stat()
        os.utime(tempPath, ns=(originalStat.st_atime_ns, originalStat.st_mtime_ns))
        _moveToRecycleBin(videoPath)
        tempPath.replace(videoPath)
    except Exception:
        if tempPath.exists():
            _moveToRecycleBin(tempPath)
        raise


def _scoreText(result: OrientationResult) -> str:
    return " ".join(
        f"{rotation}°={result.scores.get(rotation, 0):.2f}"
        for rotation in ROTATE_CODES
    )


def main() -> None:
    for stream in (sys.stdout, sys.stderr):
        if hasattr(stream, "reconfigure"):
            stream.reconfigure(encoding="utf-8", errors="replace")

    parser = argparse.ArgumentParser(description="快速检测并无损校正视频方向")
    parser.add_argument("video_path", help="单个视频或包含视频文件的目录")
    parser.add_argument(
        "--dry-run", action="store_true", help="只检测并预览，不修改视频"
    )
    args = parser.parse_args()

    target = Path(args.video_path)
    skippedContainers = 0
    if target.is_file() and target.suffix.lower() in SUPPORTED_CONTAINERS:
        videos = [target]
    elif target.is_file() and target.suffix.lower() in VIDEO_EXTENSIONS:
        print(f"[保留] {target.name}: 快速无损校正仅支持 MP4/MOV")
        return
    elif target.is_dir():
        allVideos = [
            path
            for path in target.iterdir()
            if path.is_file() and path.suffix.lower() in VIDEO_EXTENSIONS
        ]
        videos = sorted(
            path for path in allVideos if path.suffix.lower() in SUPPORTED_CONTAINERS
        )
        skippedContainers = len(allVideos) - len(videos)
    else:
        print(f"[失败] 视频或目录不存在/不支持: {target}")
        sys.exit(1)
    if not videos:
        if skippedContainers:
            print(f"[保留] 跳过 {skippedContainers} 个非 MP4/MOV 视频")
            return
        print(f"[失败] 目录中没有视频: {target}")
        sys.exit(1)

    workers = min(MAX_WORKERS, len(videos), os.cpu_count() or 4)
    cv2.setNumThreads(max(1, MAX_COMPUTE_THREADS // workers))
    print(f"快速检查 {len(videos)} 个视频的方向...")
    if skippedContainers:
        print(f"  [保留] 另有 {skippedContainers} 个非 MP4/MOV 视频，跳过方向校正")
    ensureModels()

    results = []
    with ThreadPoolExecutor(max_workers=workers) as pool:
        futures = {pool.submit(detectOrientation, video): video for video in videos}
        for future in tqdm(
            as_completed(futures), total=len(videos), desc="方向检测", unit="个"
        ):
            video = futures[future]
            try:
                results.append((video, future.result(), None))
            except Exception as error:
                results.append((video, None, error))

    changed = 0
    normal = 0
    uncertain = 0
    failed = 0
    print()
    for video, result, error in sorted(results, key=lambda item: item[0].name):
        if error is not None:
            print(f"  [失败] {video.name}: 检测失败: {error}")
            failed += 1
            continue
        assert result is not None
        scores = _scoreText(result)
        if result.rotation == 0:
            detail = result.reason if not any(result.scores.values()) else scores
            print(f"  [正常] {video.name}: 方向正常 ({detail})")
            normal += 1
        elif result.rotation is None:
            print(f"  [保留] {video.name}: 无法可靠判断，保持原样: {result.reason} ({scores})")
            uncertain += 1
        elif args.dry_run:
            print(
                f"  [旋转] {video.name}: 将逆时针旋转 {result.rotation} 度 "
                f"({result.reason}; {scores})"
            )
            changed += 1
        else:
            try:
                applyDisplayRotation(video, result.rotation)
                print(
                    f"  [旋转] {video.name}: 已无损校正 {result.rotation} 度 "
                    f"({result.reason}; {scores})"
                )
                changed += 1
            except Exception as applyError:
                print(f"  [失败] {video.name}: 校正失败: {applyError}")
                failed += 1

    print(
        f"\n方向检查完成: 校正 {changed}，正常 {normal}，无法判断 {uncertain}，失败 {failed}"
    )
    if failed:
        sys.exit(1)


if __name__ == "__main__":
    main()
