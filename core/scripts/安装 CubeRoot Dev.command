#!/bin/zsh
set -eu -o pipefail

repo=${0:A:h:h:h}
applications=${1:-"$HOME/Applications"}
applications=${applications:a}
automatic=${2:-}
name="CubeRoot Dev"
bundle_id=me.cuberoot.mobile-live-launcher
source_file=core/scripts/mobile-live-launcher.swift
if [[ "$automatic" == --deskpet-server ]]; then
  name="CubeRoot Local Server"
  bundle_id=me.cuberoot.deskpet-local-server
  source_file=core/scripts/deskpet-server-url.swift
fi
app="$applications/$name.app"
lsregister=/System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support/lsregister

if [[ "$(uname -s)" != Darwin ]]; then
  print -u2 "请在 Mac 上安装 CubeRoot Dev。"
  exit 1
fi
if [[ "$automatic" != --deskpet-server ]] && { ! command -v node >/dev/null || ! command -v pnpm >/dev/null; }; then
  print -u2 "请先按 docs/contributing/local-setup.md 配置 Node.js 和 pnpm，再运行安装器。"
  exit 1
fi
mkdir -p "$applications"
# Serialize manual installs and simultaneous Finder opens against the same bundle.
zmodload zsh/system
lock="$applications/.cuberoot-dev-install.lock"
: >> "$lock"
zsystem flock -t 120 -f lock_fd "$lock"

cd "$repo"
icon=core/assets/brand/CubeRoot-Dev.icns
inputs=( "core/scripts/${0:t}" "$source_file" core/scripts/start-local-server.swift "$icon" )
workspace_panel=core/vendor/app-foundation/desktop-workspace-0.1.3.tar.gz
device_images=(
  core/packages/client/public/images/dev/infrastructure/alienware-m17-r4.webp
  core/packages/client/public/images/dev/infrastructure/macbook-pro-16-proled-xdr-m5-max-space-black.png
  core/packages/client/public/images/dev/infrastructure/mac-mini-m5-pro.webp
  core/packages/client/public/images/dev/infrastructure/studio-display-xdr-height-stand.webp
)
marks=( core/packages/client/public/icons/CubeRoot-mark{,-dark}.svg )
# Pinned npm distributions. Keep the launcher installable before pnpm install.
xterm=core/vendor/xterm-xterm-6.0.0.tgz
fit=core/vendor/xterm-addon-fit-0.11.0.tgz
graphemes=core/vendor/xterm-addon-unicode-graphemes-0.4.0.tgz
if [[ "$automatic" != --deskpet-server ]]; then inputs+=( "$xterm" "$fit" "$graphemes" core/scripts/workbench-terminal.html core/scripts/video-fps-finder.swift core/scripts/video-fps.swift core/scripts/video-fps-panel.swift core/scripts/video-upload.swift core/scripts/workbench-terminal.swift core/scripts/scramble-stats-panel.swift core/scripts/window-drag-assist.swift core/scripts/mini-desktop/WindowDrag.swift core/scripts/obs-clipboard.swift "$workspace_panel" core/scripts/workbench-staff-login.swift core/scripts/workbench-scrolling.swift core/scripts/mini-desktop/StudioCasting.swift core/scripts/desktop-devices.swift core/scripts/desktop-device-map.swift core/scripts/file-transfers.swift core/scripts/windows-projection.swift core/scripts/mini-desktop/Protocol.swift core/scripts/mini-desktop/Sound.swift core/scripts/mini-desktop/Viewer.swift core/scripts/mini-desktop/SharedPointer.swift core/scripts/dev-workbench/build-theme-motion.mjs core/packages/app-ui/src/appearance.css "${marks[@]}" "${device_images[@]}" ); fi
function revision() { /usr/bin/shasum -a 256 "${inputs[@]}" | /usr/bin/shasum -a 256 | /usr/bin/cut -d ' ' -f 1; }
expected=$(revision)
if [[ -e "$app" || -L "$app" ]]; then
  # Another setup process may have installed the app while we waited for the lock.
  [[ "$automatic" == --if-missing ]] && exit 0
  installed_plist="$app/Contents/Info.plist"
  if [[ -L "$app" || "$(/usr/bin/plutil -extract CFBundleIdentifier raw -o - "$installed_plist" 2>/dev/null)" != "$bundle_id" ]]; then
    print -u2 "目标位置已有其他文件，请检查 $app"
    exit 1
  fi
  if [[ ( "$automatic" == --if-needed || "$automatic" == --deskpet-server ) &&
        "$(/usr/bin/plutil -extract CubeRootLauncherRevision raw -o - "$installed_plist" 2>/dev/null)" == "$expected" &&
        "$(/usr/bin/plutil -extract CubeRootCheckout raw -o - "$installed_plist" 2>/dev/null)" == "$repo" ]]; then
    if [[ "$automatic" == --deskpet-server ]]; then "$lsregister" -f "$app"; fi
    exit 0
  fi
