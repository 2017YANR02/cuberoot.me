import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it, vi } from 'vitest';
import fixture from './fixtures/cubing-live-xian.json';
import { cubingRoundMeta, normalizeCubingRound } from '@cuberoot/shared/cubing-live';
import { collectCubingResults, fetchCubingMeta } from '../src/utils/cubing_live';
import { cubingLiveRoutes } from '../src/routes/cubing_live';
import { cubingHttp } from '../src/utils/cubing_source';
import { query } from '../src/db/connection.js';

vi.mock('../src/utils/wca_source.js', async importOriginal => ({
  ...await importOriginal<typeof import('../src/utils/wca_source.js')>(),
  wcaFetch: (...args: Parameters<typeof fetch>) => fetch(...args),
}));
vi.mock('../src/db/connection.js', () => ({ query: vi.fn() }));

afterEach(() => { cubingHttp.clear(); vi.unstubAllGlobals(); });

describe('upcoming competition snapshots', () => {
  const startDate = new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10);
  const roster = (slug: string, ageMs: number) => ({
    slug, source: 'wca', availableSources: ['wca'], name: 'Saved roster', type: 'WCA',
    events: [], users: { '1': { number: 1, name: 'Saved competitor' } }, resultsByRound: {},
    membersByFilter: { females: [], children: [], newcomers: [] }, fetchedAt: Date.now() - ageMs,
  });

  afterEach(() => { vi.mocked(query).mockReset(); });

  it('serves a fresh database roster without fetching upstream data or rebuilding results', async () => {
    const slug = 'UpcomingFreshRoster';
    const saved = roster(slug, 1000);
    const upstream = vi.fn(() => { throw new Error('unexpected upstream fetch'); });
    vi.stubGlobal('fetch', upstream);
    vi.mocked(query).mockImplementation(async sql => {
      if (sql.includes('FROM wca_competitions')) return [{ start_date: startDate, end_date: startDate }];
      if (sql.includes('FROM comp_snapshots') && sql.includes('source = ANY')) {
        return [{ payload: saved, expired: false, age_ms: 1000 }];
      }
      throw new Error(`unexpected query: ${sql}`);
    });
    const response = await cubingLiveRoutes.request(`/cubing-live/${slug}`);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(saved);
    expect(upstream).not.toHaveBeenCalled();
  });

  it('keeps a tied European record above NR in the registration ranking', async () => {
    const db = new DatabaseSync(':memory:');
    db.exec(`CREATE TABLE wca_results_flat (wca_id, event_id, is_avg, value, comp_date, record_tag);
      INSERT INTO wca_results_flat VALUES
        ('2020TEST01', '333', 0, 500, '2020-01-01', 'NR'),
        ('2020TEST01', '333', 0, 500, '2020-01-02', 'ER'),
        ('2020TEST01', '333', 0, 510, '2020-01-03', 'WR');`);
    vi.mocked(query).mockImplementation(async (sql, params) => {
      if (sql.includes('FROM wca_competitions')) return [{ start_date: startDate, end_date: startDate }];
      if (!sql.includes('FROM wca_results_flat')) return [];
      // One person/event/type group. SQLite can execute the actual ordering with LIMIT 1.
      const statement = sql.replace(/DISTINCT ON \([^)]+\)/, '') + ' LIMIT 1';
      return db.prepare(statement).all(...(params ?? []).map(String));
    });
    vi.stubGlobal('fetch', async (url: string) => {
      if (url.endsWith('/wcif/public')) return Response.json({
        name: 'European records', persons: [{ registrantId: 1, wcaId: '2020TEST01',
          registration: { status: 'accepted', eventIds: ['333'] } }],
      });
      if (url.endsWith('/results')) return Response.json([]);
      if (url.includes('api.cubing.com/competitions?')) return Response.json({ data: [], total: 0, skip: 0 });
      if (url.includes('live.worldcubeassociation.org/api')) return Response.json({ data: { competitions: [] } });
      return Response.json({ name: 'European records' });
    });
    try {
      const response = await cubingLiveRoutes.request('/cubing-live/UpcomingEuropeanRecords');
      expect(await response.json()).toMatchObject({
        personalRecords: { '2020TEST01': { '333': { single: 500, singleTag: 'ER' } } },
      });
    } finally { db.close(); }
  });

  it('serves the expired roster through JSON and SSE while one refresh writes the replacement', async () => {
    const slug = 'UpcomingExpiredRoster';
    const saved = roster(slug, 11 * 60_000);
    const upstreamRoster = Promise.withResolvers<void>();
    const write = Promise.withResolvers<unknown>();
    vi.mocked(query).mockImplementation(async (sql, params) => {
      if (sql.includes('FROM wca_competitions')) return [{ start_date: startDate, end_date: startDate }];
      if (sql.includes('FROM comp_snapshots') && sql.includes('source = ANY')) {
        return [{ payload: saved, expired: true, age_ms: 11 * 60_000 }];
      }
      if (sql.includes('INSERT INTO comp_snapshots')) write.resolve(params?.[3]);
      return [];
    });
    const upstream = vi.fn(async (url: string) => {
      if (url.endsWith('/wcif/public')) {
        await upstreamRoster.promise;
        return Response.json({
          name: 'Refreshed roster', persons: [{
            registrantId: 1, name: 'New competitor', registration: { status: 'accepted', eventIds: ['333'] },
          }],
        });
      }
      if (url.endsWith('/results')) return Response.json([]);
      if (url.includes('api.cubing.com/competitions?')) return Response.json({ data: [], total: 0, skip: 0 });
      if (url.includes('live.worldcubeassociation.org/api')) return Response.json({ data: { competitions: [] } });
      return Response.json({ name: 'Refreshed roster' });
    });
    vi.stubGlobal('fetch', upstream);

    try {
      const [first, parallel, stream] = await Promise.all([
        cubingLiveRoutes.request(`/cubing-live/${slug}`),
        cubingLiveRoutes.request(`/cubing-live/${slug}`),
        cubingLiveRoutes.request(`/cubing-live-stream/${slug}`),
      ]);
      expect(await first.json()).toEqual(saved);
      expect(await parallel.json()).toEqual(saved);
      expect(await stream.text()).toContain('Saved competitor');
      expect(upstream.mock.calls.filter(([url]) => url.endsWith('/wcif/public'))).toHaveLength(1);
      upstreamRoster.resolve();
      expect(await write.promise).toMatchObject({ slug, users: { '1': { name: 'New competitor' } } });
      await vi.waitFor(async () => {
        const response = await cubingLiveRoutes.request(`/cubing-live/${slug}`);
        expect(await response.json()).toMatchObject({ users: { '1': { name: 'New competitor' } } });
      });
      expect(upstream.mock.calls.filter(([url]) => url.endsWith('/wcif/public'))).toHaveLength(1);
    } finally {
      upstreamRoster.resolve();
    }
  });

  it('keeps the expired roster after an upstream failure and avoids an immediate retry', async () => {
    const slug = 'UpcomingRosterRefreshFailure';
    const saved = roster(slug, 11 * 60_000);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.mocked(query).mockImplementation(async sql => {
      if (sql.includes('FROM wca_competitions')) return [{ start_date: startDate, end_date: startDate }];
      if (sql.includes('FROM comp_snapshots') && sql.includes('source = ANY')) {
        return [{ payload: saved, expired: true, age_ms: 11 * 60_000 }];
      }
      return [];
    });
    const upstream = vi.fn(async () => new Response(null, { status: 503 }));
    vi.stubGlobal('fetch', upstream);
    try {
      const path = `/cubing-live/${slug}`;
      expect(await (await cubingLiveRoutes.request(path)).json()).toEqual(saved);
      await vi.waitFor(() => expect(warn).toHaveBeenCalledWith(
        `[cubing-live] upcoming roster refresh failed for ${slug}:`, 'WCA WCIF HTTP 503',
      ));
      const attempts = upstream.mock.calls.length;
      expect(await (await cubingLiveRoutes.request(path)).json()).toEqual(saved);
      expect(upstream).toHaveBeenCalledTimes(attempts);
      expect(vi.mocked(query).mock.calls.some(([sql]) => sql.includes('INSERT INTO comp_snapshots'))).toBe(false);
    } finally {
      warn.mockRestore();
    }
  });
});

