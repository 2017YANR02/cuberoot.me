import { createHash } from 'node:crypto';
import type { MiddlewareHandler } from 'hono';
import { query } from '../db/connection.js';

// Only these reviewed, viewer-independent JSON reads may share a response.
// No blanket /v1 cache: account, teacher, draft and permission data stay outside.
export function publicContentDomain(path: string, params: URLSearchParams): string | null {
  if (/^\/v1\/alg\/sets(?:\/[^/]+\/(?:order|[^/]+))?$/.test(path)) return 'alg';
  if (['/v1/nav/sites', '/v1/nav/topics', '/v1/nav/home-order'].includes(path)) return 'nav';
  if ((path === '/v1/sponsors' && params.get('admin') !== '1') || path === '/v1/contributors') return 'support';
  if (path === '/v1/ops/commands') return 'ops';
  if (path === '/v1/page-notices') return 'notices';
  if (/^\/v1\/recon\/(?:latest|today|\d+\/same-scramble)$/.test(path)) return 'recon';
  if (path === '/v1/creator-gallery/captions') return 'gallery';
  if (path === '/v1/sim-masks' || path === '/v1/sim-masks/layout') return 'sim';
  if (path === '/v1/article' && params.get('mine') !== '1') return 'article';
  return null;
}

type Entry = { revision: string; body: string; etag: string; expires: number; bytes: number };
const MAX_BYTES = 32 * 1024 * 1024;
const MAX_ENTRIES = 256;
const MAX_AGE = 5 * 60_000;
const cacheControl = 'public, no-cache, must-revalidate';

/** Reusable bodies are checked against PostgreSQL on every request so writes
 * from another worker or direct SQL are visible immediately. */
export function publicContentCache(): MiddlewareHandler {
  const entries = new Map<string, Entry>();
  let bytes = 0;
  const remove = (key: string) => {
    bytes -= entries.get(key)?.bytes ?? 0;
    entries.delete(key);
  };
  return async (c, next) => {
    if (c.req.method !== 'GET') return next();
    const url = new URL(c.req.url);
    const domain = publicContentDomain(url.pathname, url.searchParams);
    if (!domain) {
      await next();
      // Article details include viewer-dependent canEdit. Never share those.
      if (/^\/v1\/article\/[^/]+$/.test(url.pathname)) c.header('Cache-Control', 'no-store');
      return;
    }
    // Scheduled notices change with the clock, so always validate their fresh
    // body and skip the revision lookup used only for reusable entries.
    const reusable = domain !== 'notices';
    let revision: string | undefined;
    if (reusable) {
      try {
        const rows = await query<{ revision: string }>(
          'SELECT revision::text FROM public_content_revisions WHERE domain = ?', [domain],
        );
        revision = rows[0]?.revision;
      } catch {
        // Read through without caching when the version is unavailable.
      }
    }
    const key = url.pathname + url.search;
    const now = Date.now();
    const hit = entries.get(key);
    const respond = (body: string, etag: string) => {
      const validators = (c.req.header('If-None-Match') ?? '').split(',').map(s => s.trim().replace(/^W\//, ''));
      const unchanged = validators.includes(etag) || validators.includes('*');
      c.res = new Response(unchanged ? null : body, { status: unchanged ? 304 : 200, headers: c.res.headers });
      // Only mutate the new response. c.header() would wrap a finalized
      // response in another Response for every header.
      c.res.headers.set('Cache-Control', cacheControl);
      c.res.headers.set('ETag', etag);
      if (!unchanged) c.res.headers.set('Content-Type', 'application/json; charset=UTF-8');
    };
    if (revision && hit?.revision === revision && hit.expires > now) {
      respond(hit.body, hit.etag);
      return;
    }
    if (hit) remove(key);
    await next();
    if (c.res.status !== 200 || (reusable && !revision)) {
      c.header('Cache-Control', 'no-store');
      return;
    }
    // Every successful path replaces the JSON response, so consume its stream
    // directly instead of teeing it and leaving a full, unread copy behind.
    const body = await c.res.text();
    if (body === 'null' || body === '[]' || body === '{}') {
      c.res = new Response(body, c.res);
      c.res.headers.set('Cache-Control', 'no-store');
      return;
    }
    const etag = `"${createHash('sha256').update(body).digest('hex')}"`;
    const size = Buffer.byteLength(body);
    if (revision && size <= MAX_BYTES && key.length <= 1024) {
      // Another request may have populated the same key while next() awaited.
      remove(key);
      for (const [oldKey, old] of entries) if (old.expires <= now) remove(oldKey);
      while (entries.size >= MAX_ENTRIES || bytes + size > MAX_BYTES) {
        remove(entries.keys().next().value!);
      }
      entries.set(key, { revision, body, etag, expires: now + MAX_AGE, bytes: size });
      bytes += size;
    }
    respond(body, etag);
  };
}
