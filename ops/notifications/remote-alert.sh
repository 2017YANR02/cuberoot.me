#!/usr/bin/env bash
set -euo pipefail
umask 077
identity=$(mktemp)
known=$(mktemp)
trap 'rm -f "$identity" "$known"' EXIT
printf '%s\n' "$ALERT_SSH_KEY" > "$identity"
printf '%s\n' "$ALERT_KNOWN_HOSTS" > "$known"
jq -nc --arg title "$1" --arg body "${2:0:1500}" --arg key "$GITHUB_RUN_ID:$1" '{title:$title,body:$body,key:$key}' |
  ssh -o BatchMode=yes -o ConnectTimeout=8 -o IdentitiesOnly=yes -o StrictHostKeyChecking=yes \
    -o UserKnownHostsFile="$known" -i "$identity" "$ALERT_SSH_TARGET" /usr/local/bin/cuberoot-enqueue-alert
