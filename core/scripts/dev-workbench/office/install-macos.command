#!/bin/zsh -f
# Build and register this checkout's Mac client without opening it or touching a server.
set -eu -o pipefail

here=${0:A:h}
core=${here:h:h:h}
tmp="${core:h}/.tmp"
app="$HOME/Applications/AI 办公室.app"
bundle_id=me.cuberoot.agent-office
export PATH="$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
node=$(whence -p node)
cd "$core"

library=vendor/app-foundation/dev-app-0.1.1.zsh
(cd "${library:h}" && grep -F "  ${library:t}" SHA256SUMS | /usr/bin/shasum -a 256 -c - >/dev/null)
source "$library"
# Build the standalone window from the same pinned panel as CubeRoot Dev.
panel=$(sed -n 's|^workspace_panel=core/||p' "scripts/安装 CubeRoot Dev.command")
[[ "$panel" == vendor/app-foundation/desktop-workspace-<->.<->.<->.tar.gz ]] || exit 1
(cd "${panel:h}" && grep -F "  ${panel:t}" SHA256SUMS | /usr/bin/shasum -a 256 -c - >/dev/null)
mkdir -p "$tmp/cache" "$tmp/scratch" "${app:h}"
zmodload zsh/system
lock="$tmp/cache/office-mac.install.lock"
: >> "$lock"
zsystem flock -t 60 -f lock_fd "$lock"

check_target() {
  [[ -e "$app" || -L "$app" ]] || return 0
  if ! dev_app_current "$app" CFBundleIdentifier "$bundle_id" OfficeCore "$core"; then
    print -u2 "保留现有应用，请先核对 $app"
    exit 1
  fi
  if /usr/sbin/lsof -t "$app/Contents/MacOS/AIOffice" >/dev/null 2>&1; then
    print -u2 "请退出 AI 办公室后再更新。"
    exit 1
  fi
}
check_target
stage=$(mktemp -d "$tmp/scratch/office-mac.XXXXXXXX")
trap 'rm -rf "$stage"' EXIT
next="$stage/${app:t}"
contents="$next/Contents"
mkdir -p "$contents"/{MacOS,Resources} "$stage/Office.iconset"

"$node" --input-type=module - "$here" "$stage" "$contents" "$bundle_id" "$node" <<'NODE'
import { writeFileSync } from 'node:fs';
import sharp from 'sharp';

const [source, stage, contents, id, node] = process.argv.slice(2);
writeFileSync(contents + '/Info.plist', JSON.stringify({
  CFBundleIdentifier: id, CFBundleName: 'AI 办公室', CFBundleDisplayName: 'AI 办公室',
  CFBundleExecutable: 'AIOffice', CFBundlePackageType: 'APPL', CFBundleIconFile: 'Office.icns',
  CFBundleVersion: '1', CFBundleShortVersionString: '1.0', NSHighResolutionCapable: true,
  NSAppTransportSecurity: { NSAllowsLocalNetworking: true },
  OfficeCore: process.cwd(), OfficeNode: node,
}));
const image = await sharp(source + '/icon.svg', { density: 1800 }).png().toBuffer();
for (const base of [16, 32, 128, 256, 512]) {
  for (const scale of [1, 2]) {
    const pixels = base * scale, inset = Math.round(pixels * 0.07);
    const suffix = scale === 2 ? '@2x' : '';
    await sharp(image).resize(pixels - 2 * inset).extend({
      top: inset, right: inset, bottom: inset, left: inset, background: '#00000000',
    }).png().toFile(stage + '/Office.iconset/icon_' + base + 'x' + base + suffix + '.png');
  }
}
NODE
/usr/bin/plutil -convert xml1 "$contents/Info.plist"
/usr/bin/iconutil -c icns "$stage/Office.iconset" -o "$contents/Resources/Office.icns"
tar -xzf "$panel" -C "$stage" WorkspaceOffice.swift
/usr/bin/xcrun swiftc -parse-as-library -O -module-cache-path "$stage/SwiftModules" \
  "$stage/WorkspaceOffice.swift" "$here/OfficeApp.swift" -o "$contents/MacOS/AIOffice"
/usr/bin/codesign --force --timestamp=none --sign - "$next"
check_target
dev_app_swap "$next" "$app"
/usr/bin/codesign --verify --strict "$app"
/System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support/lsregister -f "$app"
print -r -- "$app"
