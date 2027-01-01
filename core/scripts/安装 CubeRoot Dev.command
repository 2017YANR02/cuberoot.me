#!/bin/zsh
set -eu -o pipefail

installer=${0:A}
repo=${installer:h:h:h}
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
# A running installer must never hold a Finder launch behind a Swift build.
if [[ "$automatic" == --if-needed && -x "$app/Contents/MacOS/Launch" ]]; then
  zsystem flock -t 0 -f lock_fd "$lock" 2>/dev/null || exit 0
else
  zsystem flock -t 120 -f lock_fd "$lock"
fi

cd "$repo"
dev_library=core/vendor/app-foundation/dev-app-0.1.1.zsh
(cd "${dev_library:h}" && grep -F "  ${dev_library:t}" SHA256SUMS | /usr/bin/shasum -a 256 -c - >/dev/null)
source "$dev_library"
dev_app_configure_obs_hotkeys
icon=core/assets/brand/CubeRoot-Dev.icns
inputs=( "core/scripts/${0:t}" "$source_file" core/scripts/start-local-server.swift "$icon" )
workspace_panel=core/vendor/app-foundation/desktop-workspace-0.10.30.tar.gz
activity_module="${workspace_panel:h}/repository-activity-0.10.0.mjs"
(cd "${activity_module:h}" && grep -F "  ${activity_module:t}" SHA256SUMS | /usr/bin/shasum -a 256 -c - >/dev/null)
routing_files=( core/scripts/workspace-routing/*.swift core/scripts/mini-desktop/Input.swift )
routing_header=core/scripts/desktop-bridge/windows-keys.h
device_images=(
  core/packages/client/public/images/dev/infrastructure/apple-magic-keyboard-touch-id-numeric-black.webp
  core/packages/client/public/images/dev/infrastructure/apple-magic-mouse-black.webp
  core/packages/client/public/images/dev/infrastructure/apple-magic-trackpad-black.webp
  core/packages/client/public/images/dev/infrastructure/iphone-duo-night-sky.png
  core/assets/dev/alienware-input.webp
  core/assets/dev/macbook-input.webp
  core/packages/client/public/images/dev/infrastructure/alienware-m17-r4.webp
  core/packages/client/public/images/dev/infrastructure/macbook-pro-16-proled-xdr-m5-max-space-black.png
  core/packages/client/public/images/dev/infrastructure/mac-mini-m5-pro.webp
  core/packages/client/public/images/dev/infrastructure/studio-display-xdr-height-stand.webp
)
marks=( core/packages/client/public/icons/CubeRoot-mark{,-dark}.svg )
if [[ "$automatic" != --deskpet-server ]]; then inputs+=( core/scripts/dev-workbench/{NativeWorkbench,AuthTestSession,AuthTestPanel,UpdateCleanup}.swift "${routing_files[@]}" "$routing_header" core/scripts/video-fps-finder.swift core/scripts/video-fps.swift core/scripts/video-fps-panel.swift core/scripts/video-upload.swift core/scripts/video-sort.swift core/scripts/video-review.swift core/scripts/video-timer.swift core/scripts/video-archive.swift core/scripts/scramble-stats-panel.swift core/scripts/local-server-panel.swift core/scripts/window-drag-assist.swift core/scripts/mini-desktop/WindowDrag.swift core/scripts/obs-clipboard.swift "$workspace_panel" "$activity_module" core/scripts/dev-workbench/{code-activity,repository,context}.mjs core/scripts/workbench-staff-login.swift core/scripts/workbench-scrolling.swift core/scripts/mini-desktop/StudioCasting.swift core/scripts/desktop-devices.swift core/scripts/desktop-device-map.swift core/scripts/file-transfers.swift core/scripts/finder-transfers.swift core/scripts/package-transfer-progress.zsh core/scripts/me.cuberoot.dev.finder-transfers.plist core/scripts/windows-projection.swift core/scripts/mini-desktop/Protocol.swift core/scripts/mini-desktop/Sound.swift core/scripts/mini-desktop/Viewer.swift core/scripts/mini-desktop/SharedPointer.swift core/scripts/dev-workbench/build-theme-motion.mjs core/packages/app-ui/src/appearance.css "${marks[@]}" "${device_images[@]}" ); fi
if [[ "$automatic" != --deskpet-server ]]; then
  inputs+=( core/scripts/dev-workbench/update-cleanup.py core/scripts/voice-pause.swift "core/scripts/$bundle_id.voice-pause.plist" )
fi
function revision() { dev_app_revision "$dev_library" "${inputs[@]}"; }
expected=$(revision)
function prepare_in_background() {
  # The native launcher reads a merged stdout/stderr pipe until EOF. Detach both
  # streams, and release the installation lock before the worker reacquires it.
  local logs="$HOME/Library/Logs/CubeRoot"
  mkdir -p "$logs"
  zsystem flock -u "$lock_fd"
  /bin/zsh "$installer" "$applications" --prepare </dev/null >>"$logs/launcher-update.log" 2>&1 &!
}
# Removing the running executable breaks macOS attribution for its children's
# Documents access. Only the launcher's own preflight can swap and exec immediately.
function defer_active_launcher_update() {
  local executable="$app/Contents/MacOS/Launch" owner
  [[ "$automatic" != --deskpet-server && -f "$executable" ]] || return 0
  for owner in ${(f)"$(/usr/sbin/lsof -t -a -d txt "$executable" 2>/dev/null || true)"}; do
    [[ "$automatic" == --if-needed && "$owner" == "$PPID" ]] && continue
    if [[ -z "$automatic" ]]; then prepare_in_background; fi
    print -u2 "CubeRoot Dev 正在运行，退出并重新打开后将自动更新。"
    exit 0
  done
}
if [[ -e "$app" || -L "$app" ]]; then
  # Another setup process may have installed the app while we waited for the lock.
  [[ "$automatic" == --if-missing ]] && exit 0
  installed_plist="$app/Contents/Info.plist"
  if [[ -L "$app" || "$(/usr/bin/plutil -extract CFBundleIdentifier raw -o - "$installed_plist" 2>/dev/null)" != "$bundle_id" ]]; then
    print -u2 "目标位置已有其他文件，请检查 $app"
    exit 1
  fi
fi
ready="$applications/.cuberoot-dev-ready"
use_ready=no
function current_launcher() {
  [[ ! -L "$1/Contents" && "$(/usr/bin/plutil -extract CFBundleIdentifier raw -o - "$1/Contents/Info.plist" 2>/dev/null)" == "$bundle_id" ]] &&
    dev_app_current "$1" CubeRootLauncherRevision "$expected" CubeRootCheckout "$repo"
}

# Existing apps can open immediately. Never build the team window or the
# launcher on this path. Only consume a complete, matching signed update.
if [[ "$automatic" == --if-needed && -x "$app/Contents/MacOS/Launch" ]]; then
  if current_launcher "$app"; then
    if [[ ! -x "$applications/.$bundle_id.team-access.app/Contents/MacOS/TeamAccess" ]]; then
      prepare_in_background
    fi
    exit 0
  fi
  if ! current_launcher "$ready"; then
    prepare_in_background
    exit 0
  fi
  # Pull/install hooks only stage builds. Consume one from Launch's own
  # preflight, leaving the signed bundle intact while transfers are busy.
  /usr/sbin/lsof -t -a -p "$PPID" -d txt "$app/Contents/MacOS/Launch" >/dev/null 2>&1 || exit 0
  "$ready/Contents/MacOS/TransferProgress" --can-update || exit 0
  use_ready=yes
fi

function refresh_finder_monitor() {
  # After the atomic swap, next contains the previous signed executables.
  # Match only this installation's resident agent, never a receiver or copy.
  local label owner binary
  for label in me.cuberoot.dev.finder-transfers "$bundle_id.finder-transfers"; do
    owner=$(/bin/launchctl list "$label" 2>/dev/null | awk '/"PID" =/ {print $3+0}') || continue
    [[ "$owner" == <1-> ]] || continue
    for binary in "$next/Contents/MacOS/TransferProgress" "$next/Contents/Helpers/TransferProgress.app/Contents/MacOS/TransferProgress"; do
      [[ -f "$binary" ]] || continue
      /usr/sbin/lsof -t -a -p "$owner" -d txt "$binary" >/dev/null 2>&1 || continue
      /bin/launchctl kickstart -k "gui/$UID/$label" || print -u2 "Finder monitor refresh failed"
      break
    done
  done
}

function activate_launcher() {
  dev_app_swap "$next" "$app"
  if [[ "$automatic" != --deskpet-server ]]; then
    # Prepare XPC before Finder reports its existing windows. Respect the user's
    # extension preference on subsequent upgrades.
    fps_job="$HOME/Library/LaunchAgents/me.cuberoot.video-fps.plist"
    migrate_fps=no
    if [[ -f "$fps_job" && "$(/usr/bin/plutil -extract ProgramArguments.0 raw -o - "$fps_job" 2>/dev/null)" == "$app/Contents/MacOS/VideoFPS" ]]; then
      if ! /usr/bin/plutil -extract MachServices xml1 -o - "$fps_job" >/dev/null 2>&1; then migrate_fps=yes; fi
      "$app/Contents/MacOS/VideoFPS" --refresh-service || print -u2 "VideoFPS refresh failed"
    fi
    "$lsregister" -f "$app" || print -u2 "LaunchServices refresh failed"
    refresh_finder_monitor
    if [[ -f "$HOME/Library/LaunchAgents/me.cuberoot.dev.update-cleanup.plist" ]]; then
      /usr/bin/python3 -I "$app/Contents/Resources/update-cleanup.py" sync || print -u2 "Update cleanup refresh failed"
    fi
    /usr/bin/pluginkit -a "$app/Contents/PlugIns/VideoFPSFinder.appex" || print -u2 "Finder registration failed"
    if [[ "$migrate_fps" == yes ]]; then /usr/bin/pluginkit -e use -i "$bundle_id.VideoFPSFinder" || print -u2 "Finder activation failed"; fi
  fi
  if [[ "$automatic" == --deskpet-server ]]; then
    "$lsregister" -f "$app"
  elif [[ "$automatic" == --if-needed ]]; then
    print updated
  else
    print "已安装到 $app"
    print "开发预览将使用 $repo。打开 CubeRoot Dev，选择设备即可。"
  fi
}

# Stage next to the destination so moving Contents keeps the existing app and Dock path.
stage=$(mktemp -d "$applications/.cuberoot-dev-install.XXXXXXXX")
trap 'rm -rf -- "$stage"' EXIT
next="$stage/$name.app"
contents="$next/Contents"
if [[ "$use_ready" == yes ]]; then
  defer_active_launcher_update
  mv "$ready" "$next"
  activate_launcher
  exit 0
fi

if [[ "$automatic" != --deskpet-server ]]; then
  dev_app_team_window "$workspace_panel" "$applications" "$bundle_id" cuberoot cuberoot.me 2017YANR02/cuberoot.me NO "${name% Dev}"
  [[ "$automatic" != --team-only ]] || exit 0
fi
if [[ "$automatic" == --prepare ]]; then
  if current_launcher "$app"; then exit 0; fi
  # DevLiveUpdate treats "prepared" as permission to restart an idle window.
  # Keep the current session until the user reopens the app.
  if current_launcher "$ready"; then print staged; exit 0; fi
elif [[ "$automatic" == --deskpet-server ]] && current_launcher "$app"; then
  "$lsregister" -f "$app"
  exit 0
else
  defer_active_launcher_update
fi

mkdir -p "$contents/MacOS" "$contents/Resources"
if [[ "$automatic" == --deskpet-server ]]; then
  xcrun swiftc -O "$source_file" core/scripts/start-local-server.swift -o "$contents/MacOS/Launch"
else
  # Swift uses main.swift for top-level code in a multi-file build.
  cp "$source_file" "$stage/main.swift"
  node core/scripts/dev-workbench/build-theme-motion.mjs core/packages/app-ui/src/appearance.css "$stage/WebsiteThemeMotion.swift"
  tar -xzf "$workspace_panel" -C "$stage" EmployeeWorkspacePanel.swift DevWorkspaceHost.swift WorkspaceOffice.swift LocalServerPanel.swift WorkbenchTerminal.swift TeamDevelopment.swift WorkspaceDashboard.swift WorkspaceInspector.swift WorkspaceDevices.swift WorkspaceInvoices.swift Terminal
  mv "$stage/Terminal" "$contents/Resources/Terminal"
  xcrun swiftc -O -import-objc-header "$routing_header" "${routing_files[@]}" "$stage/EmployeeWorkspacePanel.swift" "$stage/DevWorkspaceHost.swift" "$stage/WorkspaceOffice.swift" "$stage/WorkbenchTerminal.swift" "$stage/LocalServerPanel.swift" "$stage/"{TeamDevelopment.swift,WorkspaceDashboard.swift,WorkspaceDevices.swift,WorkspaceInvoices.swift} "$stage/WebsiteThemeMotion.swift" "$stage/main.swift" core/scripts/dev-workbench/{NativeWorkbench,AuthTestSession,AuthTestPanel,UpdateCleanup}.swift core/scripts/video-fps.swift core/scripts/video-fps-panel.swift core/scripts/video-upload.swift core/scripts/video-sort.swift core/scripts/video-review.swift core/scripts/video-timer.swift core/scripts/video-archive.swift core/scripts/scramble-stats-panel.swift core/scripts/local-server-panel.swift core/scripts/start-local-server.swift core/scripts/workbench-staff-login.swift core/scripts/workbench-scrolling.swift core/scripts/window-drag-assist.swift core/scripts/mini-desktop/WindowDrag.swift core/scripts/mini-desktop/StudioCasting.swift core/scripts/desktop-devices.swift core/scripts/desktop-device-map.swift core/scripts/file-transfers.swift core/scripts/finder-transfers.swift core/scripts/windows-projection.swift core/scripts/mini-desktop/Protocol.swift core/scripts/mini-desktop/Sound.swift core/scripts/mini-desktop/Viewer.swift core/scripts/mini-desktop/SharedPointer.swift -o "$contents/MacOS/Launch"
  xcrun swiftc -O -parse-as-library -D FPS_HELPER core/scripts/video-fps.swift core/scripts/video-fps-finder.swift -o "$contents/MacOS/VideoFPS"
  mkdir -p "$contents/Library/LaunchAgents"
  xcrun swiftc -typecheck core/scripts/voice-pause.swift
  xcrun swiftc -O -D VOICE_PAUSE_LAUNCHER core/scripts/voice-pause.swift -o "$contents/MacOS/VoicePause"
  cp core/scripts/dev-workbench/update-cleanup.py core/scripts/voice-pause.swift "$contents/Resources/"
  cp "core/scripts/$bundle_id.voice-pause.plist" "$contents/Library/LaunchAgents/"
  # Keep the original definition available to users with a running legacy job.
  cp core/scripts/me.cuberoot.dev.finder-transfers.plist "$contents/Library/LaunchAgents/"
  finder_agent="$contents/Library/LaunchAgents/$bundle_id.finder-transfers.plist"
  cp core/scripts/me.cuberoot.dev.finder-transfers.plist "$finder_agent"
  /usr/bin/plutil -replace Label -string "$bundle_id.finder-transfers" "$finder_agent"
  xcrun swiftc -O -parse-as-library -D TRANSFER_PANEL core/scripts/file-transfers.swift core/scripts/finder-transfers.swift -o "$contents/MacOS/TransferProgress"
  xcrun swiftc -O core/scripts/obs-clipboard.swift -o "$contents/MacOS/OBSClipboard"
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
setting DevWatchInputs "$dev_library"$'\n'"${(F)inputs}"
setting NSLocalNetworkUsageDescription "连接你选择的共享文件夹，或让已配对的 iPhone 作为触控板。"
if [[ "$automatic" != --deskpet-server ]]; then
  setting NSAudioCaptureUsageDescription "仅在你连接音频线路时，将这台 Mac 的系统声音播放到指定的扬声器。"
  /usr/bin/plutil -insert NSBonjourServices -json '["_cuberoot-pad._tcp"]' "$plist"
fi
if [[ "$automatic" != --deskpet-server ]]; then
  setting NSDocumentsFolderUsageDescription "打乱统计需要读取和更新文稿中的历史统计数据。"
fi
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
  /bin/zsh core/scripts/package-transfer-progress.zsh "$contents" "$bundle_id" "${identity:--}"
  /usr/bin/codesign --force --timestamp=none --sign "${identity:--}" "$contents/MacOS/VideoFPS"
  /usr/bin/codesign --force --timestamp=none --sign "${identity:--}" "$contents/MacOS/VoicePause"
  helper_hash=$(/usr/bin/codesign -dvvv "$contents/MacOS/VideoFPS" 2>&1 | awk -F= '/^CDHash=/{print $2}')
  [[ ${#helper_hash} == 40 ]] || exit 1
  setting VideoFPSHelperHash "$helper_hash"
  /usr/bin/codesign --force --timestamp=none --sign "${identity:--}" --entitlements "$entitlements" "$plugin"
fi
/usr/bin/codesign --force --timestamp=none --sign "${identity:--}" "$next"

if [[ "$(revision)" != "$expected" ]]; then
  print -u2 "构建期间启动器源码发生变化，请重新打开 CubeRoot Dev。"
  exit 1
fi
if [[ "$automatic" == --prepare ]] || { [[ "$automatic" != --deskpet-server && -x "$app/Contents/MacOS/Launch" ]] &&
    ! "$contents/MacOS/TransferProgress" --can-update; }; then
  # Keep one signed bundle on the destination volume, without a second .app.
  [[ ! -L "$ready" && ! -L "$ready/Contents" ]] || exit 1
  if [[ -e "$ready" ]]; then
    [[ "$(/usr/bin/plutil -extract CFBundleIdentifier raw -o - "$ready/Contents/Info.plist")" == "$bundle_id" ]] || exit 1
  fi
  chmod 700 "$next"
  dev_app_swap "$next" "$ready"
  print staged
  exit 0
fi
defer_active_launcher_update
activate_launcher
