import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { query } from '../src/db/connection.js';
import { cubingLiveRoutes, fastPrewarmOngoing, prewarmHotComps } from '../src/routes/cubing_live.js';
import { wcaFetch } from '../src/utils/wca_source.js';
import { beforeCompetition, competitionEnded, firstTimedRound, refreshInterval } from '../src/utils/competition_snapshot.js';
import { collectCubingResults, fetchCubingMeta } from '../src/utils/cubing_live.js';
import { fetchCubingCompetitors } from '../src/utils/cubing_source.js';
import { observeRecordNotifications } from '../src/utils/record_notifications.js';

vi.mock('../src/db/connection.js', () => ({ query: vi.fn() }));
vi.mock('../src/utils/wca_source.js', async original => ({
  ...await original<typeof import('../src/utils/wca_source.js')>(), wcaFetch: vi.fn(),
}));
vi.mock('../src/utils/cubing_source.js', () => ({ findCubingCompetition: async () => null, fetchCubingCompetitors: vi.fn() }));
vi.mock('../src/utils/cubing_live.js', () => ({ collectCubingResults: vi.fn(), fetchCubingMeta: vi.fn() }));
vi.mock('../src/utils/record_notifications.js', () => ({ observeRecordNotifications: vi.fn() }));
vi.mock('../src/utils/female_records.js', () => ({ prepareFemaleRecords: async () => ({}) }));
vi.mock('../src/utils/newcomer_records.js', () => ({ findNewcomerRecords: async () => [] }));
vi.mock('../src/utils/upcoming_comps_cache.js', () => ({ getUpcomingComps: async () => [] }));

const now = Date.parse('2026-12-12T05:17:00Z');
const today = '2026-12-12';
const indexWrites = () => vi.mocked(query).mock.calls.filter(([sql]) => sql.includes('INSERT INTO wca_live_person_results'));
const first = '2026-12-12T13:35:00Z';
const activities = [
  { activityCode: 'other-registration', startTime: '2026-12-12T04:00:00Z' },
  { activityCode: '333-r2', startTime: '2026-12-12T18:00:00Z' },
  { activityCode: '333-r1-g1', startTime: first },
];
const filters = { females: [], children: [], newcomers: [] };
function saved(slug: string, age: number, scores = false) {
  const users = Object.fromEntries([1, 2, 3].map(n => [n, {
    number: n, name: 'Local ' + n, wcaid: '2020TEST0' + n, region: 'cn', eventIds: ['333'],
  }]));
  return {
    slug, source: scores ? 'cubing' : 'wca', cubingSlug: scores ? 'Cn-Local' : undefined,
    type: 'WCA', name: slug, compId: 1, fetchedAt: now - age, users, membersByFilter: filters,
    events: [{ i: '333', rs: [{ i: 'f', e: '333', f: 'a' }] }],
    resultsByRound: scores ? { '333:f': [940, 800, 800].map((a, i) => ({
      n: i + 1, b: 700, a, v: [700], f: 'a', r: 'f', e: '333', sr: '', ar: '',
    })) } : {},
  };
}
function setup(payload: ReturnType<typeof saved> | null, start: string, expired = false) {
  vi.mocked(query).mockImplementation(async sql => {
    if (sql.includes('SELECT id, start_date >=')) return [{ id: 'AlreadyFresh', recent: false }];
    if (sql.includes('SELECT DISTINCT wca_id FROM comp_snapshots')) return [{ wca_id: 'AlreadyFresh' }];
    if (sql.includes('COALESCE(end_date')) return [{ id: payload?.slug }];
    if (sql.includes('FROM wca_competitions')) return [{ start_date: start, end_date: start }];
    if (sql.includes('FROM comp_schedule_cache')) return [{ activities }];
    if (sql.includes('FROM comp_snapshots') && payload) return [{ payload, expired, age_ms: now - payload.fetchedAt }];
    return [];
  });
}
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(now);
  vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('unexpected external fetch'); }));
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.resetAllMocks();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('uses scheduled rounds, never ceremonies, and changes cadence across both boundaries of multi-day events', () => {
  const firstRoundAt = firstTimedRound(activities, today)!;
  const dates = { start: today, end: '2026-12-16', firstRoundAt };
  expect(firstRoundAt).toBe(Date.parse(first));
  expect(firstTimedRound([{ activityCode: '333-r1', startTime: '2026-12-12T13:00' }], today)).toBeUndefined();
  expect(beforeCompetition(dates, firstRoundAt - 600_001)).toBe(true);
  expect(beforeCompetition(dates, firstRoundAt - 600_000)).toBe(false);
  const roster = { source: 'wca', resultsByRound: {} };
  expect(refreshInterval(roster, dates, now)).toBe(600_000);
  expect(refreshInterval(roster, dates, firstRoundAt)).toBe(60_000);
  expect(competitionEnded(dates, Date.parse('2026-12-17T11:59:59Z'))).toBe(false);
  expect(competitionEnded(dates, Date.parse('2026-12-17T12:00:00Z'))).toBe(true);
  expect(refreshInterval({ ...roster, source: 'wca_db' }, dates, Date.parse('2027-02-01'))).toBe(2_592_000_000);
});

