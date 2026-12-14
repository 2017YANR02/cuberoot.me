import { Hono } from 'hono';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const id = 'ExampleOpen2026';
const info = {
  name: 'Example Open 2026', country_iso2: 'CN', city: 'Example',
  start_date: '2026-12-19', end_date: '2026-12-20', competitor_limit: 100,
  venue_address: 'Example address', venue_details: 'Room A', website: 'https://example.org',
  registration_open: '2026-12-01T12:00:00Z', registration_close: '2026-12-15T12:00:00Z',
  event_change_deadline_date: '2026-12-13T12:00:00+08:00',
  waiting_list_deadline_date: '2026-12-14T12:00:00Z', cancelled_at: null,
};
const upstream = vi.fn<typeof fetch>();
let api: Hono;
let warm: (id: string) => Promise<void>;
const read = (slug = id) => api.request('/v1/competition-info/' + slug + '?v=1');

beforeEach(async () => {
  vi.resetModules();
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-12-12T00:00:00Z'));
  vi.spyOn(Math, 'random').mockReturnValue(0);
  upstream.mockReset().mockImplementation(async () => Response.json({ id, ...info, organizers: ['private'], contact: 'private' }));
  vi.stubGlobal('fetch', upstream);
  // Exercise the real WCA budget and only replace its outbound transport.
  const { competitionInfoHandler, prewarmCompetitionInfo } = await import('../src/utils/competition_info.js');
  api = new Hono();
  api.get('/v1/competition-info/:slug', competitionInfoHandler);
  warm = prewarmCompetitionInfo;
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it('shares a public read across prewarm and concurrent viewers and only returns CompInfo', async () => {
  const preload = warm(id);
  const responses = await Promise.all(Array.from({ length: 12 }, () => read()));
  await preload;
  for (const response of responses) {
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ id, info: { ...info, cancelled_at: '' } });
  }
  await warm(id);
  const cached = await read();
  expect(cached.headers.get('x-cache')).toBe('HIT');
  expect(cached.headers.get('cache-control')).toBe('public, max-age=300');
  expect(upstream).toHaveBeenCalledTimes(1);
  expect(upstream.mock.calls[0][0]).toBe('https://www.worldcubeassociation.org/api/v0/competitions/' + id);
});

it('serves stale without waiting, then reflects the official cancellation and cleared fields', async () => {
  await warm(id);
  await vi.advanceTimersByTimeAsync(300_000);
  let release!: (response: Response) => void;
  upstream.mockImplementationOnce(() => new Promise<Response>(resolve => { release = resolve; }));
  const stale = await read();
  expect(stale.headers.get('x-cache')).toBe('STALE');
  expect(stale.headers.get('cache-control')).toBe('no-store');
  expect(await stale.json()).toMatchObject({ info: { cancelled_at: '' } });
  const refresh = warm(id);
  const cancelled_at = new Date().toISOString();
  release(Response.json({ id, ...info, cancelled_at, competitor_limit: 0, registration_open: null, venue_address: null }));
  await refresh;
  expect(await (await read()).json()).toMatchObject({
    id, info: { cancelled_at, competitor_limit: null, registration_open: '', venue_address: '' },
  });
  expect(upstream).toHaveBeenCalledTimes(2);
});

it('rejects invalid IDs and never caches empty, mismatched, incomplete or unavailable data', async () => {
  expect((await read('invalid%2Fid')).status).toBe(400);
  await warm('bad/id');
  expect(upstream).not.toHaveBeenCalled();
  for (const payload of [null, { id, ...info, name: ' ' }, { ...info, id: 'Other' },
    { id, ...info, cancelled_at: undefined }, { id, ...info, cancelled_at: 'unknown' }]) {
    upstream.mockResolvedValueOnce(Response.json(payload));
    const result = await read();
    expect(result.status).toBe(502);
    expect(result.headers.get('cache-control')).toBe('no-store');
    await vi.advanceTimersByTimeAsync(600);
  }
  upstream.mockResolvedValueOnce(new Response(null, { status: 404 }));
  expect((await read()).status).toBe(404);
  await vi.advanceTimersByTimeAsync(600);
  expect((await read()).status).toBe(200);
});

