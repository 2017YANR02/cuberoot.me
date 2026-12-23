"""One confirmed competition at a time. Read-only by default."""

import argparse
import contextlib
import fcntl
import json
import os
import re
import shutil
import signal
import sys
import time
from datetime import datetime
from pathlib import Path

from archive_match import OTHER, ROUND, SCORE, SKIP, calibrate, complete, likely_player, prepare
from archive_report import render
from archive_results import calendar, find_comp, folder, reference_names, results
from classify import REFERENCES_DIR
from archive_scan import ROOT, check_memory, memory, scan_files, scan_workers, stamp
from review import _write, companions, move_video
from timer_review import stable_index, valid

EXT = {".mp4", ".mov", ".m4v", ".mxf", ".avi", ".mkv", ".mts", ".m2ts", ".webm", ".wmv", ".flv"}
stop = False


def request_stop(*_):
    global stop
    stop = True


def save(path, data):
    _write(path, json.dumps(data, ensure_ascii=False, default=str).encode())


def note(path, event):
    with path.open("a", encoding="utf-8") as f:
        f.write(
            json.dumps(
                dict(at=datetime.now().astimezone().isoformat(), **event), ensure_ascii=False, default=str
            )
            + "\n"
        )
        f.flush()
        os.fsync(f.fileno())


def emit(**data):
    print(json.dumps(data, ensure_ascii=False), flush=True)


def transfers():
    busy = set()
    for p in Path.home().glob("Library/Application Support/CubeRoot*/Transfers/*.json"):
        try:
            data = json.loads(p.read_bytes())
            if data.get("status") not in {"complete", "cancelled", "failed"} and data.get(
                "path", ""
            ).startswith("/"):
                busy.add(Path(data["path"]).resolve())
        except (OSError, ValueError):
            continue
    return busy


def frozen():
    p = ROOT / "blocked.json"
    return {Path(x) for x in json.loads(p.read_bytes())} if p.is_file() else set()


def check(path, blocked):
    if any(path == b or path in b.parents or b in path.parents for b in blocked):
        raise ValueError("目录在传输排除清单内，请先核实传输完成并单独解除冻结 " + str(path))
    if ".." in path.parts or any(p.is_symlink() for p in (path, *path.parents)):
        raise ValueError("拒绝链接或回退路径 " + str(path))


def inventory(directory):
    def fail(error):
        raise error

    for base, dirs, files in os.walk(directory, onerror=fail):
        dirs[:] = sorted(
            x
            for x in dirs
            if not x.startswith(".")
            and not SKIP.fullmatch(x)
            and x not in ("待复核", "其他")
            and not (Path(base) / x).is_symlink()
        )
        for name in sorted(files):
            src = Path(base) / name
            if (
                src.suffix.lower() in EXT
                and not name.startswith(".")
                and not src.is_symlink()
                and src.is_file()
            ):
                yield src


def need_scan(src):
    return (
        (not SCORE.match(src.stem) or "待核" in src.stem)
        and not ROUND.match(src.parent.name)
        and not any(OTHER.fullmatch(p) for p in src.parts)
        and not re.search("导出|avg|花絮|练习|烧烤|旅行|旅游|合集|剪辑", src.stem, re.IGNORECASE)
    )


def needs_phone_sample(row):
    return (
        sys.platform == "darwin"
        and not (row.get("player") or row.get("special") or row.get("display"))
        and 8 <= row["duration"] <= 100
        and Path(row["src"]).suffix.lower() in (".mov", ".mp4")
    )


