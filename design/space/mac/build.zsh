#!/bin/zsh
# Local Apple Silicon build. Never install, edit CubeRoot.app or contact a server.
set -eu
set -o pipefail
cd "$(dirname "$0")/../../.."
if [[ "$(uname -s)-$(uname -m)" != Darwin-arm64 ]]; then
    print -u2 "Cube Space requires an Apple Silicon Mac."
    exit 1
fi
sourceDir=design/space/mac
game=core/packages/client/scripts/space-mac
output=.local-data/space/mac
if [[ -n "${1:-}" ]]; then output="$1"; fi
if [[ "$output" != .local-data/space/* || "$output" == *..* ]]; then
    print -u2 "Choose a build folder under .local-data/space/."
    exit 1
fi
mkdir -p .tmp/cache "$output"
stage="$(mktemp -d .tmp/cache/space-mac.XXXXXXXX)"
app="$stage/魔方空间.app"
dest="$output/魔方空间.app"
# Keep an existing snapshot usable until the new one has passed signing and
# verification. Never move a running app away from its offline world.
requireClosedGame() {
    if [[ -e "$dest" ]] && pgrep -f -q "/魔方空间.app/Contents/MacOS/CubeSpace"; then
        print -u2 "Quit the previous local version of Cube Space before replacing it."
        exit 1
    fi
}
requireClosedGame
mkdir -p "$app/Contents"/{MacOS,Resources}
cp "$sourceDir/Info.plist" "$app/Contents/"
plutil -lint "$app/Contents/Info.plist"
xcrun swiftc -parse-as-library -swift-version 5 -O -target arm64-apple-macos15.0 \
    "$sourceDir"/*.swift -o "$app/Contents/MacOS/CubeSpace"
node "$sourceDir/icon.mjs" "$stage/Space.iconset"
iconutil -c icns "$stage/Space.iconset" -o "$app/Contents/Resources/Space.icns"
cp "$sourceDir/benchmark/soak.js" "$app/Contents/Resources/"
node "$game/build.mjs" "$app/Contents/Resources/World" --assets
# APFS also clones mode bits. None of the game assets are executables.
# Keep owner-only assets private and leave the source files untouched.
find "$app/Contents/Resources" -type f -exec chmod a-x {} +
# APFS clonefile may inherit Finder attributes. Remove these only on the copy.
xattr -dr com.apple.FinderInfo "$app" 2>/dev/null || true
xattr -dr com.apple.ResourceFork "$app" 2>/dev/null || true
codesign --sign - --timestamp=none "$app"
codesign --verify --strict --deep "$app"
# The game can be launched while cloning and verifying the world.
requireClosedGame
if [[ -e "$dest" ]]; then
    backup="$output/previous-$(date -u +%Y%m%dT%H%M%SZ)"
    mkdir "$backup"
    mv "$dest" "$backup/"
    print "Previous snapshot: $backup"
fi
mv "$app" "$dest"
print "Local game: $PWD/$dest"
