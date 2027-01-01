// Next 16 proxy (formerly middleware). Owns the site's language routing.
//
// PATTERN B — English lives at the BARE address (no /en prefix):
//   - English is served at /foo. A bare path is internally REWRITTEN to /en/foo
//     (the [lang] tree still renders), so the URL stays clean AND there is no
//     redirect hop for the majority (English) audience — which also trims
//     Vercel edge requests.
//   - Chinese lives under /zh/foo (served as-is).
//   - Explicit /en/foo still serves (old links keep working) but its
//     rel=canonical points at the bare /foo, so English keeps ONE canonical URL.
//     (We can't 308 /en→bare: the bare→/en rewrite re-enters middleware on its
//     /en target, and a redirect there would loop.)
//   - A bare path is shown in Chinese (308 → /zh/foo) only when the visitor's
//     environment says so: lang cookie = zh, else Accept-Language contains zh.
//     Anyone who has chosen English (cookie = en) always stays bare.
//
// Because bare → /en is a blanket rewrite, there is no MIGRATED_PATHS whitelist
// anymore: a new top-level route just works (the old whitelist is what bit
// /article). Only app-root, non-[lang] routes are excluded (see NON_LANG).
//
// Ordering (Next): next.config redirects → THIS proxy → beforeFiles rewrites →
// filesystem. So the bare-target renames in next.config resolve BEFORE us (we
// then route their bare result), and the persons-sentinel beforeFiles rewrite
// (/:lang(en|zh)/wca/persons/:id → …/_) resolves AFTER us, matching the /en/…
// path we rewrite to — neither needs Pattern-B-specific changes.

import { NextResponse } from 'next/server';
import { AUTOMATION_HEADER } from '@cuberoot/shared/site-automation';
import { crawlerSourceDenial } from '@cuberoot/shared/googlebot';
import { INSTALLED_COMMUNITY_POLICY_PATH } from '@cuberoot/shared/installed-content';
import { installedCommunityResponse } from './lib/installed-community-server';
import type { NextRequest } from 'next/server';
import { fillPlatformParams, matchPlatformRoute } from './lib/platform-routes';
import { competitionGate } from './lib/competition-gate';
import { walkRetryAfter } from './lib/traffic-defense';
import { competitionWorkspaceHref } from './lib/competition-links';
import { isRetiredAlgTrainer, retiredAlgTrainerHref } from './lib/timer-training-catalog';
import { canonicalTimerPracticeSearch } from './lib/timer-practice-url';
import { isRetiredRoute } from './lib/retired-routes';
import { isAdminPreviewPath, adminPreviewAccessDenied, ADMIN_PREVIEW_HEADERS } from './lib/admin-preview-access';

const SUPPORTED_LOCALES = ['en', 'zh'] as const;
type Locale = typeof SUPPORTED_LOCALES[number];

// A self-hosted Next server behind a TLS-terminating proxy cannot transparently
// serve a middleware *rewrite*: it does not consume the x-middleware-rewrite
// header internally and self-proxies the rewrite using x-forwarded-proto=https
// against its own HTTP-only port → `write EPROTO ... packet length too long` →
// 500 (vercel/next.js#91844 + #54450). Only Vercel's edge serves it correctly.
//
// The build-time gate mirrors next.config's standalone gate (isProd &&
// !isVercel) — that's the systemd :3002 target behind nginx.
const IS_STANDALONE = process.env.NODE_ENV === 'production' && process.env.VERCEL !== '1';

// …but the same EPROTO 500 hits `next dev` whenever it is ALSO reached through
// a TLS-terminating proxy — dev.cuberoot.me → frp → local :3000, where nginx
// sends X-Forwarded-Proto: https. NODE_ENV is 'development' there, so the
// build-time gate misses it and every bare (English) URL 500s while /zh works.
// Decide per request instead: forwarded https + not Vercel ⇒ can't rewrite.
function cannotRewrite(req: NextRequest): boolean {
  if (IS_STANDALONE) return true;
  return process.env.VERCEL !== '1' && req.headers.get('x-forwarded-proto') === 'https';
}

// App-root routes that are NOT under app/[lang]/* — route handlers, OAuth, the
// worker-asset trees, the kill-switch service worker. These pass through
// untouched: rewriting bare /tools/… to /en/tools/… would 404 (no such page in
// the [lang] tree). Static assets + /v1 are already dropped by config.matcher.
const NON_LANG = /^\/(\.well-known|api|auth|callback\.html|cubing-chunks|vendor\/video-recon|stats|tools|music\/library|sim\/hands|cubeopt|analyze-worker|sw\.js|v1)(\/|$)/;