def target(row, directory):
    src = Path(row["src"])
    if row.get("special") == "其他":
        sub = src.relative_to(row["base"]).parent
        if sub.name == "其他":
            sub = sub.parent
        return directory / "其他" / sub / src.name
    if not row.get("player") or not row.get("round"):
        folder_name = row.get("player") or row.get("hint") or row.get("candidate") or "其他"
        if Path(folder_name).name != folder_name or folder_name in (".", "..", "待复核"):
            raise ValueError("选手目录无效")
        dest = directory / folder_name
        display = row.get("display")
        if row.get("origin") == "大显" and valid(display) and not src.stem.startswith(display + " 待核 "):
            original = re.sub(r"^\d+(?:_\d+)?\.\d{2,3} 待核 ", "", src.name)
            return dest / f"{display} 待核 {original}"
        return dest / src.name
    dest = directory / row["player"] / row["round"]
    if row.get("existing") or row.get("preserve"):
        return dest / row.get("subfolder", "") / src.name
    suffix = (" " + row["remark"]) if row.get("remark") else ""
    return dest / (f"{row['number']} {row['time']}" + suffix + src.suffix)


def plan(rows, directory, blocked, results=()):
    check(directory, blocked)
    reserved = set()
    roster = {r["player"] for r in results}
    for r in rows:
        src = Path(r["src"])
        if r.get("status") in ("跳过", "失败"):
            continue
        if not r.get("special") and not r.get("player"):
            r["player"], source = likely_player(r, results)
            r["reason"] = source + "，" + r.get("reason", "")
        # 旧清单、人工调整后的路径和缓存也须遵守同一份名单。
        if results and not r.get("special") and r.get("player") not in roster:
            r.update(player="", hint="", candidate="", round="", number=None,
                     reason="没有本场在册选手证据，保留在其他")
        dst = target(r, directory)
        check(src, blocked)
        check(dst, blocked)
        if directory not in dst.parents:
            raise ValueError("目标超出比赛目录")
        if dst == src:
            r.update(status="已归档", dst=str(src))
            continue
        final = "其他" if r.get("special") or not r.get("player") else "已移动"
        if os.path.lexists(dst) or str(dst).casefold() in reserved:
            # Duplicated clips, camera angles and edits must survive, with no overwrite.
            if final == "已移动":
                base = dst
                i = 2
                while os.path.lexists(dst) or str(dst).casefold() in reserved:
                    dst = base.with_name(f"{base.stem} ({i}){base.suffix}")
                    i += 1
            else:
                dst = dst.parent / ("同名保留 " + r["stamp"].split("-")[1]) / dst.name
            r["reason"] += "，同名分开保留"
        reserved.add(str(dst).casefold())
        r.update(dst=str(dst), status="计划移动", final=final)


def move_one(r, journal, blocked, cross=False):
    src, dst = Path(r["src"]), Path(r["dst"])
    check(src, blocked)
    check(dst, blocked)
    if not src.is_file() or stamp(src) != r["stamp"] or os.path.lexists(dst):
        raise ValueError(f"源文件已变动或目标重名 {src}")
    if sys.platform not in ("darwin", "win32"):
        raise ValueError("此平台缺少已验证的排他移动方式")
    if r["bytes"] <= 0 or time.time() - src.stat().st_mtime < 90:
        raise ValueError("零字节或最近仍在写入 " + str(src))
    parent = next(p for p in dst.parents if p.exists())
    if dst.parts[1] == "Volumes" and (len(parent.parts) < 3 or not os.path.ismount(Path(*dst.parts[:3]))):
        raise ValueError("目标磁盘已断开")
    different = parent.stat().st_dev != src.stat().st_dev
    if different and (
        not cross or sys.platform != "darwin" or shutil.disk_usage(parent).free < r["bytes"] + 2**30
    ):
        raise ValueError("跨盘移动缺少授权或空间不足")
    pairs = companions(src, dst) if src.suffix.lower() in EXT else []
    for p, d, _, _ in pairs:
        check(p, blocked)
        check(d, blocked)
        if time.time() - p.stat().st_mtime < 90:
            raise ValueError("配套文件最近仍在写入 " + str(p))
    linked = [{"src": str(p), "dst": str(d), "stamp": stamp(p)} for p, d, _, _ in pairs]
    note(
        journal,
        {
            "action": "intent",
            "companions": linked,
            "src": src,
            "dst": dst,
            "stamp": r["stamp"],
            "bytes": r["bytes"],
            "reason": r["reason"],
        },
    )
    dst.parent.mkdir(parents=True, exist_ok=True)
    check(dst, blocked)
    if different:
        from Foundation import NSFileManager

        def transfer(source, target):
            ok, error = NSFileManager.defaultManager().moveItemAtPath_toPath_error_(str(source), str(target), None)
            if not ok:
                raise OSError(str(error))

        move_video(src, dst, pairs=pairs, move=transfer)
    else:
        move_video(src, dst, pairs=pairs)
    for item in linked:
        item["newStamp"] = stamp(Path(item["dst"]))
    if linked:
        r["companions"] = linked
    if (
        os.path.lexists(src)
        or not dst.is_file()
        or dst.stat().st_size != r["bytes"]
        or (not different and stamp(dst) != r["stamp"])
    ):
        raise RuntimeError("移动后核对异常，停止并保留现场 " + str(dst))
    r.update(done=True, status=r["final"], newStamp=stamp(dst))
    note(
        journal,
        {
            "action": "moved",
            "companions": linked,
            "src": src,
            "dst": dst,
            "stamp": r["stamp"],
            "newStamp": r["newStamp"],
            "bytes": r["bytes"],
        },
    )


