"""Read-only, resumable competition video evidence. No originals leave the disk."""

import contextlib
import hashlib
import json
import re
import sqlite3
import subprocess
import sys
import threading
from concurrent.futures import ThreadPoolExecutor

import cv2
import psutil

import classify
from timer_review import display_evidence

ROOT = classify.DATA_DIR / "archive"
DATA = ROOT / "data"
GIB = 1024**3


def stamp(path):
    s = path.stat(follow_symlinks=False)
    return f"{s.st_dev}-{s.st_ino}-{s.st_size}-{s.st_mtime_ns}"


def memory():
    if sys.platform != "darwin":
        return {}
    boot, pressure = subprocess.check_output(
        ["sysctl", "-n", "kern.boottime", "kern.memorystatus_vm_pressure_level"], text=True
    ).splitlines()
    vm = subprocess.check_output(["vm_stat"], text=True)
    return {
        "boot": int(re.search(r"sec = (\d+)", boot)[1]),
        "pressure": int(pressure),
        "swap": int(re.search(r"Swapouts:\s+(\d+)", vm)[1]),
        "available": psutil.virtual_memory().available,
        "rss": psutil.Process().memory_info().rss,
    }


def check_memory(baseline):
    state = memory()
    if state and (
        state["boot"] != baseline["boot"]
        or state["swap"] != baseline["swap"]
        or state["pressure"] != 1
        or state["available"] < 2 * GIB
        or state["rss"] > baseline.get("rss_limit", 3 * GIB)
    ):
        raise RuntimeError(f"内存保护停止，保留已完成的识别记录 {state}")
    return state