function stripLocalePrefix(pathname: string): { locale: Locale | null; rest: string } {
  for (const loc of SUPPORTED_LOCALES) {
    if (pathname === `/${loc}`) return { locale: loc, rest: '/' };
    if (pathname.startsWith(`/${loc}/`)) return { locale: loc, rest: pathname.slice(loc.length + 1) };
  }
  return { locale: null, rest: pathname };
}

// Environment language for a BARE request. Explicit cookie wins; else
// Accept-Language. 'en' stays bare; 'zh' diverts to its prefix.
function preferredLocale(req: NextRequest): Locale {
  const cookie = req.cookies.get('lang')?.value;
  if (cookie === 'en' || cookie === 'zh') return cookie;
  const al = (req.headers.get('accept-language') ?? '').toLowerCase();
  if (al.includes('zh')) return 'zh';
  return 'en';
}

function setLangCookie(res: NextResponse, lang: Locale) {
  res.cookies.set('lang', lang, { maxAge: 60 * 60 * 24 * 365, path: '/', sameSite: 'lax' });
}

// SEO canonical + hreflang as HTTP Link headers (Google & Bing both honor
// these). Central — covers every route without touching a page component, and
// SSG-safe (middleware runs on prerendered/CDN responses too, so it never opts
// a page into dynamic rendering). English canonical is the BARE URL; Chinese is
// /zh/…; x-default points at the bare (English) URL. Host hard-pinned to the
// bare domain so www / next.cuberoot.me / *.vercel.app previews self-consolidate.
// `rest` is the locale-stripped path, so en/zh share one sub-path.
const CANONICAL_HOST = 'https://cuberoot.me';

// Routes that compute their OWN canonical in generateMetadata and therefore must
// NOT also get one from this header. Two sources naming different URLs is a
// conflict Google resolves by ignoring BOTH and picking its own — which would
// silently undo the very consolidation the page is doing.
//
// Only recon DETAIL pages qualify: `/recon/2523` and `/recon/2523-<slug>` both
// canonicalise to the slugged form (recon/[id]/page.tsx → reconCanonical), so on
// the bare-id URL the header said `/recon/2523` while the HTML said
// `/recon/2523-zhen-chen-oh-2026wca-f`. Verified live before the fix.
//
// Deliberately narrow — `\d[^/]*$` means one segment starting with a digit, so
// it matches the detail page and nothing else. /recon (list), /recon/submit,
// /recon/submit-sketch, /recon/person/<wcaId> and /recon/<id>/alt/<n> have no
// generateMetadata of their own and still need the header's canonical.
const OWNS_ITS_CANONICAL = /^\/recon\/\d[^/]*$/;

function platformSeoRoute(rest: string): { rest: string; ownsCanonical: boolean; noindex: boolean } | null {
  const shop = rest === '/shop' || rest.startsWith('/shop/');
  if (!shop && rest !== '/platform' && !rest.startsWith('/platform/')) return null;
  const rawSegments = (shop ? rest : rest.slice('/platform'.length)).split('/').filter(Boolean);
  const segments = rawSegments.map((segment) => {
    try { return decodeURIComponent(segment); } catch { return segment; }
  });
  const match = matchPlatformRoute(segments);
  if (!match) return { rest, ownsCanonical: true, noindex: true };
  const noindex = match.definition.access !== 'public'
    || ['shop-cart', 'shop-checkout', 'search', 'offline', 'login', 'notifications', 'online-competition-preview', 'course-lesson', 'course-section-introduction', 'course-section-trial', 'course-section-core', 'certificate', 'qr'].includes(match.definition.id);
  const canonicalRest = match.definition.canonicalHref
    ? fillPlatformParams(match.definition.canonicalHref, match.params)
    : rest;
  return {
    rest: canonicalRest,
    ownsCanonical: match.definition.kind !== 'canonical' && !match.definition.canonicalHref,
    noindex,
  };
}

function setSeoLinkHeaders(res: NextResponse, rest: string, locale: Locale) {
  const platformRoute = platformSeoRoute(rest);
  if (platformRoute?.noindex) {
    res.headers.set('X-Robots-Tag', 'noindex, nofollow');
    return;
  }
  const seoRest = platformRoute?.rest ?? rest;
  const sub = seoRest === '/' ? '' : seoRest;
  const en = `${CANONICAL_HOST}${sub || '/'}`; // bare
  const zh = `${CANONICAL_HOST}/zh${sub}`;
  const self = locale === 'zh' ? zh : en;
  // hreflang is always safe to emit: on a non-canonical URL Google reads it from
  // the canonical target instead, and recon's own sitemap declares it too.
  const links = [
    `<${en}>; rel="alternate"; hreflang="en"`,
    `<${zh}>; rel="alternate"; hreflang="zh-Hans"`,
    `<${en}>; rel="alternate"; hreflang="x-default"`,
  ];
  const ownsCanonical = platformRoute?.ownsCanonical ?? OWNS_ITS_CANONICAL.test(sub);
  if (!ownsCanonical) links.unshift(`<${self}>; rel="canonical"`);
  // append (not set) so we never clobber Next's own preload Link headers.
  res.headers.append('Link', links.join(', '));
}