it('coalesces cold memory reads before New York starts, without probing any upstream or leaking the roster into status', async () => {
  const slug = 'NewYorkChampionship2026';
  setup(saved(slug, 120_000), today);
  const url = '/cubing-live/' + slug + '?v=5';
  const results = await Promise.all(Array.from({ length: 100 }, () => cubingLiveRoutes.request(url + '&only=status')));
  expect(await results[0].json()).toEqual({ slug, source: 'wca', startDate: today, endDate: today,
    firstRoundAt: Date.parse(first), hasResults: false, fetchedAt: now - 120_000, stale: false });
  expect(results.every(res => res.headers.get('cache-control') === 'private, no-store')).toBe(true);
  expect(query).toHaveBeenCalledTimes(3);
  expect(wcaFetch).not.toHaveBeenCalled();
  expect(fetch).not.toHaveBeenCalled();
  expect(await (await cubingLiveRoutes.request(url.replace('live/', 'live-stream/'))).text()).toContain('"firstRoundAt":' + Date.parse(first));
});

it('answers immediately from expired Chinese results and rejects a metadata-only replacement, including during prewarm', async () => {
  const slug = 'LishuiOpen2026';
  const previous = saved(slug, 40_000_000, true);
  setup(previous, '2026-12-06', true);
  const pending = Promise.withResolvers<Response>();
  vi.mocked(wcaFetch).mockReturnValue(pending.promise);
  vi.mocked(fetchCubingMeta).mockResolvedValue({ compId: 1, name: slug, slug, type: 'WCA', events: [] });
  vi.mocked(collectCubingResults).mockResolvedValue({ users: previous.users, membersByFilter: filters, resultsByRound: {} });
  const url = '/cubing-live/' + slug + '?v=5';
  const response = await cubingLiveRoutes.request(url);
  expect(await response.json()).toMatchObject({ ...previous, stale: true });
  expect(response.headers.get('cache-control')).toBe('private, no-store');
  const warm = fastPrewarmOngoing();
  pending.resolve(Response.json([]));
  await warm;
  expect(wcaFetch).toHaveBeenCalledTimes(1);
  expect(fetchCubingMeta).toHaveBeenCalledWith('Cn-Local');
  expect(collectCubingResults).toHaveBeenCalledOnce();
  expect(indexWrites()).toHaveLength(0);
  expect(observeRecordNotifications).not.toHaveBeenCalled();
  expect(vi.mocked(query).mock.calls.some(([sql]) => sql.includes('INSERT INTO comp_snapshots'))).toBe(false);
  expect(await (await cubingLiveRoutes.request(url)).json()).toMatchObject({ stale: true, resultsByRound: previous.resultsByRound });
});

it('reports an upstream cooldown to a cold reader without writing an empty fallback', async () => {
  setup(null, today);
  vi.mocked(wcaFetch).mockImplementation(async () => new Response(null, { status: 429, headers: { 'Retry-After': '120' } }));
  const response = await cubingLiveRoutes.request('/cubing-live/Cold2026?v=5');
  expect(response.status).toBe(429);
  expect(response.headers.get('retry-after')).toBe('120');
  expect(await response.json()).toMatchObject({ code: 'competition_source_limited' });
  expect(vi.mocked(query).mock.calls.some(([sql]) => sql.includes('INSERT INTO comp_snapshots'))).toBe(false);
});

