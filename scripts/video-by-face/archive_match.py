"""Evidence matching. A video gets an official ordinal only after an unambiguous match."""

import re
from collections import Counter, defaultdict
from datetime import datetime
from itertools import pairwise
from pathlib import Path

from archive_results import key
from classify import reliableFace
from review import displayName

SCORE = re.compile(r"^(?:(\d+) )?((?:\d+[_:])?\d{1,2}\.\d{2,3})(?!\d)")
ROUND = re.compile(r"^(\S+(?: OH)?) (R[1-9]|Fi) (\S+).*?\b(avg|best)\b", re.IGNORECASE)
OTHER = re.compile(r"^(?:其他|旅游|旅行|烧烤|花絮|练习|日常|风景|美食|聚餐|颁奖|合影|赛场花絮)$")
SKIP = re.compile(
    r"^(?:数帧|工程|缓存|代理|Proxy|Cache|Render Files|Original Media|Transcoded Media)$", re.IGNORECASE
)


def cs(t):
    if not t:
        return None
    parts = t.replace(":", "_").split("_")
    s, ms = parts[-1].split(".")
    if int(s) >= 60:
        return None
    return (int(parts[0]) * 60 if len(parts) == 2 else 0) * 100 + int(s) * 100 + int(ms[:2])


def proximity(result, ts):
    return min((max(0, a - ts, ts - b) for a, b in result["rounds"]), default=86400)


def person_hint(path, people):
    for part in path.parts[-2:0:-1]:
        if part in people:
            return part
        matches = [k for k in people if key(displayName(k)) == key(displayName(part))]
        if len(matches) == 1:
            return matches[0]
    return ""


def likely_player(row, results):
    """仅决定存放目录，不据此推断项目或把次。"""
    people = {r["player"] for r in results}

    def eligible(name):
        return bool(name) and (not people or name in people)

    for field, reason in (("hint", "原选手目录"), ("candidate", "已有候选")):
        if eligible(row.get(field)):
            return row[field], reason

    faces = [name for name in row.get("faces", []) if eligible(name)]
    if len(faces) == 1:
        return faces[0], "单一选手线索"
    if eligible(row.get("runnerUp")):
        return row["runnerUp"], "多帧次选与本场名单相符"

    # 同一场的公开成绩与时间窗可以帮助区分同框选手。没有拍摄时间时不靠成绩猜人。
    ts = row.get("ts")
    value = cs(row.get("display")) if row.get("origin") == "大显" else None
    nearby = [r for r in results if ts and r["rounds"] and proximity(r, ts) <= 600]
    timed = {r["player"] for r in nearby if value and value in r["values"]}
    present = {r["player"] for r in nearby}
    votes = row.get("votes", {})
    extra = row.get("extraVotes", {})
    ranked = []
    for name in set(faces) | votes.keys() | extra.keys():
        if not eligible(name) or (faces and name not in faces):
            continue
        # 两组可能采到同一帧，只用较强一组的重复次数。
        windows = [votes.get(name, []), extra.get(name, [])]
        peak = max((max(group, default=0) for group in windows))
        count = max(sum(score >= 0.44 for score in group) for group in windows)
        if not faces and peak < 0.50 and count < 2 and not (name in timed and peak >= 0.42):
            continue
        ranked.append((name in timed, peak + 0.04 * min(count, 5), name in present, name))
    if ranked:
        matched, _, _, name = max(ranked)
        return name, "人脸与成绩相符" if matched else "多人择优" if len(ranked) > 1 else "人脸推定"
    if len(timed) == 1 and not faces:
        return next(iter(timed)), "同场成绩与赛程推定"
    return "", "无可靠选手线索"


