import { DEV_PREVIEW_HOSTS } from '@cuberoot/shared/dev-preview';
import { cors } from 'hono/cors';

const SITE_ALLOWED_ORIGINS = new Set([
  ...DEV_PREVIEW_HOSTS.map(host => `https://${host}`),
  'http://localhost:3000',              // Next dev server
  'http://127.0.0.1:3000',              // Next dev server (binds 127.0.0.1; SSE bypasses the dev proxy → direct CORS call)
  'https://www.cuberoot.me',            // 主域
  'https://cuberoot.me',                // 裸域
  'https://next.cuberoot.me',           // Next 子域并行验证
  'capacitor://localhost',              // Capacitor iOS app webview origin
  'https://localhost',                  // Capacitor Android app webview origin (androidScheme: https)
  'tauri://localhost',                  // Tauri macOS app webview origin
  'https://tauri.localhost',            // Tauri Windows app webview origin (useHttpsScheme)
  'http://127.0.0.1:1420',              // Tauri desktop dev server
]);

function isSiteAllowedOrigin(origin: string | undefined): boolean {
  if (!origin) return false;
  return SITE_ALLOWED_ORIGINS.has(origin) || /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(origin);
}

const siteCors = cors({
  origin: (origin) => {
    if (!origin) return '';                 // server-side / curl
    return isSiteAllowedOrigin(origin) ? origin : null;
  },
  credentials: true,                      // 兼容浏览器 sendBeacon / 默认 include 的请求;server 用 Bearer 鉴权,不读 cookie
  allowHeaders: ['Content-Type', 'Authorization', 'Idempotency-Key', 'X-Battle-Token', 'Upload-Offset', 'Upload-Checksum'],
  exposeHeaders: ['Retry-After', 'X-Request-ID', 'X-Assistant-Request-Id', 'Upload-Offset', 'Upload-Length', 'Upload-Expires'],
  maxAge: 86400,
});

// Only these anonymous endpoints support cross-origin POST without credentials.
const photoCors = cors({ origin: '*', allowMethods: ['POST'], allowHeaders: ['Content-Type'], exposeHeaders: ['Retry-After'] });

const PUBLIC_POST_EXACT_PATHS = new Set([
  '/v1/alg/analyze',
  '/v1/recon/analyze',
]);

export function isPublicPostApiPath(path: string): boolean {
  return path === '/v1/alg/photo' || PUBLIC_POST_EXACT_PATHS.has(path);
}

// Curated third-party public read-only API endpoints (no credentials, no Authorization).
const PUBLIC_READ_EXACT_PATHS = new Set([
  '/v1/visualcube.svg',
  '/v1/alg/sets',
  '/v1/alg/analyze',
  '/v1/alg/lsll/htm',
  '/v1/alg/lsll/dist',
  '/v1/scramble/generate',
  '/v1/scramble/stats',
  '/v1/solve/substep',
  '/v1/wca/scrambles',
  '/v1/wca/scrambles/random',
  '/v1/wca/scrambles/by-difficulty',
  '/v1/scramble/555-rs',
  '/v1/scramble/555-rs/batch',
  '/v1/wca/person-page',
  '/v1/wca/persons-directory',
  '/v1/wca/person-rank-history',
  '/v1/wca/person-live-results',
  '/v1/wca/person-avatar',
  '/v1/wca/all-results',
  '/v1/wca/rank-for',
  '/v1/wca/historical-ranks',
  '/v1/wca/recent-records',
  '/v1/wca/world-bests',
  '/v1/wca/regulations',
  '/v1/wca/upcoming-competitions',
  '/v1/wca/kinch',
  '/v1/wca/sum-of-ranks',
  '/v1/wca/sum-of-ranks/person',
  '/v1/wca/grand-slam',
  '/v1/wca/pr-streaks',
  '/v1/wca/fun/medals',
  '/v1/wca/fun/records-person',
  '/v1/wca/fun/country-sor',
  '/v1/nemesizer/person',
  '/v1/nemesizer/nemeses',
  '/v1/nemesizer/h2h',
  '/v1/comp/announced',
  '/v1/cn-comp-names',
  '/v1/contests',
  '/v1/recon/list',
  '/v1/recon/latest',
  '/v1/recon/featured',
  '/v1/pb/leaderboard',
  '/v1/wiki/terms',
  '/v1/wca/translations',
  '/v1/wca/translations/status',
  '/v1/colpi/words',
]);