it.each([[429, '90'], [503, 'Sat, 12 Dec 2026 00:01:30 GMT']] as const)(
  'respects HTTP %i Retry-After across viewers and prewarm', async (status, retry) => {
    upstream.mockResolvedValueOnce(new Response(null, { status, headers: { 'Retry-After': retry } }));
    const first = await read();
    expect(first.status).toBe(status);
    expect(first.headers.get('retry-after')).toBe('90');
    expect(first.headers.get('cache-control')).toBe('no-store');
    await vi.advanceTimersByTimeAsync(89_000);
    await warm(id);
    expect((await read()).headers.get('retry-after')).toBe('1');
    expect(upstream).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1000);
    expect((await read()).status).toBe(200);
    expect(upstream).toHaveBeenCalledTimes(2);
  },
);

it('bounds stale age and does not keep serving old registration details during a prolonged outage', async () => {
  await warm(id);
  await vi.advanceTimersByTimeAsync(3_599_000);
  upstream.mockResolvedValueOnce(new Response(null, { status: 503, headers: { 'Retry-After': '120' } }));
  const stale = await read();
  expect(stale.headers.get('x-cache')).toBe('STALE');
  await warm(id);
  await vi.advanceTimersByTimeAsync(1000);
  expect((await read()).status).toBe(503);
  expect(upstream).toHaveBeenCalledTimes(2);
});

it('shows a future directory entry while the official lookup is pending without certifying cancellation', async () => {
  const { getUpcomingComps } = await import('../src/utils/upcoming_comps_cache.js');
  upstream.mockResolvedValueOnce(Response.json([{
    ...info, id, country: info.country_iso2, event_change_deadline: info.event_change_deadline_date,
  }]));
  await getUpcomingComps();
  const gate = Promise.withResolvers<Response>();
  upstream.mockImplementationOnce(() => gate.promise);
  const preview = await api.request('/v1/competition-info/' + id + '?v=1&preview=1');
  expect(preview.headers.get('cache-control')).toBe('no-store');
  const body = await preview.json();
  expect(body).toMatchObject({ id, provisional: true, info: {
    start_date: info.start_date, event_change_deadline_date: info.event_change_deadline_date,
    venue_address: info.venue_address, venue_details: info.venue_details,
    registration_open: info.registration_open, competitor_limit: 100,
  } });
  expect(body.info).not.toHaveProperty('cancelled_at');
  const full = read();
  gate.resolve(Response.json({ id, ...info, cancelled_at: '2026-12-12T00:00:00Z' }));
  expect(await (await full).json()).toMatchObject({ id, info: { cancelled_at: '2026-12-12T00:00:00Z' } });
  expect(upstream).toHaveBeenCalledTimes(2);
});

it('primes live and recent headers independently, with bounded, spaced requests and rotation', async () => {
  const { warmCompetitionHeaders } = await import('../src/utils/competition_info.js');
  const times: number[] = [];
  upstream.mockImplementation(async input => {
    times.push(Date.now());
    return Response.json({ id: String(input).split('/').at(-1), ...info });
  });
  const rows = Array.from({ length: 20 }, (_, n) => ({ id: 'Comp' + n, archive: n >= 17 }));
  const job = warmCompetitionHeaders(rows);
  await warmCompetitionHeaders(rows);
  for (let i = 0; i < 60; i++) await vi.advanceTimersByTimeAsync(1000);
  await job;
  expect(times).toHaveLength(12);
  expect(times.slice(1).every((time, i) => time - times[i] >= 4000)).toBe(true);
  expect((await read('Comp0')).headers.get('x-cache')).toBe('HIT');
  expect((await read('Comp17')).headers.get('x-cache')).toBe('HIT');
  const next = warmCompetitionHeaders(rows);
  for (let i = 0; i < 60; i++) await vi.advanceTimersByTimeAsync(1000);
  await next;
  expect(times).toHaveLength(20);
  expect((await read('Comp19')).headers.get('x-cache')).toBe('HIT');
});