it('coalesces the same WCA rebuild and limits distinct cold competitions through HTTP and SSE', async () => {
  vi.stubEnv('COMPETITION_WCA_REBUILD_CONCURRENCY', '1');
  vi.resetModules();
  const { query } = await import('../src/db/connection.js');
  const { cubingLiveRoutes: routes } = await import('../src/routes/cubing_live.js');
  let start = () => {};
  let release = () => {};
  const started = new Promise<void>(resolve => { start = resolve; });
  const blocked = new Promise<void>(resolve => { release = resolve; });
  let rebuilds = 0;
  vi.mocked(query).mockImplementation(async sql => {
    if (sql.includes('FROM wca_results_flat rt')) {
      rebuilds++;
      start();
      await blocked;
    }
    return [];
  });

  const first = routes.request('/cubing-live/A?source=wca_db');
  try {
    await started;
    const same = routes.request('/cubing-live/A?source=wca_db');
    const denied = await routes.request('/cubing-live/B?source=wca_db');
    expect(denied.status).toBe(429);
    expect(denied.headers.get('retry-after')).toBe('5');
    expect(denied.headers.get('cache-control')).toBe('private, no-store');
    const stream = await routes.request('/cubing-live-stream/B?source=wca_db');
    expect(await stream.text()).toContain('"retryAfter":5');
    expect(rebuilds).toBe(1);
    release();
    expect((await first).status).toBe(502); // Empty mock results
    expect((await same).status).toBe(502);
    expect((await routes.request('/cubing-live/B?source=wca_db')).status).toBe(502);
    expect(rebuilds).toBe(2);
  } finally {
    release();
    await first;
    vi.mocked(query).mockReset();
    vi.unstubAllEnvs();
  }
});

