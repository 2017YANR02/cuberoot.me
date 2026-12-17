#!/bin/zsh
set -eu -o pipefail
cd "${0:A:h}"
out=${1:a}
[[ -d "$out" && ! -e "$out/CubeRoot Dev.app" ]] || { echo "Select a new output folder"; exit 1; }
stage=$(mktemp -d "$out/.share.XXXXXXXX")
trap 'rm -rf -- "$stage"' EXIT
app="$stage/CubeRoot Dev.app"
mkdir -p "$app/Contents/MacOS" "$app/Contents/Resources"
mkdir -p "$app/Contents/Library/LaunchAgents"
agent="$app/Contents/Library/LaunchAgents/me.cuberoot.dev.transfers.finder-transfers.plist"
cp me.cuberoot.dev.finder-transfers.plist "$agent"
plutil -replace Label -string me.cuberoot.dev.transfers.finder-transfers "$agent"
for arch in arm64 x86_64; do
    xcrun swiftc -O -D SHARE -target "${arch}-apple-macos14.0" file-transfers.swift finder-transfers.swift shared-transfer-app.swift -o "$stage/$arch"
    xcrun swiftc -O -parse-as-library -D SHARE -D TRANSFER_PANEL -target "${arch}-apple-macos14.0" file-transfers.swift finder-transfers.swift -o "$stage/helper-$arch"
done
xcrun lipo -create "$stage/helper-arm64" "$stage/helper-x86_64" -output "$app/Contents/MacOS/TransferProgress"
xcrun lipo -create "$stage/arm64" "$stage/x86_64" -output "$app/Contents/MacOS/Launch"
cp ../assets/brand/CubeRoot-Dev.icns "$app/Contents/Resources/"
plist="$app/Contents/Info.plist"
plutil -create xml1 "$plist"
function setting() { plutil -insert "$1" -string "$2" "$plist"; }
setting CFBundleIdentifier me.cuberoot.dev.transfers
setting CFBundleExecutable Launch
setting CFBundleName "CubeRoot Dev"
setting CFBundlePackageType APPL
setting CFBundleVersion 3
setting CFBundleShortVersionString 1.2
setting CFBundleIconFile CubeRoot-Dev.icns
setting LSMinimumSystemVersion 14.0
setting NSLocalNetworkUsageDescription "连接你选择的共享文件夹，用于在设备之间传输文件。"
/bin/zsh package-transfer-progress.zsh "$app/Contents" me.cuberoot.dev.transfers -
codesign --force --sign - "$app"
codesign --verify --strict "$app"
mv "$app" "$out/"