it('indexes a fresh competition once with tied positions and leaves subsequent sweeps read-only', async () => {
  const payload = saved('Ties2026', 20_000, true);
  setup(payload, today);
  await fastPrewarmOngoing();
  await fastPrewarmOngoing();
  expect(indexWrites()).toHaveLength(1);
  const [[sql, params]] = indexWrites();
  expect(sql).toContain('DELETE FROM wca_live_person_results');
  expect(sql).toContain('IS DISTINCT FROM');
  expect(params).toEqual([payload.slug, payload.name, today, 'cubing', [
    expect.objectContaining({ wcaid: '2020TEST02', pos: 1, attempts: [700] }),
    expect.objectContaining({ wcaid: '2020TEST03', pos: 1, attempts: [700] }),
    expect.objectContaining({ wcaid: '2020TEST01', pos: 3, attempts: [700] }),
  ], payload.slug]);
  expect(payload.resultsByRound['333:f']!.map(r => r.n)).toEqual([1, 2, 3]);
  expect(wcaFetch).not.toHaveBeenCalled();
});

it.each([
  { format: 'a', scores: [[-2, -2], [-1, 800], [0, 700]], order: [3, 2, 1], places: [1, 2, 3] },
  { format: '3', scores: [[-2, -2], [-1, -1], [0, 700]], order: [3, 1, 2], places: [1, 2, 2] },
])('indexes invalid scores by best single and preserves ties in $format', async ({ format, scores, order, places }) => {
  const payload = saved('Invalid' + format + '2026', 20_000, true);
  payload.resultsByRound['333:f']!.forEach((row, i) => {
    const [a, b] = scores[i];
    Object.assign(row, { a, b, v: [b], f: format });
  });
  setup(payload, today);
  await fastPrewarmOngoing();
  const [[, params]] = indexWrites();
  expect(params?.[4]).toEqual(order.map((n, i) => expect.objectContaining({ wcaid: '2020TEST0' + n, pos: places[i] })));
});

// Opt in with the socket of a local test cluster. Only temporary tables are writable.
it.runIf(process.env.COMPETITION_SNAPSHOTS_TEST_SOCKET)('keeps identical rows, withdraws missing rows and rolls back a failed replacement in PostgreSQL', async () => {
  const { default: postgres } = await import('postgres');
  const { readFile } = await import('node:fs/promises');
  const payload = saved('Atomic2026', 20_000, true);
  setup(payload, today);
  await fastPrewarmOngoing();
  const [[statement, params]] = indexWrites();
  const db = postgres({
    host: process.env.COMPETITION_SNAPSHOTS_TEST_SOCKET, port: Number(process.env.DB_PORT) || 5432,
    user: process.env.DB_USER, database: 'postgres', max: 1,
    connection: { search_path: 'pg_temp' },
  });
  try {
    const schema = await readFile(new URL('../migrations/0050_wca_live_person_results.sql', import.meta.url), 'utf8');
    await db.unsafe(schema.replace('CREATE TABLE ', 'CREATE TEMP TABLE '));
    const rows = params![4] as { wcaid: string; format: string; attempts: number[] }[];
    let n = 0;
    const sql = statement.replace(/\?/g, () => '$' + ++n);
    const apply = (values: typeof rows, id = payload.slug) =>
      db.unsafe(sql, [id, ...params!.slice(1, 4), values, id] as never[]);
    const read = () => db`SELECT wca_id, attempts, ctid::text AS version FROM wca_live_person_results
                           WHERE comp_id = ${payload.slug} ORDER BY wca_id`;
    await apply(rows);
    await apply(rows, 'Other2026');
    const original = await read();
    expect(original).toHaveLength(3);
    await apply(rows);
    expect(await read()).toEqual(original);
    await expect(apply([{ ...rows[0], format: 'invalid' }])).rejects.toMatchObject({ code: '22001' });
    expect(await read()).toEqual(original);
    await apply([rows[0], { ...rows[1], attempts: [645, -1] }]);
    expect(await read()).toMatchObject([original[1], { wca_id: rows[1].wcaid, attempts: [645, -1] }]);
    await apply([]);
    expect(await read()).toHaveLength(0);
    expect(await db`SELECT * FROM wca_live_person_results WHERE comp_id = 'Other2026'`).toHaveLength(3);
  } finally {
    await db.end();
  }
});

