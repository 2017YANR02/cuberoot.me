#!/usr/bin/env bash
# Run from the client workspace on a disposable Linux builder. Copy outside
# the checkout so missing dependencies cannot resolve via the build tree.
set -euo pipefail
scratch=$(mktemp -d)
cleanup() {
  if [[ -n ${server:-} ]]; then
    kill "$server" 2>/dev/null || true
    wait "$server" || true
  fi
  rm -rf -- "$scratch"
}
trap cleanup EXIT
cp -a --reflink=auto .next/standalone "$scratch/release"
mapfile -t entries < <(find "$scratch/release" -type f -name server.js ! -path '*/node_modules/*')
[[ ${#entries[@]} == 1 ]] || { echo 'Expected one standalone server'; exit 1; }
cd "$(dirname "${entries[0]}")"
unset NODE_PATH
node -e 'const sharp=require("node:module").createRequire(require.resolve("next/package.json"))("sharp")
  sharp({create:{width:1,height:1,channels:3,background:"red"}}).png().toBuffer().catch(e=>{console.error(e);process.exitCode=1})'
PORT=3002 HOSTNAME=127.0.0.1 NODE_ENV=production node server.js &
server=$!
for lang in en zh; do
  status=$(curl -sS --max-time 8 --retry 8 --retry-connrefused --retry-delay 1 \
    -H 'X-Cuberoot-CN-Exempt: 1' "http://127.0.0.1:3002/$lang/" -o "$scratch/$lang.html" -w '%{http_code}')
  kill -0 "$server"
  [[ "$status" == 200 ]] && grep -q 'landing-page' "$scratch/$lang.html" || {
    echo "$lang homepage did not render (HTTP $status)"
    exit 1
  }
  echo "$lang standalone homepage OK"
done
