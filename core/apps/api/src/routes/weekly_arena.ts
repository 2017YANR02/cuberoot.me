import type { Context } from 'hono';
import { isContinentCode } from '@cuberoot/shared/continent';
import { COMPETITION_OBSERVATION_WINDOW_MS } from '@cuberoot/shared/timer';
import { ACCOUNT_LOCATION_REQUIREMENTS, parseUtcWeekKey, WEEKLY_ARENA_SMART_PROJECTS } from '@cuberoot/shared/weekly-arena';
import { requirePlatformActor } from '../platform/auth.js';
import { competitionReplay, validateCompetitionDeviceReport } from '../platform/competition_device_reports.js';
import { platformDb, platformQuery, sendMutation, withIdempotency, type PlatformDb } from '../platform/db.js';
import { badRequest, forbidden } from '../platform/errors.js';
import { platformRouter, privateNoStore } from '../platform/http.js';
import { booleanField, enumField, integerField, readJsonObject, stringField, type JsonObject } from '../platform/validation.js';
import {
  dbClock, reviewWeeklyAttempt, weeklyLeaderboard, weeklyMe, weeklyMeta, weeklyNext, weeklyPhase, weeklyPublicEntry, weeklyReplay,
  weeklySeason, weeklyStart, weeklySubmit, weeklySyncLocation, type WeeklyScope,
} from '../platform/weekly_arena.js';

export const weeklyArenaRoutes = platformRouter();

function weekParam(c: Context) {
  const week = c.req.param('week');
  if (!week || !parseUtcWeekKey(week)) badRequest('Invalid ISO week');
  return week;
}

function scopeOf(c: Context, body?: JsonObject): WeeklyScope {
  const project = (body && stringField(body, 'project', { max: 20 })) ?? c.req.query('project')
    ?? WEEKLY_ARENA_SMART_PROJECTS.find(item => item.enabled)!.project;
  if (!WEEKLY_ARENA_SMART_PROJECTS.some(item => item.enabled && item.project === project)) badRequest('Unsupported smart-cube project');
  const country = c.req.query('country')?.toUpperCase() || null;
  const region = c.req.query('region')?.toUpperCase() || null;
  const continent = c.req.query('continent')?.toUpperCase() || null;
  if (country && !Object.hasOwn(ACCOUNT_LOCATION_REQUIREMENTS, country)) badRequest('Invalid country');
  if (region && (!country || !Object.hasOwn(ACCOUNT_LOCATION_REQUIREMENTS[country], region))) badRequest('Invalid region');
  if (continent && (!isContinentCode(continent) || country)) badRequest('Invalid continent');
  return { week: weekParam(c), project, country, region, continent: continent && isContinentCode(continent) ? continent : null };
}

function pageParam(raw: string | undefined, fallback: number, min: number, max: number) {
  if (raw == null) return fallback;
  if (!/^[0-9]+$/.test(raw) || Number(raw) < min || Number(raw) > max) badRequest('Invalid pagination');
  return Number(raw);
}

function attemptParam(c: Context) {
  const id = c.req.param('attemptId');
  if (!id || !/^[1-9][0-9]{0,18}$/.test(id) || BigInt(id) > 9223372036854775807n) badRequest('Invalid attempt ID');
  return id;
}

function publicRead(c: Context, finalized = false) {
  c.header('Cache-Control', finalized ? 'public, max-age=300, s-maxage=3600' : 'public, max-age=10, s-maxage=10');
}

async function stableWeeklyStandings(db: PlatformDb, week: string) {
  const [pending] = await platformQuery(db, `SELECT 1 FROM weekly_arena_attempts a JOIN weekly_arena_entries e ON e.id=a.entry_id
    WHERE e.week_key=$1 AND a.review_required LIMIT 1`, [week]);
  return !pending;
}

async function account(c: Context) {
  privateNoStore(c);
  const actor = await requirePlatformActor(c);
  if (actor.userId == null) forbidden('A CubeRoot account is required');
  return { actor, userId: actor.userId };
}

async function mutate(c: Context, action: string | (() => string), fn: (db: PlatformDb, scope: WeeklyScope, userId: number, body: JsonObject) => Promise<Record<string, unknown>>) {
  const { actor, userId } = await account(c);
  const body = await readJsonObject(c);
  const scope = scopeOf(c, body);
  const requestAction = typeof action === 'function' ? action() : action;
  return sendMutation(c, await withIdempotency(c, actor, `weekly-arena:${scope.week.toLowerCase()}:${scope.project}:${requestAction}`,
    body, async db => ({ status: 200, body: await fn(db, scope, userId, body) })));
}

weeklyArenaRoutes.get('/competitions/weekly/meta', async c => {
  const meta = await weeklyMeta(platformDb());
  publicRead(c);
  return c.json(meta);
});

weeklyArenaRoutes.get('/competitions/weekly/reviews', async c => {
  const { actor } = await account(c);
  if (!actor.isAdmin) forbidden('Chief judge access required');
  const rows = await platformQuery<{
    id: string; week: string; project: string; name: string; attemptNumber: number; centiseconds: number;
    report: Parameters<typeof competitionReplay>[0]; recordedAt: Date;
  }>(platformDb(), `SELECT a.id::text,e.week_key AS week,e.project,u.display_name AS name,a.attempt_number AS "attemptNumber",
    a.centiseconds,a.recorded_at AS "recordedAt",d.report
    FROM weekly_arena_attempts a JOIN weekly_arena_entries e ON e.id=a.entry_id JOIN app_users u ON u.id=e.user_id
    LEFT JOIN weekly_arena_device_reports d ON d.attempt_id=a.id
    WHERE a.review_required AND a.invalidated_at IS NULL AND e.user_id<>$1
    ORDER BY a.recorded_at,a.id LIMIT 30`, [actor.userId]);
  return c.json({ reviews: rows.map(({ report, ...row }) => ({ ...row, replay: competitionReplay(report, row.recordedAt) })) });
});

