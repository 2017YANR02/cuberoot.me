import type { NextConfig } from "next";
import path from "node:path";
import dns from "node:dns";
import { existsSync, lstatSync, readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { PLATFORM_CANONICAL_REWRITES } from "./lib/platform-routes";
import { RETIRED_ROUTES, RETIRED_COMP_VIEWS, RETIRED_WORKSPACE_SECTIONS } from "./lib/retired-routes";
import { usesLocalStats, PUBLISHED_STATS_ORIGIN } from "@cuberoot/shared/stats-base";
import { WCA_STAT_PAGE_IDS } from "@cuberoot/shared/wca-stat-catalog";

// Browsers may probe the conventional root icon names (including sized and
// precomposed variants) even when the HTML declares the canonical asset.
const APPLE_TOUCH_ICON_ALIAS = '/apple-touch-icon:variant(-[0-9]+x[0-9]+|-precomposed|-[0-9]+x[0-9]+-precomposed)?.png';

// Force IPv4 first for upstream rewrites — node fetch's default IPv6-first
// order causes intermittent `getaddrinfo ENOTFOUND` on api.cuberoot.me proxy
// when AAAA lookup hangs and fails before A is tried. Set at module load so
// it applies to every next dev/build/start invocation.
dns.setDefaultResultOrder("ipv4first");

const isProd = process.env.NODE_ENV === "production";
// VERCEL=1 set by Vercel build env. Vercel's adapter manages output its own
// way; standalone + outputFileTracingRoot break Vercel's Turbopack path
// resolution (vercel/next.js#88579 — doubles path, manifest ENOENT).
const isVercel = process.env.VERCEL === "1";

// A normal CI checkout contains the procedural city only. A build supplied
// with the audited Blender release can use it without a separate opt-in.
function hasBundledShanghaiStream() {
  const assets = path.join(__dirname, 'public/assets/space');
  const stream = path.join(assets, 'shanghai-stream');
  const index = path.join(stream, 'index.json');
  if (!existsSync(index)) return false;
  try {
    // Reuse the packer's checks only when a release is present. The standalone
    // build's sparse checkout excludes design/, including the authoring tools.
    const design = path.resolve(__dirname, '../../../design/space');
    const { checkLineage, validateRecords, sha256 } = createRequire(path.join(__dirname, 'package.json'))(
      path.join(design, 'scripts/shanghai-stream-assets.mjs'));
    const pack = JSON.parse(readFileSync(index, 'utf8'));
    const source = readFileSync(path.join(assets, 'blender-v1/shanghai.json'));
    if (!pack.lineage || !pack.budgets || pack.source !== JSON.parse(source.toString()).sha256) return false;
    const audit = checkLineage(pack, readFileSync(path.join(design, 'references/shanghai-resource-manifest-20261227.json')));
    if (audit.authoritativeVisualSource.glb.sidecarSha256 !== sha256(source)) return false;
    // Check availability without re-reading gigabytes of geometry. The browser
    // verifies compressed geometry hashes as each district is requested.
    for (const [name, record] of validateRecords(pack)) {
      const file = lstatSync(path.join(stream, name), { throwIfNoEntry: false });
      if (!file?.isFile() || file.size !== record.bytes) return false;
    }
    return true;
  } catch (error) {
    console.warn('[space] Skipping unverified Shanghai stream', error);
    return false;
  }
}

const localDomains = process.env.NODE_ENV === 'development'
  ? (process.env.LOCAL_DOMAINS ?? '').split(',').map(domain => domain.trim()).filter(Boolean)
  : [];
// Opt in by installing the verified, read-only PG export on this Mac.
// An explicitly selected local API always takes precedence.
const ftoPreviewDir = path.resolve(__dirname, '../../../.local-data/alg-preview/fto');
const previewFto = process.env.NODE_ENV === 'development' && !localDomains.includes('alg')
  && process.env.CUBEROOT_LOCAL_DB !== '1' && !process.env.NEXT_PUBLIC_API_ORIGIN
  && existsSync(path.join(ftoPreviewDir, 'catalog.json'));
const domainOrigin = (domain: string) =>
  `http://127.0.0.1:${process.env[`LOCAL_API_PORT_${domain.toUpperCase().replaceAll('-', '_')}`] || process.env.LOCAL_API_PORT || '3001'}`;
const localAssistantOrigin = process.env.NODE_ENV === 'development'
  ? process.env.NEXT_PUBLIC_SITE_ASSISTANT_API_ORIGIN?.replace(/\/$/, '') ||
    (localDomains.includes('site-assistant') ? domainOrigin('site-assistant') : undefined)
  : undefined;

// Loopback belongs to the dev machine, not the phone opening its HTTPS preview.
// Keep explicit browser origins and the full local workspace's routing intact.
const proxyAssistant = !!localAssistantOrigin && !process.env.NEXT_PUBLIC_SITE_ASSISTANT_API_ORIGIN;

if (process.env.NODE_ENV === 'development') {
  const source = process.env.NEXT_PUBLIC_STATS_SOURCE;
  if (source && source !== 'local' && source !== 'published') {
    throw new Error('NEXT_PUBLIC_STATS_SOURCE must be local or published');
  }
  console.info(`[stats] source=${usesLocalStats() ? 'local (repository stats/; missing files fail without remote fallback)' : `published (${PUBLISHED_STATS_ORIGIN})`}`);
}

const nextConfig: NextConfig = {
  ...(!isProd && process.env.CUBEROOT_LOCAL_WORKSPACE === '1' && { devIndicators: false as const }),
  env: {
    ...(isProd && process.env.NEXT_PUBLIC_SPACE_STREAMING === undefined && hasBundledShanghaiStream()
      && { NEXT_PUBLIC_SPACE_STREAMING: '1' }),
    ...(previewFto && { CUBEROOT_FTO_PREVIEW: ftoPreviewDir }),
    ...(localAssistantOrigin && { NEXT_PUBLIC_SITE_ASSISTANT_API_ORIGIN: proxyAssistant ? "/" : localAssistantOrigin }),
    NEXT_PUBLIC_BOOT_ROUTE: isVercel ? 'vercel' : 'origin',
    NEXT_PUBLIC_BOOT_RELEASE: (process.env.VERCEL_GIT_COMMIT_SHA || process.env.GITHUB_SHA || '').slice(0, 12),
  },
  outputFileTracingIncludes: { "/api/admin/team-activity": ["./.generated/team-activity.json"] },
  // Vercel serves these trees from static.cuberoot.me. Dynamic fs reads in
  // the local handlers would otherwise package the entire repository trees.
  ...(isProd && isVercel && {
    outputFileTracingExcludes: {
      "/stats/*": ["../../../stats/**/*"],
      "/tools/*": ["../../../tools/**/*"],
    },
  }),
  // Distinguish the self-hosted build before Vercel's reserved static 404 handler.
  // Relative URLs keep module workers and fonts on the page's own origin.
  ...(isProd && !isVercel ? { assetPrefix: '/_origin' } : {}),
  // The build command requires native tsgo AFTER Next generates .next/types.
  // Any type error fails the command before either deployment can publish.
  // Avoid repeating the same check in Next's slower JS TypeScript worker.
  typescript: { ignoreBuildErrors: true, ...(!isProd && process.env.CUBEROOT_LOCAL_WORKSPACE === '1'
    ? { tsconfigPath: 'tsconfig.workspace-local.json' } : {}) },
  ...(!isProd && process.env.NEXT_DEV_DIST_DIR && { distDir: process.env.NEXT_DEV_DIST_DIR }),
  // Self-contained server bundle for systemd `next start` on next.cuberoot.me
  // (prod only). In dev, `output: standalone` + `outputFileTracingRoot`
  // pointing at the workspace root makes Turbopack walk the entire monorepo
  // node_modules on every change, which pegs CPU. On Vercel, omit both —
  // Vercel handles bundling/tracing through its own adapter, and standalone
  // conflicts with their Turbopack manifest expectations.
  ...(isProd && !isVercel && {
    output: "standalone" as const,
    outputFileTracingRoot: path.join(__dirname, "../../"),
  }),

  // Dev-only: allow the frp tunnel host (dev.cuberoot.me → frp → 127.0.0.1:3000)
  // to hit /_next/* dev assets + HMR. Next 16 dev blocks cross-origin requests to
  // internal resources unless the origin is listed here. Ignored in prod/Vercel.
  allowedDevOrigins: ["dev.cuberoot.me", "*.cuberoot.me", "*.huizhi.ink",
    ...(process.env.NEXT_PUBLIC_CUBEROOT_LAN_ORIGIN ? [new URL(process.env.NEXT_PUBLIC_CUBEROOT_LAN_ORIGIN).hostname] : [])],

  ...(isProd && isVercel && {
    webpack(config, { isServer }) {
      // sql.js bundles its browser implementation. The conditional node:fs and
      // node:crypto imports are reachable only when running in Node.
      if (!isServer) config.module.noParse = /[\\/]sql-asm-memory-growth\.js$/;
      // This container builds once. Bound the live module graph and release
      // each compiler before assembling the next bundle.
      config.cache = false;
      config.parallelism = 2;
      config.optimization.concatenateModules = false;
      return config;
    },
  }),
  experimental: {
    // Restoring the dev graph across workspace rebuilds can repeatedly send an
    // entry-chunk restart on HMR subscription. Keep Fast Refresh in memory.
    ...(!isProd && {
      turbopackFileSystemCacheForDev: process.env.CUBEROOT_DEV_MEMORY_CACHE === "0",
      // Next 16.4.6 can send "HMR hash mismatch" when the first smart-cube
      // connection loads the 3D view and replay chunks together. A full reload
      // drops Web Bluetooth. Keep client chunk downloads lazy, but compile ahead.
      turbopackLazyDynamicImports: false,
      turbopackLazyDynamicImportsSSR: true,
    }),
    optimizePackageImports: ["three", "maplibre-gl", "katex"],
    // Build on the standard 8 GiB Vercel machine. Keep client minification.
    ...(isProd && isVercel && {
      serverSourceMaps: false,
      webpackMemoryOptimizations: true,
      webpackBuildWorker: true,
      serverMinification: false,
      cpus: 1,
      staticGenerationMaxConcurrency: 2,
    }),
    // Cached trainer documents must hydrate without a live dev-server WebSocket.
    // Next's split React debug channel otherwise leaves offline Flight decoding pending.
    reactDebugChannel: false,
  },

  // Keep trailing slashes intact so /tools/cstimer/ stays as-is and the
  // iframe's relative URLs resolve to /tools/cstimer/css/... not /tools/css/...
  // Pages without slashes still work because the [...slug] route handler accepts either.
  skipTrailingSlashRedirect: true,

  transpilePackages: ["@cuberoot/app-ui", "mp4box", "mediainfo.js", "@cuberoot/timer-ui"],
  // cubing.js worker compat is generated once by core/scripts/build-cubing-worker.mjs
  // into each host's public assets. The patched dependency always requests the
  // stable /cubing-chunks/search-worker-entry.js URL.

  // COOP/COEP 只发给真用 SharedArrayBuffer (cubeopt-wasm) 的 /scramble/solver。
  // 历史 nginx 把 analyzer 一起套了 — 但 analyzer 用 classic worker + emscripten
  // (无 SAB),COEP=require-corp 会拦住 /analyze-worker/analyzer.js (Chrome 即使
  // 同源 classic worker 在 COEP 下也要 CORP)。
  // 全站打开会把所有跨域 <img> (WCA 头像) 拦死。
  //
  // ⚠️ 关键 (2026-06-06 修):页面发了 COEP:require-corp 后,该页里 `new Worker()`
  // 加载的**任何 worker 脚本响应自身也必须带 COEP:require-corp**,否则浏览器在
  // cross-origin-isolated 上下文里直接拒绝实例化(opaque error,无 message)。
  // 页面只有 COEP 而 worker 响应没带对应响应头时,cubeopt 主 worker
  // (/cubeopt/wasm-worker.js)、
  // 它 import 的 emscripten pthread worker (/cubeopt/cube48opt*.mjs)、以及 kociemba
  // module worker (Turbopack 产到 /_next/static/*) 全部加载失败 → solver 永远卡"忙"。
  // 修法:给这些 worker/资产路径补 COEP:require-corp(同源资产再加 CORP:same-origin)。
  // 注:COEP 响应头只在 require-corp 上下文里当 worker/document 加载时生效,普通
  // 子资源(其它页的 /_next chunk、跨域图)忽略它 → 全站加这头是安全的,不会拦图。
  async headers() {
    const workerAsset = [
      { key: "Cross-Origin-Embedder-Policy", value: "require-corp" },
      { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
    ];
    return [
      { source: "/videos/stackmat/v1/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
      { source: "/images/shop/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
      // Kill-switch service worker (public/sw.js): never cache, so clients with
      // the retired worker pick up the self-destruct script on their next update check.
      {
        source: "/sw.js",
        headers: [{ key: "Cache-Control", value: "no-cache, no-store, must-revalidate" }],
      },
      { source: "/assistant/:path*", headers: [{ key: "Cache-Control", value: "public, no-cache, must-revalidate" }] },
      { source: "/double-zbll-sw.js", headers: [{ key: "Cache-Control", value: "no-cache" }] },
      { source: "/data/double-zbll/manifest.json", headers: [{ key: "Cache-Control", value: "public, max-age=300" }] },
      { source: "/data/double-zbll/:file((?:pairs|cases)-[a-f0-9]+\\.(?:bin|json))", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
      { source: "/maplibre/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
      // Copied from Three.js at build time. Its revision is part of the URL.
      { source: "/vendor/space-basis/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=2592000" }] },
      // Long-cache bare public/ assets. Next only auto-immutables hashed
      // /_next/static/*; files served straight from public/ default to
      // `max-age=0, must-revalidate`, so every page navigation re-validates
      // (304) the DeskPet SVG frames (~98 of them), icons, fonts and favicon.
      // Each 304 is a billable Vercel Edge Request — measured at ~22% of all
      // traffic — and is the dominant reason Edge Requests overran the limit
      // while Functions/CPU did not (pure request-count, no compute). One
      // change covers Vercel AND the origin (nginx proxies Next's headers).
      // Art/fonts are content-stable → immutable 1y (rename to bust). Icons /
      // favicon may change → 30d so a new logo propagates without a rename.
      {
        source: "/deskpet/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      // /sim 手部模型在生产走 static.cuberoot.me；开发期允许本机替换或 307 回退，不加 30d 强缓存。
      ...(isProd ? [{
        source: "/sim/hands/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=2592000" }],
      }] : []),
      {
        source: "/fonts/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      {
        source: "/icons/nav-sites/:file(sprite-[a-f0-9]+\\.webp)",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      {
        source: "/icons/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=2592000" }],
      },
      {
        source: APPLE_TOUCH_ICON_ALIAS,
        headers: [{ key: "Cache-Control", value: "public, max-age=2592000" }],
      },
      {
        source: "/_assets/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=2592000" }],
      },
      {
        source: "/favicon.ico",
        headers: [{ key: "Cache-Control", value: "public, max-age=2592000" }],
      },
      {
        source: "/cstimer_logo.png",
        headers: [{ key: "Cache-Control", value: "public, max-age=2592000" }],
      },
      {
        source: "/assets/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=2592000" }],
      },
      // Blender exports update the manifest; its hash versions the model URL.
      {
        source: "/assets/space/blender-v1/:asset.json",
        headers: [{ key: "Cache-Control", value: "no-store" }],
      },
      // Keep both city manifests fresh. Only content-addressed files are immutable.
      {
        source: "/assets/space/shanghai-stream/index.json",
        headers: [{ key: "Cache-Control", value: "no-store" }],
      },
      {
        source: "/assets/space/shanghai-stream/:file([a-f0-9]{64}\\.(?:glb\\.gz|webp|jpg|png|ktx2))",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      // Illustrated 404 assets and project briefs use versioned filenames.
      {
        source: "/illustrations/not-found/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      {
        source: "/images/overview/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      // High-resolution certificate photographs are content-stable. Filenames
      // change if a scan is replaced, so they can be cached immutably.
      {
        source: "/images/ruimin/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      // Big content-stable wasm served straight from public/ defaulted to
      // max-age=0 → every /frame-count load 304-revalidated (billable edge
      // request) and risked re-downloading the whole file on a validation miss.
      // Third-party, effectively immutable → cache 30d (rename to bust), like icons.
      {
        source: "/ffmpeg/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=2592000" }],
      },
      {
        source: "/MediaInfoModule.wasm",
        headers: [{ key: "Cache-Control", value: "public, max-age=2592000" }],
      },
      // Analyzer worker bundle (our build artifact, fixed filename → could change
      // on rebuild). Was max-age=0; cache 1 day to kill repeat-visit 304s while a
      // solver fix still propagates within a day. NO COEP here — the analyzer uses
      // a classic worker and require-corp would block it (see headers note above).
      {
        source: "/analyze-worker/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=86400" }],
      },
      // The reviewed Finder defaults keep a stable URL across upstream syncs.
      {
        source: "/data/sq1-pbl/finder-defaults.json",
        headers: [{ key: "Cache-Control", value: "public, max-age=600, s-maxage=3600, stale-while-revalidate=86400" }],
      },
      // /scramble/solver 现在是统一求解路由(?event= 分发):只有 3×3 cubeopt(event=333
      // 或缺省 event)要 SharedArrayBuffer → 只给它发 COOP/COEP。其余 event(222/pyram/skewb/
      // sq1)是普通文档,绝不能套 COEP(rust-cross worker + 跨域 27MB 表会被 require-corp 拦死)。
      // 故按 query 条件下发:has event=333 或 missing event 才发。跨 333 边界的切换是硬导航
      // (SolveTabs 原生 <a>),每次整页重载按本规则重算 COEP,软导航不会错带/漏带头。
      {
        source: "/:lang(zh|en)?/scramble/solver",
        has: [{ type: "query", key: "event", value: "333" }],
        headers: [
          { key: "Cross-Origin-Embedder-Policy", value: "require-corp" },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
        ],
      },
      {
        source: "/:lang(zh|en)?/scramble/solver",
        missing: [{ type: "query", key: "event" }],
        headers: [
          { key: "Cross-Origin-Embedder-Policy", value: "require-corp" },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
        ],
      },
      // Both video tool documents use the reconstruction module workers.
      {
        source: "/:lang(zh|en)?/frame-count",
        headers: [...workerAsset, { key: "Cross-Origin-Opener-Policy", value: "same-origin" }],
      },
      { source: "/vendor/video-recon/:path*", headers: workerAsset },
      {
        source: "/vendor/video-recon/models/:file(.*\\.onnx)",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      {
        source: "/video-recon-sw.js",
        headers: [...workerAsset, { key: "Cache-Control", value: "no-cache" }],
      },
      // cubeopt-wasm: 主 worker + 9 个 emscripten pthread 模块 + .wasm。
      // wasm/mjs 内容稳定 → immutable(同时保留 COEP/CORP);大文件,缓存还省 Origin Transfer。
      {
        source: "/cubeopt/:path*",
        headers: [...workerAsset, { key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      // Turbopack/构建产物里的 module worker(kociemba.worker.ts 等)
      { source: "/_next/static/:path*", headers: workerAsset },
      { source: "/_origin/_next/static/:path*", headers: workerAsset },
      // cubing.js search worker(构建前生成到 public/cubing-chunks)
      { source: "/cubing-chunks/:path*", headers: workerAsset },
    ];
  },

  // Keep external proxies limited to /v1. afterFiles runs before dynamic
  // routes, so the local capture catch-all is explicitly excluded below.
  async rewrites() {
    const localApi = process.env.NODE_ENV === 'development' && process.env.CUBEROOT_LOCAL_DB === '1'
      ? process.env.NEXT_PUBLIC_API_ORIGIN : undefined;
    // [lang] makes even named WCA pages dynamic to Next's matcher. Derive their
    // names from the filesystem so a catch-all 404 cannot swallow a sibling page.
    const wcaSiblings = readdirSync(path.join(__dirname, 'app/[lang]/wca'), { withFileTypes: true })
      .filter(entry => entry.isDirectory() && !/^[\[(_@]/.test(entry.name))
      .map(entry => entry.name);
    const wcaPagePattern = [...WCA_STAT_PAGE_IDS, ...wcaSiblings]
      .map(id => id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
    return {
      beforeFiles: [
        ...(previewFto ? [{
          source: '/v1/alg/sets/fto/:set(catalog|l2c|lbt|1lp|pf|tl|lt|tcp|1l3t)',
          destination: '/api/alg/snapshot/fto/:set',
        }] : []),
        ...(isProd ? [{
          source: '/_origin/_next/static/:path*',
          destination: isVercel ? 'https://next.cuberoot.me/_next/static/:path*' : '/_next/static/:path*',
        }] : []),
        // Config rewrites resolve internally on both hosts. Proxy rewrites can
        // self-proxy HTTPS to standalone's HTTP port behind TLS termination.
        ...RETIRED_ROUTES.map(route => ({
          source: `/:lang(en|zh)?${route.path}${'descendants' in route ? '/:path*' : ''}`,
          destination: '/404',
        })),
        ...RETIRED_COMP_VIEWS.map(view => ({
          source: '/:lang(en|zh)?/wca/comp/:slug',
          has: [{ type: 'query' as const, key: 'view', value: view }],
          destination: '/404',
        })),
        ...RETIRED_WORKSPACE_SECTIONS.map(section => ({
          source: '/:lang(en|zh)?/admin/team',
          has: [{ type: 'query' as const, key: 'section', value: section }],
          destination: '/404',
        })),
        // Platform canonical aliases keep their /platform/* URL while serving
        // the existing main-site implementation. This is the complete shared
        // functionality, not a duplicate page or a link-only placeholder.
        // Native teacher catalog, details and application render inside Platform itself.
        ...PLATFORM_CANONICAL_REWRITES,
        // Legacy WCA OAuth callback URL — registered with WCA as /callback.html.
        // Internal rewrite (not redirect) so the URL bar stays /callback.html and
        // WCA's exact redirect_uri match still passes. Same page as /auth/callback.
        { source: "/callback.html", destination: "/auth/callback" },
        // Person detail + student management: unbounded wcaId space backed by
        // ONE prerendered static shell per route. Keep the more specific nested
        // route before the generic person route so /students is not swallowed as
        // a WCA ID. Clients read the real id from window.location.
        { source: "/:lang(en|zh)/wca/persons/:wcaId/students", destination: "/:lang/wca/persons/_/students" },
        { source: "/:lang(en|zh)/contests/persons/:id", destination: "/:lang/contests/persons/_" },
        { source: "/:lang(en|zh)/wca/persons/:wcaId", destination: "/:lang/wca/persons/_" },
        // Teacher/organization livestream scripts are DB-backed and unbounded.
        // One static shell reads the real numeric id from window.location.
        { source: "/:lang(en|zh)/teachers/scripts/:scriptId([0-9]+)", destination: "/:lang/teachers/scripts/_" },
        // Colpi letter-pair detail: same sentinel-shell trick as persons above.
        // Crawlers enumerate the pair space; without this each pair URL burns a
        // function render after every deploy (per-deployment ISR cache reset).
        { source: "/:lang(en|zh)/memo/colpi/:pair", destination: "/:lang/memo/colpi/_" },
        // Recon edit form: same sentinel. Every recon list/detail renders an
        // "edit" <Link> to /recon/submit/<id>; Next prefetched them all, so each
        // id was a MISS function render of an auth-gated, zero-SEO edit form.
        // One static shell backs every id (see recon/submit/[editId]/page.tsx).
        { source: "/:lang(en|zh)/recon/submit/:editId", destination: "/:lang/recon/submit/_" },
        // Forum subforum list: unbounded slug space, sentinel shell (client reads
        // the slug from window.location — see forum/f/[slug]/page.tsx).
        { source: "/:lang(en|zh)/forum/f/:slug", destination: "/:lang/forum/f/_" },
        // Shared calendar: one static shell backs every share token (the token
        // space is random + unbounded, and the page is noindex by design).
        // See calendar/s/[token]/page.tsx.
        { source: "/:lang(en|zh)/calendar/s/:token", destination: "/:lang/calendar/s/_" },
        // NOTE: /forum/t/:id is deliberately NOT a sentinel — it runs ISR +
        // generateMetadata so a shared thread link carries a per-thread social
        // card (title + excerpt). See forum/t/[id]/page.tsx (mirrors recon/[id]).
        // Competition detail: ~17k comps, pure client shell (all data fetched in the
        // browser). Same sentinel trick — one static shell backs every comp slug so a
        // crawler / post-deploy sweep never burns a function render per slug (this was
        // the Function Invocations spike). See wca/comp/[slug]/page.tsx.
        // 负向断言绕开真实静态子页(stats/sources),否则它们也会被吞进哨兵壳
        // (WCA comp id 是 [A-Za-z0-9]+ 且首字母大写年份结尾,不会撞这两个词,但防御性排除)。
        { source: "/:lang(en|zh)/wca/comp/:slug/result/:event/:round/:person", destination: "/:lang/wca/comp/_" },
        { source: "/:lang(en|zh)/wca/comp/:slug((?!stats$|sources$)[^/]+)", destination: "/:lang/wca/comp/_" },
        // Personal-recon pages: unbounded wcaId space, pure client shell (same latent
        // spike as the comp page above). One static sentinel shell.
        // See recon/person/[wcaId]/page.tsx.
        { source: "/:lang(en|zh)/recon/person/:wcaId", destination: "/:lang/recon/person/_" },
        // Case editor URLs keep the same static sentinel shell as case details. Put the
        // four-segment form first so `/edit` remains a real, refreshable browser URL.
        { source: "/:lang(en|zh)/alg/:puzzle/:set/:seg((?!run$|select$|simple$)[^/]+)/edit", destination: "/:lang/alg/_/_/_" },
        // Alg subgroup list AND per-case detail share one segment
        // (/alg/<puzzle>/<set>/<seg>): <seg> is either a subgroup (ur / u / a+) or a
        // single case (ur3 / s+b1 / a+-eo). Both are pure client shells (loadAlg in the
        // browser). The space grows with the alg DB (1LLL alone ~3.4k cases), so route
        // every URL to ONE static sentinel shell — no per-URL function render on a
        // crawler sweep. The negative lookahead keeps the real static siblings
        // (run / select / simple) on their own routes. See alg/[puzzle]/[set]/[subgroup]/page.tsx.
        { source: "/:lang(en|zh)/alg/:puzzle/:set/:seg((?!run$|select$|simple$)[^/]+)", destination: "/:lang/alg/_/_/_" },
      ],
      afterFiles: [
        // Serve the existing brand asset without redirecting or duplicating it.
        { source: APPLE_TOUCH_ICON_ALIAS, destination: '/icons/apple-touch-icon.png' },
        // Reject unknown stats before streaming starts; notFound() inside a
        // streamed shell otherwise renders a 404 screen with HTTP 200.
        { source: `/:lang(en|zh)?/wca/:statId((?!(?:${wcaPagePattern})(?:/|$))[^/]+)`, destination: '/404' },
        // Dev only: FMC chain solver (vendored cubelib) runs as a local native
        // service on :8099 — proxy /v1/fmc/* to it so ChainExplorer can fetch it
        // without CORS. Must precede the general /v1 rule. In prod this falls
        // through to api.cuberoot.me/v1/fmc/* (nginx routes /v1/fmc → cubelib-server).
        ...(process.env.NODE_ENV === "development"
          ? [{ source: "/v1/fmc/:path*", destination: "http://127.0.0.1:8099/:path*" }]
          : []),
        // Dev + opt-in: route selected /v1 domains to the locally-run Hono server
        // (:3001) against local pg13, so DATA edits for those domains (case moves,
        // subgroup renames, new wiki terms, …) can be verified locally BEFORE push.
        // Pick domains with LOCAL_DOMAINS=alg,wiki (comma list); every other /v1
        // endpoint still hits prod via the rule below — so local pg13 only needs the
        // seeded tables for the chosen domains. Seed + run: server/scripts/README.md.
        ...[...new Set(localAssistantOrigin ? [...localDomains, 'site-assistant'] : localDomains)]
          .filter(domain => domain !== 'recon-capture-local' && (!localApi || domain === 'site-assistant' && localAssistantOrigin))
          .map(domain => ({
            source: `/v1/${domain}/:path*`,
            destination: `${domain === 'site-assistant' ? localAssistantOrigin : domainOrigin(domain)}/v1/${domain}/:path*`,
          })),
        // Dev: proxy backend so loadAlg() etc. don't trip CORS from 127.0.0.1.
        // In prod, apiUrl() builds absolute https://api.cuberoot.me URLs directly.
        // The capture-only local handler must reach its dynamic route, including
        // in production where it returns 404. Never fall back to the live API.
        { source: "/v1/:path((?!recon-capture-local(?:/|$)).*)?", destination: `${localApi ?? 'https://api.cuberoot.me'}/v1/:path*` },
      ],
      fallback: [],
    };
  },

  // Legacy public URL redirects. Query strings auto-pass through
  // (e.g. /analyze?lang=zh → /scramble/analyzer?lang=zh).
  // /average → /calc?tab=average merges with any incoming ?lang=zh.
  // permanent: true = 308 (cached forever); these URL renames are stable.
  async redirects() {
    // Model admission uses the visitor IP observed by the API. Avoid forwarding
    // these requests from the website server's own outbound IP.
    const assistantOrigin = localAssistantOrigin || 'https://api.cuberoot.me';
    return [
      ...(proxyAssistant ? [] : ['/v1/site-assistant', '/v1/site-assistant/providers', '/v1/site-assistant/conversations/:conversation/messages']).map(source => ({
        source, destination: assistantOrigin.replace(/\/$/, '') + source, permanent: false,
      })),
      // Back-compat for the earlier Next route shape /tutorial/p/<slug>.
      { source: "/tutorial/lbl2", destination: "/tutorial/lbl", permanent: true },
      { source: "/:lang(en|zh)/tutorial/lbl2", destination: "/:lang/tutorial/lbl", permanent: true },
      { source: "/tutorial/p/:slug", destination: "/tutorial-legacy/:slug", permanent: true },
      { source: "/analyze", destination: "/scramble/analyzer", permanent: true },
      { source: "/average", destination: "/calc?tab=average", permanent: true },
      { source: "/scramble-stats", destination: "/scramble/stats", permanent: true },
      { source: "/gen", destination: "/scramble/gen", permanent: true },
      { source: "/patterns", destination: "/scramble/pattern", permanent: true },
      { source: "/upcoming-comps", destination: "/wca/comp", permanent: true },
      { source: "/theory", destination: "/math", permanent: true },
      { source: "/theory/group", destination: "/math/group", permanent: true },
      { source: "/theory/god", destination: "/math/god", permanent: true },
      { source: "/scramble/god", destination: "/math/god", permanent: true },
      { source: "/dev/ts", destination: "/dev/language/ts", permanent: true },
      { source: "/dev/rust", destination: "/dev/language/rust", permanent: true },
      { source: "/dev/go", destination: "/dev/language/go", permanent: true },
      { source: "/dev/python", destination: "/dev/language/python", permanent: true },
      { source: "/dev/c", destination: "/dev/language/c", permanent: true },
      { source: "/dev/cpp", destination: "/dev/language/cpp", permanent: true },
      { source: "/dev/zig", destination: "/dev/language/zig", permanent: true },
      { source: "/dev/swift", destination: "/dev/language/swift", permanent: true },
      { source: "/dev/kotlin", destination: "/dev/language/kotlin", permanent: true },
      { source: "/dev/java", destination: "/dev/language/java", permanent: true },
      { source: "/dev/javascript", destination: "/dev/language/javascript", permanent: true },
      { source: "/dev/mojo", destination: "/dev/language/mojo", permanent: true },
      { source: "/dev/compare", destination: "/dev/language/compare", permanent: true },
      { source: "/dev/scramble", destination: "/dev/language/scramble", permanent: true },
      // /alg 不再有自己的落地页(项目卡片已换成页首下拉)——「公式库」就等于默认魔方
      // 三阶的公式集页。配置层直接跳,省掉一个只会 redirect 的函数渲染;两条是因为
      // 英文裸 URL(/alg)与 /zh、/en 前缀是不同的 path(Pattern B)。
      // permanent: false —— 默认魔方是产品选择,不该被浏览器永久缓存成 308。
      { source: "/alg", destination: "/alg/3x3", permanent: false },
      { source: "/:lang(en|zh)/alg", destination: "/:lang/alg/3x3", permanent: false },
      // /battle is retired — the battle experience lives only at /timer?players=2..4.
      // No redirect: old /battle URLs 404 on purpose.
      // /blog/* → blog.cuberoot.me (双轨:境内 nginx 在主域 vhost ^~ /blog/ alias 直 serve;
      // next.cuberoot.me 没这个 alias,统一由 Next 配置跳到子域。)
      { source: "/blog", destination: "https://blog.cuberoot.me/", permanent: false },
      { source: "/blog/:path*", destination: "https://blog.cuberoot.me/:path*", permanent: false },
    ];
  },
};

export default nextConfig;