def prepare(path, record, meta, evidence, results):
    people = {r["player"] for r in results}
    hint = person_hint(path, people)
    votes = evidence.get("faces", {})
    strong = {name for name, scores in votes.items() if reliableFace(scores)}
    faces = {p for name in strong for p in people if key(name) == key(p)}
    # 同一个主脸被反复误判时，单看得票数会放大偏差。仅在首选不在本场
    # 成绩表、没有明确强匹配、也没有其他可靠人脸时考虑同一位次选。
    alternatives = evidence.get("alternatives", {})
    record["alternatives"] = alternatives
    record.pop("runnerUp", None)
    if not hint and not faces and len(strong) == 1:
        first = next(iter(strong))
        if max(votes[first]) < 0.70:
            close = {key(name) for name, count in alternatives.get(first, {}).items() if count >= 3}
            runners = {p for p in people if key(p) in close}
            if len(runners) == 1:
                record["runnerUp"] = next(iter(runners))
    # 旧待核目录可能来自误识别。只有主脸、停表和本场单次共同否定旧姓名才改用新候选。
    if hint and "待核" in path.stem and hint not in faces and len(faces) == len(strong) == 1:
        reading = evidence.get("display")
        if (reading and evidence.get("reads", []).count(reading) >= 4
                and sum(v >= 0.55 for v in votes[next(iter(strong))]) >= 3
                and {r["player"] for r in results if r["player"] in faces | {hint}
                     and cs(reading) in r["values"]} == faces):
            hint = ""
    ts = datetime.fromisoformat(meta["date"]).timestamp() if meta.get("date") else 0
    ts += record.get("clockCorrectionHours", 0) * 3600
    duration = evidence.get("duration") or meta.get("duration", 0)
    record.update(hint=hint, faces=sorted(faces), ts=ts, duration=duration, sourceTime=meta.get("date", ""))
    # 多帧只看到同一位在册选手时，按候选人分组复核，仍不确定项目与把次。
    if (
        not hint
        and len(faces) == 1
        and len(strong) == 1
        and sum(v >= 0.55 for v in votes[next(iter(strong))]) >= 3
    ):
        record["candidate"] = next(iter(faces))
    name = SCORE.match(path.stem)
    reading = evidence.get("display") or (name[2] if name else "")
    record.update(display=reading, origin="大显" if evidence.get("display") else "原成绩名", votes=votes)
    record["reads"] = evidence.get("reads", [])
    if any(OTHER.fullmatch(x) for x in path.parts[:-1]):
        record.update(special="其他", reason="原目录标注为非比赛素材")
        return
    if re.search(r"练习|旅游|烧烤|花絮|颁奖|旅行|合影", path.stem):
        record.update(special="其他", reason="文件名标注为非比赛素材")
        return
    group_path = next((part for part in path.parents if ROUND.match(part.name)), path.parent)
    group = ROUND.match(group_path.name)
    if group and hint:
        record.update(
            existing=True,
            player=hint,
            round=group_path.name,
            subfolder=str(path.parent.relative_to(group_path)),
            reason="保留已有轮次、把次和剪辑标注",
            method="已有归档",
            number=int(name[1]) if name and name[1] else None,
            time=name[2] if name else "",
        )
        return
    if group and name and name[1] and int(name[1]) > 0:
        same = [
            r
            for r in results
            if key(r["label"].split()[0]) == key(group[1])
            and r["label"].split()[1].lower() == group[2].lower()
            and r["label"].split()[2] == group[3]
            and len(r["values"]) >= int(name[1])
            and r["values"][int(name[1]) - 1] == cs(name[2])
        ]
        if len(same) == 1:
            assign(record, same[0], int(name[1]), name[2], "已有轮次、平均与单次唯一对应")
            record["preserve"] = True
            return
    if group:
        record["reason"] = "保留原有轮次与标注，选手待核实"
        return
    if not results:
        record["reason"] = "缺少可用的公开成绩，待核对"
        return
    if duration > 180 or re.search(r"合集|导出|avg|剪辑", path.stem, re.IGNORECASE):
        record["reason"] = "长片或剪辑，可能包含多把"
        return
    choices = []
    candidates = [r for r in results if not hint or r["player"] == hint]
    counts = Counter(t for t in record["reads"] if t)
    # 次选只能用于分目录。至少三次一致的停表读数才参与本段成绩核对，
    # 不写入首选人脸票，也不作为校时或推算其他把次的人脸依据。
    if record.get("runnerUp") and evidence.get("display") and counts[reading] >= 3:
        faces = {record["runnerUp"]}
    # 单帧候选还需同一选手的相邻把次印证。
    readings = (
        [reading]
        if reading
        else [
            t
            for t, n in counts.items()
            if (n >= 2 or (record.get("phoneSample") and (hint or len(faces) == 1))) and cs(t)
        ]
    )
    for t in readings:
        target = cs(t)
        if not target:
            continue
        for r in candidates:
            if not hint and faces and r["player"] not in faces:
                continue
            shift = record.get("scheduleOffsets", {}).get(f"{r['event']}-r{r['n']}", 0)
            delta = proximity(r, ts - shift)
            for i, v in enumerate(r["values"], 1):
                if v != target:
                    continue
                if duration and duration + 0.15 < v / 100:
                    continue
                if not (hint or faces) and (not reading or delta > 1800 or counts[t] < 3):
                    continue
                choices.append((r, i, t, delta))
    if not reading and any(counts[t] >= 2 for _, _, t, _ in choices):
        choices = [choice for choice in choices if counts[choice[2]] >= 2]
    # 无身份线索时保留整个半小时容差内的竞争候选，避免把拖延的轮次排除。
    if len(choices) > 1 and (hint or faces):
        near = [e for e in choices if e[3] <= 300]
        if near:
            choices = near
    if len(choices) == 1:
        r, i, t, delta = choices[0]
        if not (hint or faces):
            record["proposal"] = (r, i, t)
            record["scoreOnly"] = bool(ts and delta <= 600 and record["origin"] == "大显" and not strong)
            record["reason"] = "仅凭大显与赛程找到一个候选，待相邻把次印证"
            return
        if not reading and delta > 600 and ts and r["rounds"]:
            record["reason"] = "零散读数与赛程冲突，待核对"
            return
        if not reading:
            if counts[t] == 1:
                record.update(origin="单帧读数", proposal=(r, i, t), reason="仅一帧吻合，待相邻把次印证")
                return
            record["origin"] = "多帧读数"
        if delta > 1800 and ts and r["rounds"]:
            record["reason"] = "读数与赛程冲突，待校准时钟或复核轮次"
            return
        identity = "原选手目录" if hint else "人脸"
        if record.get("runnerUp"):
            identity = "多帧次选及本场名单"
        why = identity + "与" + record["origin"] + "交叉核对"
        if delta <= 600:
            why += "，符合赛程"
        assign(record, r, i, t, why)
        return
    record["reason"] = (
        "多个候选，无法确定把次"
        if choices
        else ("读数与成绩未能唯一对应" if reading else "大显遮挡或读数不稳定")
    )
    if not hint and not faces:
        record["reason"] += "，缺少可靠选手信息"


