#!/usr/bin/env bash
# Both the early probe and the actual apply take the same host lock.
set -euo pipefail
mode=$1 number=$2 batch=$3 stage=$4 base=$5 digest=$6
[[ "$mode" == probe || "$mode" == apply ]]
[[ "$number" =~ ^[1-9][0-9]*$ && "$base" =~ ^[0-9]+$ && "$digest" =~ ^[a-f0-9]{64}$ ]]
case "$batch" in
  history) tag=historical_ranks_apply ;;
  extra) tag=wca_stats_extra_apply ;;
  *) exit 2 ;;
esac
[[ "$stage" =~ ^/tmp/cuberoot-stats-[0-9]+-[0-9]+-(history|extra)$ && "$stage" == *-"$batch" ]]
if [[ "$mode" == apply ]]; then trap 'rm -rf -- "$stage"' EXIT; fi
state=/var/lib/cuberoot-stats-import
mkdir -p -m 700 "$state"
exec 9>"$state/lock"
flock -w 1800 9
latest=0
if [[ -f "$state/run-number" ]]; then read -r latest < "$state/run-number"; fi
if (( number < latest )); then
  echo "Import $number was superseded by $latest" >&2
  exit 1
fi

db=/usr/local/bin/dump_fingerprints.sh
id="$number:$digest"
match="key = 'saved_import_$batch' AND value::jsonb->>'id' = '$id'"
receipt_status() {
  "$db" <<< "SELECT COALESCE((SELECT CASE WHEN value::jsonb ? 'vacuum' THEN 'maintenance' ELSE 'complete' END
             FROM meta_historical WHERE $match), 'pending');"
}
complete_maintenance() {
  "$db" <<< "UPDATE meta_historical SET value = (value::jsonb - 'vacuum')::text WHERE $match;"
}
case "$(receipt_status)" in
  complete) echo complete; exit 0 ;;
  maintenance)
    # The payload and receipt committed together. Repeat only the recorded VACUUMs.
    "$db" <<SQL
SELECT format('VACUUM (ANALYZE) %I', table_name)
FROM meta_historical CROSS JOIN LATERAL jsonb_array_elements_text(value::jsonb->'vacuum') AS t(table_name)
WHERE $match
\gexec
SQL
    complete_maintenance
    echo complete
    exit 0 ;;
  pending) ;;
  *) echo "Could not verify database receipt" >&2; exit 1 ;;
esac
if [[ "$batch" == extra ]]; then
  version=$("$db" <<< "SELECT COALESCE((SELECT (value::jsonb->>'version')::bigint FROM meta_historical WHERE key = 'saved_import_extra'), 0);")
  [[ "$version" == "$base" ]] || { echo "Saved delta used version $base, current version is $version" >&2; exit 1; }
fi
if [[ "$mode" == probe ]]; then echo pending; exit 0; fi

# Fail before mutation if a legacy payload cannot record its own commit.
grep -Fxq -- "-- saved-import-v1: $batch" "$stage/load.sql"
printf '%s\n' "$number" > "$state/run-number.next"
mv "$state/run-number.next" "$state/run-number"
export PGOPTIONS="${PGOPTIONS:-} -c cuberoot.import_id=$id -c cuberoot.import_version=$((base + 1))"
/usr/local/bin/apply_load.sh "$stage" "$tag"
[[ "$(receipt_status)" == maintenance ]] || { echo 'Import finished without its database receipt' >&2; exit 1; }
complete_maintenance
