"""本机分类结果缓存。只保存归类、分数和文件标识，不保存画面或人脸向量。"""

import hashlib
import json
import math
import platform
from pathlib import Path
from tempfile import NamedTemporaryFile

import cv2
import numpy as np
from review import readMap, reviewDir, safeFolder


PHOTO_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".bmp"}


def fileStamp(path: Path) -> list[int]:
    stat = path.stat()
    return [stat.st_dev, stat.st_ino, stat.st_size, stat.st_mtime_ns, stat.st_ctime_ns]


def _digest(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as file:
        for block in iter(lambda: file.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest()


class ResultCache:
    def __init__(self, directory: Path, source: Path, refs: Path, models: list[Path],
                 settings: tuple, *, names=None):
        # 用照片内容识别同名替换，视频只查元数据，避免为查缓存通读整块硬盘。
        people = sorted(p for p in refs.iterdir() if p.is_dir() and (names is None or p.name in names))
        self.names = {p.name for p in people} if names is None else set(names.values())
        photos = [(p.name, f.name, _digest(f)) for p in people for f in sorted(p.iterdir())
                  if f.is_file() and f.suffix.lower() in PHOTO_EXTENSIONS]
        code = [Path(__file__).with_name(name) for name in ("classify.py", "mac_samples.py", "orient_videos.py")]
        signature = [str(source.resolve()), settings, sorted(names.items()) if names is not None else None, cv2.__version__, np.__version__,
                     platform.system(), platform.release(), photos,
                     [_digest(f) for f in models + code]]
        key = hashlib.sha256(json.dumps(signature).encode()).hexdigest()
        self.path = directory / (key + ".json")
        self.confirmed = readMap(reviewDir(directory.parent, source) / "confirmed.json")
        try:
            entries = json.loads(self.path.read_text(encoding="utf-8"))
        except (ValueError, OSError):
            entries = {}
        self.entries = entries if isinstance(entries, dict) else {}
        self.dirty = False

    def lookup(self, video: Path, stamp: list[int]) -> tuple[str | None, float | None] | None:
        decision = self.confirmed.get(video.name)
        if (isinstance(decision, dict) and decision.get("stamp") == stamp
                and safeFolder(decision.get("name"))):
            return decision["name"], None
        row = self.entries.get(video.name)
        if not isinstance(row, list) or len(row) != 3 or row[0] != stamp:
            return None
        _, name, score = row
        # 缓存不能指定任意输出路径。只接受当前照片库中实际存在的单层目录名。
        if name is not None and (not isinstance(name, str) or name not in self.names):
            return None
        if type(score) not in (float, int) or not 0 <= score <= 1.00001 or not math.isfinite(score):
            return None
        return name, score

    def record(self, video: Path, stamp: list[int], name: str | None, score: float):
        self.entries[video.name] = [stamp, name, score]
        self.dirty = True

    def save(self):
        if not self.dirty:
            return
        self.path.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
        with NamedTemporaryFile(dir=self.path.parent, delete=False) as file:
            temp = Path(file.name)
        try:
            temp.write_text(json.dumps(self.entries, ensure_ascii=False), encoding="utf-8")
            temp.replace(self.path)
            self.dirty = False
        finally:
            temp.unlink(missing_ok=True)
