#!/usr/bin/env bash
set -euo pipefail
scripts="$(cd "$(dirname "$0")" && pwd)"
cache="${1:?cache directory}"
output="${2:?absolute output zip path}"
mkdir -p "$cache"
stage="$(mktemp -d)"
trap 'rm -rf "$stage"' EXIT
api=https://cubingcontests.com/api/default
fetch() { curl -fsSL --retry 3 --max-time 300 "$1" -o "$2"; }
if [[ -n "${3:-}" ]]; then
  python3 "$scripts/prepare-export.py" "$cache" "$stage/export" --recovery "$3"
else
  python3 "$scripts/prepare-export.py" "$cache" "$stage/export"
fi
fetch "$api/events" "$stage/events.json"
node "$scripts/extract-event-categories.mjs" "$stage/events.json" "$stage/export/export_event_categories.csv"
python3 "$scripts/prepare-live-data.py" "$stage/export" "$stage/events.json" "$cache/details"
(cd "$stage/export" && zip -q "$stage/prepared.zip" export_*.csv metadata.json live-sync.json withdrawn.csv)
mv "$stage/prepared.zip" "$output"
