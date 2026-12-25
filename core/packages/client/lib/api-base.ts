// Ported from packages/client-vite/src/utils/api_base.ts.
// Client-visible mode selection uses process.env.NODE_ENV.
// Override via NEXT_PUBLIC_API_ORIGIN (NEXT_PUBLIC_* is inlined into the client bundle).

import { COMPETITION_WRITE_GATEWAY, isCompetitionWritePath } from '@cuberoot/shared/competition-write';

// Server-rendered requests identify the site's own reader. This label is
// public. Authentication and rate limits still apply to every request.
export const SITE_READER_HEADERS = { 'User-Agent': 'CubeRoot/1.0' } as const;

const lanOrigin = process.env.NODE_ENV === 'development' ? process.env.NEXT_PUBLIC_CUBEROOT_LAN_ORIGIN : undefined;
const lanBrowserOrigin = lanOrigin && typeof window !== 'undefined' && window.location?.origin === lanOrigin
  ? lanOrigin : undefined;
const directOrigin = lanBrowserOrigin || process.env.NEXT_PUBLIC_API_ORIGIN || 'https://api.cuberoot.me';

export const API_ORIGIN = (() => {
  const override = lanBrowserOrigin || process.env.NEXT_PUBLIC_API_ORIGIN;
  if (override) return override;
  // Server-side (RSC / route handlers) must ALWAYS use an absolute origin. A
  // relative '/v1/...' has no base in Node, and worse — Next resolves it to the
  // dev server's own origin, so a server component fetching it deadlocks the
  // single dev render worker (it's busy rendering the very page that's waiting
  // on the fetch → stuck "Rendering" forever). Dev has no local backend (/v1 is
  // proxied to prod), so server code hits the prod API directly even in dev.
  if (typeof window === 'undefined') return 'https://api.cuberoot.me';
  // Client in dev: relative path so next.config rewrites proxy /v1 → prod API
  // (avoids CORS from 127.0.0.1). Client in prod: absolute.
  return process.env.NODE_ENV === 'development' ? '' : 'https://api.cuberoot.me';
})();

export function apiUrl(path: string): string {
  return API_ORIGIN + path;
}

export function competitionApiUrl(path: string, method: string): string {
  return process.env.NODE_ENV === 'production' && method === 'POST' && isCompetitionWritePath(path.split('?', 1)[0])
    ? COMPETITION_WRITE_GATEWAY + path
    : apiUrl(path);
}

// Origin the BROWSER will open a socket to, or '' when requests stay same-origin
// (dev proxies /v1 through the Next server). Only for <link rel="preconnect"> in
// the root layout — API_ORIGIN itself can't be used there because a Server
// Component evaluates it with `typeof window === 'undefined'` and so always gets
// the absolute origin, even in dev.
export const BROWSER_API_ORIGIN =
  process.env.NEXT_PUBLIC_API_ORIGIN
  || (process.env.NODE_ENV === 'development' ? '' : 'https://api.cuberoot.me');

// For a URL the user COPIES OUT (an <img src>, a Markdown image, a hotlink to
// paste into an external blog/README), always emit the public API origin — a
// dev-relative '' or a 127.0.0.1 origin is useless once pasted elsewhere. Same
// body as streamApiUrl but a distinct name so the intent reads at the call site.
export function publicApiUrl(path: string): string {
  return directApiUrl(path);
}

// Large request/response bodies should bypass the Next development proxy. This
// avoids buffering a file chunk in both Next and the API process at once.
export function directApiUrl(path: string): string {
  return directOrigin + path;
}

// For STREAMING (SSE) endpoints, always hit the API origin directly — even in
// dev. The Next dev rewrite proxy BUFFERS SSE (it holds every byte until the
// upstream stream closes), so live progress events + the keep-alive heartbeat
// never reach the browser and a long solve trips the no-response timeout. Going
// straight to the API streams unbuffered; CORS allows http://localhost:3000 to
// call api.cuberoot.me directly, so this is safe in dev. In prod it's identical
// to apiUrl() (already absolute). Use this for any fetch that reads an SSE body.
export function streamApiUrl(path: string): string {
  return directApiUrl(path);
}

/** Isolate local assistant work without redirecting auth or other API domains. */
export function assistantStreamApiUrl(): string {
  if (lanBrowserOrigin) return `${lanBrowserOrigin}/v1/site-assistant`;
  const localOrigin = process.env.NODE_ENV === 'development' ? process.env.NEXT_PUBLIC_SITE_ASSISTANT_API_ORIGIN : undefined;
  return localOrigin ? `${localOrigin.replace(/\/$/, '')}/v1/site-assistant` : streamApiUrl('/v1/site-assistant');
}

/** WebSocket equivalent of streamApiUrl: always connect to the API origin directly. */
export function websocketApiUrl(path: string): string {
  const url = new URL(path, directOrigin);
  url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
  return url.toString();
}
