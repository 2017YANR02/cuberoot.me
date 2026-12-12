import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import postgres from 'postgres';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { SOLVED_SMART_CUBE_FACELETS, smartCubeTargetFacelets } from '@cuberoot/shared/smart-cube/cubie';
import { COMPETITION_OBSERVATION_WINDOW_MS, COMPETITION_STAGE_LIMIT_MS } from '@cuberoot/shared/timer';
import { currentUtcWeekKey, utcWeekWindow, weeklyArenaScore, type WeeklyArenaActiveAttempt } from '@cuberoot/shared/weekly-arena';

let sql: ReturnType<typeof postgres>;
const schema = `weekly_arena_${randomUUID().replaceAll('-', '')}`;
const databaseUrl = process.env.WEEKLY_ARENA_TEST_DATABASE_URL ?? process.env.COMPETITION_TEST_DATABASE_URL;
vi.mock('../src/db/connection.js', () => ({ get sql() { return sql; } }));
vi.mock('../src/utils/recon_helpers.js', () => ({
  requireAuth: async (c: { req: { header(key: string): string | undefined } }) => {
    const uid = Number(c.req.header('X-Fixture-User'));
    if (!uid) throw new Error('Fixture needs an account');
    return { uid, wcaId: `user:${uid}`, name: `Cuber ${uid}`, isAdmin: c.req.header('X-Fixture-Admin') === '1' };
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

function request(path: string, user?: number, body?: object, key = randomUUID(), admin = false) {
  return weeklyArenaRoutes.request(`${base}/${path}`, {
    method: body ? 'POST' : 'GET',
    headers: {
      ...(user ? { 'X-Fixture-User': String(user) } : {}),
      ...(admin ? { 'X-Fixture-Admin': '1' } : {}),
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

async function deviceRun(a: WeeklyArenaActiveAttempt, user = 1, key?: string) {
  const proof = { scramble: a.scramble, serverIssuedAt: a.issuedAt, startFacelets: smartCubeTargetFacelets(a.scramble) };
  const { runId } = await json(await request(`${week}/attempts/${a.attemptId}/telemetry/start`, user, proof, key));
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
    await sql.unsafe(core.slice(core.indexOf('CREATE TABLE platform_audit_events ('), core.indexOf('CREATE TABLE platform_outbox_events (')));
    const migration = await readFile(new URL('../migrations/0372_weekly_arena.sql', import.meta.url), 'utf8');
    await sql.begin(async db => { await db.unsafe(migration); });
    await sql.unsafe(await readFile(new URL('../migrations/0382_weekly_arena_review_quarantine.sql', import.meta.url), 'utf8'));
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

  it('quarantines suspicious solves until an independent administrator reviews them', async () => {
    await solve(await issue(), 3100);
    const flagged = await solve(await issue(), 200);
    expect(flagged).toMatchObject({ enteredTop20: false, attempt: { reviewRequired: true },
      me: { entry: { validAttempts: 1, top20MeanCs: 310 } } });
    const path = `reviews/${flagged.attempt.attemptId}`;
    expect((await request('reviews', 1)).status).toBe(403);
    expect((await request(path, 1, { decision: 'approve', note: 'Fixture attempted self-review' }, undefined, true)).status).toBe(403);
    const listed = await json(await request('reviews', 4, undefined, undefined, true));
    expect(listed.reviews.map((row: { id: string }) => row.id)).toEqual([flagged.attempt.attemptId]);
    const key = randomUUID();
    const approve = { decision: 'approve', note: 'Fixture independent video evidence' };
    expect((await request(path, 4, approve, key, true)).status).toBe(200);
    expect((await request(path, 4, approve, key, true)).headers.get('Idempotency-Replayed')).toBe('true');
    expect(await json(await request(`${week}/me`, 1))).toMatchObject({
      entry: { validAttempts: 2, top20MeanCs: 165, bestSingleCs: 20 },
    });
  });

  it('retains an excluded solve in history without offering a broken replay', async () => {
    const flagged = await solve(await issue(), 200);
    const attemptId = flagged.attempt.attemptId;
    const response = await request(`reviews/${attemptId}`, 4, { decision: 'invalidate', note: 'Review fixture' }, undefined, true);
    expect(response.status).toBe(200);
    const me = await json(await request(`${week}/me`, 1));
    expect(me.recentAttempts[0]).toMatchObject({ attemptId, invalidated: true, hasReplay: false, reviewRequired: false });
    expect(me.top20Attempts).toHaveLength(0);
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

  it('accepts legit solves when alignment telemetry is delayed by three seconds', async () => {
    const attempt = await issue();
    const issued = Date.parse(attempt.issuedAt);
    // Local alignment at 10s, first turn at 12s, finish at 16s.
    await clock(issued + 13_000);
    const key = randomUUID();
    const run = await deviceRun(attempt, 1, key);
    await clock(issued + 13_100);
    expect(await deviceRun(attempt, 1, key)).toEqual(run);
    const solving = await json(await phase(attempt, { phase: 'solving', inspectionMs: 2_000 }));
    expect(solving.activeAttempt.solveAt).toBe(new Date(issued + 13_100).toISOString());
    await clock(issued + 16_000);
    const result = await json(await report(attempt, run, 4_000, 1, { inspectionMs: 2_000 }));
    expect(result).toMatchObject({ enteredTop20: true, attempt: { centiseconds: 400, penalty: 'none' },
      me: { entry: { validAttempts: 1, top20MeanCs: 400 } } });
  });

  it('accepts a delayed report without a solving phase and rejects durations beyond the issued time', async () => {
    const attempt = await issue(1);
    const issued = Date.parse(attempt.issuedAt);
    const run = await deviceRun(attempt);
    await clock(issued + 1_000);
    const impossible = await report(attempt, run, 5_000);
    expect(impossible.status).toBe(400);
    expect(await impossible.json()).toMatchObject({ error: { message: 'Device timing does not match server timing' } });
    expect((await json(await request(`${week}/me`, 1))).entry.validAttempts).toBe(0);

    const late = await issue(2);
    await clock(Date.parse(late.issuedAt) + 13_000);
    const lateRun = await deviceRun(late, 2);
    await clock(Date.parse(late.issuedAt) + 16_000);
    expect(await json(await report(late, lateRun, 4_000, 2, { inspectionMs: 2_000 }))).toMatchObject({
      enteredTop20: true, attempt: { centiseconds: 400, penalty: 'none' },
    });
  });

  it('accepts a solving phase that arrives after the observation window', async () => {
    const attempt = await issue();
    const issued = Date.parse(attempt.issuedAt);
    const run = await deviceRun(attempt);
    await clock(issued + COMPETITION_OBSERVATION_WINDOW_MS + 3_000);
    const solving = await json(await phase(attempt, { phase: 'solving', inspectionMs: 15_500 }));
    expect(solving.activeAttempt.phase).toBe('solving');
    const tooLongSincePhase = await report(attempt, run, 10_000, 1, { inspectionMs: 0 });
    expect(tooLongSincePhase.status).toBe(400);
    expect(await json(await report(attempt, run, 4_000, 1, { inspectionMs: 15_500 }))).toMatchObject({
      enteredTop20: true, attempt: { centiseconds: 400, penalty: 'none' },
    });
  });

  it('expires a run missing its solving phase after the full solve window', async () => {
    const attempt = await issue();
    const run = await deviceRun(attempt);
    await clock(+midweek + COMPETITION_OBSERVATION_WINDOW_MS + COMPETITION_STAGE_LIMIT_MS + 1_500);
    expect(await json(await report(attempt, run, 4_000))).toMatchObject({
      status: 'DNF', dnfReason: 'solve_timeout', me: { entry: { validAttempts: 0 } },
    });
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
    const finalizedAt = new Date(+window.endsAt + 120_000);
    await clock(finalizedAt);
    vi.setSystemTime(new Date(+finalizedAt - 1));
    for (const resource of ['leaderboard', `entries/${improvement.me.entry.entryId}`, `attempts/${improvement.attempt.attemptId}/replay`]) {
      const historical = await request(`${week}/${resource}`);
      expect(historical.status).toBe(200);
      expect(historical.headers.get('Cache-Control')).toBe('public, max-age=300, s-maxage=3600');
    }
    expect((await json(await request(`${week}/me`, 1))).serverNow).toBe(finalizedAt.toISOString());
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

  it.each([
    { changed: 'best single and sum', earlierTimes: [795, ...Array(14).fill(801), ...Array(5).fill(800)], incoming: 793 },
    { changed: 'sum alone', earlierTimes: [700, ...Array(18).fill(805), 819], incoming: 811 },
  ])('refreshes achieved_at when the $changed changes at the same displayed mean', async ({ earlierTimes, incoming }) => {
    await issue(3); // Create the season before seeding the two ranked entrants.
    async function seed(userId: number, times: number[], achievedAt: Date) {
      const score = weeklyArenaScore(times)!;
      const [entry] = await sql`INSERT INTO weekly_arena_entries
        (week_key,project,user_id,total_attempts,valid_attempts,qualified,top20_mean_cs,best_single_cs,top20_sum_cs,top20_cutoff_cs,achieved_at)
        VALUES (${week},'333',${userId},20,20,true,${score.top20MeanCs},${score.bestSingleCs},${score.top20SumCs},${score.top20CutoffCs},${achievedAt})
        RETURNING id`;
      await sql`INSERT INTO weekly_arena_attempts (entry_id,attempt_number,scramble,centiseconds,penalty,recorded_at)
        SELECT ${entry.id}, idx, 'R', cs, 'none', ${achievedAt}
        FROM unnest(${times}::integer[]) WITH ORDINALITY AS times(cs, idx)`;
      return score;
    }
    const a = await seed(1, earlierTimes, new Date(+midweek - 2_000));
    const bAchievedAt = new Date(+midweek - 1_000);
    const b = await seed(2, [...earlierTimes, incoming].sort((x, y) => x - y).slice(0, 20), bAchievedAt);
    expect(a).toMatchObject({ top20MeanCs: 800, top20SumCs: 16009 });
    expect(b).toMatchObject({ top20MeanCs: 800, top20SumCs: 16001 });
    const result = await solve(await issue(1), incoming * 10);
    expect(result).toMatchObject({ enteredTop20: true, deltaMeanCs: 0, rank: 2, rankDelta: 0, me: { entry: {
      top20MeanCs: b.top20MeanCs, bestSingleCs: b.bestSingleCs, top20SumCs: b.top20SumCs,
      achievedAt: new Date(+midweek + 500 + incoming * 10).toISOString(),
    } } });
    const { rows } = await json(await request(`${week}/leaderboard`));
    expect(rows.map((row: { displayName: string }) => row.displayName)).toEqual(['Fixture Two', 'Fixture One']);
    expect(Date.parse(rows[0].achievedAt)).toBe(+bAchievedAt);
  });

  it('rejects regions outside their country and unknown countries', async () => {
    const invalidRegion = await request(`${week}/leaderboard?country=US&region=ZJ`);
    expect(invalidRegion.status).toBe(400);
    expect(await invalidRegion.json()).toMatchObject({ error: { message: 'Invalid region' } });
    expect((await request(`${week}/leaderboard?region=ZJ`)).status).toBe(400);
    const unknownCountry = await request(`${week}/leaderboard?country=ZZ`);
    expect(unknownCountry.status).toBe(400);
    expect(await unknownCountry.json()).toMatchObject({ error: { message: 'Invalid country' } });
    expect((await request(`${week}/leaderboard?country=us&region=ca`)).status).toBe(200);
  });

  it('starts timing at the end of observation and marks timing anomalies for review', async () => {
    expect((await request(`${week}/attempts/next?project=222`, 1, {})).status).toBe(400);
    const a = await issue();
    expect((await phase(a, { phase: 'inspecting' })).status).toBe(409);
    expect((await phase(a, { phase: 'solving', inspectionMs: 100 })).status).toBe(409);
    const run = await deviceRun(a);
    const observing = await json(await phase(a, { phase: 'inspecting' }));
    expect(observing.activeAttempt.phase).toBe('inspecting');
    const automaticStart = +midweek + COMPETITION_OBSERVATION_WINDOW_MS;
    await clock(automaticStart);
    expect((await phase(a, { phase: 'timeout', reason: 'solve_timeout' })).status).toBe(409);

    await clock(automaticStart + 2000);
    const solving = await json(await phase(a, { phase: 'solving', inspectionMs: COMPETITION_OBSERVATION_WINDOW_MS }));
    expect(solving.activeAttempt).toMatchObject({ phase: 'solving', solveAt: new Date(automaticStart).toISOString() });
    await clock(automaticStart + 4000);
    const moves = inverseMoves(a.scramble, 3200).map(move => ({ ...move, elapsedMs: move.elapsedMs + 800 }));
    const completed = await json(await report(a, run, 4000, 1, { moves, inspectionMs: COMPETITION_OBSERVATION_WINDOW_MS }));
    expect(completed.attempt).toMatchObject({ centiseconds: 400, penalty: 'none' });
    expect(completed.me.entry).toMatchObject({ totalAttempts: 1, validAttempts: 1 });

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
    await clock(+window.endsAt + 119_999);
    vi.setSystemTime(new Date(+window.endsAt + 120_000));
    const inGrace = await request(`${week}/leaderboard`);
    expect(inGrace.headers.get('Cache-Control')).toBe('public, max-age=10, s-maxage=10');
    expect((await json(inGrace)).season.status).toBe('active');
    expect((await json(await request(`${week}/me`, 2))).activeAttempt).toEqual(stale);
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