def assign(row, r, i, t, why, remark=""):
    row.update(
        player=r["player"],
        round=r["label"],
        number=i,
        time=t.replace(":", "_"),
        method=r["source"] + " / " + row["origin"],
        reason=why,
        remark=remark,
        official=r["values"][i - 1],
        personId=r["id"],
    )


def match_five(rows, results):
    """用同机位连续五把的完整成绩确认照片库外的选手。"""
    by_scores = defaultdict(list)
    for r in results:
        if len(r["values"]) == 5 and min(r["values"]) > 0:
            by_scores[tuple(r["values"])].append(r)
    cameras = defaultdict(list)
    for row in rows:
        if row.get("ts") and not row.get("existing"):
            cameras[Path(row["src"]).parent, row.get("camera")].append(row)
    for stream in cameras.values():
        stream.sort(key=lambda row: row["ts"])
        for start in range(len(stream) - 4):
            five = stream[start : start + 5]
            if not all(x.get("display") and not x.get("special") for x in five):
                continue
            if not all(20 < b["ts"] - a["ts"] < 240 for a, b in pairwise(five)):
                continue
            matches = by_scores.get(tuple(cs(x["display"]) for x in five), [])
            if len(matches) != 1:
                continue
            r = matches[0]
            if any(
                x["duration"] < value / 100
                or x["duration"] > 150
                or (x.get("hint") and x["hint"] != r["player"])
                or (
                    x.get("player") and (x["player"], x["round"], x["number"]) != (r["player"], r["label"], i)
                )
                or (r["rounds"] and proximity(r, x["ts"]) > 1800)
                for i, (x, value) in enumerate(zip(five, r["values"]), 1)
            ):
                continue
            for i, x in enumerate(five, 1):
                x.pop("proposal", None)
                remark = "人脸候选冲突 待核" if x["faces"] and r["player"] not in x["faces"] else ""
                assign(x, r, i, x["display"], "连续五把的单次成绩和顺序在本场唯一对应", remark)


