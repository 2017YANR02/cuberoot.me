"""复核最新任务。移动模式只操作分类目录中的原片，兼容旧版双份素材。"""

import csv
import hashlib
import io
import json
import os
import re
import sys
import unicodedata
from contextlib import ExitStack
from pathlib import Path
from tempfile import NamedTemporaryFile


def reviewDir(data: Path, source: Path) -> Path:
    key = hashlib.sha256(str(source.resolve()).encode()).hexdigest()
    return data / "reviews" / key


def readMap(path: Path) -> dict:
    if not path.exists():
        return {}
    value = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(value, dict):
        raise ValueError(f"无法读取复核数据 {path.name}")
    return value


def safeFolder(name) -> bool:
    return (isinstance(name, str) and bool(name.strip()) and name == name.strip()
            and not name.startswith(".") and name.casefold() != "unknown"
            and not any(c in '/\\:*?"<>|' or ord(c) < 32 for c in name)
            and len(name.encode("utf-8")) <= 255)


def displayName(name: str) -> str:
    if len(name) > 1 and name[0].isascii() and name[0].isalpha() and not name[1].isascii():
        return name[1:]
    return name


def _folder(name: str, choices: list[str]) -> str:
    if not safeFolder(name):
        raise ValueError(f"请检查人名「{name}」")
    if name in choices:
        return name
    if any(c in name for c in "，。！？；、"):
        raise ValueError("复核备注不能作为选手姓名，请将它留在待处理列表")

    def key(value):
        return "".join(c for c in unicodedata.normalize("NFD", value.casefold())
                       if not unicodedata.combining(c))

    query = key(name)
    matches = [d for d in choices if query in (key(d), key(displayName(d)))]
    if not matches and len(query) > 1:
        matches = [d for d in choices if query in key(displayName(d)).split()]
    if len(matches) > 1:
        raise ValueError(f"「{name}」有多个同名目录，请从列表中选择完整目录名")
    return matches[0] if matches else name


def _write(path: Path, content: bytes):
    with NamedTemporaryFile(dir=path.parent, delete=False) as f:
        temp = Path(f.name)
    try:
        temp.write_bytes(content)
        temp.replace(path)
    finally:
        temp.unlink(missing_ok=True)


def _json(value) -> bytes:
    return json.dumps(value, ensure_ascii=False).encode()


def _clipID(name, sourceStamp, copyStamp):
    return hashlib.sha256(_json([name, sourceStamp, copyStamp])).hexdigest()


def _manifest(original: bytes, assignments: dict, trashed: str | None = None, both=False, moving=False) -> bytes:
    rows = list(csv.reader(io.StringIO(original.decode("utf-8-sig"), newline="")))
    if (not rows or len(rows[0]) != 4 or rows[0][:3] != ["原文件名", "匹配目录", "最高相似度"]
            or rows[0][3] not in ("分类副本相对路径", "视频相对路径")):
        raise ValueError("分类清单格式已变化，请先检查清单")
    if moving:
        rows[0][3] = "视频相对路径"
    for row in rows[1:]:
        if row and row[0] == trashed:
            scope = "原片" if moving else "原片和副本" if both else "仅副本"
            row[1:] = [f"已移到废纸篓（{scope}）", "", ""]
        elif row and row[0] in assignments:
            name = assignments[row[0]]["name"]
            row[1:] = [name, "", f"{name}/{row[0]}"]
    output = io.StringIO(newline="")
    csv.writer(output).writerows(rows)
    return output.getvalue().encode("utf-8-sig")


def _move(src: Path, dest: Path):
    # macOS 同卷排他重命名。即使检查后出现同名文件也不会覆盖。
    if sys.platform == "darwin":
        import ctypes
        rename = ctypes.CDLL(None, use_errno=True).renamex_np
        if rename(os.fsencode(src), os.fsencode(dest), 0x4):  # RENAME_EXCL
            raise OSError(ctypes.get_errno(), os.strerror(ctypes.get_errno()), str(dest))
    elif os.name == "nt":
        src.rename(dest)
    else:
        os.link(src, dest)
        try:
            src.unlink()
        except OSError:
            dest.unlink()
            raise