fi

# Stage next to the destination so moving Contents keeps the existing app and Dock path.
stage=$(mktemp -d "$applications/.cuberoot-dev-install.XXXXXXXX")
trap 'rm -rf -- "$stage"' EXIT
next="$stage/$name.app"
contents="$next/Contents"
mkdir -p "$contents/MacOS" "$contents/Resources"
if [[ "$automatic" == --deskpet-server ]]; then
  xcrun swiftc -O "$source_file" core/scripts/start-local-server.swift -o "$contents/MacOS/Launch"
else
  # Swift uses main.swift for top-level code in a multi-file build.
  cp "$source_file" "$stage/main.swift"
  node core/scripts/dev-workbench/build-theme-motion.mjs core/packages/app-ui/src/appearance.css "$stage/WebsiteThemeMotion.swift"
  tar -xOf "$workspace_panel" EmployeeWorkspacePanel.swift > "$stage/EmployeeWorkspacePanel.swift"
  xcrun swiftc -O "$stage/EmployeeWorkspacePanel.swift" "$stage/WebsiteThemeMotion.swift" "$stage/main.swift" core/scripts/video-fps.swift core/scripts/video-fps-panel.swift core/scripts/video-upload.swift core/scripts/workbench-terminal.swift core/scripts/scramble-stats-panel.swift core/scripts/start-local-server.swift core/scripts/workbench-staff-login.swift core/scripts/workbench-scrolling.swift core/scripts/window-drag-assist.swift core/scripts/mini-desktop/WindowDrag.swift core/scripts/mini-desktop/StudioCasting.swift core/scripts/desktop-devices.swift core/scripts/desktop-device-map.swift core/scripts/file-transfers.swift core/scripts/windows-projection.swift core/scripts/mini-desktop/Protocol.swift core/scripts/mini-desktop/Sound.swift core/scripts/mini-desktop/Viewer.swift core/scripts/mini-desktop/SharedPointer.swift -o "$contents/MacOS/Launch"
  xcrun swiftc -O -parse-as-library -D FPS_HELPER core/scripts/video-fps.swift core/scripts/video-fps-finder.swift -o "$contents/MacOS/VideoFPS"
  xcrun swiftc -O core/scripts/obs-clipboard.swift -o "$contents/MacOS/OBSClipboard"
  terminal="$contents/Resources/Terminal"
  mkdir -p "$terminal"
  cp core/scripts/workbench-terminal.html "$terminal/"
  tar -xOf "$xterm" package/lib/xterm.js > "$terminal/xterm.js"
  tar -xOf "$xterm" package/css/xterm.css > "$terminal/xterm.css"
  tar -xOf "$xterm" package/LICENSE > "$terminal/xterm-LICENSE"
  tar -xOf "$fit" package/lib/addon-fit.js > "$terminal/addon-fit.js"
  tar -xOf "$fit" package/LICENSE > "$terminal/addon-fit-LICENSE"
  tar -xOf "$graphemes" package/lib/addon-unicode-graphemes.js > "$terminal/addon-unicode-graphemes.js"
  tar -xOf "$graphemes" package/LICENSE > "$terminal/addon-unicode-graphemes-LICENSE"
  cp "${marks[@]}" "${device_images[@]}" "$contents/Resources/"
fi
cp "$icon" "$contents/Resources/${icon:t}"

plist="$contents/Info.plist"
/usr/bin/plutil -create xml1 "$plist"
function setting() { /usr/bin/plutil -insert "$1" -string "$2" "$plist"; }
setting CFBundleIdentifier "$bundle_id"
setting CFBundleName "$name"
setting CFBundleDisplayName "$name"
setting CFBundlePackageType APPL
setting CFBundleVersion 7
setting CubeRootLauncherRevision "$expected"
setting CFBundleExecutable Launch
setting CFBundleIconFile "${icon:t}"
setting CubeRootCheckout "$repo"
setting NSLocalNetworkUsageDescription "连接你选择的共享文件夹，用于在设备之间传输文件。"
# Either launcher can start a HarmonyOS emulator that requests Mac media access.
setting NSCameraUsageDescription "鸿蒙模拟器可使用 Mac 摄像头，供你在 CubeRoot 开发版中测试拍摄。"
setting NSMicrophoneUsageDescription "鸿蒙模拟器可使用 Mac 麦克风，供你在 CubeRoot 开发版中测试录音。"
if [[ "$automatic" == --deskpet-server ]]; then
  /usr/bin/plutil -insert CFBundleURLTypes -json '[{"CFBundleURLName":"me.cuberoot.deskpet-local-server","CFBundleURLSchemes":["cuberoot-dev"]}]' "$plist"
fi
typeset -aU tool_dirs
for tool in node pnpm gh brew; do
  if (( ${+commands[$tool]} )); then tool_dirs+=( "${commands[$tool]:h}" ); fi
