import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { getIp } from '../utils/analytics_helpers.js';
import { checkRateLimit } from '../utils/rate_limit.js';

const stages = new Set(['network', 'http', 'download', 'decompress', 'parse', 'cache-read', 'cache-write',
  'posts', 'glossary', 'stack', 'about']);
const bounded = (value: unknown, max: number) =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= max ? value : undefined;

export const searchDiagnosticRoutes = new Hono();
searchDiagnosticRoutes.post('/search/diagnostics', bodyLimit({ maxSize: 512 }), async c => {
  c.header('Cache-Control', 'no-store');
  checkRateLimit(getIp(c), { bucket: 'search-diagnostics', max: 60 });
  const data = await c.req.json().catch(() => null);
  if (!stages.has(data?.stage)) return c.body(null, 400);
  // Only these bounded diagnostic fields reach the server log.
  console.warn('[search-diagnostics]', JSON.stringify({
    stage: data.stage, attempt: bounded(data.attempt, 3), status: bounded(data.status, 599),
    expected: bounded(data.expected, 100_000_000), received: bounded(data.received, 100_000_000),
    cached: typeof data.cached === 'boolean' ? data.cached : undefined,
  }));
  return c.body(null, 204);
});
