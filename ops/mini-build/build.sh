#!/usr/bin/env bash
# Inside the disposable Linux rehearsal container only.
set -euo pipefail
[[ "$PWD" = /src && -f /.dockerenv && "$(uname -m)" = x86_64 ]]
web=core/packages/client
export TURBO_TELEMETRY_DISABLED=1
export TURBO_CACHE_DIR="/cache/turbo"
export pnpm_config_store_dir="/cache/pnpm"
export npm_config_prefer_offline=true
(cd core && [[ "$(pnpm store path)" = /cache/pnpm/* ]])

case "$TARGET" in
  origin)
    # Node sees every virtual CPU even though all build workers share 10 GiB.
    # Next 16 derives page workers from CIRCLE_NODE_TOTAL minus one.
    export CIRCLE_NODE_TOTAL=2 TURBO_TASKS_AVAILABLE_PARALLELISM=3 RAYON_NUM_THREADS=2
    export MALLOC_ARENA_MAX=2 MIMALLOC_PURGE_DELAY=0
    (cd core && pnpm install --frozen-lockfile --prefer-offline)
    mkdir -p "$web/.next"
    if [[ -d /cache/next ]]; then cp -a /cache/next "$web/.next/cache"; fi
    (cd core && NODE_ENV=production NODE_OPTIONS=--max-old-space-size=8192 pnpm --filter @cuberoot/client build:profile)
    mapfile -t entries < <(find "$web/.next/standalone" -name server.js -type f ! -path '*/node_modules/*')
    [[ ${#entries[@]} = 1 ]]
    entry=$(dirname "${entries[0]}")
    mkdir -p "$entry/.next/static" "$entry/public"
    cp -a "$web/.next/static/." "$entry/.next/static/"
    cp -a "$web/public/." "$entry/public/"
    diff -qr "$web/public" "$entry/public"
    (cd "$web" && bash scripts/smoke-standalone.sh)
    du -sh "$web/.next/standalone"
    if [[ -d "$web/.next/cache" ]]; then
      mkdir -p /cache/next
      cp -a "$web/.next/cache/." /cache/next/
    fi
    ;;
  vercel)
    npm install --prefix /vc --no-audit --no-fund vercel@69.2.0
    # Explicit local settings prevent an implicit pull of production secrets.
    mkdir .vercel
    touch .vercel/.env.production.local
    cat > .vercel/project.json <<'JSON'
{"orgId":"team_local","projectId":"prj_local","projectName":"cuberoot-me","settings":{"framework":"nextjs","rootDirectory":"core/packages/client","nodeVersion":"24.x","buildCommand":null,"installCommand":null,"outputDirectory":null,"devCommand":null}}
JSON
    export VERCEL_GIT_COMMIT_SHA="$GITHUB_SHA" VERCEL=1
    /vc/node_modules/.bin/vercel build --prod </dev/null
    node -e 'const c=require("./.vercel/output/config.json");if(c.version!==3||!c.routes?.length)throw Error("Invalid Vercel route manifest")'
    test -n "$(find .vercel/output/functions -name .vc-config.json -print -quit)"
    test -n "$(find .vercel/output/static -type f -name '*.js' -print -quit)"
    du -sh .vercel/output
    ;;
  *) exit 2 ;;
esac