class Run:
    def __init__(self, title):
        self.title = title
        self.path = ROOT / "runs" / (datetime.now().strftime("%Y%m%d-%H%M%S-%f") + "-" + str(os.getpid()))
        self.path.mkdir(parents=True)
        self.start = time.monotonic()
        self.last = 0
        self.rows = []
        self.notes = []
        self.total = 0
        self.moving_since = None
        self.blocked = transfers() | frozen()
        self.base = memory()
        note(
            self.path / "moves.jsonl",
            {
                "action": "start",
                "title": title,
                "baseline": self.base,
                "blocked": sorted(map(str, self.blocked)),
            },
        )

    def report(self, stage, finished=False, error="", force=False):
        n = len(self.rows)
        elapsed = time.monotonic() - self.start
        moved = sum(1 for r in self.rows if r.get("done"))
        review = sum(1 for r in self.rows if r["status"] in ("待复核", "失败") or r.get("final") == "待复核")
        progress = {
            "stage": stage,
            "total": self.total,
            "processed": n,
            "moved": moved,
            "review": review,
            "report": str(self.path / "index.html"),
            "finished": finished,
        }
        if self.moving_since is not None:
            remaining = sum(r["status"] == "计划移动" for r in self.rows)
            progress["processed"] = n - remaining
            if moved and remaining:
                progress["eta"] = int((time.monotonic() - self.moving_since) * remaining / moved)
        elif n and n < self.total:
            progress["eta"] = int(elapsed * (self.total - n) / n)
        if error:
            progress["error"] = error
        if force or finished or time.monotonic() - self.last > 3:
            self.last = time.monotonic()
            save(self.path / "rows.json", self.rows)
            page = render(
                dict(
                    **progress,
                    title=self.title,
                    updated=datetime.now().astimezone().isoformat(timespec="seconds"),
                    rows=self.rows,
                    blocked=sorted(map(str, self.blocked)),
                    notes=self.notes + ([error] if error else []),
                )
            )
            _write(self.path / "index.html", page.encode())
            save(ROOT / "latest.json", progress)
        emit(**progress)

    def apply(self, cross=False):
        self.moving_since = time.monotonic()
        self.report("正在移动原片", force=True)
        for i, row in enumerate(self.rows):
            if stop:
                break
            if row["status"] != "计划移动":
                continue
            if i % 10 == 0:
                check_memory(self.base)
            move_one(row, self.path / "moves.jsonl", self.blocked | transfers(), cross=cross)
            if i % 5 == 0 or cross:
                self.report("正在移动原片")
        for row in self.rows:
            if row.get("done") and stamp(Path(row["dst"])) != row["newStamp"]:
                raise RuntimeError("落盘复查异常 " + row["dst"])