weeklyArenaRoutes.post('/competitions/weekly/reviews/:attemptId', async c => {
  const { actor } = await account(c);
  if (!actor.isAdmin) forbidden('Chief judge access required');
  const id = attemptParam(c);
  const body = await readJsonObject(c);
  const decision = enumField(body, 'decision', ['approve', 'invalidate'] as const, { required: true })!;
  const note = stringField(body, 'note', { required: true, max: 1000 })!.trim();
  if (!note) badRequest('Document the evidence or the reason for invalidating the attempt');
  return sendMutation(c, await withIdempotency(c, actor, `weekly-arena.review:${id}`, body, async db => {
    const target = await reviewWeeklyAttempt(db, id, decision, note);
    if (Number(target.user_id) === actor.userId) forbidden('Competitors cannot review their own results');
    await platformQuery(db, `INSERT INTO platform_audit_events(actor_user_id,actor_key,action,resource_type,resource_id,outcome,metadata)
      VALUES($1,$2,'weekly_arena.review','weekly_arena_attempt',$3,'allowed',$4::jsonb)`,
    [actor.userId, actor.ownerKey, id, { decision, note, entryId: target.entry_id, week: target.week_key }]);
    return { status: 200, body: { reviewed: true } };
  }));
});

weeklyArenaRoutes.get('/competitions/weekly/:week/leaderboard', async c => {
  const scope = scopeOf(c);
  const db = platformDb();
  const season = weeklySeason(scope.week, await dbClock(db));
  publicRead(c, season.status === 'finalized' && await stableWeeklyStandings(db, season.weekKey));
  const result = await weeklyLeaderboard(db, scope,
    pageParam(c.req.query('limit'), 50, 1, 100), pageParam(c.req.query('offset'), 0, 0, 2_147_483_647));
  return c.json({ ...result, season });
});

weeklyArenaRoutes.get('/competitions/weekly/:week/entries/:entryId', async c => {
  const db = platformDb();
  const season = weeklySeason(weekParam(c), await dbClock(db));
  const id = c.req.param('entryId');
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) badRequest('Invalid entry ID');
  publicRead(c, season.status === 'finalized' && await stableWeeklyStandings(db, season.weekKey));
  const result = await weeklyPublicEntry(db, season.weekKey, id);
  return c.json(result);
});

weeklyArenaRoutes.get('/competitions/weekly/:week/attempts/:attemptId/replay', async c => {
  const db = platformDb();
  const season = weeklySeason(weekParam(c), await dbClock(db));
  const replay = await weeklyReplay(db, season.weekKey, attemptParam(c));
  publicRead(c, season.status === 'finalized');
  return c.json(replay);
});

weeklyArenaRoutes.get('/competitions/weekly/:week/me', async c => {
  const { userId } = await account(c);
  const scope = scopeOf(c);
  const db = platformDb();
  const now = await dbClock(db);
  weeklySeason(scope.week, now);
  return c.json(await weeklyMe(db, scope, userId, now));
});

weeklyArenaRoutes.get('/competitions/weekly/:week/me/attempts/:attemptId/replay', async c => {
  const { userId } = await account(c);
  return c.json(await weeklyReplay(platformDb(), weekParam(c), attemptParam(c), userId));
});

weeklyArenaRoutes.post('/competitions/weekly/:week/attempts/next', c => mutate(c, 'next', weeklyNext));

weeklyArenaRoutes.post('/competitions/weekly/:week/attempts/:attemptId/phase', c =>
  mutate(c, () => `${attemptParam(c)}:phase`, (db, scope, userId, body) => {
    const phase = enumField(body, 'phase', ['inspecting', 'solving', 'abandoned', 'disconnected', 'timeout'] as const, { required: true })!;
    const inspection = integerField(body, 'inspectionMs', { min: 0, max: COMPETITION_OBSERVATION_WINDOW_MS });
    const reason = enumField(body, 'reason', ['scramble_timeout', 'solve_timeout'] as const);
    return weeklyPhase(db, scope, userId, attemptParam(c), phase, inspection, reason);
  }));

weeklyArenaRoutes.post('/competitions/weekly/:week/attempts/:attemptId/telemetry/start', c =>
  mutate(c, () => `${attemptParam(c)}:start`, (db, scope, userId, body) => weeklyStart(db, scope, userId, attemptParam(c), {
    scramble: stringField(body, 'scramble', { required: true, max: 2000 })!,
    serverIssuedAt: stringField(body, 'serverIssuedAt', { required: true, max: 64 })!,
    startFacelets: stringField(body, 'startFacelets', { required: true, min: 54, max: 54 })!,
  })));

weeklyArenaRoutes.post('/competitions/weekly/:week/attempts/:attemptId/telemetry', c =>
  mutate(c, () => `${attemptParam(c)}:telemetry`, (db, scope, userId, body) => weeklySubmit(
    db, scope, userId, attemptParam(c), validateCompetitionDeviceReport(body), booleanField(body, 'issueNext') === true,
  )));

weeklyArenaRoutes.post('/competitions/weekly/:week/sync-location', c => mutate(c, 'location', weeklySyncLocation));