it('follows website WCIF scores without a GraphQL ID until official results arrive', async () => {
  const slug = 'WebsiteLive2026';
  setup(null, today);
  vi.setSystemTime(Date.parse(first));
  const url = '/cubing-live/' + slug + '?v=5';
  const score = { personId: 10, best: 1593, average: 0, attempts: [{ result: 1593 }, { result: -1 }] };
  const wcif = {
    id: 'WebSiteLive2026', name: slug, // WCIF can return the canonical spelling of a mixed-case URL.
    persons: [4, 10].map(registrantId => ({ registrantId, name: 'Person ' + registrantId,
      registration: { status: 'accepted', eventIds: ['fto'] } })),
    events: [{ id: 'fto', rounds: [{ id: 'fto-r1', format: 'a', results: [
      { personId: 4, best: 0, average: 0, attempts: [] }, score,
    ] }] }],
  };
  let published = false;
  vi.mocked(wcaFetch).mockImplementation(async input => {
    const path = String(input);
    if (path.endsWith('/api')) return Response.json({ data: { competitions: [] } });
    if (path.endsWith('/wcif/public')) return Response.json(wcif);
    if (path.endsWith('/results')) return Response.json(published ? [{
      id: 123, event_id: 'fto', round_type_id: 'f', format_id: 'a', wca_id: '2020TEST01',
      name: 'Person 10', best: 1593, average: 1900, attempts: [1593, -1, 1800, 1900, 2000],
    }] : []);
    throw new Error(path);
  });
  const read = async () => (await cubingLiveRoutes.request(url)).json();
  expect(await read()).toMatchObject({
    source: 'wca_live', users: { 10: { name: 'Person 10' } },
    events: [{ rs: [{ i: 'f', rn: 1, s: 2 }] }],
    resultsByRound: { 'fto:f': [{ n: 10, b: 1593, a: 0, v: [1593, -1] }] },
  });
  score.attempts.push({ result: 1800 }, { result: 1900 }, { result: 2000 });
  score.average = 1900;
  vi.setSystemTime(Date.now() + 61_000);
  expect(await read()).toMatchObject({ stale: true });
  await vi.waitFor(async () => expect(await read()).toMatchObject({
    source: 'wca_live', stale: false, resultsByRound: { 'fto:f': [{ a: 1900 }] },
  }));
  published = true;
  vi.setSystemTime(Date.now() + 61_000);
  expect(await read()).toMatchObject({ stale: true });
  await vi.waitFor(async () => expect(await read()).toMatchObject({
    source: 'wca', stale: false, events: [{ rs: [{ s: 1 }] }], resultsByRound: { 'fto:f': [{ i: 123 }] },
  }));
});

it('skips decoding and refetching fresh future competitions on the slow sweep', async () => {
  setup(null, today);
  await prewarmHotComps();
  expect(vi.mocked(query).mock.calls.some(([sql]) => sql.includes('SELECT payload'))).toBe(false);
  expect(wcaFetch).not.toHaveBeenCalled();
});

it('repairs an old v8 snapshot once, without advancing the source timestamp', async () => {
  const payload = saved('Legacy2026', 20_000, true);
  setup(payload, today);
  const url = '/cubing-live/Legacy2026?v=5';
  const first = await cubingLiveRoutes.request(url);
  expect(await first.json()).toMatchObject({ stale: true, fetchedAt: payload.fetchedAt });
  await vi.waitFor(() => expect(vi.mocked(query).mock.calls.filter(([sql]) => sql.includes('UPDATE comp_snapshots'))).toHaveLength(1));
  const current = await cubingLiveRoutes.request(url);
  expect(await current.json()).toMatchObject({ stale: false, newcomerRecords: [], fetchedAt: payload.fetchedAt });
  expect(wcaFetch).not.toHaveBeenCalled();
});

