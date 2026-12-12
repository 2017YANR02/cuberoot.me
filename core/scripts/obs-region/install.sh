#!/bin/zsh
set -eu
cd "${0:A:h}"
obs="${OBS_APP:-/Applications/OBS.app}"
version=$(plutil -extract CFBundleShortVersionString raw "$obs/Contents/Info.plist")
[[ "$version" == 33.* ]] || { echo "Requires OBS Studio 33.x"; exit 1; }
plugins="$HOME/Library/Application Support/obs-studio/plugins"
mkdir -p "$plugins"
stage=$(mktemp -d "$plugins/.region.XXXXXX")
trap 'rm -rf -- "$stage"' EXIT
xcrun clang -O2 -Wall -fobjc-arc wake.m -framework AppKit -framework Carbon -o "$stage/RegionWake"
codesign --verify --strict "$stage/RegionWake"
name=cuberoot-region
bundle="$stage/$name.plugin"
mkdir -p "$bundle/Contents/MacOS" "$bundle/Contents/Resources"
frameworks="$obs/Contents/Frameworks"
xcrun clang -O2 -Wall -fobjc-arc -fblocks -bundle region.m -framework Carbon -framework AppKit -framework CoreGraphics -F"$frameworks" -framework libobs "$frameworks/obs-frontend-api.dylib" -Wl,-rpath,@executable_path/../Frameworks -o "$bundle/Contents/MacOS/$name"
plist="$bundle/Contents/Info.plist"
plutil -create xml1 "$plist"
for item in CFBundleIdentifier:me.cuberoot.obs-region CFBundleExecutable:$name CFBundleName:$name CFBundleVersion:1 CFBundleShortVersionString:1.0.0 CFBundlePackageType:BNDL; do
    plutil -insert "${item%%:*}" -string "${item#*:}" "$plist"
done
codesign -s - --force "$bundle"
codesign --verify --strict "$bundle"
dest="$plugins/$name.plugin"
if [[ -e "$dest" ]]; then
    [[ ! -L "$dest" && "$(plutil -extract CFBundleIdentifier raw "$dest/Contents/Info.plist")" == me.cuberoot.obs-region ]]
    mv "$dest" "$stage/previous"
fi
mv "$bundle" "$dest" || { [[ ! -d "$stage/previous" ]] || mv "$stage/previous" "$dest"; exit 1; }

# This job belongs to the region plugin, independent of clipboard preferences.
label=me.cuberoot.obs-region-wake
support="$HOME/Library/Application Support/CubeRoot/OBS Region"
agents="$HOME/Library/LaunchAgents"
mkdir -p "$support" "$agents" "$HOME/Library/Logs/CubeRoot"
job="$agents/$label.plist"
if [[ -e "$job" ]]; then
    [[ ! -L "$job" && "$(plutil -extract Label raw "$job")" == "$label" ]] || exit 1
fi
config="$stage/wake.plist"
plutil -create xml1 "$config"
plutil -insert Label -string "$label" "$config"
plutil -insert ProgramArguments -array "$config"
plutil -insert ProgramArguments.0 -string "$support/RegionWake" "$config"
plutil -insert ProgramArguments.1 -string "$obs" "$config"
plutil -insert LimitLoadToSessionType -string Aqua "$config"
plutil -insert RunAtLoad -bool true "$config"
plutil -insert KeepAlive -bool true "$config"
plutil -insert StandardErrorPath -string "$HOME/Library/Logs/CubeRoot/obs-region-wake.log" "$config"
plutil -lint "$config"
domain="gui/$(id -u)"
if launchctl print "$domain/$label" >/dev/null 2>&1; then
    launchctl bootout "$domain/$label"
fi
mv "$stage/RegionWake" "$support/RegionWake"
mv "$config" "$job"
launchctl bootstrap "$domain" "$job"
