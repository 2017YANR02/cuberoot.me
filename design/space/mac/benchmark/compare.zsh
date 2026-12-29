#!/bin/zsh
# Three alternating samples. The debug bridge exists only in a disposable
# accessory app. Never load an installed app or the player's storage here.
set -eu
cd "$(dirname "$0")/../../../.."
bench=design/space/mac/benchmark
mkdir -p .tmp/cache .local-data/space
cache=$(mktemp -d .tmp/cache/space-review.XXXXXXXX)
out=$(mktemp -d .local-data/space/mac-compare.XXXXXXXX)
print "Measurements in $out"
bundle="$cache/SpaceReview.app/Contents"
world="$bundle/Resources/World"
mkdir -p "$bundle/MacOS" "$world"
cp "$bench/../Info.plist" "$bundle/"
plutil -replace CFBundleIdentifier -string me.cuberoot.space.review "$bundle/Info.plist"
xcrun swiftc -parse-as-library -swift-version 5 -D SPACE_REVIEW -O -target arm64-apple-macos15.0 \
    "$bench/.."/*.swift "$bench/Review.swift" -o "$bundle/MacOS/CubeSpace"
node core/packages/client/scripts/space-mac/build.mjs "$world" --assets
# Instrument only this measurement copy, after building both subjects.
python3 - "$world" <<'PATCH'
from pathlib import Path
import sys
chunk, = (Path(sys.argv[1])/'chunks').glob('SpacePage*.js')
source = chunk.read_text()
if 'this.composer.render(' not in source:
    raise ValueError('Cannot locate renderer in measurement copy')
chunk.write_text(source.replace('this.composer.render(', '(window.__world=this).composer.render('))
PATCH
run_test() {
  local name="$1" mode="$2"
  dest="$PWD/$out/$name"
  mkdir -p "$dest"
  ps -axo pid,ppid,rss,comm | awk '$4~/com[.]apple[.]WebKit[.](WebContent|GPU|Networking)$/{print $1}' > "$dest/before.txt"
  if [ "$mode" = "w" ]; then
    TIMEOUT=155 TRACE="$PWD/$bench/route.js" ROUTE='/zh/space?shanghai=northBund' DEST="$dest" "$bundle/MacOS/CubeSpace" >"$dest/mac.log" 2>&1 &
  else
    node "$bench/chromium.cjs" "$dest" "$world" >"$dest/log" 2>&1 &
  fi
  local game=$!
  while kill -0 "$game" 2>/dev/null; do
    # The baseline can be empty on a fresh login. NR == FNR would then
    # mistake every live process for a baseline entry.
    ps -axo pid,ppid,rss,comm | awk -v p="$game" -v mode="$mode" '
      FILENAME == ARGV[1] { seen[$1] = 1; next }
      {
        parent[$1] = $2
        rss[$1] = $3
        wk[$1] = $4 ~ /com[.]apple[.]WebKit[.](WebContent|GPU|Networking)$/
      }
      END {
        for (k in parent) {
          a = k
          d = 0
          while (a in parent && a != p && a > 1 && d++ < 8) a = parent[a]
          if (a == p || (mode == "w" && wk[k] && !(k in seen))) print k, parent[k], rss[k]
        }
      }' "$dest/before.txt" - >> "$dest/process-rss.txt"
    echo end >>"$dest/process-rss.txt"
    sleep 0.5
  done
  wait "$game"
  node -e 'let {summary:s,errors}=require(process.argv[1]);console.log(process.argv[1].split("/").at(-2),s.ready,s.fps.toFixed(1),s.p95.toFixed(1),s.max.toFixed(1),errors.length)' "$dest/measure.json"
}
run_test "city-w1" w
run_test "city-c1" c
run_test "city-c2" c
run_test "city-w2" w
run_test "city-w3" w
run_test "city-c3" c
python3 "$bench/report.py" "$out" city
