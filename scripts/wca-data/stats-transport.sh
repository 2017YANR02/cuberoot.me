# Called from GitHub Actions Bash steps. Preserve stdout for receipt and disk probes.
stats_transport() {
  local status=0 errors
  errors=$(mktemp "$RUNNER_TEMP/stats-transport.XXXXXX") || return 1
  "$@" 2>"$errors" || status=$?
  cat "$errors" >&2
  if (( status != 0 )) && ! grep -Eiq 'permission denied|host key verification failed|bad permissions|no space left on device|disk quota exceeded' "$errors"; then
    if [[ "$status" == 255 || ( "$1" == timeout && ( "$status" == 124 || "$status" == 137 ) ) ]] ||
       { [[ "$1" != ssh ]] && grep -Eiq 'connection (timed out|reset|closed|refused)|broken pipe|network is unreachable|no route to host|temporary failure in name resolution' "$errors"; }; then
      echo 'WCA_TRANSFER_FAILED=true' >> "$GITHUB_ENV"
    fi
  fi
  rm -f -- "$errors"
  return "$status"
}