done
setting CubeRootToolPath "${(j.:.)tool_dirs}"
/usr/bin/plutil -insert LSUIElement -bool YES "$plist"
# Keep Dev's identity stable across local updates for Accessibility.
identity=-
if [[ "$automatic" != --deskpet-server ]]; then
  identity=${CUBEROOT_DEV_SIGN_IDENTITY:-}
  if [[ -z "$identity" ]]; then
    identity=$(security find-identity -v -p codesigning | awk '/"Apple Development:/ {id=$2; n++} END {if(n==1) print id}')
  fi
fi
if [[ "$automatic" != --deskpet-server ]]; then
  plugin="$contents/PlugIns/VideoFPSFinder.appex"
  mkdir -p "$plugin/Contents/MacOS"
  xcrun swiftc -O -application-extension -parse-as-library -D FPS_FINDER core/scripts/video-fps-finder.swift \
    -Xlinker -e -Xlinker _NSExtensionMain -o "$plugin/Contents/MacOS/VideoFPSFinder"
  plist="$plugin/Contents/Info.plist"
  /usr/bin/plutil -create xml1 "$plist"
  setting CFBundleIdentifier "$bundle_id.VideoFPSFinder"
  setting CFBundleExecutable VideoFPSFinder
  setting CFBundleName "CubeRoot Video FPS"
  setting CFBundleDisplayName "CubeRoot Video FPS"
  setting CFBundlePackageType 'XPC!'
  setting CFBundleShortVersionString 1.0
  setting CFBundleVersion 1
  /usr/bin/plutil -insert NSExtension -json '{"NSExtensionPointIdentifier":"com.apple.FinderSync","NSExtensionPrincipalClass":"VideoFPSFinder"}' "$plist"
  entitlements="$stage/Finder.entitlements"
  /usr/bin/plutil -create xml1 "$entitlements"
  /usr/bin/plutil -insert com\\.apple\\.security\\.app-sandbox -bool true "$entitlements"
  /usr/bin/plutil -insert com\\.apple\\.security\\.temporary-exception\\.mach-lookup\\.global-name -json '["me.cuberoot.video-fps"]' "$entitlements"
  /usr/bin/codesign --force --timestamp=none --sign "${identity:--}" "$contents/MacOS/VideoFPS"
  helper_hash=$(/usr/bin/codesign -dvvv "$contents/MacOS/VideoFPS" 2>&1 | awk -F= '/^CDHash=/{print $2}')
  [[ ${#helper_hash} == 40 ]] || exit 1
  setting VideoFPSHelperHash "$helper_hash"
  /usr/bin/codesign --force --timestamp=none --sign "${identity:--}" --entitlements "$entitlements" "$plugin"
fi
/usr/bin/codesign --force --timestamp=none --sign "${identity:--}" "$next"
/usr/bin/codesign --verify --strict "$next"

if [[ "$(revision)" != "$expected" ]]; then
  print -u2 "构建期间启动器源码发生变化，请重新打开 CubeRoot Dev。"
  exit 1
fi
if [[ -d "$app" ]]; then
  # Atomically exchange Contents on macOS. A failed update leaves the old app launchable.
  /usr/bin/python3 - "$contents" "$app/Contents" <<'PYTHON'
import ctypes
import os
import sys

libc = ctypes.CDLL(None, use_errno=True)
if libc.renamex_np(os.fsencode(sys.argv[1]), os.fsencode(sys.argv[2]), 2) != 0:  # RENAME_SWAP
    raise OSError(ctypes.get_errno(), os.strerror(ctypes.get_errno()))
PYTHON
  touch "$app"
else
  mv "$next" "$app"
fi
if [[ "$automatic" != --deskpet-server ]]; then
  # Prepare XPC before Finder reports its existing windows. Respect the user's
  # extension preference on subsequent upgrades.
  fps_job="$HOME/Library/LaunchAgents/me.cuberoot.video-fps.plist"
  migrate_fps=no
  if [[ -f "$fps_job" && "$(/usr/bin/plutil -extract ProgramArguments.0 raw -o - "$fps_job" 2>/dev/null)" == "$app/Contents/MacOS/VideoFPS" ]]; then
    if ! /usr/bin/plutil -extract MachServices xml1 -o - "$fps_job" >/dev/null 2>&1; then migrate_fps=yes; fi
    "$app/Contents/MacOS/VideoFPS" --refresh-service
  fi
  "$lsregister" -f "$app"
  /usr/bin/pluginkit -a "$app/Contents/PlugIns/VideoFPSFinder.appex"
  if [[ "$migrate_fps" == yes ]]; then /usr/bin/pluginkit -e use -i "$bundle_id.VideoFPSFinder"; fi
fi
if [[ "$automatic" == --deskpet-server ]]; then
  "$lsregister" -f "$app"
elif [[ "$automatic" == --if-needed ]]; then
  print updated
else
  print "已安装到 $app"
  print "开发预览将使用 $repo。打开 CubeRoot Dev，选择设备即可。"
fi
