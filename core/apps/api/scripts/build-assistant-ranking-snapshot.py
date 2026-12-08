"""Build an optional local Agent ranking snapshot from one official WCA TSV v2 export."""
import argparse
import csv
import json
import os
import tempfile
import unicodedata
from collections import Counter, defaultdict
from datetime import date, timedelta
from io import TextIOWrapper
from pathlib import Path
from zipfile import ZipFile


def table(archive, name):
    with archive.open(f"WCA_export_{name}.tsv") as raw:
        yield from csv.DictReader(TextIOWrapper(raw, encoding="utf-8"), delimiter="\t", quoting=csv.QUOTE_NONE)


def build(archive):
    imported = json.loads(archive.read("metadata.json"))["export_date"]
    competitions = {}
    recent_from = (date.fromisoformat(imported[:10]) - timedelta(days=120)).isoformat()
    recent_competitions = {}
    recent_winners = defaultdict(list)
    host = {}
    for row in table(archive, "competitions"):
        if row["cancelled"] == "0":
            end = date(*(int(row[k]) for k in ("end_year", "end_month", "end_day")))
            if recent_from <= end.isoformat() <= imported[:10]:
                recent_competitions[row["id"]] = [end.isoformat(), row["name"]]
            host[row["id"]] = row["country_id"]
            competitions[row["id"]] = (int(row["year"]), end.isoformat())

    # Intern person IDs to keep distinct attendance pairs compact during the scan.
    people = {r["wca_id"]: r["name"] for r in table(archive, "persons") if r["sub_id"] == "1"}
    person_ids = list(people)
    indices = {person: i for i, person in enumerate(person_ids)}
    attendance = defaultdict(set)
    wins = defaultdict(set)
    cn_host = defaultdict(set)
    cn_rep = defaultdict(set)
    for row in table(archive, "results"):
        comp = row["competition_id"]
        if comp not in competitions:
            continue
        person = row["person_id"]
        person_index = indices[person]
        attendance[comp].add(person_index)
        key = str(competitions[comp][0]) + "/" + row["event_id"]
        if host[comp] == "China":
            cn_host[key].add(person_index)
        if row["person_country_id"] == "China":
            cn_rep[key].add(person_index)
        if row["event_id"] == "333" and row["pos"] == "1" and row["round_type_id"] in ("c", "f") and int(row["best"]) > 0:
            wins[comp].add(person)
            if comp in recent_competitions:
                recent_winners[comp].append(person)

    totals = defaultdict(Counter)
    for comp, participants in attendance.items():
        totals[competitions[comp][0]].update(participants)
    best = {}
    for year in sorted(totals):
        for person, count in totals[year].items():
            if person not in best or count > best[person][1]:
                best[person] = (year, count)
    leaders = sorted(best, key=lambda p: (-best[p][1], person_ids[p]))[:20]
    daily = defaultdict(Counter)
    for comp, winners in wins.items():
        daily[competitions[comp][1]].update(winners)
    # Count letters of the published Roman name only. Ignore spaces, punctuation
    # and the parenthesized local name; do not count part of a non-Latin name.
    shortest = []
    minimum = None
    for pid, name in people.items():
        letters = [c for c in unicodedata.normalize("NFD", name.split("(")[0]) if c.isalpha()]
        if not letters or any("LATIN" not in unicodedata.name(c, "") for c in letters):
            continue
        n = len(letters)
        if minimum is None or n < minimum:
            minimum, shortest = n, []
        if n == minimum:
            shortest.append([pid, name])
    return {"recentThreeFinals": {"from": recent_from, "competitions": {comp: [*recent_competitions[comp], sorted(ids)] for comp, ids in recent_winners.items()}},
            "chinaParticipants": {"host": {k: len(v) for k,v in cn_host.items()},
                                 "represented": {k: len(v) for k,v in cn_rep.items()}},
            "shortestRomanName": {"length": minimum, "people": sorted(shortest)},
            "version": 1, "importedAt": imported, "annual": [
        {"wca_id": person_ids[p], "name": people[person_ids[p]], "year": best[p][0], "competitions": best[p][1]} for p in leaders
    ], "wins": dict(daily), "names": {p: people[p] for winners in wins.values() for p in winners}}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("export", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    with ZipFile(args.export) as archive:
        snapshot = build(archive)
    if not snapshot["wins"] or len(snapshot["annual"]) < 3:
        raise ValueError("Incomplete WCA export")
    with tempfile.NamedTemporaryFile("w", dir=args.output.parent, delete=False, encoding="utf-8") as out:
        json.dump(snapshot, out, ensure_ascii=False, separators=(",", ":"))
    os.replace(out.name, args.output)