def complete(rows, results):
    match_five(rows, results)
    # Recover missed faces only from a matching solve in the same round, close in time and in order.
    anchors = [row for row in rows if row.get("number") and row.get("ts") and row.get("official")]
    proposals = [row for row in rows if row.get("proposal")]
    for row in proposals:
        r, i, t = row["proposal"]
        if any(
            a["player"] == r["player"]
            and a["round"] == r["label"]
            and 10 < (row["ts"] - a["ts"]) / (i - a["number"]) < 210
            for a in anchors
            if a["number"] != i
        ):
            remark = "单帧读数 待核" if row["origin"] == "单帧读数" else ""
            assign(row, r, i, t, "大显、赛程和同轮相邻把次印证", remark)
    pairs = defaultdict(list)
    for row in proposals:
        r, i, t = row["proposal"]
        pairs[r["player"], r["label"]].append(row)
    for pair in pairs.values():
        for row in pair:
            r, i, t = row["proposal"]
            if (
                not row.get("player")
                and row["origin"] != "单帧读数"
                and any(
                    15 < (row["ts"] - b["ts"]) / (i - b["proposal"][1]) < 180
                    for b in pair
                    if b["origin"] != "单帧读数"
                    and b["proposal"][1] != i
                    and b["proposal"][0]["id"] == r["id"]
                )
            ):
                assign(row, r, i, t, "同一选手两次独立大显读数与赛程及把次顺序相符")
    # 先让相邻把次独立印证。仅凭成绩反查的结果不能反过来为其他片段背书。
    for row in rows:
        proposal = row.pop("proposal", None)
        if row.pop("scoreOnly", False) and proposal and not row.get("player"):
            assign(row, *proposal, "多帧大显与赛程内单次成绩唯一对应，缺少人脸印证", "成绩反查 待核")
    match_penalties(rows, results)
    reconcile(rows, results)
    # Exact one-gap interpolation: require the same verified identity on both sides.
    for row in rows:
        if (
            row.get("player")
            or row.get("special")
            or row.get("display")
            or not row["ts"]
            or row["duration"] > 100
        ):
            continue
        people = {row["hint"]} if row["hint"] else set(row["faces"])
        if len(people) != 1:
            continue
        nearby = [a for a in anchors if a["player"] in people and abs(row["ts"] - a["ts"]) <= 240]
        left = max((a for a in nearby if a["ts"] < row["ts"]), key=lambda a: a["ts"], default=None)
        right = min((a for a in nearby if a["ts"] > row["ts"]), key=lambda a: a["ts"], default=None)
        if not left or not right or left["round"] != right["round"] or left["number"] + 2 != right["number"]:
            continue
        same = [r for r in results if r["player"] == left["player"] and r["label"] == left["round"]]
        middle = [
            a
            for a in rows
            if left["ts"] < a["ts"] < right["ts"] and (a["hint"] in people or set(a["faces"]) & people)
        ]
        if len(same) != 1 or len(middle) != 1:
            continue
        i = left["number"] + 1
        value = same[0]["values"][i - 1]
        if value <= 0 or row["duration"] < value / 100:
            continue
        row["origin"] = "相邻把次"
        assign(
            row,
            same[0],
            i,
            same[0]["formatted"][i - 1],
            "选手、同轮前后把次唯一夹定，未读到可靠毫秒",
            "官方成绩",
        )


