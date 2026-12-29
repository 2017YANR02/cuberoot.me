#!/bin/zsh
set -eu -o pipefail
cd "${0:A:h}"
link=(/usr/bin/ssh -T -o BatchMode=yes -o StrictHostKeyChecking=yes -o ConnectTimeout=5 -o BindInterface=bridge0 -o HostName=192.168.248.2 mini)
stage=$(mktemp -d)
trap 'rm -rf -- "$stage"' EXIT
app="$stage/CubeRoot Mini.app"
mkdir -p "$app/Contents/"{MacOS,Resources,Helpers}
xcrun swiftc -O ../desktop-bridge/ImageClipboard.swift -o "$app/Contents/Helpers/ImageClipboard"
xcrun swiftc -O -import-objc-header Bridge.h MiniPrimary.swift -o "$app/Contents/Helpers/MiniPrimary"
xcrun clang -O2 -Wall -fobjc-arc -c WindowsSwipe.m -o "$stage/WindowsSwipe.o"
xcrun swiftc -O -import-objc-header Bridge.h Protocol.swift WindowDrag.swift Input.swift Capture.swift WindowsOutput.swift Host.swift "$stage/WindowsSwipe.o" -o "$app/Contents/MacOS/CubeRootMini"
cp relay.py autocast.py ../desktop-bridge/projection.py "$app/Contents/Resources/"
cp ../../assets/brand/CubeRoot-Dev.icns "$app/Contents/Resources/"
plist="$app/Contents/Info.plist"
plutil -create xml1 "$plist"
function setting() { plutil -insert "$1" -string "$2" "$plist"; }
setting CFBundleName "CubeRoot Mini"
setting CFBundleIdentifier me.cuberoot.dev.mini-host
setting CFBundlePackageType APPL
setting CFBundleExecutable CubeRootMini
setting CFBundleIconFile CubeRoot-Dev.icns
setting CFBundleVersion 5
setting CFBundleShortVersionString 1.4
setting NSScreenCaptureUsageDescription "通过雷雳将桌面和可选的系统声音传到 MacBook Pro，或通过网线将桌面投到 Windows。"
plutil -insert LSUIElement -bool YES "$plist"
# Keep a stable signing identity across updates when available.
identity=${MINI_SIGN_IDENTITY:-}
if [[ -z "$identity" ]]; then
    identity=$(security find-identity -v -p codesigning | awk '/"Apple Development:/ {id=$2; n++} END {if(n==1) print id}')
fi
if [[ -z "$identity" || "$identity" == "-" ]]; then
    echo "需要固定的开发签名。请通过 MINI_SIGN_IDENTITY 指定本机签名证书，未替换 Mini 上的程序。" >&2
    exit 1
fi
codesign --force --timestamp=none --sign "$identity" "$app/Contents/Helpers/ImageClipboard"
codesign --force --timestamp=none --sign "$identity" "$app/Contents/Helpers/MiniPrimary"
codesign --force --timestamp=none --sign "$identity" "$app"
codesign --verify --strict "$app"
# Auto-casting is configured separately and only refreshed if already installed.
COPYFILE_DISABLE=1 tar -C "$stage" -cf - 'CubeRoot Mini.app' | "${link[@]}" '
set -eu
test "$(stat -f %Su /dev/console)" = "$(id -un)"
cd "$HOME/Applications"
dst="CubeRoot Mini.app"
if test -e "$dst"; then
    test ! -L "$dst"
    test "$(plutil -extract CFBundleIdentifier raw -o - "$dst/Contents/Info.plist")" = me.cuberoot.dev.mini-host
    if pgrep -x CubeRootMini >/dev/null; then echo "Disconnect CubeRoot Mini first" >&2; exit 1; fi
fi
tmp=$(mktemp -d .mini-install.XXXXXXXX)
tar -C "$tmp" -xf -
codesign --verify --strict "$tmp/$dst"
if test -d "$dst"; then
    # Check mutual compatibility using the signed requirements themselves.
    # Refuse an accidental certificate switch or ad-hoc build before replacing
    # an authorized helper. The existing bundle remains in place on failure.
    requirement() { codesign -dr - "$1" 2>&1 | sed -n "s/^designated => //p"; }
    old=$(requirement "$dst")
    new=$(requirement "$tmp/$dst")
    if ! test -n "$old" || ! test -n "$new" ||
       ! codesign --verify --strict -R="$old" "$tmp/$dst" ||
       ! codesign --verify --strict -R="$new" "$dst"; then
        echo "签名身份不兼容，已保留当前版本。请使用最初的开发证书。" >&2
        rm -rf -- "$tmp"
        exit 1
    fi
    mv "$dst" "$tmp/previous.app"
fi
if ! mv "$tmp/$dst" "$dst"; then
    if test -d "$tmp/previous.app"; then mv "$tmp/previous.app" "$dst"; fi
    exit 1
fi
if test -d "$tmp/previous.app"; then
    mkdir -p "$HOME/Library/Application Support/CubeRoot Mini"
    mv "$tmp/previous.app" "$HOME/Library/Application Support/CubeRoot Mini/backup-$(date +%s).bundle"
fi
rmdir "$tmp"
codesign --verify --strict "$dst"
label=me.cuberoot.mini-studio
if launchctl print "gui/$(id -u)/$label" >/dev/null 2>&1; then
    launchctl kickstart -k "gui/$(id -u)/$label"
fi
echo "Installed CubeRoot Mini"
'