it('keeps both source options even on the first explicit read of a different source', async () => {
  const slug = 'BothSources2026';
  const previous = { ...saved(slug, 20_000, true), availableSources: ['cubing', 'wca'], newcomerRecords: [] };
  vi.mocked(query).mockImplementation(async sql => {
    if (sql.includes('FROM wca_competitions')) return [{ start_date: '2026-12-24', end_date: '2026-12-24' }];
    if (sql.includes('FROM comp_snapshots') && sql.includes('source = ANY')) return [{ payload: previous, expired: false, age_ms: 20_000 }];
    return [];
  });
  vi.mocked(wcaFetch).mockResolvedValueOnce(Response.json({ name: 'WCA', events: [] }));
  const stream = await cubingLiveRoutes.request('/cubing-live-stream/' + slug + '?v=5&source=wca');
  const body = await stream.text();
  expect(body).toContain('"source":"wca"');
  expect(body).toContain('"availableSources":["cubing","wca"]');
  expect(wcaFetch).toHaveBeenCalledTimes(1);
});

it('keeps waiting competitors when a partial live snapshot recovers its roster', async () => {
  const slug = 'RecoveredRoster2026';
  const previous = saved(slug, 90_000, true);
  setup(previous, today, true);
  vi.mocked(fetchCubingMeta).mockResolvedValue({
    compId: 1, name: slug, slug, type: 'WCA', events: [{ i: '333', name: '333', dual: false, rs: [
      { i: 'f', e: '333', f: 'a', co: 0, tl: 0, n: 0, s: 2, rn: 0, tt: 0, liveId: 'f', name: 'Final' },
    ] }],
  });
  vi.mocked(collectCubingResults).mockResolvedValue({
    users: { ...previous.users, 1: { ...previous.users[1], eventIds: undefined } }, membersByFilter: filters,
    resultsByRound: { '333:f': previous.resultsByRound['333:f']!.map((row, i) => ({ ...row, i, c: 1 })) },
  });
  const waiting = { number: 4, name: 'Waiting', wcaid: '', region: 'cn', eventIds: ['333'] };
  vi.mocked(fetchCubingCompetitors).mockResolvedValue({ ...previous.users, 4: waiting });
  await fastPrewarmOngoing();
  expect(fetchCubingCompetitors).toHaveBeenCalledOnce();
  const response = await cubingLiveRoutes.request('/cubing-live/' + slug + '?v=5');
  expect(await response.json()).toMatchObject({ users: { 1: { eventIds: ['333'] }, 4: waiting } });
});

it('retains a populated round omitted from otherwise successful cubing.com metadata', async () => {
  const slug = 'MissingFinal2026';
  const previous = saved(slug, 90_000, true);
  setup(previous, today, true);
  vi.mocked(fetchCubingMeta).mockResolvedValue({
    compId: 1, name: slug, slug, type: 'WCA', events: [{ i: '222', name: '222', dual: false, rs: [] }],
  });
  vi.mocked(collectCubingResults).mockResolvedValue({
    users: previous.users, membersByFilter: filters,
    resultsByRound: { '222:f': [{ i: 12, c: 1, n: 1, e: '222', r: 'f', f: 'a', a: 350, b: 210, v: [210], sr: '', ar: '' }] },
  });
  await fastPrewarmOngoing();
  expect(collectCubingResults).toHaveBeenCalledOnce();
  expect(indexWrites()).toHaveLength(0);
  expect(observeRecordNotifications).not.toHaveBeenCalled();
  expect(vi.mocked(query).mock.calls.some(([sql]) => sql.includes('INSERT INTO comp_snapshots'))).toBe(false);
  const response = await cubingLiveRoutes.request('/cubing-live/' + slug + '?v=5');
  expect(await response.json()).toMatchObject({ stale: true, resultsByRound: previous.resultsByRound });
});

