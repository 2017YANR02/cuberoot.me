"""Read-only, resumable competition video evidence. No originals leave the disk."""

import contextlib
import hashlib
import io
import json
import re
import sqlite3
import subprocess
import sys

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
        or state["rss"] > 3 * GIB
    ):
        raise RuntimeError(f"内存保护停止，保留已完成的识别记录 {state}")
    return state


class Scanner:
    def __init__(self):
        ROOT.mkdir(exist_ok=True, parents=True)
        self.db = sqlite3.connect(ROOT / "evidence.sqlite")
        self.db.execute("CREATE TABLE IF NOT EXISTS evidence (key TEXT PRIMARY KEY, value TEXT NOT NULL)")
        self.refs = None
        self.baseline = memory()
        if self.baseline and (self.baseline["available"] < 5 * GIB or self.baseline["pressure"] != 1):
            raise RuntimeError("内存余量不足，暂缓视频识别")
        refs = classify.REFERENCES_DIR
        files = sorted((str(p.relative_to(refs)), stamp(p)) for p in refs.glob("*/*") if p.is_file())
        models = [stamp(p) for p in (classify.YUNET_PATH, classify.SFACE_PATH) if p.is_file()]
        self.version = "5-" + hashlib.sha256(str((files, models, cv2.__version__)).encode()).hexdigest()
        cv2.setNumThreads(2)

    def faces(self, path):
        if self.refs is None:
            self.refs = {}
            if (
                classify.REFERENCES_DIR.is_dir()
                and classify.YUNET_PATH.exists()
                and classify.SFACE_PATH.exists()
            ):
                self.det = classify.createDetector()
                self.rec = classify.createRecognizer()
                with contextlib.redirect_stdout(io.StringIO()), contextlib.suppress(SystemExit):
                    self.refs = classify.buildReferenceDb(classify.REFERENCES_DIR, self.det, self.rec)
        if not self.refs:
            return {}, 0
        frames = []
        if sys.platform == "darwin" and path.suffix.lower() in (".mp4", ".mov"):
            from mac_samples import sampleFrames

            with contextlib.suppress(Exception):
                frames = sampleFrames(path, 5)
        if not frames:
            frames = classify.extractFrames(path, 5)
        votes, _, rotation = classify.scoreOriented(
            frames, self.refs, self.det, self.rec, 0.38, multiple=True
        )
        return {k: [round(s, 3) for s in v] for k, v in votes.items()}, rotation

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

        return self.cached(path, f"phone2-{rotation}", sample)

    def scan(self, path, *, need_face=True):
        faces, rotation = self.cached(path, self.version, self.faces) if need_face else ({}, 0)

        def timer(p):
            value, _, reads, duration = display_evidence(p, rotation)
            if not reads:
                raise ValueError("无法解码视频")
            return {"reads": reads, "display": value, "duration": round(duration, 3)}

        result = self.cached(path, "timer4" + (f"-{rotation}" if rotation else ""), timer)
        result.update(faces=faces, rotation=rotation)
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