const PUBLIC_READ_PATTERNS = [
  /^\/v1\/alg\/sets\/[^/]+\/[^/]+$/,
  /^\/v1\/alg\/[^/]+\/[^/]+\/submissions$/,
  /^\/v1\/alg\/lsll\/case\/[0-9a-z]{1,12}$/,
  /^\/v1\/wca\/comp\/[A-Za-z0-9-]{1,120}\/schedule$/,
  /^\/v1\/group-awards\/competitions\/[A-Za-z0-9-]{1,120}$/,
  /^\/v1\/group-awards\/persons\/[0-9]{4}[A-Za-z]{4}[0-9]{2}$/,
  /^\/v1\/recon\/\d+$/,
  /^\/v1\/recon\/\d+\/same-scramble$/,
  /^\/v1\/pb\/person\/[0-9]{4}[A-Za-z]{4}[0-9]{2}$/,
];

export function isPublicReadApiPath(path: string): boolean {
  return PUBLIC_READ_EXACT_PATHS.has(path) || PUBLIC_READ_PATTERNS.some(pattern => pattern.test(path));
}

const publicReadCors = cors({
  origin: '*',
  allowMethods: ['GET', 'HEAD'],
  exposeHeaders: ['Retry-After', 'X-Request-ID'],
  maxAge: 86400,
});

function isExternalPublicReadRequest(
  origin: string | undefined,
  method: string,
  path: string,
  reqMethodHeader: string | undefined,
  reqHeadersHeader: string | undefined,
): boolean {
  if (!origin || isSiteAllowedOrigin(origin)) return false;
  if (!isPublicReadApiPath(path)) return false;
  if (method === 'GET' || method === 'HEAD') return true;
  if (method !== 'OPTIONS') return false;
  const requestedMethod = (reqMethodHeader ?? 'GET').trim().toUpperCase();
  if (requestedMethod !== 'GET' && requestedMethod !== 'HEAD') return false;
  // Never advertise wildcard CORS for credentialed or custom auth preflights.
  if (reqHeadersHeader && /\bauthorization\b/i.test(reqHeadersHeader)) return false;
  return true;
}

function isExternalPublicPostRequest(
  origin: string | undefined,
  method: string,
  path: string,
  reqMethodHeader: string | undefined,
  reqHeadersHeader: string | undefined,
): boolean {
  if (!origin || isSiteAllowedOrigin(origin)) return false;
  if (!PUBLIC_POST_EXACT_PATHS.has(path)) return false;
  if (method === 'POST') return true;
  if (method !== 'OPTIONS') return false;
  const requestedMethod = (reqMethodHeader ?? '').trim().toUpperCase();
  if (requestedMethod !== 'POST') return false;
  if (reqHeadersHeader && /\bauthorization\b/i.test(reqHeadersHeader)) return false;
  return true;
}

export const apiCors: typeof siteCors = (c, next) => {
  if (c.req.path === '/v1/alg/photo' && ['POST', 'OPTIONS'].includes(c.req.method)) {
    return photoCors(c, next);
  }
  if (isExternalPublicPostRequest(
    c.req.header('Origin'),
    c.req.method,
    c.req.path,
    c.req.header('Access-Control-Request-Method'),
    c.req.header('Access-Control-Request-Headers'),
  )) {
    return photoCors(c, next);
  }
  if (isExternalPublicReadRequest(
    c.req.header('Origin'),
    c.req.method,
    c.req.path,
    c.req.header('Access-Control-Request-Method'),
    c.req.header('Access-Control-Request-Headers'),
  )) {
    return publicReadCors(c, next);
  }
  return siteCors(c, next);
};