it('stops speculative reads at the first throttle and never queues the rest of the sweep', async () => {
  const { warmCompetitionHeaders } = await import('../src/utils/competition_info.js');
  upstream.mockResolvedValueOnce(new Response(null, { status: 429, headers: { 'Retry-After': '10' } }));
  const job = warmCompetitionHeaders([{ id, archive: false }, { id: 'Second', archive: true }]);
  for (let i = 0; i < 60; i++) await vi.advanceTimersByTimeAsync(1000);
  await job;
  expect(upstream).toHaveBeenCalledOnce();
});

it('shows ongoing and recent dates without waiting for WCA and keeps older archives off the preview path', async () => {
  const { primeRecentCompetitions, getUpcomingComps, cachedCompetitionPreview } = await import('../src/utils/upcoming_comps_cache.js');
  const recent = { id: 'LishuiOpen2026', name: 'Lishui Open 2026', country: 'CN', city: 'Lishui', start_date: '2026-12-06', end_date: '2026-12-06', competitor_limit: 180 };
  const live = { id, ...info, country: 'CN', start_date: '2026-12-12', competitor_limit: 200 };
  upstream.mockResolvedValueOnce(Response.json([recent, { ...recent, id: 'Old', end_date: '2025-12-06', start_date: '2025-12-06' }]));
  await primeRecentCompetitions();
  upstream.mockResolvedValueOnce(Response.json([live]));
  await getUpcomingComps();
  expect(cachedCompetitionPreview('Old')).toBeUndefined();
  for (const comp of [recent, live]) {
    const gate = Promise.withResolvers<Response>();
    upstream.mockImplementationOnce(() => gate.promise);
    const response = await api.request('/v1/competition-info/' + comp.id + '?v=1&preview=1');
    expect(response.headers.get('cache-control')).toBe('no-store');
    const preview = await response.json();
    expect(preview).toMatchObject({ id: comp.id, provisional: true, info: {
      competitor_limit: comp.competitor_limit, start_date: comp.start_date, city: comp.city,
    } });
    expect(preview.info).not.toHaveProperty('cancelled_at');
    gate.resolve(Response.json({ ...info, ...comp, competitor_limit: 201 }));
    expect(await (await read(comp.id)).json()).toMatchObject({ info: { competitor_limit: 201 } });
    await vi.advanceTimersByTimeAsync(600);
  }
  await vi.advanceTimersByTimeAsync(86400_000);
  expect(cachedCompetitionPreview(recent.id)).toBeUndefined();
});

it('can serve the directory during a known throttle without starting another WCA request', async () => {
  const { getUpcomingComps } = await import('../src/utils/upcoming_comps_cache.js');
  upstream.mockResolvedValueOnce(Response.json([{ ...info, id, country: 'CN' }]));
  await getUpcomingComps();
  upstream.mockResolvedValueOnce(new Response(null, { status: 429, headers: { 'Retry-After': '90' } }));
  await warm(id);
  const response = await api.request('/v1/competition-info/' + id + '?v=1&preview=1');
  expect(response.headers.get('retry-after')).toBe('90');
  expect(response.headers.get('cache-control')).toBe('no-store');
  expect(await response.json()).toMatchObject({ provisional: true, info: { competitor_limit: 100 } });
  expect(upstream).toHaveBeenCalledTimes(2);
});

it('reuses only fresh WCA detail for travel and keeps the organizer link server-side', async () => {
  const { freshTripCompetition } = await import('../src/utils/competition_info.js');
  upstream.mockResolvedValueOnce(Response.json({
    id, ...info, use_wca_registration: false, external_registration_page: 'https://cubing.com/competition/Example/registration?k=private',
  }));
  expect(await (await read()).json()).toEqual({ id, info: { ...info, cancelled_at: '' } });
  expect(freshTripCompetition(id)).toMatchObject({
    id, use_wca_registration: false, external_registration_page: 'https://cubing.com/competition/Example/registration',
  });
  expect(upstream).toHaveBeenCalledTimes(1);
  vi.advanceTimersByTime(300_000);
  expect(freshTripCompetition(id)).toBeUndefined();
});
