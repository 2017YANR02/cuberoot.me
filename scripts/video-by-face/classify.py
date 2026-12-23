r"""
视频按人脸分类工具 (OpenCV 原生版)

从视频中截取帧，用 OpenCV 内置的 YuNet 检测人脸、SFace 提取特征，
与参考照片对比，将视频移动到对应选手的文件夹中。

用法:
    python classify.py <视频目录> [选项]

示例:
    python classify.py "Z:\魔方比赛\260307"
    python classify.py "Z:\魔方比赛\260307" --copy --threshold 0.35
"""

import argparse
import json
import os
import shutil
import subprocess
import sys
import threading
import time
import urllib.request
from pathlib import Path
from tempfile import NamedTemporaryFile

import cv2
import numpy as np
from tqdm import tqdm

from result_cache import PHOTO_EXTENSIONS, ResultCache, fileStamp
from review import move_video, safeFolder

# NOTE: OpenCV 的 imread/VideoCapture 在 Windows 上不支持非 ASCII 路径（如中文）
# 必须用 np.fromfile + imdecode 绕过

# 支持的视频扩展名
VIDEO_EXTENSIONS = {".mp4", ".mov", ".avi", ".mkv", ".wmv", ".flv"}

DATA_DIR = Path(__file__).resolve().parents[2] / ".local-data" / "video-by-face"
REFERENCES_DIR = DATA_DIR / "person"
MODELS_DIR = DATA_DIR / "models"

# 模型下载地址 (OpenCV Zoo 官方)
YUNET_URL = "https://github.com/opencv/opencv_zoo/raw/main/models/face_detection_yunet/face_detection_yunet_2023mar.onnx"
SFACE_URL = "https://github.com/opencv/opencv_zoo/raw/main/models/face_recognition_sface/face_recognition_sface_2021dec.onnx"

YUNET_PATH = MODELS_DIR / "face_detection_yunet_2023mar.onnx"
SFACE_PATH = MODELS_DIR / "face_recognition_sface_2021dec.onnx"


