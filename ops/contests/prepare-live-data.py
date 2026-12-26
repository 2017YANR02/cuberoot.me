"""Overlay public CC contest data on a freshly extracted RecordRanks export."""
import argparse
import csv
import hashlib
import json
import re
import subprocess
import time
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import quote

SITE = "https://cubingcontests.com"
API = SITE + "/api/default"
BACKFILL_FROM = "2026-09-25"


def download(url):
    return subprocess.check_output(["curl", "-fsSL", "--compressed", "--retry", "3", "--retry-all-errors",
                                    "--max-time", "90", url])


def public_page(path):
    # Only read the public page's serialized props. Never execute page scripts.
    html = download(SITE + path).decode()
    chunks = re.findall(r'self\.__next_f\.push\((\[1,"(?:[^"\\]|\\.)*"\])\)', html)
    stream = "".join(json.loads(chunk)[1] for chunk in chunks).encode()
    records = {}
    pos = 0
    while pos < len(stream):
        colon = stream.index(b":", pos)
        key = stream[pos:colon].decode()
        pos = colon + 1
        if stream[pos:pos+1] == b"T":
            comma = stream.index(b",", pos)
            end = comma + 1 + int(stream[pos+1:comma], 16)
            records[key] = stream[comma+1:end].decode()
            pos = end
        else:
            end = stream.find(b"\n", pos)
            if end < 0:
                end = len(stream)
            line = stream[pos:end]
            if line.startswith((b"[", b"{", b'"')):
                records[key] = json.loads(line)
            pos = end + 1

    def resolve(value):
        if isinstance(value, list):
            return [resolve(v) for v in value]
        if isinstance(value, dict):
            return {k: resolve(v) for k, v in value.items()}
        if not isinstance(value, str) or not value.startswith("$"):
            return value
        if value.startswith("$$"):
            return value[1:]
        if value.startswith("$D"):
            return value[2:]
        if value == "$undefined":
            return None
        key, *parts = value[1:].split(":")
        target = records[key]
        for part in parts:
            if isinstance(target, list):
                target = target[3 if part == "props" else int(part)]
            else:
                target = target[part]
        return resolve(target)

    def objects(value):
        if isinstance(value, dict):
            yield value
            for child in value.values():
                yield from objects(child)
        elif isinstance(value, list):
            for child in value:
                yield from objects(child)

    for value in records.values():
        for obj in objects(value):
            if obj.get("forPage") == "contest-details":
                yield {"contest": resolve(obj["contest"])}
            elif {"rounds", "results", "persons", "event"} <= obj.keys():
                yield {k: resolve(obj[k]) for k in ("rounds", "results", "persons")}
            elif "person" in obj and isinstance(obj["person"], dict) and "wcaId" in obj["person"]:
                yield {"person": resolve(obj["person"])}


def fetch_contest(summary):
    cid = summary["competitionId"]
    path = "/competitions/" + quote(cid, safe="")
    detail = json.loads(download(API + path))
    if detail["contest"]["competitionId"] != cid:
        raise ValueError(f"unexpected competition for {cid}")
    props = list(public_page(path))
    page_contest, = [p["contest"] for p in props if "contest" in p]
    if page_contest["competitionId"] != cid:
        raise ValueError(f"wrong public details for {cid}")
    detail["contest"] = {**summary, **page_contest, **detail["contest"]}
    persons = {p["id"]: p for p in detail["persons"]}
    for p in props:
        if "person" in p:
            persons[p["person"]["id"]] = p["person"]
    seen = {r["eventId"] for r in detail["rounds"]}
    events = {e["eventId"] for e in detail["events"]}
    for eid in sorted(events - seen):
        rows, = [p for p in public_page(path + "/results?eventId=" + quote(eid, safe="")) if "rounds" in p]
        if not rows["rounds"] or any(r["eventId"] != eid or r["competitionId"] != cid
                                     for r in rows["rounds"] + rows["results"]):
            raise ValueError(f"incomplete public rows for {cid}/{eid}")
        detail["rounds"].extend(rows["rounds"])
        detail["results"].extend(rows["results"])
        persons.update((p["id"], p) for p in rows["persons"])
    if {r["eventId"] for r in detail["rounds"]} != events:
        raise ValueError(f"event coverage mismatch for {cid}")
    for name in ("results", "rounds"):
        rows = detail[name]
        if len({r["id"] for r in rows}) != len(rows):
            raise ValueError(f"duplicate {name} IDs for {cid}")
    round_events = {r["id"]: r["eventId"] for r in detail["rounds"]}
    if any(r["competitionId"] != cid for r in detail["rounds"]):
        raise ValueError(f"wrong competition in rounds for {cid}")
    for result in detail["results"]:
        if (result["competitionId"] != cid or round_events.get(result["roundId"]) != result["eventId"]
                or not set(result["personIds"]) <= persons.keys()):
            raise ValueError(f"invalid result {result['id']} for {cid}")
    return {"contest": detail["contest"], "rounds": detail["rounds"], "results": detail["results"],
            "persons": list(persons.values())}


