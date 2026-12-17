#!/bin/zsh
set -eu -o pipefail

# AppKit registers the resident Finder monitor with LaunchServices. Give it a
# separate identity so opening the parent app never activates the monitor.
contents=$1
helper="$contents/Helpers/TransferProgress.app"
mkdir -p "$helper/Contents/MacOS"
mv "$contents/MacOS/TransferProgress" "$helper/Contents/MacOS/"
plist="$helper/Contents/Info.plist"
plutil -create xml1 "$plist"
plutil -insert CFBundleIdentifier -string "$2.TransferProgress" "$plist"
plutil -insert CFBundleExecutable -string TransferProgress "$plist"
plutil -insert CFBundleName -string "CubeRoot Transfer Progress" "$plist"
plutil -insert CFBundlePackageType -string APPL "$plist"
plutil -insert CFBundleVersion -string 1 "$plist"
plutil -insert LSUIElement -bool YES "$plist"
codesign --force --timestamp=none --sign "$3" "$helper"

# Keep the existing signed executable path for registered agents, the SSH
# receiver and desktop bridge. Replace the process before initializing AppKit.
archs=()
for cpu in $(xcrun lipo -archs "$helper/Contents/MacOS/TransferProgress"); do
  archs+=(-arch "$cpu")
done
xcrun clang "${archs[@]}" -Os -x c - -o "$contents/MacOS/TransferProgress" <<'C'
#include <mach-o/dyld.h>
#include <limits.h>
#include <stdio.h>
#include <string.h>
#include <unistd.h>

int main(int argc, char **argv) {
    char path[PATH_MAX];
    uint32_t size = sizeof(path);
    if (_NSGetExecutablePath(path, &size) != 0) return 1;
    char *last = strrchr(path, '/');
    if (!last) return 1;
    *last = 0;
    if (strlcat(path, "/../Helpers/TransferProgress.app/Contents/MacOS/TransferProgress", sizeof(path)) >= sizeof(path)) return 1;
    argv[0] = path;
    execv(path, argv);
    perror("TransferProgress");
    return 1;
}
C
codesign --force --timestamp=none --sign "$3" "$contents/MacOS/TransferProgress"
