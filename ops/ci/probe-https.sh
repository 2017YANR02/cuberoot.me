#!/usr/bin/env bash
# Pass one -o FILE URL pair per GET. One curl process shares DNS and TLS
# connections across the batch. Callers validate files only after success.
set -euo pipefail
for attempt in 1 2 3; do
  if codes=$(curl -fsS --fail-early --proto '=https' --user-agent 'CubeRoot/1.0 (release-check)' --connect-timeout 5 --max-time 20 \
      -w '%{http_code}\n' "$@"); then
    while read -r code; do
      if [[ "$code" != 200 ]]; then
        echo "Unexpected probe HTTP status: $code" >&2
        exit 1
      fi
    done <<< "$codes"
    exit 0
  else
    status=$?
  fi
  # Production curl predates --retry-all-errors. Only retry host resolution.
  if [[ "$status" != 6 || "$attempt" == 3 ]]; then exit "$status"; fi
  echo "DNS lookup failed on attempt $attempt, retrying HTTPS checks" >&2
  sleep "$attempt"
done
