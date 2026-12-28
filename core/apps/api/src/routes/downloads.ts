/** @module Anonymous download-entry clicks, recorded in the existing structured log. */
import { DOWNLOAD_PLATFORMS, automaticStore, type DownloadChannel } from '@cuberoot/shared/product-analytics';
import { requireAdmin } from '../utils/recon_helpers.js';
import { miniReports } from '../observability/mini_reports.js';
import { downloadTotals } from '../observability/downloads.js';
import { storeReport, parseStoreSnapshot, saveStoreSnapshot } from '../observability/download_stores.js';
import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { diagnosticLog } from '../observability/request.js';
import { getIp } from '../utils/analytics_helpers.js';
import { checkRateLimit, RateLimitError } from '../utils/rate_limit.js';

export const downloadRoutes = new Hono();

downloadRoutes.post('/downloads/events', bodyLimit({ maxSize: 256 }), async (c) => {
  c.header('Cache-Control', 'no-store');
  try {
    checkRateLimit(getIp(c), { bucket: 'download-clicks', max: 30 });
  } catch (error) {
    if (!(error instanceof RateLimitError)) throw error;
    c.header('Retry-After', String(error.retryAfterSeconds));
    return c.json({ error: 'Too many requests' }, 429);
  }
  let body: unknown;
  try { body = JSON.parse(await c.req.text()); }
  catch { return c.json({ error: 'Invalid JSON' }, 400); }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return c.json({ error: 'Invalid download event' }, 400);
  }
  const event = body as Record<string, unknown>;
  if (Object.keys(event).some((key) => key !== 'channel' && key !== 'language')
    || typeof event.channel !== 'string' || !Object.hasOwn(DOWNLOAD_PLATFORMS, event.channel)
    || !['en', 'zh'].includes(event.language as string)) {
    return c.json({ error: 'Invalid download event' }, 400);
  }
  diagnosticLog('download_click', { platform: DOWNLOAD_PLATFORMS[event.channel as DownloadChannel], channel: event.channel, language: event.language });
  return c.body(null, 204);
});

downloadRoutes.get('/admin/downloads', async c => {
  c.header('Cache-Control', 'private, no-store');
  await requireAdmin(c);
  const [totals, stores, mini] = await Promise.all([downloadTotals(), storeReport(), miniReports()]);
  return c.json({ ...totals, ...stores, mini });
});

downloadRoutes.put('/admin/downloads/store', bodyLimit({ maxSize: 512 }), async c => {
  c.header('Cache-Control', 'private, no-store');
  await requireAdmin(c);
  const row = parseStoreSnapshot(await c.req.json().catch(() => null));
  if (!row || automaticStore(row.channel)) return c.json({ error: 'Invalid store report' }, 400);
  return c.json(await saveStoreSnapshot(row));
});
