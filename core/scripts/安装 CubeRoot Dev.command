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
marks=( core/packages/client/public/icons/CubeRoot-mark{,-dark}.svg )
if [[ "$automatic" != --deskpet-server ]]; then inputs+=( core/scripts/obs-clipboard.swift "$workspace_panel" core/scripts/workbench-staff-login.swift core/scripts/desktop-devices.swift core/scripts/file-transfers.swift core/scripts/windows-projection.swift core/scripts/dev-workbench/build-theme-motion.mjs core/packages/app-ui/src/appearance.css "${marks[@]}" ); fi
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
  xcrun swiftc -O "$stage/EmployeeWorkspacePanel.swift" "$stage/WebsiteThemeMotion.swift" "$stage/main.swift" core/scripts/start-local-server.swift core/scripts/workbench-staff-login.swift core/scripts/desktop-devices.swift core/scripts/file-transfers.swift core/scripts/windows-projection.swift -o "$contents/MacOS/Launch"
  xcrun swiftc -O core/scripts/obs-clipboard.swift -o "$contents/MacOS/OBSClipboard"
  cp "${marks[@]}" "$contents/Resources/"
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
/usr/bin/codesign --force --sign - "$next"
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
if [[ "$automatic" == --deskpet-server ]]; then
  "$lsregister" -f "$app"
elif [[ "$automatic" == --if-needed ]]; then
  print updated
else
  print "已安装到 $app"
  print "开发预览将使用 $repo。打开 CubeRoot Dev，选择设备即可。"
fi