function forwardedHeaders(req: NextRequest) {
  const headers = new Headers(req.headers);
  headers.delete(AUTOMATION_HEADER);
  return headers;
}

function passThrough(req: NextRequest) {
  return req.headers.has(AUTOMATION_HEADER)
    ? NextResponse.next({ request: { headers: forwardedHeaders(req) } })
    : NextResponse.next();
}

// Homepage card visibility never gates page delivery or adds an API dependency.
export async function proxy(req: NextRequest) {
  if (process.env.NODE_ENV === 'development' && process.env.CUBEROOT_LOCAL_WORKSPACE === '1') {
    const host = req.headers.get('host');
    const forwarded = req.headers.get('x-forwarded-host');
    const origin = req.headers.get('origin');
    if (host !== '127.0.0.1:3040' || (forwarded && forwarded !== host) || req.headers.has('forwarded') ||
      (origin && origin !== 'http://127.0.0.1:3040')) return new NextResponse(null, {status:403});
  }
  // Both trusted ingresses overwrite their connection IP. Do not use a
  // client-supplied forwarding chain, cookie or regional exemption here.
  if (process.env.NODE_ENV === 'production') {
    const status = await crawlerSourceDenial(req.headers.get('user-agent'),
      req.headers.get(process.env.VERCEL === '1' ? 'x-vercel-forwarded-for' : 'x-real-ip'));
    if (status) return new NextResponse(null, {
      status, headers: { 'Cache-Control': 'private, no-store',
        ...(status === 503 ? { 'Retry-After': '60' } : { 'X-CubeRoot-Crawl': 'bulk' }) },
    });
  }
  const retry = await walkRetryAfter(req);
  if (retry) return new NextResponse(null, {
    status: 429,
    headers: { 'Cache-Control': 'private, no-store', 'Retry-After': String(retry), 'X-CubeRoot-Crawl': 'wave' },
  });
  if (process.env.NODE_ENV === 'development' && req.method === 'GET') {
    const match = /^\/v1\/alg\/sets\/([^/]+)\/([^/]+)$/.exec(req.nextUrl.pathname);
    if (match) {
      const { devPublicAlg } = await import('./lib/dev-public-alg');
      const data = await devPublicAlg(match[2], { puzzle: match[1], search: req.nextUrl.search });
      if (data) return new NextResponse(data.body, { status: data.status, headers: data.headers });
    }
  }
  // These rewrites used to skip the language and competition page gates.
  if (req.nextUrl.pathname.startsWith('/v1/')) return passThrough(req);
  const challenge = await competitionGate(req);
  if (challenge) return challenge;
  // The already-running proxy has the per-request region. Answer here to
  // avoid invoking a second function on every active WebView's periodic check.
  if (process.env.VERCEL === '1' && req.method === 'GET' && req.nextUrl.pathname === INSTALLED_COMMUNITY_POLICY_PATH) {
    return installedCommunityResponse(req);
  }
  const adminPreview = isAdminPreviewPath(req.nextUrl.pathname);
  if (adminPreview) {
    const denied = await adminPreviewAccessDenied(req);
    if (denied) return denied;
  }
  const response = routeLanguage(req);
  if (adminPreview) {
    for (const [key, value] of Object.entries(ADMIN_PREVIEW_HEADERS)) response.headers.set(key, value);
  }
  return response;
}