def downloadModel(url: str, dest: Path) -> None:
    """下载模型文件（带进度显示）"""
    dest.parent.mkdir(parents=True, exist_ok=True)
    print(f"  📥 下载 {dest.name}...")

    # 下载到同目录的临时文件，防止中断时留下不完整的模型。
    def progressHook(blockNum, blockSize, totalSize):
        downloaded = blockNum * blockSize
        if totalSize > 0:
            pct = min(100, downloaded * 100 // totalSize)
            mb = downloaded / 1024 / 1024
            totalMb = totalSize / 1024 / 1024
            print(f"\r     {mb:.1f}/{totalMb:.1f} MB ({pct}%)", end="", flush=True)

    with NamedTemporaryFile(dir=dest.parent, delete=False) as tmp:
        partial = Path(tmp.name)
    try:
        urllib.request.urlretrieve(url, str(partial), reporthook=progressHook)
        partial.replace(dest)
    finally:
        partial.unlink(missing_ok=True)
    print()  # 换行


def ensureModels() -> None:
    """确保模型文件已下载"""
    if not YUNET_PATH.exists():
        downloadModel(YUNET_URL, YUNET_PATH)
    if not SFACE_PATH.exists():
        downloadModel(SFACE_URL, SFACE_PATH)
    print(f"  ✓ 模型已就绪: {MODELS_DIR}")


def imreadUnicode(path: Path) -> np.ndarray | None:
    """读取含中文路径的图片（绕过 cv2.imread 的 ASCII 限制）"""
    try:
        data = np.fromfile(str(path), dtype=np.uint8)
        return cv2.imdecode(data, cv2.IMREAD_COLOR)
    except Exception:
        return None


def createDetector(inputSize: tuple[int, int] = (320, 320)) -> cv2.FaceDetectorYN:
    """创建 YuNet 人脸检测器"""
    return cv2.FaceDetectorYN.create(
        model=str(YUNET_PATH),
        config="",
        input_size=inputSize,
        score_threshold=0.7,  # 检测置信度阈值
        nms_threshold=0.3,
        top_k=5,
    )


def createRecognizer() -> cv2.FaceRecognizerSF:
    """创建 SFace 人脸识别器"""
    return cv2.FaceRecognizerSF.create(
        model=str(SFACE_PATH),
        config="",
    )


# NOTE: OpenCV DNN (YuNet/SFace) 非线程安全——多线程共用一个实例会导致 C++ 层崩溃 (进程闪退)。
# 每个 worker 线程在 _getThreadModels() 里 lazily 持有自己的一份。
_threadLocal = threading.local()
_modelInitLock = threading.Lock()


def _getThreadModels() -> tuple[cv2.FaceDetectorYN, cv2.FaceRecognizerSF]:
    """Return this thread's (detector, recognizer), creating them on first call."""
    if not hasattr(_threadLocal, "detector"):
        # Serialize model loading to avoid concurrent ONNX parse in OpenCV
        with _modelInitLock:
            _threadLocal.detector = createDetector()
            _threadLocal.recognizer = createRecognizer()
    return _threadLocal.detector, _threadLocal.recognizer


def _subjects(img, detector, limit):
    """只保留面积接近主体的人脸，避免背景观众参与投票。"""
    h, w = img.shape[:2]
    scale = min(1.0, 1280 / max(w, h))
    if scale < 1:
        img = cv2.resize(img, None, fx=scale, fy=scale, interpolation=cv2.INTER_AREA)
    detector.setInputSize((img.shape[1], img.shape[0]))
    _, faces = detector.detect(img)
    if faces is None or len(faces) == 0:
        return []
    areas = faces[:, 2] * faces[:, 3]
    order = np.argsort(-areas, kind='stable')[:limit]
    subjects = faces[order[areas[order] >= areas.max() * 0.48]].copy()
    subjects[:, :14] /= scale
    return subjects


def _videoSubjects(frame, detector, limit):
    """边缘人物可能是裁判。给画面上沿留白，补查被顶边截到的低头主脸。"""
    faces = _subjects(frame, detector, limit)
    h, w = frame.shape[:2]
    if w <= h or any(0.32 * w <= x + fw / 2 <= 0.68 * w for x, _, fw, *_ in faces):
        return faces
    left = int(w * 0.30)
    crop = frame[:int(h * 0.70), left:w-left]
    scale = min(1.0, 512 / crop.shape[1])
    small = cv2.resize(crop, None, fx=scale, fy=scale, interpolation=cv2.INTER_AREA)
    pad = small.shape[0] // 5
    padded = cv2.copyMakeBorder(small, pad, 0, 0, 0, cv2.BORDER_REPLICATE)
    center = _subjects(padded, detector, 1)
    if len(center):
        face = center[0]
        face[1] -= pad
        face[5:14:2] -= pad
        face[:14] /= scale
        face[0:2] += (left, 0)
        face[4:14:2] += left
        area = max((f[2] * f[3] for f in faces), default=0)
        if (face[-1] >= 0.8 and face[2] >= w * 0.09 and face[2] * face[3] > 1.4 * area
                and face[1] + face[3] / 2 > 0):
            return center
    return faces


def detectLargestFace(img: np.ndarray, detector: cv2.FaceDetectorYN) -> np.ndarray | None:
    faces = _subjects(img, detector, 1)
    return faces[0] if len(faces) else None


def extractEmbedding(
    img: np.ndarray,
    face: np.ndarray,
    recognizer: cv2.FaceRecognizerSF,
) -> np.ndarray:
    """从检测到的人脸中提取 128 维嵌入向量"""
    aligned = recognizer.alignCrop(img, face)
    return recognizer.feature(aligned)


def extractFrames(videoPath: Path, count: int = 3) -> list[np.ndarray]:
    """
    从视频中均匀截取多帧。

    策略: 跳过首尾 10%，在中间 80% 区域均匀取帧，
    避免开头/结尾的黑屏、转场等干扰。
    """
    cap = cv2.VideoCapture(str(videoPath))
    if not cap.isOpened():
        return []

    # 明确启用容器方向元数据，确保快速无损校正后读到的帧已经转正。
    if hasattr(cv2, "CAP_PROP_ORIENTATION_AUTO"):
        cap.set(cv2.CAP_PROP_ORIENTATION_AUTO, 1)

    totalFrames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    if totalFrames <= 0:
        cap.release()
        return []

    # 跳过首尾 10%
    start = int(totalFrames * 0.1)
    end = int(totalFrames * 0.9)
    if end <= start:
        start, end = 0, totalFrames - 1

    positions = np.unique(np.linspace(start, end, count, dtype=int))
    frames = []

    for pos in positions:
        cap.set(cv2.CAP_PROP_POS_FRAMES, pos)
        ret, frame = cap.read()
        if ret:
            frames.append(frame)

    cap.release()
    return frames


def buildReferenceDb(
    refDir: Path,
    detector: cv2.FaceDetectorYN,
    recognizer: cv2.FaceRecognizerSF,
    *, log=print, names=None,
) -> dict[str, list[np.ndarray]]:
    """
    为每位选手的参考照片计算人脸嵌入向量。

    返回: {人名: [embedding1, embedding2, ...], ...}
    """
    db = {}
    personDirs = [d for d in refDir.iterdir() if d.is_dir() and (names is None or d.name in names)]

    if not personDirs:
        log(f"❌ 参考照片目录为空: {refDir}")
        sys.exit(1)

    log(f"📷 加载参考照片 ({len(personDirs)} 人)...")

    for personDir in sorted(personDirs):
        name = personDir.name if names is None else names[personDir.name]
        embeddings = []
        photos = [
            f
            for f in personDir.iterdir()
            if f.is_file() and f.suffix.lower() in PHOTO_EXTENSIONS
        ]

        if not photos:
            log(f"  ⚠ {name}: 没有找到照片，跳过")
            continue

        for photo in photos:
            img = imreadUnicode(photo)
            if img is None:
                log(f"  ⚠ {name}/{photo.name}: 无法读取图片")
                continue

            face = detectLargestFace(img, detector)
            if face is None:
                log(f"  ⚠ {name}/{photo.name}: 未检测到人脸")
                continue

            emb = extractEmbedding(img, face, recognizer)
            embeddings.append(emb)

        if embeddings:
            db.setdefault(name, []).extend(embeddings)
            log(f"  ✓ {name}: {len(embeddings)} 张照片已加载")
        else:
            log(f"  ✗ {name}: 所有照片都无法提取人脸")

    if not db:
        log("❌ 没有成功加载任何参考照片")
        sys.exit(1)

    return db


def matchFace(
    embedding: np.ndarray,
    refDb: dict[str, list[np.ndarray]],
    recognizer: cv2.FaceRecognizerSF,
    threshold: float,
) -> tuple[str | None, float, str | None]:
    """每人只取最高分，保留同一张脸上分数接近的另一位选手。"""
    best = second = None
    score = runner = 0.0
    for name, refs in refDb.items():
        value = max(
            (recognizer.match(embedding, ref, cv2.FaceRecognizerSF_FR_COSINE) for ref in refs),
            default=0.0,
        )
        if value > score:
            second, runner = best, score
            best, score = name, value
        elif value > runner:
            second, runner = name, value
    close = runner >= max(threshold, 0.49) and score - runner <= 0.10
    return best if score >= threshold else None, score, second if close else None


def scoreFrames(
    frames: list[np.ndarray],
    refDb: dict[str, list[np.ndarray]],
    detector: cv2.FaceDetectorYN,
    recognizer: cv2.FaceRecognizerSF,
    threshold: float,
    *, multiple: bool = False, alternatives=None,
) -> tuple[dict[str, list[float]], float]:
    if not frames:
        raise ValueError("视频解码失败")
    votes = {}
    bestScore = 0.0
    for frame in frames:
        perFrame = {}
        for rank, face in enumerate(_videoSubjects(frame, detector, 2 if multiple else 1)):
            if rank and perFrame and max(perFrame.values())>=0.60:
                break
            emb = extractEmbedding(frame, face, recognizer)
            name, score, second = matchFace(emb, refDb, recognizer, threshold)
            # 只统计主脸，每个采样点一票，避免旁人或多张参考照重复计数。
            if rank == 0 and alternatives is not None and second:
                counts = alternatives.setdefault(name, {})
                counts[second] = counts.get(second, 0) + 1
            bestScore = max(bestScore, score)
            if name:
                perFrame[name] = max(perFrame.get(name, 0.0), score)
        for name, score in perFrame.items():
            votes.setdefault(name, []).append(score)
    return votes, bestScore


def reliableFace(scores):
    return max(scores, default=0) >= 0.56 or sum(s >= 0.46 for s in scores) >= 2


def scoreOriented(frames, refDb, detector, recognizer, threshold, *, multiple=False, alternatives=None):
    """正向未命中时复用同一批帧。角度只用于识别，不改视频。"""
    votes, score = scoreFrames(
        frames, refDb, detector, recognizer, threshold, multiple=multiple, alternatives=alternatives
    )
    if len(frames) < 3 or any(reliableFace(v) for v in votes.values()):
        return votes, score, 0
    from orient_videos import ROTATE_CODES, frameOrientation
    rotation = frameOrientation([frames[0], frames[len(frames)//2], frames[-1]]).rotation or 0
    if rotation:
        if alternatives is not None:
            alternatives.clear()
        upright = [cv2.rotate(frame, ROTATE_CODES[rotation]) for frame in frames]
        votes, score = scoreFrames(
            upright, refDb, detector, recognizer, threshold, multiple=multiple, alternatives=alternatives
        )
    return votes, score, rotation


def classifyVideo(
    videoPath: Path,
    refDb: dict[str, list[np.ndarray]],
    detector: cv2.FaceDetectorYN,
    recognizer: cv2.FaceRecognizerSF,
    threshold: float,
    samples: int = 3,
    min_matches: int = 1,
    sampler=None,
) -> tuple[str | None, float, str]:
    """就近取样只接受明确多数，其他情况用原时间点重新独立投票。"""
    if sampler and videoPath.suffix.lower() in {".mp4", ".mov"}:
        try:
            frames = sampler(videoPath, samples)
        except Exception as error:
            print(f"  ⚠ {videoPath.name} 改用常规解码 ({error})")
            frames = []
        if len(frames) == samples:
            votes, _ = scoreFrames(frames, refDb, detector, recognizer, threshold)
            for name, scores in votes.items():
                others = sum(len(v) for k, v in votes.items() if k != name)
                if (len(scores) > samples // 2 and others <= 1
                        and sum(s >= threshold + 0.10 for s in scores) >= min_matches):
                    return name, max(scores), "native"
        del frames

    votes, bestScore, _ = scoreOriented(
        extractFrames(videoPath, count=samples), refDb, detector, recognizer, threshold
    )
    if not votes:
        return None, bestScore, "exact"
    winner = max(votes, key=lambda name: (len(votes[name]), max(votes[name])))
    if len(votes[winner]) < min_matches:
        return None, bestScore, "exact"
    return winner, max(votes[winner]), "exact"


def fileVideo(video: Path, dest: Path, copy: bool) -> None:
    dest.parent.mkdir(parents=True, exist_ok=True)
    if dest.parent.is_symlink() or os.path.lexists(dest):
        raise FileExistsError(f"拒绝覆盖或写入链接: {dest}")
    if not copy:
        move_video(video, dest)
    elif sys.platform == "darwin":
        # 同卷 APFS 优先写时复制，保留时间戳，副本可独立剪辑。
        subprocess.run(["/bin/cp", "-cnp", str(video.resolve()), str(dest.absolute())], check=True)
    else:
        shutil.copy2(video, dest)


def competitionPhotos(directory, refDir):
    """单独分类也按比赛筛库。没有比赛上下文的相机卡目录仍支持通用分类。"""
    import re

    event = next((p for p in (directory, *directory.parents) if re.fullmatch(r"\d{6} .+", p.name)), None)
    if event is None:
        return None
    from archive_results import calendar, find_comp, reference_names, results

    comp = find_comp(event.name, calendar())
    if not comp:
        raise ValueError("无法确认比赛，请核对目录的比赛全名后再分类")
    names = reference_names(refDir, {r["player"] for r in results(comp)})
    if not names:
        raise ValueError("没有可核对的本场选手照片，原片保持不动")
    return names


def main():
    parser = argparse.ArgumentParser(
        description="视频按人脸分类工具 (OpenCV)",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
示例:
  python classify.py "Z:\\魔方比赛\\260307"
  python classify.py "Z:\\魔方比赛\\260307" --copy
  python classify.py "Z:\\魔方比赛\\260307" --threshold 0.35 --dry-run
        """,
    )
    parser.add_argument("video_dir", help="包含视频文件的源目录")
    parser.add_argument(
        "--ref-dir",
        default=str(REFERENCES_DIR),
        help=f"参考照片目录 (默认: {REFERENCES_DIR})",
    )
    parser.add_argument(
        "--output-dir",
        default=None,
        # NOTE: 默认输出到视频源目录，分类后的子文件夹建在视频旁边
        help="输出目录 (默认: 与视频源目录相同)",
    )
    parser.add_argument(
        "--threshold",
        type=float,
        default=0.35,
        # NOTE: SFace 余弦相似度范围 0~1，同一人通常 >0.4，不同人 <0.3
        help="匹配阈值 (默认: 0.35, 越高越严格, 建议范围 0.25~0.50)",
    )
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--move", action="store_true", help="在同一磁盘内直接移动原片，不创建副本")
    mode.add_argument(
        "--copy",
        action="store_true",
        help="复制视频而非移动 (默认: 移动)",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="仅预览分类结果，不实际移动/复制文件",
    )

    parser.add_argument("--workers", type=int, help="并发视频上限")
    parser.add_argument("--exact", action="store_true", help="只在原定时间点抽帧")
    parser.add_argument("--no-cache", action="store_true", help="跳过本地结果缓存的读写")
    parser.add_argument("--review", choices=("list", "apply", "trash-copy", "trash-both", "trash-original"),
                        help="列出、归档或将一段待复核视频移到废纸篓")
    parser.add_argument("--samples", type=int, default=3, help="每段抽帧数")
    parser.add_argument("--min-matches", type=int, default=1, help="同一选手至少匹配几帧")
    args = parser.parse_args()
    if args.review:
        from review import review
        try:
            if args.review != "list" and args.dry_run:
                parser.error("复核写入不能同时指定 --dry-run")
            selections = json.load(sys.stdin) if args.review != "list" else None
            if args.review != "list" and not isinstance(selections, dict):
                parser.error("需要复核清单")
            trash = args.review if args.review.startswith("trash-") else None
            def report(percent):
                print(f"compare {percent}", flush=True)
            result = review(DATA_DIR, Path(args.video_dir), VIDEO_EXTENSIONS, fileStamp, selections, trash=trash,
                            onCompare=report if os.environ.get("VIDEO_REVIEW_PROGRESS") == "1" else None)
            print(json.dumps(result, ensure_ascii=False))
        except (OSError, ValueError) as exc:
            sys.exit(str(exc))
        return
    if not 1 <= args.min_matches <= args.samples <= 30 or not 0 < args.threshold <= 1:
        parser.error("要求 1 <= min-matches <= samples <= 30 且 0 < threshold <= 1")
    if args.workers is not None and args.workers < 1:
        parser.error("workers 必须为正整数")
    cv2.setNumThreads(1)

    videoDir = Path(args.video_dir)
    refDir = Path(args.ref_dir)
    outputDir = Path(args.output_dir) if args.output_dir else videoDir

    if not videoDir.is_dir():
        print(f"❌ 视频目录不存在: {videoDir}")
        sys.exit(1)
    if not refDir.is_dir():
        print(f"❌ 参考照片目录不存在: {refDir}")
        print(f"   请创建 {refDir} 并放入选手照片")
        print(f"   结构: person/<人名>/<照片.jpg>")
        sys.exit(1)

    # 收集所有视频文件
    videos = sorted(
        f
        for f in videoDir.iterdir()
        if f.is_file() and not f.is_symlink() and f.suffix.lower() in VIDEO_EXTENSIONS
    )

    if not videos:
        print(f"❌ 目录中没有视频文件: {videoDir}")
        sys.exit(1)

    if args.move and not args.dry_run:
        if not args.output_dir or os.path.lexists(outputDir):
            parser.error("移动分类需要新的输出目录，请检查目标路径")
        if outputDir.parent.stat().st_dev != videoDir.stat().st_dev:
            parser.error("请在同一磁盘上直接移动原片")

    print(f"🎬 找到 {len(videos)} 个视频文件")
    print(f"📁 参考照片目录: {refDir}")
    print(f"📁 输出目录: {outputDir}")
    print(f"🔧 阈值: {args.threshold}")
    print(f"📋 模式: {'仅预览' if args.dry_run else '复制' if args.copy else '移动'}")
    print()

    # Dev 窗口可随时切换或重新打开，原子替换让读取端始终看到完整快照。
    stats = {"success": 0, "unknown": 0, "error": 0}
    results = []
    groups = {}
    startTime = time.time()
    progress = os.environ.get("VIDEO_SORT_PROGRESS")
    status = Path(progress) if progress else None
    stop = status.with_suffix(".json.stop") if status else None
    pid = os.getpid()

    def publish(state):
        if status is None:
            return
        snapshot = dict(source=str(videoDir.resolve()), output=str(outputDir.absolute()),
                        state=state, pid=pid, total=len(videos), started=startTime,
                        mode="preview" if args.dry_run else "copy" if args.copy else "move",
                        matched=stats["success"], unknown=stats["unknown"],
                        failed=stats["error"], groups=groups)
        temp = status.with_suffix(f".{pid}.part")
        temp.write_text(json.dumps(snapshot, ensure_ascii=False), encoding="utf-8")
        temp.replace(status)

    def cancelled():
        return stop is not None and stop.is_file() and stop.read_text().strip() == str(pid)

    try:
        names = competitionPhotos(videoDir.resolve(), refDir)
    except (ValueError, OSError) as error:
        sys.exit(str(error))
    if names is not None:
        print(f"本场照片库匹配 {len(names)} 个目录")
    publish("running")
    print("🧠 初始化模型...")
    ensureModels()
    # 直接执行旧版移动命令时仍逐段按原时间点识别。
    optimized = args.dry_run or args.copy or args.move
    native = (optimized and not args.exact and sys.platform == "darwin"
              and args.samples == 5 and args.min_matches == 2)
    cache = None
    hits = {}
    stamps = {video: fileStamp(video) for video in videos}
    if optimized and not args.no_cache:
        try:
            cache = ResultCache(
                DATA_DIR / "results", videoDir, refDir, [YUNET_PATH, SFACE_PATH],
                (args.samples, args.min_matches, args.threshold, native), names=names,
            )
            for video in videos:
                result = cache.lookup(video, stamps[video])
                if result is not None and (names is None or result[0] is None or result[0] in names.values()):
                    hits[video] = result
        except OSError as error:
            print(f"  ⚠ 无法读取缓存，重新识别 ({error})")
            cache = None
            hits.clear()

    sampler = None
    refDb = {}
    if len(hits) < len(videos):
        if native:
            try:
                from mac_samples import sampleFrames
                sampler = sampleFrames
            except ImportError as error:
                print(f"  ⚠ 改用常规解码 ({error})")
        refDb = buildReferenceDb(refDir, createDetector(), createRecognizer(), names=names)
    print(f"  复用已有结果 {len(hits)}/{len(videos)}")
    print(f"\n🚀 开始分类 {len(videos)} 个视频...\n")

    from concurrent.futures import ThreadPoolExecutor, as_completed

    def _classifyOne(video):
        if cancelled():
            return None
        try:
            if video in hits:
                return video, *hits[video], "cached", None
            # 每个 worker 用自己的 detector/recognizer (OpenCV DNN 非线程安全)
            threadDetector, threadRecognizer = _getThreadModels()
            name, score, method = classifyVideo(
                video, refDb, threadDetector, threadRecognizer, args.threshold,
                args.samples, args.min_matches, sampler,
            )
            return video, name, score, method, None
        except Exception as e:
            return video, None, 0.0, None, e

    methods = {"cached": 0, "native": 0, "exact": 0}

    if args.move and not args.dry_run:
        outputDir.mkdir()

    def _handleResult(video, name, score, method, error):
        if error is None:
            try:
                if name is not None and not safeFolder(name):
                    raise OSError("无效的选手目录名")
                if video.is_symlink() or fileStamp(video) != stamps[video]:
                    raise OSError("分类期间原片已变更，请重新运行")
                if not args.dry_run:
                    fileVideo(video, outputDir / (name or "unknown") / video.name, args.copy)
            except (OSError, subprocess.CalledProcessError) as exc:
                error = exc
        if error is not None:
            results.append((video.name, f"❌ 错误: {error}", 0.0))
            stats["error"] += 1
            return
        if cache and method != "cached":
            cache.record(video, stamps[video], name, score)
        methods[method] += 1
        results.append((video.name, name or "❓ unknown", score))
        stats["success" if name else "unknown"] += 1
        if name:
            groups[name] = groups.get(name, 0) + 1

    # Calculate workers based on available memory
    # 预留解码器、独立模型和 4K 抽样帧空间。
    try:
        import psutil
        availMB = psutil.virtual_memory().available // (1024 * 1024)
        reserveMB = 2048
        perWorkerMB = 768 + args.samples * 32
        memWorkers = max(1, (availMB - reserveMB) // perWorkerMB)
    except ImportError:
        memWorkers = 4
    workers = min(memWorkers, os.cpu_count() or 4, len(videos), args.workers or len(videos))
    with ThreadPoolExecutor(max_workers=workers) as pool:
        futures = {pool.submit(_classifyOne, v): v for v in videos}
        for future in tqdm(as_completed(futures), total=len(videos), desc="分类进度", unit="个"):
            result = future.result()
            if result is None or cancelled():
                for pending in futures:
                    pending.cancel()
                break
            _handleResult(*result)
            publish("running")

    if cache:
        try:
            cache.save()
        except OSError as error:
            print(f"  ⚠ 无法保存分类缓存 ({error})")
    publish("done" if len(results) == len(videos) else "stopped")
    if cancelled():
        stop.unlink(missing_ok=True)

    elapsed = time.time() - startTime

    # 打印分类报告
    print("\n" + "=" * 70)
    print("📊 分类报告")
    print("=" * 70)

    # 按人名分组显示
    grouped = {}
    for videoName, personName, score in results:
        grouped.setdefault(personName, []).append((videoName, score))

    for personName in sorted(grouped.keys()):
        items = grouped[personName]
        print(f"\n👤 {personName} ({len(items)} 个视频):")
        for videoName, score in sorted(items):
            detail = "人工确认" if score is None else f"相似度: {score:.3f}"
            print(f"   {videoName}  ({detail})")

    print(f"\n{'=' * 70}")
    print(f"✅ 成功匹配: {stats['success']}")
    print(f"❓ 未识别:   {stats['unknown']}")
    print(f"❌ 出错:     {stats['error']}")
    print(f"复用结果 {methods['cached']}，系统快速识别 {methods['native']}，原时间点识别 {methods['exact']}")
    print(f"⏱  总耗时:   {elapsed:.1f} 秒")
    print(f"{'=' * 70}")

    if stats["error"]:
        sys.exit(1)


if __name__ == "__main__":
    main()
