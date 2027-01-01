# SPDX-License-Identifier: GPL-3.0-only
# Shared by the two native installers. The caller holds its app-specific lock.
function dev_app_revision() {
  /usr/bin/shasum -a 256 "$@" | /usr/bin/shasum -a 256 | /usr/bin/cut -d ' ' -f 1
}

function dev_app_current() {
  local dest=$1 plist="$1/Contents/Info.plist"
  [[ -d "$dest" && ! -L "$dest" &&
    "$(/usr/bin/plutil -extract "$2" raw -o - "$plist" 2>/dev/null)" == "$3" &&
    "$(/usr/bin/plutil -extract "$4" raw -o - "$plist" 2>/dev/null)" == "$5" ]] &&
    /usr/bin/codesign --verify --strict "$dest" 2>/dev/null
}

function dev_app_configure_obs_hotkeys() {
  local profiles="$HOME/Library/Application Support/obs-studio/basic/profiles"
  [[ -d "$profiles" ]] || return 0
  /usr/bin/python3 - "$profiles" <<'PYOBS'
from datetime import datetime
from pathlib import Path
import shutil
import sys

profiles = Path(sys.argv[1])
start = 'OBSBasic.StartRecording={"bindings":[{"control":true,"key":"OBS_KEY_Z"}]}'
stop = 'OBSBasic.StopRecording={"bindings":[{"control":true,"key":"OBS_KEY_Z"}]}'
for config in sorted(profiles.glob('*/basic.ini')):
    lines = config.read_text().splitlines()
    changed = False
    output = []
    for line in lines:
        if line.startswith('OBSBasic.StartRecording='):
            output.append(start)
            changed |= line != start
        elif line.startswith('OBSBasic.StopRecording='):
            output.append(stop)
            changed |= line != stop
        else:
            output.append(line)
    if not changed:
        continue
    backup_dir = config.parents[3] / 'repair-backups'
    backup_dir.mkdir(parents=True, exist_ok=True)
    stamp = datetime.now().strftime('%Y%m%d-%H%M%S')
    backup = backup_dir / f'{stamp}-before-control-z-{config.parent.name}.basic.ini'
    suffix = 1
    while backup.exists():
        backup = backup_dir / f'{stamp}-before-control-z-{config.parent.name}-{suffix}.basic.ini'
        suffix += 1
    shutil.copy2(config, backup)
    config.write_text('\n'.join(output) + '\n')
    print(f'Configured OBS Control-Z hotkey in {config}')
PYOBS
}

function dev_app_team_window() {
  local archive=$1
  (cd "${archive:h}" && grep -F "  ${archive:t}" SHA256SUMS | /usr/bin/shasum -a 256 -c - >/dev/null)
  tar -xOf "$archive" install-team-window.zsh | /bin/zsh -f -s -- "$@"
}

function dev_app_swap() {
  local built=$1 dest=$2
  /usr/bin/codesign --verify --strict "$built"
  if [[ -d "$dest" ]]; then
    # Exchange complete signed contents on the destination volume. Preserve Dock paths.
    /usr/bin/python3 - "$built/Contents" "$dest/Contents" <<'PY'
import ctypes, os, sys
libc = ctypes.CDLL(None, use_errno=True)
if libc.renamex_np(os.fsencode(sys.argv[1]), os.fsencode(sys.argv[2]), 2) != 0:
    raise OSError(ctypes.get_errno(), os.strerror(ctypes.get_errno()))
PY
    touch "$dest"
  else
    mv "$built" "$dest"
  fi
}

# For consumers without a tracked hooks directory. Never redirect core.hooksPath
# or replace unknown hooks. Chain a recognized predecessor with its stdin intact.
function dev_app_install_pull_hooks() {
  local entry=$1 prior_marker=$2 hooks hook target previous tmp
  local marker="# App Foundation Dev pull v2: $entry"
  [[ "$entry" =~ '^[A-Za-z0-9_./-]+$' && -f "$entry" ]] || return 1
  [[ -d .git && ! -L .git && -z "${CI:-}" ]] || return 0
  if git config --get core.hooksPath >/dev/null; then
    print -u2 "保留自定义 core.hooksPath，请在原拉取钩子中调用 node $entry。"
    return 0
  fi
  hooks=$(git rev-parse --path-format=absolute --git-path hooks) || return 1
  [[ "$hooks" == "$PWD/.git/hooks" && ! -L "$hooks" ]] || return 1
  mkdir -p "$hooks" || return 1
  for hook in post-merge post-rewrite; do
    target="$hooks/$hook"
    previous="$target.before-dev-app"
    if [[ -L "$target" || -L "$previous" ]]; then
      print -u2 "保留已有钩子链接 $hook。"
      continue
    fi
    if [[ -e "$target" ]]; then
      if [[ -f "$target" && -x "$target" ]] && grep -qxF "$marker" "$target"; then continue; fi
      # Upgrade only an exact generated v1. Keep the chained hook and its stdin intact.
      if [[ -f "$target" && -x "$target" ]] && cmp -s "$target" <(dev_app_render_pull_hook "$entry" v1); then
        :
      elif [[ ! -f "$target" || ! -x "$target" || -e "$previous" ]] ||
          ! grep -qxF "$prior_marker" "$target"; then
        print -u2 "保留已有 $hook，请在其中调用 node $entry。"
        continue
      else
        cp -p "$target" "$previous" || return 1
      fi
    elif [[ -e "$previous" ]]; then
      print -u2 "检测到旧钩子备份，请先核对 $previous。"
      continue
    fi
    tmp=$(mktemp "$hooks/.dev-app.XXXXXXXX") || return 1
    dev_app_render_pull_hook "$entry" v2 > "$tmp" || return 1
    chmod 755 "$tmp" && mv "$tmp" "$target" || return 1
  done
}

function dev_app_render_pull_hook() {
  local entry=$1 version=$2
  print -rl -- '#!/bin/sh' "# App Foundation Dev pull $version: $entry"
  print -r -- "entry='$entry'"
  cat <<'HOOK'
if [ -z "${CI:-}" ] && [ -f "$entry" ] && [ "$(uname -s)" = Darwin ]; then
  case "$0:${1:-}" in
    */post-merge:*|*/post-rewrite:rebase)
HOOK
  if [[ "$version" == v2 ]]; then
    cat <<'HOOK'
      if [ "${1:-0}" != 1 ]; then
        /usr/bin/notifyutil -p "org.appfoundation.dev.pull.$(/usr/bin/stat -f '%d.%i' .)" </dev/null 2>/dev/null || :
      fi
HOOK
  fi
  cat <<'HOOK'
      (export PATH="$PATH:$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin"
       node "$entry" </dev/null) || echo "Dev 更新延后，下次启动时重试。" >&2 ;;
  esac
fi
if [ -x "$0.before-dev-app" ]; then exec "$0.before-dev-app" "$@"; fi
exit 0
HOOK
}
