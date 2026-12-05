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
fetch "$api/export/v1/csv?metadataOnly=true" "$stage/meta.json"
# The export filename changes even for a replacement on the same date.
key="$(sha256sum < "$stage/meta.json" | cut -d' ' -f1)"
base="$cache/$key.zip"
if [[ ! -s "$base" ]]; then
  fetch "$api/export/v1/csv" "$stage/upstream.zip"
  unzip -tq "$stage/upstream.zip"
  mv "$stage/upstream.zip" "$base"
fi
unzip -q "$base" -d "$stage/export"
fetch "$api/events" "$stage/events.json"
node "$scripts/extract-event-categories.mjs" "$stage/events.json" "$stage/export/export_event_categories.csv"
python3 "$scripts/prepare-live-data.py" "$stage/export" "$stage/events.json" "$cache/details"
(cd "$stage/export" && zip -q "$stage/prepared.zip" export_*.csv metadata.json live-sync.json withdrawn.csv)
mv "$stage/prepared.zip" "$output"