def companions(src: Path, dest: Path):
    """Only couple files identifiable by the source video, never a directory-wide guess."""
    pairs = []
    for suffix in (".splits.txt", "-proj.llc", ".srt", ".vtt", ".ass"):
        full = suffix == ".splits.txt"
        p = src.with_name((src.name if full else src.stem) + suffix)
        if not os.path.lexists(p):
            continue
        d = dest.with_name((dest.name if full else dest.stem) + suffix)
        if p.is_symlink() or not p.is_file():
            raise ValueError(f"请检查配套文件 {p}")
        original = updated = None
        if suffix == "-proj.llc":
            original = p.read_bytes()
            text = original.decode("utf-8-sig")
            # LosslessCut writes JSON5. Preserve all other text, including the frame tags.
            field = re.search(r"""(?m)(?:^|[{,])\s*["']?mediaFileName["']?\s*:\s*(["'])(.*?)\1\s*[,}]""", text)
            if not field:
                raise ValueError(f"无法确认工程引用 {p}")
            name = field[2]
            if "\\" in name:
                if field[1] == "'":
                    name = name.replace(r"\'", "'").replace('"', r'\"')
                name = json.loads('"' + name + '"')
            if name != src.name:
                if Path(name).name == name and (p.parent / name).is_file():
                    continue  # MOV and MP4 can share the same stem.
                raise ValueError(f"工程引用与视频不符 {p}")
            if name != dest.name:
                a, b = field.span(2)
                value = json.dumps(dest.name, ensure_ascii=False)[1:-1].replace("'", r"\u0027")
                updated = (text[:a] + value + text[b:]).encode("utf-8-sig" if original.startswith(b"\xef\xbb\xbf") else "utf-8")
        elif not full and any(v != src and v.stem == src.stem and v.suffix.lower() in
                              {".mp4", ".mov", ".mkv", ".m4v", ".avi", ".mxf"} for v in src.parent.iterdir()):
            continue
        if p != d and os.path.lexists(d):
            raise FileExistsError(f"目标已存在配套文件 {d}")
        pairs.append((p, d, original, updated))
    return pairs


def move_video(src: Path, dest: Path, *, pairs=None, move=_move):
    """Move the video and its companions together. Return an undo for the enclosing batch."""
    if pairs is None:
        pairs = companions(src, dest)
    with ExitStack() as undo:
        move(src, dest)
        undo.callback(move, dest, src)
        for p, d, original, updated in pairs:
            if p != d:
                move(p, d)
                undo.callback(move, d, p)
            if updated is not None:
                if d.is_symlink() or d.read_bytes() != original:
                    raise ValueError(f"工程已变动 {d}")
                _write(d, updated)
                undo.callback(_write, d, original)
        return undo.pop_all().close


def _trashItem(path: Path) -> Path:
    # 需要系统返回实际落点，以便另一份或清单写入失败时原路还原。
    if sys.platform != "darwin":
        raise OSError("请使用 Mac 版 CubeRoot Dev 移到废纸篓")
    from Foundation import NSFileManager, NSURL
    url = NSURL.fileURLWithPath_(str(path.absolute()))
    ok, target, error = NSFileManager.defaultManager().trashItemAtURL_resultingItemURL_error_(url, None, None)
    if not ok or target is None:
        reason = error.localizedDescription() if error else path.name
        raise OSError(f"无法移到废纸篓，{reason}")
    return Path(target.path())


def _contentID(path: Path):
    # APFS 的内容流标识只在同一卷内比较。文件名、时间戳或部分共享数据块都不足以证明内容相同。
    if sys.platform != "darwin":
        return None
    try:
        from Foundation import NSURL, NSURLFileContentIdentifierKey
        url = NSURL.fileURLWithPath_(str(path.absolute()))
        ok, value, _ = url.getResourceValue_forKey_error_(None, NSURLFileContentIdentifierKey, None)
        return int(value) if ok and value else None
    except (ImportError, OSError, ValueError, TypeError):
        return None


