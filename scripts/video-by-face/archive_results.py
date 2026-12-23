"""Public result and timetable data used by the competition archive."""

import json
import re
import subprocess
import time
import unicodedata
import urllib.request
from collections import defaultdict
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

from archive_scan import DATA
from fetch_competition import EVENT_NAME, match_key, safe_name
from review import _write, displayName

EVENTS = {**EVENT_NAME, "333oh": "OH", "333bf": "3BLD", "444bf": "4BLD", "555bf": "5BLD"}
ZONE = ZoneInfo("Asia/Shanghai")


def read(url):
    req = urllib.request.Request(
        url, headers={"User-Agent": "CubeRoot-competition-video/1.0 (+https://cuberoot.me)"}
    )
    with urllib.request.urlopen(req, timeout=20) as stream:
        return json.load(stream)


def cached(name, fetch, age=None):
    path = DATA / (name + ".json")
    DATA.mkdir(parents=True, exist_ok=True)
    if path.is_file() and (age is None or time.time() - path.stat().st_mtime < age):
        return json.loads(path.read_bytes())
    try:
        data = fetch()
    except (OSError, ValueError):
        if path.is_file():
            return json.loads(path.read_bytes())
        raise
    if data:
        _write(path, json.dumps(data, ensure_ascii=False).encode())
    return data


def calendar():
    def get():
        for origin in ["http://localhost:3000", "https://cuberoot.me"]:
            try:
                data = read(origin + "/stats/all_past_comps.json")
                if isinstance(data, list) and data:
                    return data
            except (OSError, ValueError):
                pass
        raise ValueError("比赛索引不可用")

    return {c["id"]: c for c in cached("all_past_comps", get, 86400)}


def key(name):
    return re.sub(r"[^a-z0-9\u3400-\u9fff]", "", unicodedata.normalize("NFKD", name.casefold()))


def folder(c):
    return c["start_date"].replace("-", "")[2:] + " " + safe_name(c["name"])


def find_comp(name, comps):
    target = key(re.sub(r"^\d{6}\s+", "", name))
    found = [c for c in comps.values() if target in (key(c["name"]), key(c["id"]))]
    return found[0] if len(found) == 1 else None


def live(c):
    url = "https://api.cubing.com/competitions/" + urllib.parse.quote(c["name"].replace(" ", "-"))
    meta = read(url)
    if meta.get("wcaCompetitionId") != c["id"]:
        raise ValueError("直播比赛 ID 不符")
    rounds = read(url + "/live/rounds")
    counts = {e["eventId"]: e["roundCount"] for e in meta["events"]}
    rows = []
    for rd in rounds:
        event, n = rd["eventId"], rd["roundNumber"]
        if rd["status"] != "finished" or rd["competitionId"] != meta["id"]:
            continue
        result = read(url + f"/live/results/{event}/{n}")
        if result["round"]["id"] != rd["id"]:
            raise ValueError("直播轮次不符")
        for r in result["results"]:
            if (r["competitionId"], r["eventId"], r["roundNumber"]) != (meta["id"], event, n):
                raise ValueError("成绩归属不符")
            user = r["competitor"]
            local = user.get("localName") or ""
            name = user["name"] + (" (" + local + ")" if local else "")
            rows.append(
                {
                    "competition_id": c["id"],
                    "event_id": event,
                    "round_type_id": "f" if n == counts[event] else str(n),
                    "average": r["average"],
                    "best": r["best"],
                    "attempts": r["attempts"],
                    "name": name,
                    "wca_id": user.get("wcaId"),
                }
            )
    return rows


def reference_names(ref_dir, people):
    """照片目录名映射到本场规范姓名。仅唯一匹配，兼容姓氏首字母和组合重音。"""
    by_name = defaultdict(set)
    for person in people:
        by_name[key(displayName(person))].add(person)
    names = {}
    for path in ref_dir.iterdir():
        if path.is_dir():
            matches = by_name.get(key(displayName(path.name)))
            if matches and len(matches) == 1:
                names[path.name] = next(iter(matches))
    return names


