// GET /v1/wca/comp/:id/schedule — cached WCA competition schedule (赛程).
//
// The official public WCIF is ~10MB for a championship (95% is the persons
// roster we discard); the trimmed schedule is a few tens of KB. So the client
// must NEVER download the WCIF directly. This endpoint:
//   1. reads the trimmed ScheduleData from comp_schedule_cache (instant), else
//   2. write-throughs: fetch the WCIF server-side, trim, upsert, return.
// A bulk backfill (scripts/backfill-schedules.ts) pre-populates every comp so
// even the first viewer is instant; this write-through is the safety net for
// comps the backfill has not reached yet (e.g. just-announced).
//
// Freshness: a comp whose end_date has passed in UTC-12 is frozen → cached forever; upcoming
// / ongoing comps (or unknown end_date) refresh on a 6h TTL. A null `data` row
// is a "no schedule" tombstone, so we don't re-download 10MB on every view.
import { Hono } from 'hono';
import { CompetitionTripCache, flightLegs, validTripTime, type CompetitionTrip, type FlightLeg } from '@cuberoot/shared/site-assistant';
import { competitionFlights } from '../utils/competition_flights.js';
import { freshTripCompetition } from '../utils/competition_info.js';
import { getIp } from '../utils/analytics_helpers.js';
import { checkRateLimit } from '../utils/rate_limit.js';
import { cubingHttp } from '../utils/cubing_source.js';
import { limitedText } from '../utils/site_assistant_execution.js';
import { standardCompetitionTrip, tripCity } from '../utils/site_assistant_trip.js';
import type { Context } from 'hono';
import { query } from '../db/connection.js';
import { requireWcaResponse, WcaReadDeferred, wcaFetch } from '../utils/wca_source.js';
import { trimWcif, type ScheduleData, type RawWcif } from '@cuberoot/shared/comp-schedule';

export const wcaScheduleRoutes = new Hono();

const UPCOMING_TTL_MS = 6 * 60 * 60 * 1000;
const WCIF_URL = (id: string) =>
  `https://www.worldcubeassociation.org/api/v0/competitions/${encodeURIComponent(id)}/wcif/public`;

interface Fetched { data: ScheduleData | null; endDate: string | null; }

// Dedupe concurrent write-throughs for the same comp so 100 first-viewers don't
// each download + parse a 10MB WCIF on the memory-tight box.
const inflight = new Map<string, Promise<Fetched | null>>();