describe('new cubing.com live API', () => {
  it('passes SSE events and heartbeats through without buffering or caching', async () => {
    const body = ': heartbeat\n\nevent: result.updated\ndata: {"type":"result.updated"}\n\n';
    const upstream = vi.fn(async (_url: string) => new Response(body, { headers: { 'Content-Type': 'text/event-stream' } }));
    vi.stubGlobal('fetch', upstream);
    const response = await cubingLiveRoutes.request('/cubing-live/Xian-One-More-Clock-2026/stream');
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(response.headers.get('x-accel-buffering')).toBe('no');
    expect(await response.text()).toBe(body);
    expect(upstream.mock.calls[0][0]).toBe('https://api.cubing.com/competitions/Xian-One-More-Clock-2026/live/stream');
    upstream.mockImplementation(async () => new Response('{}', { headers: { 'Content-Type': 'application/json' } }));
    expect((await cubingLiveRoutes.request('/cubing-live/Xian/stream')).status).toBe(502);
  });
  it('serves the browser round proxy with bounded cache and validates input', async () => {
    const upstream = vi.fn(async () => Response.json(fixture.results['clock:3']));
    vi.stubGlobal('fetch', upstream);
    const path = '/cubing-live/Xian-One-More-Clock-2026/round/clock/3?roundTypeId=f';
    const response = await cubingLiveRoutes.request(path);
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect((await response.json()).results).toHaveLength(12);
    const invalid = await cubingLiveRoutes.request(path.replace('/clock/3', '/clock/0'));
    expect(invalid.status).toBe(400);
    expect(upstream).toHaveBeenCalledTimes(1);
    upstream.mockImplementation(async () => Response.json({ ...fixture.results['clock:3'], results: [] }));
    cubingHttp.invalidate('Xian-One-More-Clock-2026', 'clock', 3);
    expect((await cubingLiveRoutes.request(path)).headers.get('cache-control')).toBe('no-store');
    upstream.mockImplementation(async () => new Response('', { status: 503 }));
    cubingHttp.invalidate('Xian-One-More-Clock-2026', 'clock', 3);
    const failed = await cubingLiveRoutes.request(path);
    expect(failed.status).toBe(502);
    expect(failed.headers.get('cache-control')).toBe('no-store');
  });

  it('forwards the cubing.com cooldown without sending another round request upstream', async () => {
    const upstream = vi.fn(async () => new Response(null, { status: 429, headers: { 'Retry-After': '90' } }));
    vi.stubGlobal('fetch', upstream);
    for (const round of [1, 2]) {
      const res = await cubingLiveRoutes.request('/cubing-live/Lishui-Open-2026/round/333/' + round);
      expect(res.status).toBe(503);
      expect(Number(res.headers.get('retry-after'))).toBeGreaterThanOrEqual(89);
      expect(res.headers.get('cache-control')).toBe('no-store');
    }
    expect(upstream).toHaveBeenCalledOnce();
  });

  it('preserves every published attempt, record, and competitor in all six Xian rounds', () => {
    expect(Object.keys(fixture.results)).toHaveLength(6);
    for (const payload of Object.values(fixture.results)) {
      const snapshot = normalizeCubingRound(payload);
      expect(snapshot.results).toHaveLength(payload.results.length);
      payload.results.forEach((source, index) => {
        expect(snapshot.results[index]).toEqual({
          i: source.id, c: source.competitionId, n: source.competitor.number,
          e: source.eventId, r: String(source.roundNumber), f: payload.round.round.format,
          b: source.best, a: source.average, v: source.attempts,
          sr: source.regionalSingleRecord, ar: source.regionalAverageRecord,
        });
        expect(snapshot.users[String(source.competitor.number)].wcaid).toBe(source.competitor.wcaId ?? '');
      });
    }
    const final = normalizeCubingRound(fixture.results['clock:3'], 'f');
    expect(final.results).toHaveLength(12);
    expect(final.results[0]).toMatchObject({ n: 3, b: 281, a: 369, v: [281, -1, 400, 358, 348], r: 'f' });
    expect(final.users['3'].name).toBe('Yening Liu (刘烨宁)');
    expect(final.round).toMatchObject({ name: 'Final', liveId: '3', tl: 30, co: 0, s: 1, rn: 12 });
  });

  it('loads the real API paths, dual rounds, non-WCA events, and complete roster', async () => {
    const fetched = vi.fn(async (url: string) => {
      const path = new URL(url).pathname.replace('/competitions/Xian-One-More-Clock-2026', '');
      if (!path) return Response.json(fixture.competition);
      if (path === '/live/rounds') return Response.json(fixture.rounds);
      if (path === '/competitors') return Response.json(fixture.roster);
      const match = path.match(/^\/live\/results\/(\w+)\/(\d+)$/);
      const key = `${match?.[1]}:${match?.[2]}` as keyof typeof fixture.results;
      if (!fixture.results[key]) throw new Error(`Unexpected upstream request: ${url}`);
      return Response.json(fixture.results[key]);
    });
    vi.stubGlobal('fetch', fetched);
    const meta = await fetchCubingMeta('Xian-One-More-Clock-2026');
    const progress = vi.fn();
    const snapshot = await collectCubingResults(meta.slug, meta.events, progress);
    expect(meta.compId).toBe(1598);
    expect(meta.events.map(event => [event.i, event.dual, event.rs.map(round => round.i)]))
      .toEqual([['clock', true, ['1', '2', 'f']], ['fto', false, ['1', 'f']], ['funny', false, ['f']]]);
    expect(Object.fromEntries(Object.entries(snapshot.resultsByRound).map(([key, rows]) => [key, rows.length])))
      .toEqual({ 'clock:1': 20, 'clock:2': 20, 'clock:f': 12, 'fto:1': 11, 'fto:f': 8, 'funny:f': 2 });
    for (const entry of fixture.roster) {
      const user = snapshot.users[String(entry.number)];
      expect(user.eventIds).toEqual(entry.registrationEvents.map(event => event.eventId));
      expect(snapshot.membersByFilter.females.includes(entry.number)).toBe(entry.user.gender === 'female');
    }
    expect(progress).toHaveBeenLastCalledWith({ step: 'cubing.results', done: 6, total: 6 });
    expect(fetched).toHaveBeenCalledTimes(9);
  });

  it('starts live rounds first and keeps three slots busy without changing the result order', async () => {
    const wait = Promise.withResolvers<void>();
    const requested: string[] = [];
    let active = 0, peak = 0;
    vi.stubGlobal('fetch', async (url: string) => {
      if (url.endsWith('/competitors')) return Response.json(fixture.roster);
      const key = url.split('/live/results/')[1].replace('/', ':') as keyof typeof fixture.results;
      requested.push(key);
      peak = Math.max(peak, ++active);
      if (key === 'clock:1') await wait.promise;
      active--;
      return Response.json(fixture.results[key]);
    });
    const rs = fixture.rounds.map(r => ({ ...cubingRoundMeta(r), s: r.eventId === 'funny' ? 2 : 1 }));
    const job = collectCubingResults('Local', [{ rs }]);
    try {
      await vi.waitFor(() => expect(requested).toHaveLength(6), { timeout: 400 });
      expect(requested[0]).toBe('funny:1');
      expect(peak).toBeLessThanOrEqual(3);
    } finally {
      wait.resolve();
      await job;
    }
    expect(Object.keys((await job).resultsByRound)).toEqual(rs.map(r => r.e + ':' + r.i));
  });

  it('does not publish partial metadata or start more upstream reads after a rate limit', async () => {
    const wait = Promise.withResolvers<void>();
    const fetched = vi.fn(async (url: string) => {
      if (url.endsWith('clock/1')) return new Response(null, { status: 429, headers: { 'Retry-After': '64' } });
      await wait.promise;
      const key = url.split('/live/results/')[1].replace('/', ':') as keyof typeof fixture.results;
      return Response.json(fixture.results[key]);
    });
    vi.stubGlobal('fetch', fetched);
    const rs = fixture.rounds.map(r => cubingRoundMeta(r));
    const original = structuredClone(rs);
    try {
      await expect(collectCubingResults('Limited', [{ rs }])).rejects.toMatchObject({ status: 429 });
    } finally {
      wait.resolve();
    }
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(fetched).toHaveBeenCalledTimes(3);
    expect(rs).toEqual(original);
  });

  it('supports empty, unfinished rounds and preserves zero, DNF and DNS encodings', () => {
    const original = fixture.results['clock:3'];
    const empty = normalizeCubingRound({ round: { ...original.round, status: 'open' }, results: [] });
    expect(empty).toMatchObject({ results: [], users: {}, round: { rn: 0, tt: 0, s: 0 } });
    const row = { ...original.results[0], best: -1, average: -1, attempts: [0, -1, -2] };
    expect(normalizeCubingRound({ ...original, results: [row] }).results[0].v).toEqual([0, -1, -2]);
    expect(cubingRoundMeta(fixture.rounds[0])).toMatchObject({ co: 40, tl: 60 });
  });

  it('rejects malformed or mismatched upstream data instead of caching empty success', () => {
    const payload = fixture.results['clock:3'];
    expect(() => normalizeCubingRound({ ...payload, results: [{ ...payload.results[0], eventId: '333' }] })).toThrow();
    expect(() => normalizeCubingRound({ ...payload, results: [{ ...payload.results[0], attempts: [NaN] }] })).toThrow();
    expect(() => normalizeCubingRound({ ...payload, results: [{ ...payload.results[0], competitor: { ...payload.results[0].competitor, number: 0 } }] })).toThrow();
  });

  it('keeps upcoming competition metadata when live results are not enabled', async () => {
    vi.stubGlobal('fetch', vi.fn(async (url: string) => url.endsWith('/live/rounds')
      ? Response.json({ message: 'Live results are not enabled' }, { status: 404 })
      : Response.json(fixture.competition)));
    const meta = await fetchCubingMeta('Beijing-Autumn-Rivalry-2026');
    expect(meta.events.map(event => event.i)).toEqual(['clock', 'fto', 'funny']);
    expect(meta.events.every(event => event.rs.length === 0)).toBe(true);
  });
});