def refresh(summary, cache, snapshot):
    cid = summary["competitionId"]
    dest = cache / (hashlib.sha256(cid.encode()).hexdigest() + ".json")
    now = time.time()
    if dest.exists():
        saved = json.loads(dest.read_text())
        end = (summary.get("endDate") or summary["startDate"])[:10]
        age = (datetime.now(timezone.utc).date() - datetime.fromisoformat(end).date()).days
        ttl = 20 * 3600 if -7 <= age <= 30 else 7 * 86400
        if (saved["summary"] == summary and saved["snapshot"] == snapshot
                and now - saved["fetched"] < ttl):
            return saved
    try:
        data = fetch_contest(summary)
    except Exception as error:
        raise RuntimeError(f"failed to prepare complete contest {cid}") from error
    saved = dict(summary=summary, fetched=now, snapshot=snapshot, data=data)
    tmp = dest.with_suffix(".tmp")
    tmp.write_text(json.dumps(saved, ensure_ascii=False))
    tmp.replace(dest)
    return saved


def reconcile_wca_ids(people, live_people):
    # CC may reassign a WCA ID when merging duplicate profiles. Keep historic CC IDs
    # and references, but only the current public owner may retain that WCA link.
    live_owners = {}
    for pid, wca_id in live_people.items():
        if not wca_id:
            continue
        if wca_id in live_owners and live_owners[wca_id] != pid:
            raise ValueError(f"conflicting public owners for WCA ID {wca_id}")
        live_owners[wca_id] = pid
    for pid, person in people.items():
        owner = live_owners.get(person.get("wca_id"))
        if owner is not None and owner != pid:
            person["wca_id"] = None


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("export", type=Path, help="freshly extracted CSV directory, updated in place")
    parser.add_argument("events", type=Path, help="public API event catalog")
    parser.add_argument("cache", type=Path, help="persistent cache of complete contest details")
    args = parser.parse_args()
    args.cache.mkdir(parents=True, exist_ok=True)
    started = datetime.now(timezone.utc).isoformat()
    meta = json.loads((args.export / "metadata.json").read_text())
    snapshot = meta["export_date"]
    csv.field_size_limit(16 * 1024 * 1024)
    tables, headers = {}, {}
    for name in ("events", "contests", "persons", "rounds", "results"):
        with (args.export / f"export_{name}.csv").open(newline="") as src:
            reader = csv.DictReader(src)
            tables[name] = {}
            for row in reader:
                if not row["id"] or row["id"] in tables[name] or None in row or None in row.values():
                    raise ValueError(f"malformed or duplicate {name} row")
                tables[name][row["id"]] = row
            if not tables[name]:
                raise ValueError(f"empty export table: {name}")
            headers[name] = reader.fieldnames
    baseline = {r["competition_id"]: r for r in tables["contests"].values()}
    index = json.loads(download(API + "/competitions"))
    if not index or len({c["competitionId"] for c in index}) != len(index):
        raise ValueError("invalid live competition list")
    online_ids = {c["competitionId"] for c in index}
    last_index = args.cache / "public-index.json"
    previous_ids = set(json.loads(last_index.read_text())) if last_index.exists() else set()
    # A restored bundle may know withdrawals that a fresh runner has never seen.
    # Verify them again below, including when the upstream index is truncated.
    withdrawals = args.export / "withdrawn.csv"
    if withdrawals.exists():
        with withdrawals.open(newline="") as src:
            previous_ids.update(r["competition_id"] for r in csv.DictReader(src))
    withdrawn = (baseline.keys() | previous_ids) - online_ids
    for cid in withdrawn:
        # A truncated list must never erase a still-public contest.
        status = subprocess.check_output(["curl", "-sSL", "--retry", "3", "--max-time", "90",
                                          "-o", "/dev/null", "-w", "%{http_code}",
                                          API + "/competitions/" + quote(cid, safe="")], text=True)
        if status != "404":
            raise ValueError(f"contest {cid} missing from public list but returned HTTP {status}")
        if cid in baseline:
            del tables["contests"][baseline[cid]["id"]]
    # Rankings can change when a result from a pre-snapshot contest is approved later.
    pending_contests = {r["competition_id"] for r in tables["results"].values()
                        if r["competition_id"] and r["approved"].lower() == "false"}
    selected = [c for c in index if c["competitionId"] not in baseline or c["competitionId"] in pending_contests or
                (c.get("endDate") or c["startDate"])[:10] >= min(snapshot, BACKFILL_FROM)]
    print(f"Refreshing {len(selected)} competitions against {snapshot}", flush=True)
    with ThreadPoolExecutor(max_workers=4) as pool:
        details = list(pool.map(lambda c: refresh(c, args.cache, snapshot), selected))

    original_rows = tables.copy()

    def merge(name, item, stamp):
        rid = str(item["id"])
        row = tables[name].setdefault(rid, {})
        for key in headers[name]:
            camel = re.sub(r"_([a-z])", lambda m: m[1].upper(), key)
            if camel in item:
                value = item[camel]
                if isinstance(value, (list, dict, bool)):
                    value = json.dumps(value, separators=(",", ":"))
                row[key] = value
            elif key in ("created_at", "updated_at"):
                row.setdefault(key, original_rows[name].get(rid, {}).get(key) or stamp)

    stamp = datetime.now(timezone.utc).isoformat()
    catalog = json.loads(args.events.read_text())
    if not catalog:
        raise ValueError("empty event catalog")
    for event in catalog:
        merge("events", event, stamp)
    replaced = withdrawn | {c["competitionId"] for c in selected}
    for name in ("rounds", "results"):
        tables[name] = {k: r for k, r in tables[name].items() if r["competition_id"] not in replaced}
    live_people = {}
    for entry in sorted(details, key=lambda e: e["fetched"]):
        data = entry["data"]
        contest = data["contest"].copy()
        cid = contest["competitionId"]
        rid = str(contest["id"])
        if rid in tables["contests"] and tables["contests"][rid]["competition_id"] != cid:
            raise ValueError(f"contest identity collision: {cid}")
        if cid in baseline and baseline[cid]["id"] != rid:
            raise ValueError(f"unexpected upstream identity change: {cid}")
        merge("contests", contest, stamp)
        for person in data["persons"]:
            if "wcaId" in person:
                live_people[str(person["id"])] = person["wcaId"]
        for name in ("persons", "rounds", "results"):
            for item in data[name]:
                merge(name, item, stamp)
    reconcile_wca_ids(tables["persons"], live_people)
    for name, rows in tables.items():
        with (args.export / f"export_{name}.csv").open("w", newline="") as dst:
            writer = csv.DictWriter(dst, fieldnames=headers[name], lineterminator="\n")
            writer.writeheader()
            writer.writerows(rows.values())
    if {r["competition_id"] for r in tables["contests"].values()} != online_ids or len(tables["contests"]) != len(index):
        raise ValueError("prepared contest list does not match the current public index")
    with withdrawals.open("w", newline="") as dst:
        writer = csv.writer(dst)
        writer.writerow(["competition_id"])
        writer.writerows([cid] for cid in sorted(withdrawn))
    # Retain known IDs so a retried bundle can also certify a prior withdrawal.
    index_tmp = last_index.with_suffix(".tmp")
    index_tmp.write_text(json.dumps(sorted(online_ids | withdrawn)))
    index_tmp.replace(last_index)
    (args.export / "live-sync.json").write_text(json.dumps({
        "version": 1, "snapshot": snapshot, "started": started,
        "competitions": len(index), "refreshed": len(selected),
    }))
    print("Prepared", {k: len(v) for k, v in tables.items()}, flush=True)


if __name__ == "__main__":
    main()
