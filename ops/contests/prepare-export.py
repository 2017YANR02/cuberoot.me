"""Extract a validated public CSV base. Never reuse an earlier freshness marker."""
import argparse
import csv
import hashlib
import json
import shutil
import subprocess
import sys
from datetime import date, datetime, timezone
from pathlib import Path
from zipfile import BadZipFile, ZipFile

EXPORT = "https://cubingcontests.com/api/default/export/v1/csv"
TABLES = ("events", "contests", "persons", "rounds", "results")
UNAVAILABLE = 75


def fetch(url, dest):
    subprocess.run(["curl", "-fsSL", "--retry", "3", "--connect-timeout", "15",
                    "--max-time", "300", url, "-o", str(dest)], check=True)


def extract(archive, dest, *, recovery=False, expected_date=None):
    with ZipFile(archive) as bundle:
        names = bundle.namelist()
        required = ["metadata.json", *(f"export_{name}.csv" for name in TABLES)]
        if recovery:
            required.extend(["live-sync.json", "withdrawn.csv"])
        if any(names.count(name) != 1 or not bundle.getinfo(name).file_size for name in required):
            raise ValueError("missing, empty or duplicate export member")
        meta = json.loads(bundle.read("metadata.json"))
        snapshot = date.fromisoformat(meta["export_date"])
        if (meta["export_format_version"] != "v1" or snapshot > datetime.now(timezone.utc).date()
                or (expected_date and snapshot != expected_date)):
            raise ValueError("unsupported or mismatched export snapshot")
        if recovery:
            sync = json.loads(bundle.read("live-sync.json"))
            started = datetime.fromisoformat(sync["started"].replace("Z", "+00:00"))
            if (sync["version"] != 1 or sync["snapshot"] != snapshot.isoformat()
                    or not snapshot <= started.date() or started > datetime.now(timezone.utc)
                    or sync["competitions"] < 1):
                raise ValueError("invalid recovery marker")
        elif "live-sync.json" in names:
            raise ValueError("a prepared bundle is not a raw upstream export")
        # Only copy known regular files. An old live-sync.json can never reach the output.
        dest.mkdir(exist_ok=True)
        for name in required:
            if name != "live-sync.json":
                with bundle.open(name) as src, (dest / name).open("wb") as dst:
                    shutil.copyfileobj(src, dst)
        if recovery:
            csv.field_size_limit(16 * 1024 * 1024)
            with (dest / "export_contests.csv").open(newline="") as src:
                ids = [r["competition_id"] for r in csv.DictReader(src)]
            if len(ids) != sync["competitions"] or len(set(ids)) != len(ids) or not all(ids):
                raise ValueError("incomplete recovery competition list")
            print(f"::warning::Using imported CSV base from {started.isoformat()}. Refreshing live contests.")


def prepare(cache, dest):
    meta = dest.parent / "meta.json"
    fetch(EXPORT + "?metadataOnly=true", meta)
    snapshot = date.fromisoformat(json.loads(meta.read_bytes())["exportDate"][:10])
    key = hashlib.sha256(meta.read_bytes()).hexdigest()
    base = cache / (key + ".zip")
    if base.is_file():
        try:
            extract(base, dest, expected_date=snapshot)
            return
        except (BadZipFile, ValueError, KeyError) as error:
            print(f"::warning::Ignoring damaged export cache: {error}")
    raw = dest.parent / "upstream.zip"
    fetch(EXPORT, raw)
    extract(raw, dest, expected_date=snapshot)
    shutil.move(raw, base)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("cache", type=Path)
    parser.add_argument("dest", type=Path)
    parser.add_argument("--recovery", type=Path)
    args = parser.parse_args()
    if args.recovery:
        extract(args.recovery, args.dest, recovery=True)
    else:
        try:
            prepare(args.cache, args.dest)
        except (subprocess.CalledProcessError, BadZipFile, ValueError, KeyError) as exc:
            print(f"::warning::Cannot obtain the upstream CSV base: {exc}", file=sys.stderr)
            sys.exit(UNAVAILABLE)
