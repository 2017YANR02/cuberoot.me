"""Local-only build rehearsal. Never checkout, dispatch, upload or promote."""

import argparse
import json
import re
import shlex
import subprocess
import sys
import tempfile
import time
from pathlib import Path


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("target", help="Target defined by the selected repository")
    parser.add_argument("--repo", type=Path, default=Path(__file__).resolve().parents[2])
    parser.add_argument("--run", action="store_true", help="Actually send a committed snapshot to Mini")
    parser.add_argument("--local-main", action="store_true", help="Include committed changes awaiting push on main")
    args = parser.parse_args()
    root = args.repo.resolve()
    config = root / "ops" / "mini-build"
    plan = json.loads((config / "targets.json").read_text())
    if args.target not in plan["targets"] or not re.fullmatch("[a-z0-9-]+", args.target):
        parser.error("Choose one of " + ", ".join(plan["targets"]))

    def git(*cmd):
        return subprocess.check_output(["git", *cmd], cwd=root, text=True).strip()

    # No user-selected PR ref, working directory, Git metadata or developer env.
    ref = "refs/heads/main" if args.local_main else "refs/remotes/origin/main"
    sha = git("rev-parse", "--verify", ref + "^{commit}")
    if args.local_main:
        git("merge-base", "--is-ancestor", "refs/remotes/origin/main", sha)
    version = git("show", sha + ":" + plan["node"]).strip().lstrip("v")
    pm = json.loads(git("show", sha + ":" + plan["package"]))["packageManager"]
    if not re.fullmatch(r"\d+\.\d+\.\d+", version) or not re.fullmatch(r"pnpm@\d+\.\d+\.\d+", pm):
        parser.error("Expected exact Node and pnpm versions")
    if not re.fullmatch(r"[a-z0-9-]+", plan["cache"]):
        parser.error("Invalid cache namespace")
    fallback = plan["targets"][args.target]
    print(f"{root.name} {sha} / {args.target} / linux/amd64 / Node {version} / {pm}", flush=True)
    print(f"Cloud fallback (not invoked): {fallback}", flush=True)
    if not args.run:
        print("Plan only. No remote commands.")
        return 0

    # Only the reviewed recipe is read locally. Everything built comes from sha.
    recipe = (config / "build.sh").read_text()
    cache = f"mini-{plan['cache']}-{args.target}-amd64-{version}-{pm.split('@')[1]}"
    job = """set -euo pipefail
    start=$SECONDS
    trap 'for metric in memory.peak memory.swap.peak memory.events; do if test -r "/sys/fs/cgroup/$metric"; then echo "$metric"; cat "/sys/fs/cgroup/$metric"; fi; done' EXIT
    tar -xf - -C /src
    cd /src
    git init -q
    git index-pack --stdin < .mini-history.pack
    rm .mini-history.pack
    git update-ref --no-deref HEAD "$GITHUB_SHA"
    test "$(git rev-parse HEAD)" = "$GITHUB_SHA"
    export npm_config_cache=/cache/npm XDG_DATA_HOME=/cache/data XDG_CACHE_HOME=/cache/xdg COREPACK_HOME=/cache/xdg/node/corepack
    npm install --prefer-offline --no-audit --no-fund --prefix /tools "$PM"
    export PATH="/tools/node_modules/.bin:$PATH"
    test "pnpm@$(pnpm --version)" = "$PM"
    echo "Snapshot unpack and package manager ready in ${SECONDS}s"
    """ + recipe + """
    echo "Local rehearsal passed for $GITHUB_SHA ($TARGET) in $((SECONDS-start))s inside container"
    """
    # One shared slot across sites. No Docker socket, host filesystem, SSH
    # agent, production env or deploy tokens inside the build container.
    cmd = [
        "/Applications/Docker.app/Contents/Resources/bin/docker", "run", "--rm", "--init",
        "--memory=11264m", "--memory-swap=11264m",
        "--platform=linux/amd64", "--name", "mini-web-rehearsal", "--workdir", "/src",
        "--mount", f"type=volume,src={cache},dst=/cache", "-i",
        "-e", "CI=true", "-e", "NEXT_TELEMETRY_DISABLED=1", "-e", "VERCEL_TELEMETRY_DISABLED=1",
        "-e", "PM=" + pm, "-e", "GITHUB_SHA=" + sha, "-e", "TARGET=" + args.target,
        "node:" + version + "-bookworm", "timeout", "-k", "20s", "30m", "bash", "-c", job,
    ]
    ssh = ["ssh", "-T", "-o", "BatchMode=yes", "-o", "ConnectTimeout=8",
           "-o", "ServerAliveInterval=15", "-o", "ServerAliveCountMax=3", "mini"]
    remote = "export PATH=/Applications/Docker.app/Contents/Resources/bin:/opt/homebrew/bin:$PATH; "
    remote += "docker info --format '{{.MemTotal}}' >&2 || exit 125; exec " + shlex.join(cmd)
    started = time.monotonic()
    # Supply commit objects for team activity without host Git settings or unrelated refs.
    scratch = root / ".tmp" / "scratch"
    scratch.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=scratch) as directory:
        pack = Path(directory) / ".mini-history.pack"
        with pack.open("wb") as out:
            subprocess.run(["git", "pack-objects", "--revs", "--stdout", "--filter=tree:0"],
                           cwd=root, input=(sha + "\n").encode(), stdout=out, check=True)
        with subprocess.Popen(["git", "archive", "--format=tar", f"--add-file={pack}", sha, *plan["paths"]],
                              cwd=root, stdout=subprocess.PIPE) as archive:
            try:
                result = subprocess.run([*ssh, remote], stdin=archive.stdout, timeout=2100)
            except subprocess.TimeoutExpired:
                print("Timeout. Confirm the container has exited before retrying.", file=sys.stderr)
                return 124
            finally:
                archive.stdout.close()
            source_status = archive.wait()
    print(f"Elapsed with source transfer: {time.monotonic()-started:.1f}s")
    if result.returncode in (124, 125, 255):
        print(f"Mini unavailable, busy or timed out. Candidate fallback: {fallback}. No dispatch.", file=sys.stderr)
    elif result.returncode or source_status:
        print("Snapshot or build failed. Block release and inspect the error.", file=sys.stderr)
    return result.returncode or source_status


if __name__ == "__main__":
    sys.exit(main())