def scan_workers(baseline, count):
    # 4K 解码、抽帧和检测器按每路 2 GiB 预算，进程另留 1 GiB，系统至少留 2 GiB。
    if not baseline or count < 1:
        return 1
    check_memory(baseline)
    slots = (baseline["available"] // GIB - 3) // 2
    if slots < 1:
        raise RuntimeError("内存余量不足，暂缓视频识别")
    workers = min(count, 4, slots, max(1, (psutil.cpu_count(logical=False) or 1) // 4))
    baseline["rss_limit"] = (1 + 2 * workers) * GIB
    return workers


def scan_files(files, analyze, baseline, workers, stopped, *, names=None):
    """按输入顺序交付，限制在途任务。模型实例和 SQLite 连接属于各自线程。"""
    cv2.setNumThreads(2)  # 全局配置只在启动线程池前修改。
    if sys.platform == "darwin":
        import mac_samples  # noqa: F401  主线程预加载 PyObjC
    state = threading.local()
    references = {}
    lock = threading.Lock()

    def run(path):
        if stopped():
            return None
        if not hasattr(state, "scanner"):
            state.scanner = Scanner(baseline, references, lock, names=names)
        return analyze(path, state.scanner)

    with ThreadPoolExecutor(max_workers=workers) as pool:
        for i in range(0, len(files), workers * 2):
            if stopped():
                break
            check_memory(baseline)
            for result in pool.map(run, files[i:i + workers * 2]):
                if result is not None:
                    yield result


class Scanner:
    def __init__(self, baseline=None, references=None, lock=None, *, names=None):
        ROOT.mkdir(exist_ok=True, parents=True)
        self.db = sqlite3.connect(ROOT / "evidence.sqlite")
        self.db.execute("CREATE TABLE IF NOT EXISTS evidence (key TEXT PRIMARY KEY, value TEXT NOT NULL)")
        self.refs = None
        self.baseline = memory() if baseline is None else baseline
        self.references = references if references is not None else {}
        self.lock = lock or threading.Lock()
        if self.baseline and (self.baseline["available"] < 5 * GIB or self.baseline["pressure"] != 1):
            raise RuntimeError("内存余量不足，暂缓视频识别")
        refs = classify.REFERENCES_DIR
        self.names = names
        folders = refs.glob("*") if names is None else (refs / name for name in names)
        files = sorted((str(p.relative_to(refs)), stamp(p)) for d in folders for p in d.glob("*") if p.is_file())
        models = [stamp(p) for p in (classify.YUNET_PATH, classify.SFACE_PATH) if p.is_file()]
        roster = sorted(names.items()) if names is not None else None
        self.version = "9-" + hashlib.sha256(str((roster, files, models, cv2.__version__)).encode()).hexdigest()
        if references is None:
            cv2.setNumThreads(2)

    def faces(self, path):
        if self.refs is None:
            self.refs = {}
            if (
                self.names != {}
                and classify.REFERENCES_DIR.is_dir()
                and classify.YUNET_PATH.exists()
                and classify.SFACE_PATH.exists()
            ):
                self.det = classify.createDetector()
                self.rec = classify.createRecognizer()
                with self.lock:
                    if self.version not in self.references:
                        with contextlib.suppress(SystemExit):
                            self.refs = classify.buildReferenceDb(
                                classify.REFERENCES_DIR, self.det, self.rec, log=lambda *_: None, names=self.names
                            )
                        self.references[self.version] = self.refs
                    self.refs = self.references[self.version]
        if not self.refs:
            return {}, 0, {}
        frames = []
        if sys.platform == "darwin" and path.suffix.lower() in (".mp4", ".mov"):
            from mac_samples import sampleFrames

            with contextlib.suppress(Exception):
                frames = sampleFrames(path, 5)
        if not frames:
            frames = classify.extractFrames(path, 5)
        alternatives = {}
        votes, _, rotation = classify.scoreOriented(
            frames, self.refs, self.det, self.rec, 0.38, multiple=True, alternatives=alternatives
        )
        return {k: [round(s, 3) for s in v] for k, v in votes.items()}, rotation, alternatives

    def cached(self, path, kind, read):
        original = stamp(path)
        key = kind + ":" + original
        hit = self.db.execute("SELECT value FROM evidence WHERE key=?", (key,)).fetchone()
        if hit:
            return json.loads(hit[0])
        check_memory(self.baseline)
        result = read(path)
        if stamp(path) != original:
            raise ValueError("素材仍在变化")
        check_memory(self.baseline)
        self.db.execute(
            "INSERT OR REPLACE INTO evidence VALUES (?,?)", (key, json.dumps(result, ensure_ascii=False))
        )
        self.db.commit()
        return result

    def metadata(self, path):
        # 相机文件名参与解析，移入新目录但保留原名时仍可复用。
        return self.cached(path, "meta1:" + path.name, metadata)

    def phone_reads(self, path, rotation):
        """长尾手机片段补查停表画面。原始读数交给同一套赛程和把次核验。"""
        from mac_samples import sampleFrames
        from ocr_timer import _recognizeFrame
        from orient_videos import ROTATE_CODES

        def sample(p):
            frames = sampleFrames(p, 15, timer=True)
            return [
                _recognizeFrame(cv2.rotate(f, ROTATE_CODES[rotation]) if rotation else f, strictSpacing=True)
                for f in frames
            ]

        return self.cached(path, f"phone4-{rotation}", sample)

    def scan(self, path, *, need_face=True):
        faces, rotation, alternatives = self.cached(path, self.version, self.faces) if need_face else ({}, 0, {})

        suffix = f"-{rotation}" if rotation else ""

        def timer(p):
            value, _, reads, duration = display_evidence(p, rotation)
            if not reads:
                raise ValueError("无法解码视频")
            return {"reads": reads, "display": value, "duration": round(duration, 3)}

        result = self.cached(path, "timer9" + suffix, timer)
        result.update(faces=faces, rotation=rotation, alternatives=alternatives)
        return result


def metadata(path):
    """Prefer offset-aware phone tags. Canon filenames record the local wall clock."""
    from datetime import datetime
    from zoneinfo import ZoneInfo

    info = {}
    try:
        raw = subprocess.check_output(
            [
                "ffprobe",
                "-v",
                "error",
                "-show_entries",
                "format=duration:format_tags=creation_time,com.apple.quicktime.creationdate,com.apple.quicktime.model",
                "-of",
                "json",
                str(path),
            ],
            timeout=20,
            stderr=subprocess.DEVNULL,
        )
        info = json.loads(raw)["format"]
    except (OSError, subprocess.SubprocessError, ValueError, KeyError):
        pass
    tags = info.get("tags", {})
    canon = re.search(r"[A-Z]\d{3,5}[A-Z](\d{6}_\d{6})", path.name)
    tz = ZoneInfo("Asia/Shanghai")
    candidates = []
    if canon:
        candidates.append(("相机文件名", datetime.strptime(canon[1], "%y%m%d_%H%M%S").replace(tzinfo=tz)))
    for kind, key in [("手机时区", "com.apple.quicktime.creationdate"), ("容器时间", "creation_time")]:
        try:
            v = datetime.fromisoformat(tags[key].replace("Z", "+00:00"))
            if v.tzinfo and v.year >= 2000:
                candidates.append((kind, v.astimezone(tz)))
        except (KeyError, ValueError):
            pass
    if not candidates:
        return {"duration": float(info.get("duration", 0)), "date": "", "kind": "缺拍摄时间"}
    kind, when = candidates[0]
    return {
        "duration": float(info.get("duration", 0)),
        "date": when.isoformat(),
        "kind": kind,
        "raw": tags.get("com.apple.quicktime.creationdate", ""),
        "model": tags.get("com.apple.quicktime.model", ""),
        "alternative": candidates[-1][1].isoformat(),
    }