def competed(attempts):
    # 0 和 DNS (-2) 都不是参赛证据，DNF (-1) 是。
    return any(v == -1 or v > 0 for v in attempts or () if isinstance(v, int))


def results(c):
    cid = c["id"]
    if not re.fullmatch("[A-Za-z0-9]+", cid):
        raise ValueError("无效比赛 ID")
    url = "https://www.worldcubeassociation.org/api/v0/competitions/" + cid
    try:
        rows = cached(cid + ".results", lambda: read(url + "/results"))
    except OSError:
        rows = []
    source = "WCA"
    if not rows:
        rows = cached(cid + ".live", lambda: live(c), 21600)
        source = "粗饼直播"
    try:
        schedule = cached(cid + ".schedule", lambda: read(url + "/wcif/public")["schedule"])
    except (ValueError, OSError, KeyError):
        schedule = {}
    times = defaultdict(list)
    for v in schedule.get("venues", []):
        for room in v["rooms"]:
            for a in room["activities"]:
                code = a["activityCode"].split("-g")[0]
                times[code].append(
                    [
                        datetime.fromisoformat(a[k].replace("Z", "+00:00")).astimezone(ZONE).timestamp()
                        for k in ("startTime", "endTime")
                    ]
                )
    rows = [
        r
        for r in rows
        if r["competition_id"] == cid
        and r["event_id"] in EVENTS
        and r["event_id"] not in ("333fm", "333mbf", "333ft")
        and competed(r.get("attempts"))
    ]
    # Use the same formatter as CubeRoot's result pages.
    script = """import {formatWcaResult as fmt} from './core/packages/shared/src/wca_format_result.ts';
import {readFileSync} from 'node:fs';
console.log(JSON.stringify(JSON.parse(readFileSync(0, 'utf8')).map(([a,b,e,values]) => [
    a ? fmt(a,e,'average')+' avg' : fmt(b,e,'single')+' best',values.map(v=>fmt(v,e,'single'))])));"""
    labels = json.loads(
        subprocess.check_output(
            ["node", "--input-type=module", "-e", script],
            cwd=Path(__file__).resolve().parents[2],
            input=json.dumps(
                [[r["average"], r["best"], r["event_id"], r["attempts"]] for r in rows]
            ).encode(),
        )
    )
    by_event = defaultdict(set)
    for r in rows:
        by_event[r["event_id"]].add(r["round_type_id"])
    index = []
    for r, (label, formatted) in zip(rows, labels):
        event, kind = r["event_id"], r["round_type_id"]
        if kind not in ("1", "2", "3", "f", "c", "d", "e", "g"):
            continue
        final = kind in ("f", "c")
        n = len(by_event[event]) if final else int({"d": "1", "e": "2", "g": "3"}.get(kind, kind))
        rnd = "Fi" if final else f"R{n}"
        raw = r["name"]
        display = match_key(raw)
        if re.search(r"[\u3400-\u9fff]", display):
            roman = raw.split("(")[0].strip().split()
            initial = key(roman[-1])[:1].upper() if roman else ""
            if not initial.isascii() or not initial.isalpha():
                from Foundation import NSString

                roman = NSString.stringWithString_(display[0]).stringByApplyingTransform_reverse_(
                    "Mandarin-Latin", False
                )
                initial = key(roman)[:1].upper()
            if not re.fullmatch("[A-Z]", initial):
                continue
            person = initial + display
        else:
            person = raw.strip()
        person = safe_name(person)
        if not person or person.startswith("."):
            continue
        index.append(
            {
                "player": person,
                "formatted": formatted,
                "event": event,
                "n": n,
                "label": f"{EVENTS[event]} {rnd} {safe_name(label)}",
                "rounds": times[event + "-r" + str(n)],
                "values": r["attempts"],
                "id": r.get("wca_id"),
                "source": source,
            }
        )
    return index
