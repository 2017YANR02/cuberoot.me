import type { Context } from 'hono';
import { z } from 'zod';
import { cachedCompetitionPreview } from './upcoming_comps_cache.js';
import { wcaFetch } from './wca_source.js';

const ID = /^[A-Za-z0-9_-]{1,80}$/;
const HOUR = 3_600_000;
const MAX_ENTRIES = 1024;

// Match the client's CompInfo exactly. In particular an absent cancellation
// field is an incomplete response, not evidence that a competition is active.
const text = z.string().max(8192).nullish().transform(value => value ?? '');
const instant = z.iso.datetime({ offset: true });
const timestamp = instant.nullable().transform(value => value ?? '');
const deadline = instant.or(z.iso.date()).nullish().transform(value => value ?? '');
const detail = z.object({
  id: z.string().regex(ID),
  name: z.string().max(512).regex(/\S/),
  city: text,
  country_iso2: z.string().regex(/^[A-Z]{2}$/),
  start_date: z.iso.date(),
  end_date: z.iso.date(),
  venue_address: text,
  venue_details: text,
  website: text,
  registration_open: timestamp,
  registration_close: timestamp,
  event_change_deadline_date: deadline,
  waiting_list_deadline_date: deadline,
  cancelled_at: timestamp,
  competitor_limit: z.number().int().positive().nullable().catch(null),
});