it('keeps the previous week out of the 65-second live result refresh', async () => {
  vi.mocked(query).mockResolvedValueOnce([{ id: 'PastCompetition2026', archive: true }]);
  await fastPrewarmOngoing();
  expect(query).toHaveBeenCalledOnce();
  expect(wcaFetch).not.toHaveBeenCalled();
});

it('uses integrated Live tags and registration numbers, accepts corrections and preserves scores on failure', async () => {
  setup(null, today);
  vi.setSystemTime(Date.parse(first));
  const slug = 'IntegratedLive2026';
  const id = 'fto-r1';
  const meta = { id, format: 'a', state: 'open', completed_competitors: 2, total_competitors: 2 };
  const competitors = [10, 7].map((n, i) => ({ id: 100 + i, registrant_id: n, country_iso2: i ? 'MY' : 'NZ',
    wca_id: null, name: 'Person ' + n }));
  const results = competitors.map((p, i) => ({
    result_id: 1000 + i, registration_id: p.id, round_wcif_id: id, best: i ? 2098 : 1593, average: i ? 2481 : 1831,
    single_record_tag: i ? 'AsR' : 'WR', average_record_tag: i ? 'AsR' : 'WR', advancing: true,
    attempts: [{ attempt_number: 2, value: 3000 }, { attempt_number: 1, value: i ? 2098 : 1593 }],
  }));
  let offline = false;
  vi.mocked(wcaFetch).mockImplementation(async input => {
    const path = String(input);
    if (path.endsWith('/api')) return Response.json({ data: { competitions: [] } });
    if (path.endsWith('/results')) return Response.json([]);
    if (path.endsWith('/wcif/public')) return Response.json({ id: slug, name: slug, events: [] });
    if (path.endsWith('/live/rounds')) return Response.json({ rounds: [meta] });
    if (path.endsWith('/live/rounds/' + id)) return offline ? new Response(null, { status: 502 })
      : Response.json({ ...meta, competitors: competitors.slice().reverse(), results });
    throw new Error(path);
  });
  const url = '/cubing-live/' + slug;
  const read = async () => (await cubingLiveRoutes.request(url + '?v=5')).json();
  expect(await read()).toMatchObject({
    source: 'wca_live', events: [{ rs: [{ s: 2, completed: 2, total: 2, liveId: id }] }],
    resultsByRound: { 'fto:f': [
      { n: 10, sr: 'WR', ar: 'WR', advancing: true, v: [1593, 3000] },
      { n: 7, sr: 'AsR', ar: 'AsR' },
    ] },
  });
  results[0].single_record_tag = 'PR';
  vi.setSystemTime(Date.now() + 13_000);
  const changed = await cubingLiveRoutes.request(url + '/wca-round/' + id);
  expect(await changed.json()).toMatchObject({ results: [{ singleRecordTag: 'PR' }, { singleRecordTag: 'AsR' }] });
  expect((await cubingLiveRoutes.request(url + '/wca-round/fto-r2')).status).toBe(404);
  offline = true;
  vi.setSystemTime(Date.now() + 61_000);
  expect(await read()).toMatchObject({ stale: true, resultsByRound: { 'fto:f': [{ b: 1593 }, { b: 2098 }] } });
});

it('keeps a stable achievement identity when the scorer regenerates record IDs', async () => {
  const { websiteRecords } = await import('../src/utils/wca_website_live.js');
  const entry = { id: 21, competition_scoretaking_software: 'internal', competition_id: 'IntegratedRecords2026',
    competition_name: 'Integrated Records', round_wcif_id: 'fto-r1', name: 'Example', country_iso2: 'MY',
    event_id: 'fto', record_type: 'average', record_tag: 'AsR', value: 2481 };
  vi.mocked(wcaFetch).mockImplementation(async input => String(input).endsWith('/live/records')
    ? Response.json([entry]) : new Response(null, { status: 503 }));
  const [original] = await websiteRecords();
  expect(original).toMatchObject({ tag: 'AsR', attemptResult: 2481 });
  entry.id++;
  vi.setSystemTime(Date.now() + 61_000);
  expect((await websiteRecords())[0].id).toBe(original.id);
});