def match_penalties(rows, results):
    """只对稳定停表、唯一选手且有独立印证的片段提出 +2 推定。"""
    taken = {(x.get("player"), x.get("round"), x.get("number")) for x in rows}
    for row in rows:
        display = row.get("display")
        value = cs(display)
        if (
            row.get("player") or row.get("special") or row.get("existing")
            or not value or not row.get("ts") or row.get("origin") != "大显"
            or row.get("reads", []).count(display) < 3
            or not value / 100 <= row["duration"] <= 150
        ):
            continue
        names = set(row["faces"])
        if row["hint"]:
            names.add(row["hint"])
        if len(names) != 1:
            continue
        person = names.pop()
        nearby = [r for r in results if r["player"] == person and proximity(r, row["ts"]) <= 600]
        if any(value in r["values"] for r in nearby):
            continue
        matches = [(r, i) for r in nearby for i, t in enumerate(r["values"], 1) if t == value + 200]
        if len(matches) != 1:
            continue
        r, i = matches[0]
        slot = (person, r["label"], i)
        if slot in taken:
            continue
        anchors = [
            x for x in rows if x.get("player") == person and x.get("round") == r["label"]
            and x.get("number") and x.get("ts") and not x.get("remark")
        ]
        if any((row["ts"] - a["ts"]) * (i - a["number"]) <= 0 for a in anchors):
            continue
        if not (row["hint"] and row["faces"]) and not any(
            15 < (row["ts"] - a["ts"]) / (i - a["number"]) < 240 for a in anchors
        ):
            continue
        assign(row, r, i, display, "停表读数加两秒后与该轮官方单次唯一对应，罚时待核", "+2 待核")
        taken.add(slot)


def reconcile(rows, results):
    """Use the chronology within a camera stream, never global filename order."""
    people = defaultdict(list)
    for result in results:
        people[result["player"]].append(result)
    groups = defaultdict(list)
    for row in rows:
        if row.get("special") or row.get("existing") or not row.get("ts") or row["duration"] > 150:
            continue
        person = row["hint"] or (row["faces"][0] if len(row["faces"]) == 1 else "")
        if not person:
            continue
        src = Path(row["src"])
        groups[person, src.parent, src.suffix.lower(), row["sourceTime"][:10]].append(row)
    for (person, *_), stream in groups.items():
        stream.sort(key=lambda r: r["ts"])
        clusters = []
        for row in stream:
            if not clusters or row["ts"] - clusters[-1][-1]["ts"] > 240:
                clusters.append([])
            clusters[-1].append(row)
        for cluster in clusters:
            if any(x.get("remark") == "+2 待核" for x in cluster):
                continue  # 推定的罚时不能继续用来推定其他把次。
            if not 2 <= len(cluster) <= 5 or any(b["ts"] - a["ts"] < 10 for a, b in pairwise(cluster)):
                continue
            fits = []
            for r in people[person]:
                if not r["rounds"] or any(proximity(r, row["ts"]) > 1200 for row in cluster):
                    continue
                for off in range(len(r["values"]) - len(cluster) + 1):
                    hits = 0
                    for j, row in enumerate(cluster, off):
                        value = r["values"][j]
                        if value <= 0 or row["duration"] + 0.15 < value / 100:
                            break
                        if row.get("player") and (r["label"] != row["round"] or row["number"] != j + 1):
                            break
                        observed = cs(row["display"])
                        if observed == value or row.get("official") == value:
                            hits += 1
                        elif observed and observed in r["values"]:
                            break
                    else:
                        # 一组连续五把可通过机位片长或独立人脸确认。只有一个符合条件的轮次才采用。
                        pads = [x["duration"] - v / 100 for x, v in zip(cluster, r["values"])]
                        full = len(cluster) == len(r["values"]) == 5
                        in_round = all(proximity(r, x["ts"]) <= 300 for x in cluster)
                        consistent = min(pads) >= 0.35 and max(pads) < 5 and max(pads) - min(pads) < 3.25
                        confirmed = sum(x["faces"] == [person] for x in cluster)
                        conflict = any(
                            x["origin"] == "大显" and x["display"] and not x.get("official") for x in cluster
                        )
                        strong = hits >= 1 and confirmed >= 4 and min(pads) >= 0.25 and max(pads) < 10
                        if hits >= 2 or (
                            full and in_round and (strong or (not conflict and (hits or consistent)))
                        ):
                            fits.append((r, off))
            if len(fits) != 1:
                continue
            r, off = fits[0]
            for j, row in enumerate(cluster, off):
                if row.get("player"):
                    continue
                value = r["values"][j]
                if cs(row["display"]) == value:
                    assign(row, r, j + 1, row["display"], "同机位把次顺序、大显或原成绩名与赛程相符")
                elif len(cluster) == len(r["values"]) or (0 < j - off < len(cluster) - 1):
                    row["origin"] = "同机位顺序"
                    assign(
                        row,
                        r,
                        j + 1,
                        r["formatted"][j],
                        "选手、赛程、连续拍摄顺序和片长推定，未确读毫秒",
                        "官方成绩 待核",
                    )