function routeLanguage(req: NextRequest) {
  const url = req.nextUrl;
  const { pathname, searchParams } = url;

  // App-root, non-[lang] routes: leave entirely alone.
  if (NON_LANG.test(pathname) || /\.[a-z0-9]+$/i.test(pathname)) return passThrough(req);

  const { locale, rest } = stripLocalePrefix(pathname);

  // Let next.config's internal rewrite render the branded, hard 404. Avoid
  // both language redirects and Proxy self-proxying on standalone servers.
  if (isRetiredRoute(rest, searchParams)) {
    return NextResponse.next({ headers: { 'X-Robots-Tag': 'noindex, nofollow' } });
  }

  if (rest === '/timer') {
    const canonical = canonicalTimerPracticeSearch(searchParams).toString();
    if (canonical !== searchParams.toString()) {
      const target = url.clone();
      target.search = canonical;
      return NextResponse.redirect(target, 308);
    }
  }

  // 1. ?lang=zh|en on any path → set cookie + redirect to that language's
  //    canonical shape (en = bare, zh = /zh/…), dropping the query. Keeps old
  //    ?lang= links (Vite era) working.
  const queryLang = searchParams.get('lang');
  // Retire the standalone surface before rendering it. Scope trainer parameters
  // (especially room/share/event) so they cannot activate a timer battle/session.
  if (isRetiredAlgTrainer(rest)) {
    const lang = queryLang === 'zh' || queryLang === 'en' ? queryLang : locale ?? preferredLocale(req);
    const trainerQuery = new URLSearchParams(searchParams);
    trainerQuery.delete('lang');
    const href = retiredAlgTrainerHref(`${lang === 'zh' ? '/zh' : ''}${rest}?${trainerQuery}`);
    const res = NextResponse.redirect(new URL(href, req.url), locale && !queryLang ? 308 : 307);
    if (queryLang === lang) setLangCookie(res, lang);
    return res;
  }
  if (queryLang === 'zh' || queryLang === 'en') {
    const target = url.clone();
    target.searchParams.delete('lang');
    const sub = rest === '/' ? '' : rest;
    target.pathname = queryLang === 'en' ? sub || '/' : `/${queryLang}${sub}`;
    const res = NextResponse.redirect(target, 307);
    setLangCookie(res, queryLang);
    return res;
  }

  // Send the legacy review redirect before the language layout starts streaming.
  if (rest.replace(/\/$/, '') === '/competitions/admin/review') {
    const lang = locale ?? preferredLocale(req);
    const target = url.clone();
    target.pathname = (lang === 'zh' ? '/zh' : locale === 'en' ? '/en' : '') + competitionWorkspaceHref('review');
    const res = NextResponse.redirect(target, 307);
    setLangCookie(res, lang);
    return res;
  }

  // 2. Already-prefixed /en or /zh → SERVE as-is (do NOT redirect /en→bare:
  //    the bare→/en rewrite below re-enters middleware on its /en target, and a
  //    redirect here would fight that rewrite into a /foo↔/en/foo loop). English
  //    keeps a single canonical URL via the BARE rel=canonical instead — old
  //    /en links still resolve, Google consolidates them to the bare URL.
  //    Keep the saved preference, inject x-lang for SSR, emit SEO links. The bare→/en
  //    rewrite below re-enters middleware here on its /en target; on that
  //    runtime (dev) THIS serve pass produces the final response, so the
  //    canonical must be set here. On runtimes that don't re-enter (Vercel) the
  //    rewrite branch's canonical survives instead — each keeps exactly one.
  if (locale) {
    const requestHeaders = forwardedHeaders(req);
    requestHeaders.set('x-lang', locale);
    const res = NextResponse.next({ request: { headers: requestHeaders } });
    setSeoLinkHeaders(res, rest, locale);
    return res;
  }

  // 3. Bare path → English by default. Chinese-preferring visitors get
  //    307 → /zh/…; everyone else is served English in place by
  //    rewriting to the /en tree (the URL bar stays bare).
  const pref = preferredLocale(req);
  if (pref !== 'en') {
    const target = url.clone();
    target.pathname = `/${pref}${pathname === '/' ? '' : pathname}`;
    // 307 (temporary), NOT 308: this depends on the per-user cookie /
    // Accept-Language, so it must never be cached as a permanent redirect — a
    // 308 would pin a visitor to /zh even after they switch to English.
    const res = NextResponse.redirect(target, 307);
    setLangCookie(res, pref);
    return res;
  }

  const target = url.clone();
  target.pathname = `/en${pathname === '/' ? '' : pathname}`;

  // Can't transparently rewrite (see cannotRewrite): fall back to a 307 → /en.
  // English then lives at /en there (canonical stays bare via the Link header on
  // the /en serve in branch 2). 307 not 308: the en-vs-zh choice is per-user
  // (cookie / Accept-Language) and must never be cached permanently.
  if (cannotRewrite(req)) {
    const res = NextResponse.redirect(target, 307);
    if (req.cookies.get('lang')?.value !== 'en') setLangCookie(res, 'en');
    return res;
  }

  const requestHeaders = forwardedHeaders(req);
  requestHeaders.set('x-lang', 'en');
  const res = NextResponse.rewrite(target, { request: { headers: requestHeaders } });
  if (req.cookies.get('lang')?.value !== 'en') setLangCookie(res, 'en');
  setSeoLinkHeaders(res, pathname, 'en'); // bare → rest === pathname
  return res;
}

export const config = {
  // Only inspect data rewrites that can return a record alongside the page.
  matcher: [
    '/v1/wca/:path*',
    '/v1/contests',
    '/v1/recon/:path*',
    '/v1/alg/sets/:path*',
    '/v1/competition-info/:path*',
    '/v1/cubing-live/:path*',
    '/v1/cubing-live-stream/:path*',
    '/((?!_origin/_next/static|_next/static|_next/image|favicon\\.ico|icons/|fonts/|cubing-chunks/|v1/).*)',
  ],
};
