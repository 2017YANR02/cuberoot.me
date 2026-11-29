import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import postgres from 'postgres';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { SOLVED_SMART_CUBE_FACELETS, smartCubeTargetFacelets } from '@cuberoot/shared/smart-cube/cubie';
import { currentUtcWeekKey, utcWeekWindow, type WeeklyArenaActiveAttempt } from '@cuberoot/shared/weekly-arena';

let sql: ReturnType<typeof postgres>;
const schema = `weekly_arena_${randomUUID().replaceAll('-', '')}`;
const databaseUrl = process.env.WEEKLY_ARENA_TEST_DATABASE_URL ?? process.env.COMPETITION_TEST_DATABASE_URL;
vi.mock('../src/db/connection.js', () => ({ get sql() { return sql; } }));
vi.mock('../src/utils/recon_helpers.js', () => ({
  requireAuth: async (c: { req: { header(key: string): string | undefined } }) => {
    const uid = Number(c.req.header('X-Fixture-User'));
    if (!uid) throw new Error('Fixture needs an account');
    return { uid, wcaId: `user:${uid}`, name: `Cuber ${uid}`, isAdmin: false };
  },
}));
vi.mock('../src/utils/account.js', () => ({ findUserByWcaId: async () => undefined }));
import { weeklyArenaRoutes } from '../src/routes/weekly_arena.js';
import { platformDb, platformTransaction } from '../src/platform/db.js';
import { finalizeWeeklyArena, pruneWeeklyArenaReports } from '../src/platform/weekly_arena.js';

const week = '2026-W48';
const window = utcWeekWindow(week)!;
const midweek = new Date(+window.startsAt + 3 * 86_400_000);
const nextWeek = currentUtcWeekKey(window.endsAt);
const base = '/competitions/weekly';

async function clock(timestamp: Date | number) {
  const now = new Date(timestamp);
  vi.setSystemTime(now);
  await sql`UPDATE fixture_clock SET now=${now}`;
}

