import { isPublicReadApiPath, isPublicPostApiPath } from '@cuberoot/shared/public-api-paths';
export { isPublicReadApiPath, isPublicPostApiPath };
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
  if (!isPublicPostApiPath(path)) return false;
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
