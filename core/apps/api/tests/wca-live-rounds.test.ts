import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { query } from '../src/db/connection.js';
import { cubingLiveRoutes } from '../src/routes/cubing_live.js';
import { readWcaLiveRound, readWcaLiveRounds } from '../src/utils/wca_live_rounds.js';
import { wcaFetch, WcaSizeLimitError } from '../src/utils/wca_source.js';

vi.mock('../src/db/connection.js', () => ({ query: vi.fn() }));
vi.mock('../src/utils/wca_source.js', async original => ({
  ...await original<typeof import('../src/utils/wca_source.js')>(), wcaFetch: vi.fn(),
}));
vi.mock('../src/utils/cubing_source.js', () => ({ findCubingCompetition: async () => null }));
vi.mock('../src/utils/female_records.js', () => ({ prepareFemaleRecords: async () => ({}) }));
vi.mock('../src/utils/newcomer_records.js', () => ({ findNewcomerRecords: async () => [] }));

const now = Date.parse('2026-12-12T18:00:00Z');
const competition = { id: '555', wcaId: 'LocalTest2026', name: 'Local Test' };
const key = { wcaId: competition.wcaId, compId: competition.id, eventId: '333', format: 'a', roundId: '3001' };
const row = {
  id: '601', ranking: 1, best: 700, average: null, attempts: [{ result: 700 }],
  singleRecordTag: 'PR', averageRecordTag: null,
  person: { id: '201', name: 'Newcomer', wcaId: null, country: { iso2: 'US' } },
};
function round(id: string, active = true, finished = false) {
  return {
    id, active, finished, format: { id: 'a' }, numEnteredResults: 1,
    competitionEvent: { event: { id: '333' }, competition }, results: [row],
  };
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(now);
  vi.stubGlobal('fetch', vi.fn(async () => Response.json({ name: competition.name })));
  vi.mocked(wcaFetch).mockReset();
  vi.mocked(query).mockImplementation(async sql => sql.includes('FROM wca_competitions')
    ? [{ start_date: '2026-12-12', end_date: '2026-12-13' }] : []);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

it('keeps future round metadata without fetching it, and preserves distinct newcomers across rounds', async () => {
  const requested: string[] = [];
  const rounds = [
    { id: '3011', active: false, finished: true, numEnteredResults: 1 },
    { id: '3012', active: true, finished: false, numEnteredResults: 1 },
    { id: '3013', active: false, finished: false, numEnteredResults: 0 },
  ].map((meta, i) => ({ ...meta, name: 'Round ' + (i + 1), number: i + 1, format: { id: 'a' } }));
  vi.mocked(wcaFetch).mockImplementation(async (_url, init) => {
    if (!init?.body) return Response.json({ name: competition.name });
    const body = JSON.parse(String(init.body));
    if (body.query.includes('competitions(')) return Response.json({ data: { competitions: [competition] } });
    if (body.query.includes('competition(id:')) return Response.json({ data: {
      competition: { ...competition, competitionEvents: [{ event: { id: '333' }, rounds }] },
    } });
    const id = body.variables.id;
    requested.push(id);
    // numEnteredResults excludes registered competitors waiting for their first attempt.
    const other = { ...row, id: '602', best: null, attempts: [], person: { ...row.person, id: '202' } };
    return Response.json({ data: { round: id === '3012'
      ? { ...round(id), results: [row, other] } : round(id, false, true) } });
  });
  const response = await cubingLiveRoutes.request('/cubing-live/LocalTest2026?source=wca_live');
  const data = await response.json();
  expect(response.status).toBe(200);
  expect(requested).toEqual(['3012', '3011']);
  expect(data.events[0].rs.map((r: { s: number }) => r.s)).toEqual([1, 2, 0]);
  expect(data.resultsByRound['333:2']).toMatchObject([{ n: 1, sr: '' }, { n: 2, sr: '', b: 0, v: [] }]);
  expect(data.resultsByRound['333:1'][0].n).toBe(1);
  expect(data.users).toMatchObject({ 1: { livePersonId: '201' }, 2: { livePersonId: '202' } });
  const viewer = await cubingLiveRoutes.request('/cubing-live/LocalTest2026/wca-round/3012?v=1');
  expect(viewer.status).toBe(200);
  expect((await viewer.json()).results).toHaveLength(2);
  expect(requested).toHaveLength(2);
});

it('shares an active request, rechecks status changes, and observes same-count corrections and deletions', async () => {
  const active = round(key.roundId);
  const done = round(key.roundId, false, true);
  const corrected = { ...done, results: [{ ...row, best: 650, attempts: [{ result: 650 }] }] };
  const cleared = { ...done, results: [], numEnteredResults: 0 };
  for (const result of [active, done, corrected, cleared]) {
    vi.mocked(wcaFetch).mockResolvedValueOnce(Response.json({ data: { round: result } }));
  }
  const [viewer, job] = await Promise.all([readWcaLiveRound(key), readWcaLiveRound(key, active)]);
  expect(viewer).toEqual(job);
  expect(wcaFetch).toHaveBeenCalledTimes(1);
  expect(wcaFetch).toHaveBeenCalledWith(expect.any(String), expect.any(Object), 'urgent');
  expect((await readWcaLiveRound(key, done)).finished).toBe(true);
  vi.setSystemTime(now + 65_000);
  expect((await readWcaLiveRound(key, done)).results[0].best).toBe(700);
  expect(wcaFetch).toHaveBeenCalledTimes(2);
  vi.setSystemTime(now + 16 * 60_000);
  expect((await readWcaLiveRound(key, done)).results[0].best).toBe(650);
  expect((await readWcaLiveRound(key, cleared)).results).toEqual([]);
  expect(wcaFetch).toHaveBeenCalledTimes(4);
});

function completed(id: string, count = 1) {
  return { key: { ...key, roundId: id }, hint: { active: false, finished: true, numEnteredResults: count } };
}

function mockCompletedRounds() {
  const batches: string[][] = [];
  vi.mocked(wcaFetch).mockImplementation(async (_url, init) => {
    const { variables } = JSON.parse(String(init?.body));
    const ids = Object.values(variables) as string[];
    batches.push(ids);
    const data = variables.id ? { round: round(variables.id, false, true) }
      : Object.fromEntries(ids.map((id, i) => ['r' + i, round(id, false, true)]));
    return Response.json({ data });
  });
  return batches;
}

it('keeps live reads urgent and groups at most four finished rounds without changing order', async () => {
  const batches = mockCompletedRounds();
  const done = Array.from({ length: 9 }, (_, i) => completed(String(5100 + i)));
  const live = { key: { ...key, roundId: '5099' }, hint: round('5099') };
  vi.mocked(wcaFetch).mockResolvedValueOnce(Response.json({ data: { round: live.hint } }));
  const progress: number[] = [];
  const reads = [live, ...done];
  const data = await readWcaLiveRounds(reads, n => progress.push(n));
  expect(wcaFetch).toHaveBeenNthCalledWith(1, expect.any(String), expect.any(Object), 'urgent');
  expect(batches).toEqual([['5100', '5101', '5102', '5103'], ['5104', '5105', '5106', '5107'], ['5108']]);
  expect(progress).toEqual([1, 5, 9, 10]);
  expect(data.map(r => r.id)).toEqual(reads.map(r => r.key.roundId));
  expect(data[0].active).toBe(true);
});

it('shares pending and cached rows with individual viewers and isolates large groups', async () => {
  const batches = mockCompletedRounds();
  const reads = [completed('5201'), completed('5202'), completed('5203', 999), completed('5204', 2)];
  const job = readWcaLiveRounds(reads);
  const viewer = readWcaLiveRound(reads[1].key);
  const data = await job;
  expect(await viewer).toBe(data[1]);
  expect(batches).toEqual([['5201', '5202'], ['5203'], ['5204']]);
  const mixed = await readWcaLiveRounds([reads[1], completed('5205'), reads[1]]);
  expect(mixed.map(r => r.id)).toEqual(['5202', '5205', '5202']);
  expect(batches.at(-1)).toEqual(['5205']);
  expect(batches).toHaveLength(4);
});

it('publishes no partial rows after a missing or mismatched alias or a GraphQL error', async () => {
  const reads = [completed('5301'), completed('5302')];
  const r0 = round('5301', false, true);
  const r1 = round('5302', false, true);
  for (const response of [
    { data: { r0 } }, { data: { r0, r1: r0 } },
    { data: { r0, r1 }, errors: [{ message: 'partial' }] },
  ]) {
    vi.mocked(wcaFetch).mockResolvedValueOnce(Response.json(response));
    await expect(readWcaLiveRounds(reads)).rejects.toThrow();
  }
  const batches = mockCompletedRounds();
  expect(await readWcaLiveRounds(reads)).toHaveLength(2);
  expect(batches).toEqual([['5301', '5302']]);
});

it('stops later batches on 429 and preserves the upstream cooldown for all waiters', async () => {
  const reads = Array.from({ length: 5 }, (_, i) => completed(String(5400 + i)));
  vi.mocked(wcaFetch).mockResolvedValueOnce(new Response(null, { status: 429, headers: { 'Retry-After': '87' } }));
  const results = await Promise.allSettled([readWcaLiveRounds(reads), readWcaLiveRound(reads[3].key)]);
  for (const result of results) expect(result).toMatchObject({ status: 'rejected', reason: { retryAfterSeconds: 87 } });
  expect(wcaFetch).toHaveBeenCalledTimes(1);
});

it('splits only size failures and stops on further errors', async () => {
  const reads = [completed('5501'), completed('5502')];
  vi.mocked(wcaFetch)
    .mockResolvedValueOnce(new Response(null, { status: 413 }))
    .mockResolvedValueOnce(new Response(null, { status: 503, headers: { 'Retry-After': '42' } }));
  await expect(readWcaLiveRounds(reads)).rejects.toMatchObject({ retryAfterSeconds: 42 });
  expect(wcaFetch).toHaveBeenCalledTimes(2);
  vi.mocked(wcaFetch).mockRejectedValueOnce(new WcaSizeLimitError('decoded body too large'));
  const batches = mockCompletedRounds();
  expect((await readWcaLiveRounds(reads)).map(r => r.id)).toEqual(['5501', '5502']);
  expect(batches).toEqual([['5501'], ['5502']]);
});

it('lets a viewer join a reopened round even with a fresh completed snapshot', async () => {
  const done = completed('5601');
  vi.mocked(wcaFetch).mockResolvedValueOnce(Response.json({ data: { round: round('5601', false, true) } }))
    .mockResolvedValueOnce(Response.json({ data: { round: round('5601') } }));
  await readWcaLiveRounds([done]);
  const refresh = readWcaLiveRounds([{ key: done.key, hint: round('5601') }]);
  const viewer = readWcaLiveRound(done.key);
  expect((await viewer).active).toBe(true);
  expect(await viewer).toBe((await refresh)[0]);
  expect(wcaFetch).toHaveBeenCalledTimes(2);
});

it('does not roll back a live correction received while older rounds are still loading', async () => {
  const live = { key: { ...key, roundId: '5701' }, hint: round('5701') };
  const loadingHistory = Promise.withResolvers<void>();
  const history = Promise.withResolvers<Response>();
  vi.mocked(wcaFetch)
    .mockResolvedValueOnce(Response.json({ data: { round: live.hint } }))
    .mockImplementationOnce(() => { loadingHistory.resolve(); return history.promise; })
    .mockResolvedValueOnce(Response.json({ data: { round: {
      ...live.hint, results: [{ ...row, best: 680, attempts: [{ result: 680 }] }],
    } } }));
  const job = readWcaLiveRounds([live, completed('5702'), completed('5703')]);
  await loadingHistory.promise;
  vi.setSystemTime(now + 13_000);
  const viewer = await readWcaLiveRound(live.key);
  expect(viewer.results[0].best).toBe(680);
  history.resolve(Response.json({ data: { r0: round('5702', false, true), r1: round('5703', false, true) } }));
  expect((await job)[0].results[0].best).toBe(680);
  expect(wcaFetch).toHaveBeenCalledTimes(3);
});

it('rejects wrong competition, partial GraphQL responses and truncated rows without caching them', async () => {
  const ref = { ...key, roundId: '3002' };
  const result = round(ref.roundId);
  for (const response of [
    { data: { round: { ...result, competitionEvent: { ...result.competitionEvent, competition: { ...competition, id: '999' } } } } },
    { data: { round: result }, errors: [{ message: 'partial' }] },
    { data: { round: { ...result, results: [] } } },
    { data: { round: { ...result, numEnteredResults: null, results: [] } } },
  ]) {
    vi.mocked(wcaFetch).mockResolvedValueOnce(Response.json(response));
    await expect(readWcaLiveRound(ref)).rejects.toThrow();
  }
  expect(wcaFetch).toHaveBeenCalledTimes(4);
});

it('stops a competition refresh on 429 and retains a legacy newcomer number on recovery', async () => {
  const slug = 'Recovery2026';
  const path = '/cubing-live/' + slug + '?v=5&source=wca_live';
  const old = {
    slug, source: 'wca_live', wcaLiveId: '555', fetchedAt: now - 120_000,
    events: [{ i: '333', rs: [{ i: '1', liveId: '4001' }] }],
    users: { 7: { number: 7, wcaid: '', name: 'Newcomer' } },
    resultsByRound: { '333:1': [{ i: 601, n: 7, b: 750 }] },
  };
  const writes: unknown[] = [];
  vi.mocked(query).mockImplementation(async (sql, params) => {
    if (sql.includes('FROM wca_competitions')) return [{ start_date: '2026-12-12', end_date: '2026-12-13' }];
    if (sql.includes('FROM comp_snapshots')) return [{ payload: old, expired: true, age_ms: 120_000 }];
    if (sql.includes('INSERT INTO comp_snapshots')) writes.push(params?.[3]);
    return [];
  });
  const meta = { ...competition, wcaId: slug, competitionEvents: [{ event: { id: '333' },
    rounds: ['4001', '4002'].map((id, i) => ({
      id, name: 'Round', number: i + 1, format: { id: 'a' }, active: true, finished: false, numEnteredResults: 1,
    })) }] };
  const requested: string[] = [];
  vi.mocked(wcaFetch).mockImplementation(async (_url, init) => {
    const body = JSON.parse(String(init?.body));
    if (body.query.includes('competition(id:')) return Response.json({ data: { competition: meta } });
    requested.push(body.variables.id);
    if (requested.length === 1) return new Response(null, { status: 429, headers: { 'Retry-After': '80' } });
    const result = round(body.variables.id);
    result.competitionEvent.competition = meta;
    return Response.json({ data: { round: result } });
  });
  const warning = vi.spyOn(console, 'warn').mockImplementation(() => {});
  try {
    expect(await (await cubingLiveRoutes.request(path)).json()).toMatchObject({ stale: true, resultsByRound: old.resultsByRound });
    await vi.waitFor(() => expect(warning).toHaveBeenCalled());
    vi.setSystemTime(now + 70_000);
    expect(await (await cubingLiveRoutes.request(path)).json()).toMatchObject({ stale: true, resultsByRound: old.resultsByRound });
    expect(requested).toEqual(['4001']);
    expect(writes).toHaveLength(0);
    vi.setSystemTime(now + 81_000);
    await cubingLiveRoutes.request(path);
    await vi.waitFor(() => expect(writes).toHaveLength(1));
    expect(requested).toEqual(['4001', '4001', '4002']);
    expect(writes[0]).toMatchObject({ users: { 7: { livePersonId: '201' } }, resultsByRound: { '333:1': [{ n: 7, b: 700 }] } });
  } finally {
    warning.mockRestore();
  }
});

it('accepts only verified recent snapshot membership and passes upstream backoff to viewers', async () => {
  const path = (slug: string, id = '3003') => '/cubing-live/' + slug + '/wca-round/' + id;
  vi.mocked(query).mockImplementation(async (sql, args) => {
    const slug = args?.[0];
    if (sql.includes('FROM wca_competitions')) return [{ start_date: slug === 'Past' ? '2026-11-12' : '2026-12-12' }];
    if (!sql.includes('FROM comp_snapshots') || slug === 'Unknown') return [];
    const payload = {
      slug, source: slug === 'WrongSource' ? 'cubing' : 'wca_live', wcaLiveId: '101',
      fetchedAt: now - (slug === 'Old' ? 3 * 86_400_000 : 0), partial: slug === 'Partial',
      events: [{ rs: [{ liveId: '3003', e: '333', f: 'a' }] }],
    };
    return [{ payload, expired: false, age_ms: 0 }];
  });
  for (const slug of ['Past', 'Unknown', 'WrongSource', 'Old', 'Partial']) {
    expect((await cubingLiveRoutes.request(path(slug))).status).toBe(404);
  }
  expect((await cubingLiveRoutes.request(path('Valid', '3004'))).status).toBe(404);
  expect((await cubingLiveRoutes.request(path('Valid', 'x'))).status).toBe(400);
  expect(wcaFetch).not.toHaveBeenCalled();
  vi.mocked(wcaFetch).mockResolvedValueOnce(new Response(null, { status: 429, headers: { 'Retry-After': '108' } }));
  const response = await cubingLiveRoutes.request(path('Valid'));
  expect(response.status).toBe(503);
  expect(response.headers.get('retry-after')).toBe('108');
  expect(response.headers.get('cache-control')).toContain('no-store');
});