function request(path: string, user?: number, body?: object, key = randomUUID()) {
  return weeklyArenaRoutes.request(`${base}/${path}`, {
    method: body ? 'POST' : 'GET',
    headers: {
      ...(user ? { 'X-Fixture-User': String(user) } : {}),
      ...(body ? { 'Content-Type': 'application/json', 'Idempotency-Key': key } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
}
async function json(response: Response) {
  const body = await response.json();
  expect(response.ok, JSON.stringify(body)).toBe(true);
  return body;
}
const next = (user = 1, key?: string) => request(`${week}/attempts/next`, user, {}, key);
const phase = (a: WeeklyArenaActiveAttempt, body: object, user = 1) => request(`${week}/attempts/${a.attemptId}/phase`, user, body);
const issue = async (user = 1): Promise<WeeklyArenaActiveAttempt> => (await json(await next(user))).activeAttempt;

async function deviceRun(a: WeeklyArenaActiveAttempt, user = 1) {
  const proof = { scramble: a.scramble, serverIssuedAt: a.issuedAt, startFacelets: smartCubeTargetFacelets(a.scramble) };
  const { runId } = await json(await request(`${week}/attempts/${a.attemptId}/telemetry/start`, user, proof));
  return { ...proof, runId };
}

function inverseMoves(scramble: string, durationMs: number) {
  const tokens = scramble.trim().split(/\s+/).reverse().map(move =>
    move.endsWith('2') ? move : move.endsWith("'") ? move[0] : `${move}'`);
  return tokens.map((move, index) => ({ move, elapsedMs: Math.floor(durationMs * index / (tokens.length - 1)) }));
}

function report(a: WeeklyArenaActiveAttempt, run: Awaited<ReturnType<typeof deviceRun>>, durationMs: number, user = 1, extra = {}) {
  return request(`${week}/attempts/${a.attemptId}/telemetry`, user, {
    ...run, deviceBrand: 'gan', deviceName: 'Test-only cube name', gyro: 'YWJjZA==', disconnected: false,
    inspectionMs: 500, durationMs, endFacelets: SOLVED_SMART_CUBE_FACELETS, moves: inverseMoves(a.scramble, durationMs), ...extra,
  });
}

async function solve(a: WeeklyArenaActiveAttempt, durationMs: number, user = 1, issueNext = false) {
  const run = await deviceRun(a, user);
  await clock(Date.parse(a.issuedAt) + 500);
  await json(await phase(a, { phase: 'solving', inspectionMs: 500 }, user));
  await clock(Date.parse(a.issuedAt) + 500 + durationMs);
  return json(await report(a, run, durationMs, user, { issueNext }));
}

describe.skipIf(!databaseUrl)('Weekly Arena routes on PostgreSQL', () => {
  beforeAll(async () => {
    sql = postgres(databaseUrl!, { max: 8, onnotice: () => {}, connection: { search_path: `"${schema}",pg_catalog` } });
    await sql.unsafe(`CREATE SCHEMA "${schema}";
      CREATE TABLE app_users (id BIGINT PRIMARY KEY, display_name TEXT NOT NULL, wca_id TEXT, country_iso2 VARCHAR(2), region_code VARCHAR(8));
      CREATE TABLE fixture_clock (now TIMESTAMPTZ NOT NULL);
      INSERT INTO fixture_clock VALUES (pg_catalog.clock_timestamp());
      CREATE FUNCTION clock_timestamp() RETURNS TIMESTAMPTZ LANGUAGE sql VOLATILE AS 'SELECT now FROM fixture_clock';`);
    const core = await readFile(new URL('../migrations/0167_platform_core.sql', import.meta.url), 'utf8');
    await sql.unsafe(core.slice(core.indexOf('CREATE TABLE platform_idempotency_requests ('), core.indexOf('CREATE TRIGGER platform_idempotency_requests_set_updated_at')));
    const migration = await readFile(new URL('../migrations/0372_weekly_arena.sql', import.meta.url), 'utf8');
    await sql.begin(async db => { await db.unsafe(migration); });
  });

  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    await sql`TRUNCATE app_users, weekly_arena_seasons, platform_idempotency_requests CASCADE`;
    await sql`INSERT INTO app_users VALUES (1,'Fixture One','2026TEST01','CN','ZJ'), (2,'Fixture Two',NULL,'CN','GD'),
      (3,'Fixture Three',NULL,'US','CA'), (4,'Fixture Four',NULL,NULL,NULL)`;
    await clock(midweek);
  });

  afterAll(async () => {
    vi.useRealTimers();
    if (sql) {
      await sql.unsafe(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
      await sql.end();
    }
  });

  it('cascades account deletion from the entry to attempts and device reports', async () => {
    const attempt = await issue(1);
    await deviceRun(attempt, 1);
    await issue(2);
    await sql`DELETE FROM app_users WHERE id = 1`;
    expect(await sql`SELECT user_id::int AS id FROM weekly_arena_entries`).toEqual([{ id: 2 }]);
    expect(await sql`SELECT id FROM weekly_arena_attempts WHERE id = ${attempt.attemptId}`).toHaveLength(0);
    expect(await sql`SELECT attempt_id FROM weekly_arena_device_reports WHERE attempt_id = ${attempt.attemptId}`).toHaveLength(0);
  });

  it('isolates public data, reuses concurrent scrambles and rate-limits six consecutive abandons', async () => {
    const meta = await request('meta');
    expect(meta.headers.get('Cache-Control')).toBe('public, max-age=10, s-maxage=10');
    expect((await json(meta)).current.weekKey).toBe(week);
    expect((await next(0)).status).toBe(401);
    const key = randomUUID();
    const [first, concurrent] = await Promise.all([next(1, key), next()]);
    const active = (await json(first)).activeAttempt;
    expect((await json(concurrent)).activeAttempt).toEqual(active);
    expect((await next(1, key)).headers.get('Idempotency-Replayed')).toBe('true');
    const me = await request(`${week}/me`, 1);
    expect(me.headers.get('Cache-Control')).toBe('private, no-store');
    expect((await json(me)).activeAttempt).toEqual(active);
    expect((await json(await request(`${week}/leaderboard`))).rows).toEqual([]);
    for (let i = 0; i < 6; i++) {
      const a = await issue();
      expect(a.attemptNumber).toBe(i + 1);
      await json(await phase(a, { phase: 'abandoned' }));
    }
    const cooldown = await next();
    expect(cooldown.status).toBe(429);
    expect(await cooldown.json()).toMatchObject({ error: { details: { retryAfter: 30 } } });
    await clock(+midweek + 30_000);
    expect((await issue()).attemptNumber).toBe(7);
  });

  it('restores the same scramble and starts observation after an idle visit', async () => {
    const opened = await issue();
    await clock(+midweek + 10 * 60_000);
    expect(await issue()).toEqual(opened);
    expect((await json(await request(`${week}/me`, 1))).entry.totalAttempts).toBe(0);
    expect((await deviceRun(opened)).runId).toBeTruthy();
    expect((await json(await request(`${week}/me`, 1))).activeAttempt.phase).toBe('inspecting');
  });

  it('verifies motion, ranks the fastest twenty, leaves the cutoff tie on the fast path, and cascades deletion', async () => {
    let a = await issue();
    const validFacelets = smartCubeTargetFacelets(a.scramble);
    const mismatched = await request(`${week}/attempts/${a.attemptId}/telemetry/start`, 1, {
      scramble: a.scramble, serverIssuedAt: a.issuedAt, startFacelets: SOLVED_SMART_CUBE_FACELETS,
    });
    expect(mismatched.status).toBe(400);
    const run = await deviceRun(a);
    expect(run.startFacelets).toBe(validFacelets);
    await clock(+midweek + 4000);
    expect((await report(a, run, 3000, 1, { moves: [{ move: 'F', elapsedMs: 3000 }] })).status).toBe(400);
    const first = await json(await report(a, run, 3000, 1, { issueNext: true }));
    expect(first.me.entry).toMatchObject({ totalAttempts: 1, validAttempts: 1, qualified: false, top20MeanCs: 300 });
    expect(first.me.locationStatus).toMatchObject({ countryIso2: 'CN', regionCode: 'ZJ', locked: true });
    await sql`UPDATE app_users SET country_iso2='US', region_code='CA' WHERE id=1`;
    a = first.me.activeAttempt;
    for (let n = 2; n <= 20; n++) {
      const result = await solve(a, 3000 + n * 10, 1, n < 20);
      if (n === 20) {
        expect(result.me.rank).toBe(1);
        expect(result.me.entry).toMatchObject({ validAttempts: 20, top20MeanCs: 310, top20SumCs: 6209, top20CutoffCs: 320 });
      } else a = result.me.activeAttempt;
    }
    const [ranked] = await sql`SELECT top20_snapshot, achieved_at FROM weekly_arena_entries WHERE user_id=1`;
    a = await issue();
    const cutoffTie = await solve(a, 3200, 1, true);
    expect(cutoffTie.enteredTop20).toBe(false);
    expect(cutoffTie.me.entry.validAttempts).toBe(21);
    expect((await sql`SELECT top20_snapshot,achieved_at FROM weekly_arena_entries WHERE user_id=1`)[0]).toEqual(ranked);
    expect((await request(`${week}/attempts/${a.attemptId}/replay`)).status).toBe(404);
    expect((await request(`${week}/me/attempts/${a.attemptId}/replay`, 1)).status).toBe(200);

    const improvement = await solve(cutoffTie.me.activeAttempt, 2800);
    expect(improvement).toMatchObject({ enteredTop20: true, replacedCs: 320, deltaMeanCs: -2, rank: 1 });
    expect(improvement.me.entry.totalAttempts).toBe(22);
    expect(await json(await request(`${week}/leaderboard?country=CN&region=ZJ`))).toMatchObject({ totalQualified: 1, rows: [{ rank: 1, countryCode: 'CN', regionCode: 'ZJ' }] });
    expect((await json(await request(`${week}/leaderboard?country=US`))).rows).toEqual([]);
    expect((await json(await request(`${week}/leaderboard?continent=AS`))).totalQualified).toBe(1);
    const details = await json(await request(`${week}/entries/${improvement.me.entry.entryId}`));
    expect(details.top20Attempts).toHaveLength(20);
    const playback = await json(await request(`${week}/attempts/${improvement.attempt.attemptId}/replay`));
    expect(playback).toMatchObject({ durationMs: 2800, moves: expect.any(Array), gyro: 'YWJjZA==' });
    expect(Object.keys(playback).sort()).toEqual(['durationMs', 'gyro', 'inspectionMs', 'moves', 'penalty', 'scramble', 'timestamp']);
    await sql`DELETE FROM app_users WHERE id=1`;
    for (const table of ['weekly_arena_entries','weekly_arena_attempts','weekly_arena_device_reports']) {
      expect(await sql`SELECT count(*)::int AS n FROM ${sql(table)}`).toEqual([{ n: 0 }]);
    }
  }, 20_000);

  it('uses the full tie-break order, applies +2 and permits exactly one completed location sync', async () => {
    const blank = await issue(4);
    const valid = await solve(blank, 3100, 4);
    expect(valid.me.locationStatus).toMatchObject({ countryIso2: null, locked: false, canSyncFromProfile: false });
    await sql`UPDATE app_users SET country_iso2='CN',region_code='ZJ' WHERE id=4`;
    expect((await json(await request(`${week}/me`, 4))).locationStatus.canSyncFromProfile).toBe(true);
    const synced = await json(await request(`${week}/sync-location`, 4, {}));
    expect(synced.locationStatus).toMatchObject({ countryIso2: 'CN', regionCode: 'ZJ', locked: true, canSyncFromProfile: false });
    expect((await request(`${week}/sync-location`, 4, {})).status).toBe(409);
    const [plusTwo] = await sql`UPDATE weekly_arena_attempts SET penalty='+2' WHERE id=${blank.attemptId} RETURNING effective_cs`;
    expect(plusTwo.effective_cs).toBe(510);

    await sql`INSERT INTO weekly_arena_entries (week_key,project,user_id,country_iso2,region_code,total_attempts,valid_attempts,qualified,
      top20_mean_cs,best_single_cs,top20_sum_cs,top20_cutoff_cs,achieved_at)
      VALUES (${week},'333',1,'CN','ZJ',20,20,true,800,700,16002,900,${midweek}),
        (${week},'333',2,'CN','GD',20,20,true,800,700,16001,920,${midweek}),
        (${week},'333',3,'US','CA',20,20,true,800,690,16002,930,${midweek})`;
    await sql`UPDATE weekly_arena_entries SET qualified=true,valid_attempts=20,total_attempts=20,
      top20_mean_cs=800,best_single_cs=700,top20_sum_cs=16001,top20_cutoff_cs=950,achieved_at=${midweek} WHERE user_id=4`;
    const results = async (filter = '') => (await json(await request(`${week}/leaderboard${filter}`))).rows.map((row: { displayName: string }) => row.displayName);
    expect(await results()).toEqual(['Fixture Three','Fixture Two','Fixture Four','Fixture One']);
    await sql`UPDATE weekly_arena_entries SET achieved_at=${new Date(+midweek - 1)} WHERE user_id=4`;
    expect(await results()).toEqual(['Fixture Three','Fixture Four','Fixture Two','Fixture One']);
    expect(await results('?continent=AS')).toEqual(['Fixture Four','Fixture Two','Fixture One']);
    expect(await results('?country=CN&region=ZJ')).toEqual(['Fixture Four','Fixture One']);
    expect(await results('?offset=2&limit=1')).toEqual(['Fixture Two']);
    expect(await json(await request(`${week}/me?country=CN`, 1))).toMatchObject({ rank: 3, prevCompetitor: { displayName: 'Fixture Two' } });
  });

  it('requires alignment, records observation timeouts and marks timing anomalies for review', async () => {
    expect((await request(`${week}/attempts/next?project=222`, 1, {})).status).toBe(400);
    const a = await issue();
    expect((await phase(a, { phase: 'inspecting' })).status).toBe(409);
    expect((await phase(a, { phase: 'solving', inspectionMs: 100 })).status).toBe(409);
    await deviceRun(a);
    const observing = await json(await phase(a, { phase: 'inspecting' }));
    expect(observing.activeAttempt.phase).toBe('inspecting');
    await clock(+midweek + 16_300);
    const timeout = await json(await phase(a, { phase: 'timeout', reason: 'solve_timeout' }));
    expect(timeout.attempt).toMatchObject({ penalty: 'DNF', effectiveCs: null, dnfReason: 'solve_timeout' });
    expect(timeout.me.entry).toMatchObject({ totalAttempts: 1, validAttempts: 0 });
    const short = await issue();
    await solve(short, 200);
    expect((await sql`SELECT review_required FROM weekly_arena_attempts WHERE id=${short.attemptId}`)[0].review_required).toBe(true);
    expect((await sql`SELECT flagged FROM weekly_arena_entries WHERE user_id=1`)[0].flagged).toBe(true);
  });

  it('accepts an issued solve across UTC midnight and freezes at the grace deadline', async () => {
    await clock(+window.endsAt - 100);
    const a = await issue();
    const run = await deviceRun(a);
    const stale = await issue(2);
    await clock(+window.endsAt + 3900);
    expect((await next()).status).toBe(409);
    const result = await json(await report(a, run, 2900, 1, { issueNext: true }));
    expect(result.me.activeAttempt).toBeNull();
    expect(result.me.entry.validAttempts).toBe(1);
    const meta = await json(await request('meta'));
    expect(meta.current.weekKey).toBe(nextWeek);
    expect(meta.history[0]).toMatchObject({ weekKey: week, status: 'active' });
    await clock(+window.endsAt + 120_000);
    await platformTransaction(finalizeWeeklyArena);
    expect((await phase(stale, { phase: 'abandoned' }, 2)).status).toBe(409);
    expect((await sql`SELECT status FROM weekly_arena_seasons`)[0].status).toBe('finalized');
    const historical = await request(`${week}/leaderboard`);
    expect(historical.headers.get('Cache-Control')).toBe('public, max-age=300, s-maxage=3600');
    expect((await json(await request(`${week}/me`, 2))).recentAttempts[0]).toMatchObject({ penalty: 'DNF', dnfReason: 'scramble_timeout' });
    const [entry] = await sql`SELECT id FROM weekly_arena_entries WHERE user_id=1`;
    const [nonCounting] = await sql`INSERT INTO weekly_arena_attempts (entry_id,attempt_number,scramble,penalty,centiseconds,recorded_at)
      VALUES (${entry.id},2,'R','none',400,${window.endsAt}) RETURNING id`;
    await sql`INSERT INTO weekly_arena_device_reports (attempt_id,report,reported_at)
      SELECT ${nonCounting.id}, report, reported_at FROM weekly_arena_device_reports WHERE attempt_id=${a.attemptId}`;
    await clock(+window.endsAt + 22 * 86_400_000);
    await pruneWeeklyArenaReports(platformDb());
    expect((await sql`SELECT report FROM weekly_arena_device_reports WHERE attempt_id=${a.attemptId}`)[0].report).not.toBeNull();
    expect((await sql`SELECT report FROM weekly_arena_device_reports WHERE attempt_id=${nonCounting.id}`)[0].report).toBeNull();
  });
});
