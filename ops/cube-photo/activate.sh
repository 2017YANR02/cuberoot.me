#!/usr/bin/env bash
# Activated only by deploy_cube_photo.yml after the CPU and integrity checks.
set -eEuo pipefail
[[ $1 =~ ^[0-9]+-[0-9]+$ ]] || exit 2
root=/opt/cuberoot-photo
unit=cuberoot-photo.service
live="/etc/systemd/system/$unit"
stage="$root/stage-$1"
release="$root/release-$1"
test -f "$stage/server.mjs" && test -f "$stage/lock-memory.node" && test -x "$stage/node" && test -f "$stage/$unit" || exit 2
test ! -e "$release"
previous=
if test -f "$live"; then
  previous=$(sed -n 's|^WorkingDirectory=/opt/cuberoot-photo/||p' "$live")
  [[ $previous =~ ^release-[0-9]+-[0-9]+$ ]] || exit 2
  test -d "$root/$previous"
  cp -p "$live" "$root/previous.service"
else
  if ss -lntH | grep -q ':3076 '; then echo 'Port occupied' >&2; exit 2; fi
fi
# Reserve space for the service below its cgroup cap without relying on swap.
awk '/^MemAvailable:/ {ok=($2 >= 1572864)} END {exit !ok}' /proc/meminfo
mv "$stage" "$release"
chmod 755 "$release"
sed "s|/opt/cuberoot-photo/current|$release|g" "$release/$unit" > "$live.new"
chmod 0644 "$live.new"

wait_ready() {
  for _ in {1..20}; do
    if curl --max-time 2 -fsS http://127.0.0.1:3076/healthz 2>/dev/null | grep -q '"ready":true'; then
      return 0
    fi
    sleep 1
  done
  return 1
}

rollback() {
  trap - ERR
  echo 'Rolling back the photo detector' >&2
  if [[ -n $previous ]]; then
    install -m 0644 "$root/previous.service" "$live"
    systemctl daemon-reload
    systemctl reset-failed "$unit" || true
    systemctl restart "$unit"
    wait_ready
  else
    systemctl disable --now "$unit" || true
    systemctl reset-failed "$unit" || true
    rm -f "$live"
    systemctl daemon-reload
  fi
  exit 1
}

trap rollback ERR
mv -f "$live.new" "$live"
systemctl daemon-reload
systemctl restart "$unit"
wait_ready
pid=$(systemctl show -p MainPID --value "$unit")
awk '/^VmLck:/ {locked=($2 > 0)} END {exit !locked}' "/proc/$pid/status"
systemctl enable "$unit"
systemctl is-active "$unit"
trap - ERR
# Retain both the active build and the previous known-good one.
for dir in "$root"/release-*-*; do
  name=${dir##*/}
  [[ $name =~ ^release-[0-9]+-[0-9]+$ && $name != "$previous" && $dir != "$release" ]] || continue
  rm -rf -- "$dir"
done