// Keep organizer lookup fields server-side. They must not widen the public
// competition-info response or appear on a provisional directory entry.
const organizerFields = z.object({
  use_wca_registration: z.boolean(),
  external_registration_page: z.string().max(2048).nullish().transform(url => url?.split(/[?#]/, 1)[0]),
  venue: text,
});
type Entry = { info: Omit<z.infer<typeof detail>, 'id'>; organizer?: z.infer<typeof organizerFields>; expires: number; staleUntil: number };
type Deferred = { status: 429 | 503; retryAt: number };
type Result = Entry | Deferred | { status: 404 | 502 };

// Presentation cache only. Notification and delivery checks still read the
// authoritative WCA detail directly through the shared upstream budget.
const entries = new Map<string, Entry>();
const deferred = new Map<string, Deferred>();
const pending = new Map<string, Promise<Result>>();

function remember<T>(cache: Map<string, T>, id: string, value: T): T {
  cache.delete(id);
  if (cache.size >= MAX_ENTRIES) cache.delete(cache.keys().next().value!);
  cache.set(id, value);
  return value;
}

async function load(id: string): Promise<Result> {
  try {
    const response = await wcaFetch('https://www.worldcubeassociation.org/api/v0/competitions/' + encodeURIComponent(id));
    const { status } = response;
    if (status === 429 || status === 503) {
      // wcaFetch normalizes upstream dates, host backoff and queue limits to seconds.
      const seconds = Number(response.headers.get('retry-after'));
      const delay = Number.isFinite(seconds) && seconds > 0 ? seconds : status === 429 ? 60 : 10;
      return remember(deferred, id, { status, retryAt: Date.now() + delay * 1000 });
    }
    if (status === 404) {
      entries.delete(id);
      return { status };
    }
    if (!response.ok) return { status: 502 };
    const raw = await response.json();
    const parsed = detail.safeParse(raw);
    if (!parsed.success || parsed.data.id !== id || parsed.data.end_date < parsed.data.start_date) return { status: 502 };
    const { id: _, ...info } = parsed.data;
    const now = Date.now();
    const past = now >= Date.parse(info.end_date) + 36 * HOUR;
    return remember(entries, id, {
      info, organizer: organizerFields.safeParse(raw).data,
      expires: now + (past ? 24 * HOUR : 5 * 60_000), staleUntil: now + (past ? 7 * 24 * HOUR : HOUR),
    });
  } catch {
    return { status: 502 };
  }
}

function refresh(id: string): Promise<Result> {
  const wait = deferred.get(id);
  if (wait && wait.retryAt > Date.now()) return Promise.resolve(wait);
  deferred.delete(id);
  const existing = pending.get(id);
  if (existing) return existing;
  const job = load(id).finally(() => pending.delete(id));
  pending.set(id, job);
  return job;
}

export function freshTripCompetition(id: string) {
  const entry = entries.get(id);
  if (entry?.organizer && entry.expires > Date.now()) return { id, ...entry.info, ...entry.organizer };
}

export async function prewarmCompetitionInfo(id: string): Promise<void> {
  if (!ID.test(id) || (entries.get(id)?.expires ?? 0) > Date.now()) return;
  await refresh(id);
}

// The result sweep can finish in milliseconds on cache hits. Rotate headers
// independently, one at a time, leaving most of the shared REST budget for
// foreground reads. Keep recent archives from starving on busy weekends.
const lastWarm = new Map<string, number>();
let warming = false;
export async function warmCompetitionHeaders(rows: { id: string; archive: boolean }[]): Promise<void> {
  if (warming) return;
  warming = true;
  try {
    const start = Date.now();
    const due = rows.filter(({ id }) => ID.test(id) && (entries.get(id)?.expires ?? 0) <= start
      && (deferred.get(id)?.retryAt ?? 0) <= start && !pending.has(id))
      .sort((a, b) => (lastWarm.get(a.id) ?? 0) - (lastWarm.get(b.id) ?? 0));
    const live = due.filter(row => !row.archive);
    const recent = due.filter(row => row.archive);
    const queue = [...live.slice(0, 5), ...recent.slice(0, 2), ...live.slice(5), ...recent.slice(2)];
    let nextStart = start;
    for (const { id } of queue.slice(0, 12)) {
      if (nextStart > Date.now()) await new Promise(resolve => setTimeout(resolve, nextStart - Date.now()));
      if (Date.now() - start >= 55_000) break;
      if ((entries.get(id)?.expires ?? 0) > Date.now() || pending.has(id)) continue;
      remember(lastWarm, id, Date.now());
      nextStart = Date.now() + 4000;
      await prewarmCompetitionInfo(id);
      if (deferred.has(id)) break;
    }
  } finally {
    warming = false;
  }
}

/** GET /v1/competition-info/:slug?v=1 */
export async function competitionInfoHandler(c: Context): Promise<Response> {
  const id = c.req.param('slug');
  c.header('Cache-Control', 'no-store');
  if (!id || !ID.test(id)) return c.json({ error: 'Invalid competition ID' }, 400);
  const saved = entries.get(id);
  if (saved && saved.expires <= Date.now() && saved.staleUntil > Date.now()) {
    void refresh(id);
    const waiting = deferred.get(id);
    if (waiting && waiting.retryAt > Date.now()) {
      c.header('Retry-After', String(Math.ceil((waiting.retryAt - Date.now()) / 1000)));
    }
    c.header('X-Cache', 'STALE');
    return c.json({ id, info: saved.info });
  }
  // The catalogue has dates, capacity and registration, but cannot confirm
  // cancellation or waiting-list deadlines. Never cache it as final.
  if (!saved && c.req.query('preview') === '1') {
    const waiting = deferred.get(id);
    const comp = cachedCompetitionPreview(id);
    if (comp) {
      const preview = detail.safeParse({
        id, name: comp.name, city: comp.city, country_iso2: comp.country,
        start_date: comp.start_date, end_date: comp.end_date, competitor_limit: comp.competitor_limit,
        venue_address: comp.venue_address, venue_details: comp.venue_details,
        registration_open: comp.registration_open ?? null, registration_close: comp.registration_close ?? null,
        event_change_deadline_date: comp.event_change_deadline, cancelled_at: null,
      });
      if (preview.success && preview.data.end_date >= preview.data.start_date) {
        const { id: _, cancelled_at: __, ...info } = preview.data;
        if (waiting && waiting.retryAt > Date.now()) {
          c.header('Retry-After', String(Math.max(1, Math.ceil((waiting.retryAt - Date.now()) / 1000))));
        } else {
          void refresh(id);
        }
        return c.json({ id, info, provisional: true });
      }
    }
  }
  const result = saved && saved.expires > Date.now() ? saved : await refresh(id);
  if ('status' in result) {
    if ('retryAt' in result) c.header('Retry-After', String(Math.max(1, Math.ceil((result.retryAt - Date.now()) / 1000))));
    return c.json({ error: 'Competition info unavailable' }, result.status);
  }
  const remaining = Math.max(0, Math.floor((result.expires - Date.now()) / 1000));
  c.header('Cache-Control', 'public, max-age=' + Math.min(300, remaining));
  c.header('X-Cache', result === saved ? 'HIT' : 'MISS');
  return c.json({ id, info: result.info });
}