@contextlib.contextmanager
def exclusive():
    ROOT.mkdir(parents=True, exist_ok=True)
    with (ROOT / "archive.lock").open("a") as f:
        try:
            fcntl.flock(f, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            raise ValueError("另一个整理任务正在运行")
        yield


def run(args):
    directory = Path(args.directory).absolute()
    check(directory, frozen() | transfers())
    if not directory.is_dir() or not re.fullmatch(r"\d{6} .+", directory.name):
        raise ValueError("请选择 YYMMDD 比赛名称 格式的目录")
    if args.apply and not args.confirmed_complete:
        raise ValueError("移动前请确认所选目录已传完")
    job = Run(directory.name)
    try:
        check(directory, job.blocked)
        job.report("读取比赛和赛程")
        c = find_comp(directory.name, calendar())
        if not c or folder(c)[:6] != directory.name[:6]:
            raise ValueError("比赛名称或日期与公开日历不一致，请核对后再整理。")
        index = results(c)
        if not index:
            raise ValueError("尚无可核对的比赛成绩")
        people = {r["player"] for r in index}
        names = reference_names(REFERENCES_DIR, people) if REFERENCES_DIR.is_dir() else {}
        job.notes.append(f"本场有出赛记录的选手 {len(people)} 人，匹配照片目录 {len(names)} 个。")
        files = list(inventory(directory))
        job.total = len(files)
        workers = scan_workers(job.base, len(files))
        job.notes.append(f"并行识别 {workers} 路，按顺序移动。")

        def analyze(p, scanner):
            uid = stamp(p)
            row = {
                "src": str(p),
                "base": str(directory),
                "bytes": p.stat().st_size,
                "stamp": uid,
                "competition": directory.name,
                "status": "未处理",
            }
            try:
                if not row["bytes"] or time.time() - p.stat().st_mtime < 90:
                    raise ValueError("零字节或最近仍在写入")
                info = scanner.metadata(p)
                row["camera"] = info.get("model") or info["kind"] + " " + p.suffix.lower()
                ev = scanner.scan(p) if need_scan(p) and info["duration"] <= 180 else {}
                if stamp(p) != uid:
                    raise ValueError("识别期间素材发生变化")
                prepare(p, row, info, ev, index)
                if needs_phone_sample(row):
                    extra = scanner.phone_reads(p, ev.get("rotation", 0))
                    if extra:
                        row["phoneSample"] = True
                        row.pop("proposal", None)
                        # 两组可能抽到同一帧，稳定读数只在补采样组内独立判断。
                        i = stable_index(extra)
                        combined = dict(ev, reads=extra + row["reads"], display=extra[i] if i is not None else "")
                        prepare(p, row, info, combined, index)
                if (
                    not row.get("player")
                    and not row.get("special")
                    and not ev
                    and SCORE.match(p.stem)
                    and not ROUND.match(p.parent.name)
                    and info["duration"] <= 150
                ):
                    row.pop("proposal", None)
                    prepare(p, row, info, scanner.scan(p, need_face=not row.get("hint")), index)
            except (OSError, ValueError) as e:
                row.update(status="跳过", reason=str(e))
            return row

        for row in scan_files(files, analyze, job.base, workers, lambda: stop, names=names):
            job.rows.append(row)
            job.report(f"{workers} 路识别选手和大显，核对官方把次")
        if not stop:
            job.notes.extend(calibrate([r for r in job.rows if r["status"] == "未处理"], index, c))
            complete([r for r in job.rows if r["status"] == "未处理"], index)
            plan(job.rows, directory, job.blocked, index)
            job.report("复核移动路径", force=True)
            if args.apply:
                job.apply()
        job.report("已停止" if stop else ("整理完成" if args.apply else "预览完成"), finished=True)
    except Exception as e:  # noqa: BLE001 - 给原生界面报告中断，并保留本次日志
        job.report("整理暂停", finished=True, error=str(e))
        return 1
    return 0


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("directory")
    parser.add_argument("--apply", action="store_true")
    parser.add_argument("--confirmed-complete", action="store_true")
    for sig in (signal.SIGINT, signal.SIGTERM):
        signal.signal(sig, request_stop)
    try:
        with exclusive():
            sys.exit(run(parser.parse_args()))
    except (OSError, ValueError) as err:
        emit(error=str(err), finished=True)
        sys.exit(1)