def calibrate(rows, results, competition):
    """Only independent face/name + time matches anchor a camera's timezone."""
    from statistics import median
    from zoneinfo import ZoneInfo

    from archive_results import ZONE

    by_player = defaultdict(list)
    for z in results:
        by_player[z["player"]].append(z)
    streams = defaultdict(list)
    for row in rows:
        if row.get("ts") and not (row.get("existing") or row.get("special")):
            streams[row.get("camera") or Path(row["src"]).suffix.lower()].append(row)
    notes = []
    for camera, clips in streams.items():
        anchors = {}
        for row in clips:
            names = {row["hint"]} if row["hint"] else set(row["faces"])
            if len(names) != 1 or not row["display"] or row["duration"] > 150:
                continue
            value = cs(row["display"])
            match = [r for r in by_player[next(iter(names))] if r["rounds"] and value in r["values"]]
            if len(match) == 1 and value and row["duration"] >= value / 100:
                r = match[0]
                anchors[(r["player"], r["label"], value)] = (row["ts"], r)

        def support(h, observations=anchors):
            return sum(proximity(r, t + h * 3600) <= 3600 for t, r in observations.values())

        day = datetime.fromisoformat(competition["start_date"]).replace(hour=12, tzinfo=ZONE)
        la = day.astimezone(ZoneInfo("America/Los_Angeles"))
        gap = int((day.utcoffset() - la.utcoffset()).total_seconds() / 3600)
        offsets = [0, 8, -8, gap, -gap, 24, -24]
        ranked = sorted(offsets, key=support, reverse=True)
        offset = 0
        if support(ranked[0]) >= max(3, len(anchors) * 0.7) and support(ranked[0]) >= support(ranked[1]) + 2:
            offset = ranked[0]
        # A late or early round affects only the corresponding event/round, never the whole day.
        shifts = defaultdict(list)
        for t, r in anchors.values():
            t += offset * 3600
            a, b = min(r["rounds"], key=lambda it: max(0, it[0] - t, t - it[1]))
            delta = t - min(max(t, a), b)
            if abs(delta) <= 5400:
                shifts[r["event"], r["n"]].append(delta)
        adjusted = {}
        for key_, values in shifts.items():
            if len(values) >= 3 and abs(median(values)) >= 180:
                adjusted[key_] = int(median(values))
        if offset or adjusted:
            notes.append(
                f"{camera} 由 {len(anchors)} 个独立成绩校准，相机时差修正 {offset:+d} 小时，调整 {len(adjusted)} 个轮次的赛程窗口。"
            )
        for row in clips:
            ts = row["ts"] + offset * 3600
            day = datetime.fromtimestamp(ts, ZONE).date().isoformat()
            if not competition["start_date"] <= day <= competition["end_date"]:
                row.update(status="跳过", reason="相机日期与比赛冲突，未获足够证据校准，保留原位")
                continue
            if not offset and not adjusted:
                continue
            row["ts"] = ts
            row["clockCorrectionHours"] = offset
            row["scheduleOffsets"] = {f"{e}-r{n}": s for (e, n), s in adjusted.items()}
            if not row.get("player"):
                evidence = {
                    "faces": row.get("votes", {}),
                    "alternatives": row.get("alternatives", {}),
                    "reads": row.get("reads", []),
                    "display": row["display"] if row["origin"] == "大显" else "",
                }
                row.pop("proposal", None)
                prepare(
                    Path(row["src"]),
                    row,
                    {"date": row["sourceTime"], "duration": row["duration"]},
                    evidence,
                    results,
                )
    return notes
