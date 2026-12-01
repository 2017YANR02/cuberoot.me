import { bodyLimit } from 'hono/body-limit';
import type { Context } from 'hono';
import { ANALYTICS_BATCH_SIZE, ANALYTICS_UUID, validAnalyticsEvent, type ProductAnalyticsReport } from '@cuberoot/shared/product-analytics';
import { requirePlatformActor, requirePlatformAdmin } from '../platform/auth.js';
import { platformDb, platformQuery } from '../platform/db.js';
import { badRequest, PlatformApiError } from '../platform/errors.js';
import { platformRouter, privateNoStore } from '../platform/http.js';
import { readJsonObject } from '../platform/validation.js';
import { analyticsSubject, recordAnalyticsBatch } from '../platform/product_analytics.js';
import { requestProductAnalyticsRefresh } from '../platform/product_analytics_scheduler.js';
import { getIp } from '../utils/analytics_helpers.js';
import { checkRateLimit, RateLimitError } from '../utils/rate_limit.js';

export const productAnalyticsRoutes = platformRouter();
productAnalyticsRoutes.use('/analytics/*', async (c, next) => { privateNoStore(c); await next(); });
productAnalyticsRoutes.use('/admin/product-analytics', async (c, next) => { privateNoStore(c); await next(); });
productAnalyticsRoutes.use('/analytics/*', bodyLimit({ maxSize: 24 * 1024, onError: c => c.json({ error: 'Payload too large' }, 413) }));
// Shed optional traffic instead of filling the business API's ten-connection pool.
let collecting = 0;
productAnalyticsRoutes.use('/analytics/*', async (c, next) => {
  if (collecting >= 2) return c.json({ error: 'Analytics busy' }, 503);
  collecting++;
  try { await next(); } finally { collecting--; }
});

async function subjectFrom(c: Context, body: Record<string, unknown>) {
  if (typeof body.subjectToken !== 'string' || !ANALYTICS_UUID.test(body.subjectToken)) badRequest('Invalid subject token');
  try { checkRateLimit(getIp(c), { bucket: 'product-analytics', max: 120 }); }
  catch (error) {
    if (!(error instanceof RateLimitError)) throw error;
    c.header('Retry-After', String(error.retryAfterSeconds));
    throw new PlatformApiError('RATE_LIMITED', 429, 'Analytics rate limit exceeded');
  }
  // Invalid credentials must not silently turn an account request into anonymous traffic.
  const actor = c.req.header('Authorization') ? await requirePlatformActor(c) : null;
  return analyticsSubject(actor?.userId ?? null, body.subjectToken, actor?.isAdmin);
}

productAnalyticsRoutes.post('/analytics/events', async c => {
  const body = await readJsonObject(c);
  const subject = await subjectFrom(c, body);
  if (typeof body.sessionId !== 'string' || !ANALYTICS_UUID.test(body.sessionId)) badRequest('Invalid session');
  if (!Array.isArray(body.events) || body.events.length < 1 || body.events.length > ANALYTICS_BATCH_SIZE
    || !body.events.every(event => validAnalyticsEvent(event))) badRequest('Invalid analytics batch');
  return c.json({ accepted: await recordAnalyticsBatch(subject, body.sessionId, body.events) }, 202);
});

productAnalyticsRoutes.get('/admin/product-analytics', async c => {
  await requirePlatformAdmin(c);
  const days = Number(c.req.query('days') ?? 28);
  const audience = c.req.query('audience') ?? 'public';
  if (![7, 14, 28, 30].includes(days) || !['public', 'anonymous', 'member', 'admin'].includes(audience)) badRequest('Invalid report filter');
  if (c.req.query('refresh') === '1') requestProductAnalyticsRefresh();
  const [snapshot] = await platformQuery<{ report: ProductAnalyticsReport; generatedAt: Date }>(platformDb(), `
    SELECT report, generated_at AS "generatedAt" FROM platform_product_analytics_reports
    WHERE days = $1 AND audience = $2`, [days, audience]);
  if (snapshot) return c.json({ ...snapshot.report, generatedAt: snapshot.generatedAt });
  c.header('Retry-After', '10');
  if (c.req.query('v') === '3') return c.json({ status: 'pending' }, 202);
  return c.json({ error: 'Analytics report is being prepared' }, 503);
});