def _sameContent(source: Path, copy: Path, progress=None) -> bool:
    first, second = source.stat(), copy.stat()
    if first.st_size != second.st_size:
        return False
    if first.st_dev == second.st_dev:
        stream = _contentID(source)
        if stream and stream == _contentID(copy):
            return True

    # 非克隆或文件系统不支持内容标识时仍完整核对，减少机械盘在两份文件之间寻道的次数。
    block = 16 << 20
    last = -1
    with source.open("rb") as a, copy.open("rb") as b:
        while True:
            chunk = a.read(block)
            if chunk != b.read(block):
                return False
            if not chunk:
                return True
            if progress:
                percent = min(100, a.tell() * 100 // max(1, first.st_size))
                if percent > last:
                    progress(percent)
                    last = percent


def review(data: Path, output: Path, extensions: set[str], stamp, selections=None, *, trash=None,
           onCompare=None):
    status = data / "latest.json"
    original = status.read_bytes()
    progress = json.loads(original)
    source = Path(progress["source"])
    mode = progress.get("mode", "copy")
    moving = mode == "move"
    pending = output / "unknown"
    if (str(output) != progress["output"] or progress["state"] not in ("stopped", "done")
            or mode not in ("copy", "move") or not pending.is_dir() or output.is_symlink()
            or pending.is_symlink()
            or (not moving and (not source.is_dir() or output.samefile(source) or pending.samefile(source)))):
        raise ValueError("请检查磁盘连接，并打开最近一次已结束的分类任务")

    store = reviewDir(data, source)
    store.mkdir(mode=0o700, parents=True, exist_ok=True)
    hints = readMap(store / "hints.json")
    choices = sorted({d.name for root in (data / "person", output) if root.is_dir()
                      for d in root.iterdir() if d.is_dir() and not d.is_symlink() and safeFolder(d.name)})
    clips = []
    for f in sorted(pending.iterdir()):
        if f.suffix.lower() not in extensions or f.is_symlink() or not f.is_file():
            continue
        src = f if moving else source / f.name
        if not moving and (src.is_symlink() or not src.is_file() or f.samefile(src) or src.stat().st_size != f.stat().st_size):
            raise ValueError(f"原片和副本无法核对 {f.name}")
        src_stamp = stamp(src)
        token = _clipID(f.name, src_stamp, stamp(f))
        hint = hints.get(f.name)
        if not isinstance(hint, dict) or hint.get("stamp") != src_stamp:
            hint = None
        clips.append(dict(id=token, file=f.name, hint=hint, sourceStamp=src_stamp))
    if selections is None and trash is None:
        return dict(mode=mode, clips=clips, choices=[dict(folder=d, name=displayName(d)) for d in choices],
                    drafts=str(store / "drafts.json"))

    if not isinstance(selections, dict) or not selections:
        raise ValueError("请先填写选手姓名")
    if progress["unknown"] != len(clips):
        raise ValueError("复核期间文件发生变化，请重新打开复核窗口")
    assignments = {}
    updates = {}
    trashed = None
    both = trash == "trash-both"
    if trash is not None:
        allowed = ("trash-original",) if moving else ("trash-copy", "trash-both")
        if trash not in allowed or set(selections) != {"id"}:
            raise ValueError("每次只能移走一段待复核视频")
        clip = next((c for c in clips if c["id"] == selections["id"]), None)
        if not clip:
            raise ValueError("视频已变动，请重新打开复核窗口")
        trashed = clip["file"]
        target = pending / trashed
        src = target if moving else source / trashed
        if both and not _sameContent(src, target, onCompare):
            raise ValueError("原片和分类副本内容不同，已取消删除")
        progress["trashed"] = progress.get("trashed", 0) + 1
    else:
        for clip in clips:
            if clip["id"] not in selections:
                continue
            name = _folder(selections[clip["id"]].strip(), choices)
            folder = output / name
            if folder.is_symlink() or (folder.exists() and (not folder.is_dir() or (source.exists() and folder.samefile(source)))):
                raise ValueError(f"不能写入目录 {name}")
            if os.path.lexists(folder / clip["file"]):
                raise FileExistsError(f"已有同名文件 {name}/{clip['file']}")
            assignments[clip["file"]] = dict(name=name, stamp=clip["sourceStamp"])
            progress["groups"][name] = progress["groups"].get(name, 0) + 1
        if len(assignments) != len(selections):
            raise ValueError("复核期间文件发生变化，请重新打开复核窗口")
        progress["matched"] += len(assignments)
        confirmed = store / "confirmed.json"
        updates[confirmed] = _json({**readMap(confirmed), **assignments})
    progress["unknown"] -= 1 if trashed else len(assignments)
    manifest = output / "分类清单.csv"
    if manifest.is_file() and not manifest.is_symlink():
        updates[manifest] = _manifest(manifest.read_bytes(), assignments, trashed, both, moving)
    updates[status] = _json(progress)
    previous = {p: p.read_bytes() if p.exists() else None for p in updates}
    moved, written, undo_videos = [], [], []
    try:
        if trashed:
            token = _clipID(trashed, stamp(src), stamp(target))
            if token != selections["id"] or src.is_symlink() or target.is_symlink() or status.read_bytes() != original:
                raise ValueError("视频或任务已变动，请重新打开复核窗口")
            moved.append((_trashItem(target), target))
            if both:
                if src.is_symlink() or stamp(src) != clip["sourceStamp"]:
                    raise ValueError("原片已变动，已取消删除")
                moved.append((_trashItem(src), src))
        for filename, decision in assignments.items():
            dest = output / decision["name"] / filename
            dest.parent.mkdir(exist_ok=True)
            if dest.parent.is_symlink():
                raise ValueError("不能写入链接目录")
            undo_videos.append(move_video(pending / filename, dest))
        for path, content in updates.items():
            if status.read_bytes() != original:
                raise ValueError("已有新任务，请重新打开复核窗口")
            _write(path, content)
            written.append(path)
    except Exception as failure:
        errors = []
        for path in reversed(written):
            try:
                if previous[path] is None:
                    path.unlink(missing_ok=True)
                else:
                    _write(path, previous[path])
            except OSError as exc:
                errors.append(str(exc))
        for undo in reversed(undo_videos):
            try:
                undo()
            except OSError as exc:
                errors.append(str(exc))
        for dest, previousPath in reversed(moved):
            try:
                _move(dest, previousPath)
            except OSError as exc:
                errors.append(f"{dest} → {previousPath} ({exc})")
        if errors:
            raise OSError(f"{failure}。以下项目需手动还原：{'，'.join(errors)}") from failure
        raise
    return dict(trashed=1) if trashed else dict(archived=len(assignments))
