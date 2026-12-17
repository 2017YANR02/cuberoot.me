#!/usr/bin/env bash
set -euo pipefail

db_dir=/var/lib/cuberoot-geoip
month="$(date -u +%Y-%m)"
database="$db_dir/dbip-city-lite.mmdb"
url="https://download.db-ip.com/free/dbip-city-lite-${month}.mmdb.gz"

install -d -m 0755 "$db_dir"
# The new monthly database may not be available on the first scheduled run.
# Retry later in the month without downloading a verified copy twice.
if [[ -s "$database" && "$(date -ur "$database" +%Y-%m)" == "$month" ]] &&
  mmdblookup --file "$database" --ip 8.8.8.8 country iso_code >/dev/null; then
  echo "City database is current for $month"
  exit 0
fi

candidate="$(mktemp "$db_dir/dbip-city-lite.mmdb.XXXXXXXX")"
trap 'rm -f -- "$candidate"' EXIT
curl --fail --location --connect-timeout 20 --max-time 600 --retry 3 --retry-delay 30 "$url" | gzip --decompress --stdout > "$candidate"
mmdblookup --file "$candidate" --ip 8.8.8.8 country iso_code >/dev/null
chmod 0644 "$candidate"
mv -f "$candidate" "$database"
