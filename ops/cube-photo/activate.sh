#!/usr/bin/env bash
# Activated only by deploy_cube_photo.yml after the CPU and integrity checks.
set -eEuo pipefail
[[ $1 =~ ^[0-9]+-[0-9]+$ ]] || exit 2
root=/opt/cuberoot-photo
unit=cuberoot-photo.service
live="/etc/systemd/system/$unit"
stage="$root/stage-$1"
release="$root/release-$1"
test -f "$stage/server.mjs" && test -x "$stage/node" && test -f "$stage/$unit" || exit 2
test ! -e "$release"
previous=
if test -f "$live"; then
  previous=$(sed -n 's|^WorkingDirectory=/opt/cuberoot-photo/||p' "$live")
  [[ $previous =~ ^release-[0-9]+-[0-9]+$ ]] || exit 2
  test -d "$root/$previous"
  # Older releases have an opt-in mlockall module that breaks V8 page
  # reclamation. Never re-enable it when reverting to the previous binary.
  sed '/^Environment=PHOTO_LOCK_MEMORY=1$/d; /^LimitMEMLOCK=2G$/d' "$live" > "$root/previous.service"
else
  if ss -lntH | grep -q ':3076 '; then echo 'Port occupied' >&2; exit 2; fi
fi
# Reserve space for the service below its cgroup cap without relying on swap.
awk '/^MemAvailable:/ {ok=($2 >= 1572864)} END {exit !ok}' /proc/meminfo
mv "$stage" "$release"
chmod 755 "$release"
sed "s|/opt/cuberoot-photo/current|$release|g" "$release/$unit" > "$live.new"
chmod 0644 "$live.new"

ready() {
  curl --max-time 2 -fsS http://127.0.0.1:3076/healthz | grep -q '"ready":true'
}

wait_ready() {
  for _ in {1..20}; do
    if ready 2>/dev/null; then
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
pid=$(systemctl show -p MainPID --value "$unit")
wait_ready
group=$(systemctl show -p ControlGroup --value "$unit")
[[ $group == "/system.slice/$unit" ]]
if [[ -f /sys/fs/cgroup/memory$group/memory.swappiness ]]; then
  [[ $(<"/sys/fs/cgroup/memory$group/memory.swappiness") == 0 ]]
  [[ $(<"/sys/fs/cgroup/memory$group/memory.limit_in_bytes") == 805306368 ]]
else
  [[ $(<"/sys/fs/cgroup$group/memory.swap.max") == 0 ]]
  [[ $(<"/sys/fs/cgroup$group/memory.max") == 805306368 ]]
fi
# The previous failure first appeared during idle GC roughly two minutes
# after startup. A replacement process answering /healthz is not a pass.
for _ in {1..10}; do
  sleep 15
  [[ $(systemctl show -p MainPID --value "$unit") == "$pid" ]]
  ready
done
systemctl enable "$unit"
systemctl is-active "$unit"
trap - ERR
# Retain both the active build and the previous known-good one.
for dir in "$root"/release-*-*; do
  name=${dir##*/}
  [[ $name =~ ^release-[0-9]+-[0-9]+$ && $name != "$previous" && $dir != "$release" ]] || continue
  rm -rf -- "$dir"
done