// end = startDate + (numberOfDays - 1), computed in UTC calendar days.
export function computeEndDate(startDate: string, numberOfDays: number): string | null {
  if (!startDate || !numberOfDays) return null;
  const d = new Date(`${startDate}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return null;
  d.setUTCDate(d.getUTCDate() + Math.max(0, numberOfDays - 1));
  return d.toISOString().slice(0, 10);
}

// Fetch WCIF server-side → trim → upsert. Returns null on network/parse failure
// (so the caller can serve a stale row instead of erroring).
async function fetchTrimStore(compId: string): Promise<Fetched | null> {
  let raw: RawWcif;
  try {
    const res = await wcaFetch(WCIF_URL(compId));
    requireWcaResponse(res, 'WCA schedule');
    raw = (await res.json()) as RawWcif;
  } catch (err) {
    if (err instanceof WcaReadDeferred) throw err;
    console.error(`[wca-schedule] WCIF fetch failed for ${compId}:`, (err as Error)?.message ?? err);
    return null;
  }

  const data = trimWcif(raw);
  let endDate = data ? computeEndDate(data.startDate, data.numberOfDays) : null;
  if (!endDate) {
    // no schedule node (tombstone) → take end_date from the weekly WCA dump
    try {
      const er = await query<{ end_date: string | null }>(
        `SELECT end_date FROM wca_competitions WHERE id = ?`, [compId],
      );
      endDate = er[0]?.end_date ?? null;
    } catch { /* table may be empty mid-deploy; leave null → short TTL */ }
  }

  try {
    await query(
      `INSERT INTO comp_schedule_cache (comp_id, data, end_date, fetched_at)
       VALUES (?, ?::jsonb, ?, NOW())
       ON CONFLICT (comp_id) DO UPDATE SET
         data = EXCLUDED.data, end_date = EXCLUDED.end_date, fetched_at = NOW()`,
      [compId, data, endDate],
    );
  } catch (err) {
    console.error(`[wca-schedule] cache write failed for ${compId}:`, (err as Error)?.message ?? err);
  }
  return { data, endDate };
}

function dedupedFetch(compId: string): Promise<Fetched | null> {
  const existing = inflight.get(compId);
  if (existing) return existing;
  const p = fetchTrimStore(compId).finally(() => inflight.delete(compId));
  inflight.set(compId, p);
  return p;
}

function isPast(endDate: string | null, todayStr: string): boolean {
  return !!endDate && endDate < todayStr;
}

function respond(
  c: Context,
  data: ScheduleData | null,
  endDate: string | null,
  todayStr: string,
  cacheStatus: 'HIT' | 'MISS' | 'STALE',
) {
  // Frozen past comps cache hard; upcoming refresh hourly at the edge.
  c.header('Cache-Control', isPast(endDate, todayStr) ? 'public, max-age=3600, s-maxage=86400' : 'public, max-age=3600');
  c.header('X-Cache', cacheStatus);
  return c.json({ schedule: data });
}

wcaScheduleRoutes.get('/wca/comp/:id/schedule', async (c) => {
  const compId = c.req.param('id');
  if (!compId || !/^[A-Za-z0-9_-]+$/.test(compId)) {
    return c.json({ error: 'invalid comp id' }, 400);
  }
  // Only freeze after the last possible venue time zone has crossed midnight.
  const todayStr = new Date(Date.now() - 12 * 3600_000).toISOString().slice(0, 10);

  // 1. read existing row (keep even if stale, for fetch-failure fallback)
  let stale: Fetched | null = null;
  try {
    const rows = await query<{ data: ScheduleData | null; end_date: string | null; fetched_at: string | Date }>(
      `SELECT data, end_date, fetched_at FROM comp_schedule_cache WHERE comp_id = ?`,
      [compId],
    );
    if (rows[0]) {
      const fetchedAt = rows[0].fetched_at instanceof Date ? rows[0].fetched_at : new Date(rows[0].fetched_at);
      const fresh = isPast(rows[0].end_date, todayStr) || (Date.now() - fetchedAt.getTime() < UPCOMING_TTL_MS);
      stale = { data: rows[0].data ?? null, endDate: rows[0].end_date };
      if (fresh) return respond(c, stale.data, stale.endDate, todayStr, 'HIT');
    }
  } catch (err) {
    console.error(`[wca-schedule] cache read failed for ${compId}:`, (err as Error)?.message ?? err);
  }

  // 2. stale entry exists → serve immediately, refresh in background
  if (stale) {
    dedupedFetch(compId).catch(() => {});
    return respond(c, stale.data, stale.endDate, todayStr, 'STALE');
  }

  // 3. no entry at all → must wait for first fetch
  const result = await dedupedFetch(compId).catch(error => {
    if (error instanceof WcaReadDeferred) return error;
    throw error;
  });
  if (result instanceof WcaReadDeferred) {
    c.header('Cache-Control', 'no-store');
    c.header('Retry-After', String(result.retryAfterSeconds));
    return c.json({ error: 'WCA schedule temporarily unavailable' }, 503);
  }
  if (!result) return c.json({ error: 'WCA API unreachable' }, 502);
  return respond(c, result.data, result.endDate, todayStr, 'MISS');
});

// Only fixed, public sources are available here. The installed app never sends
// a prompt or contacts a model, even when the organizer has no travel guide.
const tripCache = new CompetitionTripCache(256);
wcaScheduleRoutes.get('/wca/comp/:id/trip', c => serveCompetitionTrip(c, (id, signal) =>
  wcaScheduleRoutes.request('/wca/comp/' + id + '/schedule', { signal })));

// The development preview uses the same handler with a public, read-only
// schedule source so a local PostgreSQL instance is not needed.
export async function serveCompetitionTrip(c: Context, schedule: (id: string, signal: AbortSignal) => Response | Promise<Response>) {
  c.header('Cache-Control', 'private, no-store');
  checkRateLimit(getIp(c), { bucket: 'competition-trip' });
  const id = c.req.param('id') ?? '';
  const input = c.req.query('origin')?.trim() ?? '';
  const lang = c.req.query('lang') === 'en' ? 'en' : 'zh';
  if (!/^[a-z][a-z0-9_]{1,89}20\d{2}$/i.test(id)) return c.json({ error: 'invalid_competition' }, 400);
  const origin = /^[\p{Script=Han}a-zA-Z’' -]{2,64}$/u.test(input) && tripCity(input);
  if (!origin) return c.json({ error: 'invalid_city' }, 400);
  const arriveBy = c.req.query('arriveBy') ?? '';
  const leaveAt = c.req.query('leaveAt') ?? '';
  if ((arriveBy || leaveAt) && (!validTripTime(arriveBy) || !validTripTime(leaveAt))) {
    return c.json({ error: 'invalid_time' }, 400);
  }
  const requested = c.req.query('flight');
  const leg = flightLegs.find(value => value === requested);
  if (requested && !leg) return c.json({ error: 'invalid_leg' }, 400);
  if (leg) checkRateLimit(getIp(c), { bucket: 'competition-flights', max: 6 });
  const flights = async (trip: CompetitionTrip, choice: FlightLeg) => {
    try {
      const result = await competitionFlights(trip, choice);
      return 'error' in result ? c.json(result, 422) : c.json(result);
    } catch {
      return c.json({ error: 'flights_unavailable' }, 503);
    }
  };
  const key = [id, origin, lang, arriveBy, leaveAt].join('|');
  const refresh = c.req.query('refresh') === '1';
  const info = freshTripCompetition(id);
  if (refresh || info?.cancelled_at) tripCache.delete(key);
  const cached = tripCache.get(key);
  if (cached && (!info || (info.start_date === cached.trip.startDate && info.end_date === cached.trip.endDate))) {
    return leg ? flights(cached.trip, leg) : c.json(cached);
  }
  const signal = AbortSignal.any([c.req.raw.signal, AbortSignal.timeout(12_000)]);
  const read = async (url: string) => {
    const init = { signal, redirect: 'error' as const, headers: { Accept: 'application/json' } };
    let response: Response;
    if (url === 'https://www.worldcubeassociation.org/api/v0/competitions/' + id) {
      if (info && !refresh) return info;
      response = await wcaFetch(url, init);
    } else if (/^https:\/\/api\.cubing\.com\/competitions\/[a-z0-9-]+$/i.test(url)) {
      response = await cubingHttp.liveRequest(url, init);
    } else if (url === 'https://api.cuberoot.me/v1/wca/comp/' + id + '/schedule') {
      response = await schedule(id, signal);
    } else throw new Error('Unsupported trip source');
    if (!response.ok) {
      await response.body?.cancel();
      throw new Error('Trip source unavailable');
    }
    return JSON.parse(await limitedText(response, 1_000_000));
  };
  try {
    const { trip, sources, answer } = await standardCompetitionTrip(id, origin, lang, read, fetch, signal, refresh,
      arriveBy ? { arriveBy, leaveAt } : undefined, !!leg);
    if (!trip) return c.json({ error: 'unavailable', message: answer }, 422);
    if (leg) return flights(trip, leg);
    tripCache.set(key, { trip, sources });
    return c.json({ trip, sources });
  } catch {
    return c.json({ error: 'unavailable' }, 503);
  }
}
