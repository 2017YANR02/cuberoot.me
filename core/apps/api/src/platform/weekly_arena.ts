import { CONTINENT_TO_ISO2S, type ContinentCode } from '@cuberoot/shared/continent';
import {
  ACCOUNT_LOCATION_REQUIREMENTS, WEEKLY_ARENA_GRACE_MS, WEEKLY_ARENA_SLOTS, WEEKLY_ARENA_SMART_PROJECTS,
  currentUtcWeekKey, utcWeekWindow, weeklyArenaScore, withinWeeklyArenaGrace,
  type WeeklyArenaAttempt, type WeeklyArenaDnf, type WeeklyArenaEntry, type WeeklyArenaMe,
  type WeeklyArenaPenalty, type WeeklyArenaRow, type WeeklyArenaSeason,
} from '@cuberoot/shared/weekly-arena';
import { COMPETITION_OBSERVATION_WINDOW_MS, competitionDeadline, competitionSolveStart } from '@cuberoot/shared/timer';
import { smartCubeTargetFacelets } from '@cuberoot/shared/smart-cube/cubie';
import { competitionDeviceResult, competitionReplay, validateCompetitionDeviceReport, verifyCompletedCompetitionDeviceReport } from './competition_device_reports.js';
import { competitionScramble } from './competition_workflow.js';
import { platformDb, platformQuery, platformTransaction, type PlatformDb } from './db.js';
import { PlatformApiError, badRequest, conflict, notFound } from './errors.js';

export type WeeklyScope = { week: string; project: string; country: string | null; region: string | null; continent: ContinentCode | null };
type Location = { country_iso2: string | null; region_code: string | null; location_locked_at: Date | null };
type Entry = Location & {
  id: string; total_attempts: number; valid_attempts: number; qualified: boolean; disqualified: boolean;
  top20_mean_cs: number | null; top20_sum_cs: number | null; top20_cutoff_cs: number | null;
  best_single_cs: number | null; achieved_at: Date | null; top20_snapshot: string[];
};
type Attempt = {
  id: string; attempt_number: number; scramble: string; issued_at: Date; inspect_at: Date | null;
  solve_at: Date | null; recorded_at: Date | null;
};
type DeviceReport = ReturnType<typeof validateCompetitionDeviceReport>;

const RANK_KEYS = ['top20_mean_cs', 'best_single_cs', 'top20_sum_cs', 'achieved_at', 'user_id'];
const APPLICABLE = 'e.qualified AND NOT e.disqualified';
const SCORE_COLUMNS = `e.id AS "entryId", e.top20_mean_cs AS "top20MeanCs", e.best_single_cs AS "bestSingleCs",
  e.top20_sum_cs AS "top20SumCs", e.top20_cutoff_cs AS "top20CutoffCs", e.total_attempts AS "totalAttempts",
  e.valid_attempts AS "validAttempts", e.qualified, e.achieved_at AS "achievedAt"`;
const RANK_COLUMNS = `${SCORE_COLUMNS}, u.display_name AS "displayName", u.wca_id AS "wcaId",
  e.country_iso2 AS "countryCode", e.region_code AS "regionCode"`;
const ATTEMPT_COLUMNS = `a.id::text AS "attemptId", a.attempt_number AS "attemptNumber", a.centiseconds,
  a.penalty, a.effective_cs AS "effectiveCs", a.recorded_at AS "recordedAt", a.review_required AS "reviewRequired",
  (r.report IS NOT NULL AND a.effective_cs IS NOT NULL AND a.invalidated_at IS NULL) AS "hasReplay"`;

function standingsScope({ week, project, country, region, continent }: WeeklyScope) {
  const params: unknown[] = [week, project];
  let where = `e.week_key=$1 AND e.project=$2 AND ${APPLICABLE}`;
  if (country) {
    where += ` AND e.country_iso2=$${params.push(country)}`;
    if (region) where += ` AND e.region_code=$${params.push(region)}`;
  } else if (continent) {
    where += ` AND e.country_iso2=ANY($${params.push(CONTINENT_TO_ISO2S[continent])}::varchar[])`;
  }
  return { where, params };
}

export function weeklySeason(week: string, now: Date): WeeklyArenaSeason {
  const window = utcWeekWindow(week);
  if (!window || window.startsAt > now) notFound('Weekly season');
  return {
    weekKey: week, startsAt: window.startsAt.toISOString(), endsAt: window.endsAt.toISOString(),
    status: withinWeeklyArenaGrace(window.endsAt, now) ? 'active' : 'finalized',
  };
}

export async function dbClock(db: PlatformDb): Promise<Date> {
  const [row] = await platformQuery<{ now: Date }>(db, 'SELECT clock_timestamp() AS now');
  return row.now;
}

export async function weeklyMeta(db: PlatformDb) {
  const now = await dbClock(db);
  const week = currentUtcWeekKey(now);
  const history = await platformQuery<{ week_key: string }>(db, `SELECT week_key FROM weekly_arena_seasons
    WHERE week_key<$1 ORDER BY week_key DESC LIMIT 16`, [week]);
  return {
    current: weeklySeason(week, now), serverNow: now.toISOString(), projects: WEEKLY_ARENA_SMART_PROJECTS,
    history: history.map(row => weeklySeason(row.week_key, now)),
  };
}

export async function weeklyLeaderboard(db: PlatformDb, scope: WeeklyScope, limit: number, offset: number) {
  const { where, params } = standingsScope(scope);
  const limitIndex = params.push(limit);
  const offsetIndex = params.push(offset);
  const [result] = await platformQuery<{ totalQualified: number; rows: Omit<WeeklyArenaRow, 'rank'>[] }>(db, `
    SELECT (SELECT count(*)::int FROM weekly_arena_entries e WHERE ${where}) AS "totalQualified",
      COALESCE((SELECT jsonb_agg(to_jsonb(page)) FROM (
        SELECT ${RANK_COLUMNS} FROM weekly_arena_entries e JOIN app_users u ON u.id=e.user_id
        WHERE ${where} ORDER BY ${RANK_KEYS.map(key => `e.${key}`).join(', ')}
        LIMIT $${limitIndex} OFFSET $${offsetIndex}
      ) page), '[]') AS rows`, params);
  return { totalQualified: result.totalQualified, rows: result.rows.map((row, index) => ({ ...row, rank: offset + index + 1 })) };
}

async function weeklyPosition(db: PlatformDb, scope: WeeklyScope, entryId: string) {
  const { where, params } = standingsScope(scope);
  const idIndex = params.push(entryId);
  const ahead = `${where} AND (${RANK_KEYS.map(key => `e.${key}`).join(', ')}) < (${RANK_KEYS.map(key => `mine.${key}`).join(', ')})`;
  const [result] = await platformQuery<{ rank: number; previous: Omit<WeeklyArenaRow, 'rank'> | null }>(db, `
    SELECT 1+(SELECT count(*)::int FROM weekly_arena_entries e WHERE ${ahead}) AS rank,
      (SELECT to_jsonb(prev) FROM (
        SELECT ${RANK_COLUMNS} FROM weekly_arena_entries e JOIN app_users u ON u.id=e.user_id
        WHERE ${ahead} ORDER BY ${RANK_KEYS.map(key => `e.${key} DESC`).join(', ')} LIMIT 1
      ) prev) AS previous
    FROM weekly_arena_entries mine WHERE mine.id=$${idIndex}::uuid AND EXISTS (
      SELECT 1 FROM weekly_arena_entries e WHERE e.id=mine.id AND ${where}
    )`, params);
  return {
    rank: result?.rank ?? null,
    prevCompetitor: result?.previous ? { ...result.previous, rank: result.rank - 1 } : null,
  };
}

function activeAttempt(attempt: Attempt | undefined) {
  return attempt ? {
    attemptId: String(attempt.id), attemptNumber: attempt.attempt_number, scramble: attempt.scramble,
    issuedAt: attempt.issued_at.toISOString(), inspectAt: attempt.inspect_at?.toISOString() ?? null,
    solveAt: attempt.solve_at?.toISOString() ?? null,
    phase: attempt.solve_at ? 'solving' as const : attempt.inspect_at ? 'inspecting' as const : 'scrambling' as const,
  } : null;
}

function snapshotAttempts(db: PlatformDb, entryId: string) {
  return platformQuery<WeeklyArenaAttempt>(db, `SELECT ${ATTEMPT_COLUMNS}
    FROM weekly_arena_entries e CROSS JOIN LATERAL jsonb_array_elements_text(e.top20_snapshot) WITH ORDINALITY s(id, n)
    JOIN weekly_arena_attempts a ON a.id=s.id::bigint AND a.entry_id=e.id
    LEFT JOIN weekly_arena_device_reports r ON r.attempt_id=a.id
    WHERE e.id=$1 AND a.invalidated_at IS NULL AND NOT a.review_required ORDER BY s.n`, [entryId]);
}

function findOpen(db: PlatformDb, entryId: string) {
  return platformQuery<Attempt>(db, 'SELECT * FROM weekly_arena_attempts WHERE entry_id=$1 AND recorded_at IS NULL', [entryId]);
}

function completeLocation(location: Location | undefined) {
  if (!location?.country_iso2) return false;
  const regions = ACCOUNT_LOCATION_REQUIREMENTS[location.country_iso2];
  return !regions || Object.keys(regions).length === 0 ||
    (location.region_code !== null && Object.hasOwn(regions, location.region_code));
}

async function weeklyLocation(db: PlatformDb, week: string, userId: number) {
  const [profile] = await platformQuery<Location>(db, 'SELECT country_iso2, region_code FROM app_users WHERE id=$1', [userId]);
  const [snapshot] = await platformQuery<Location>(db, `SELECT country_iso2, region_code, location_locked_at
    FROM weekly_arena_entries WHERE week_key=$1 AND user_id=$2 AND valid_attempts>0
    ORDER BY location_locked_at ASC NULLS LAST, id LIMIT 1`, [week, userId]);
  return { profile, snapshot };
}

export async function weeklyMe(db: PlatformDb, scope: WeeklyScope, userId: number, now: Date): Promise<WeeklyArenaMe> {
  const [entry] = await platformQuery<WeeklyArenaEntry & { disqualified: boolean }>(db, `
    SELECT ${SCORE_COLUMNS}, e.disqualified FROM weekly_arena_entries e
    WHERE e.week_key=$1 AND e.project=$2 AND e.user_id=$3`, [scope.week, scope.project, userId]);
  const { profile, snapshot } = await weeklyLocation(db, scope.week, userId);
  const openForPlay = currentUtcWeekKey(now) === scope.week;
  const location = snapshot ?? (openForPlay ? profile : undefined);
  const locationStatus = {
    countryIso2: location?.country_iso2 ?? null, regionCode: location?.region_code ?? null,
    locked: Boolean(snapshot?.location_locked_at),
    canSyncFromProfile: openForPlay && Boolean(snapshot && !snapshot.location_locked_at && completeLocation(profile)),
  };
  const empty = { serverNow: now.toISOString(), rank: null, prevCompetitor: null, activeAttempt: null, top20Attempts: [], recentAttempts: [], locationStatus };
  if (!entry) return { entry: null, ...empty };
  const window = utcWeekWindow(scope.week)!;
  const [position, top20Attempts, recentAttempts, open] = await Promise.all([
    entry.qualified && !entry.disqualified ? weeklyPosition(db, scope, entry.entryId) : empty,
    snapshotAttempts(db, entry.entryId),
    platformQuery<WeeklyArenaAttempt>(db, `SELECT ${ATTEMPT_COLUMNS},a.invalidated_at IS NOT NULL AS invalidated,a.dnf_reason AS "dnfReason" FROM weekly_arena_attempts a
      LEFT JOIN weekly_arena_device_reports r ON r.attempt_id=a.id
      WHERE a.entry_id=$1 AND a.recorded_at IS NOT NULL ORDER BY a.attempt_number DESC LIMIT 20`, [entry.entryId]),
    withinWeeklyArenaGrace(window.endsAt, now) ? findOpen(db, entry.entryId) : [],
  ]);
  return { serverNow: now.toISOString(), entry, rank: position.rank, prevCompetitor: position.prevCompetitor,
    activeAttempt: activeAttempt(open[0]), top20Attempts, recentAttempts, locationStatus };
}

export async function weeklyPublicEntry(db: PlatformDb, week: string, entryId: string) {
  const [entry] = await platformQuery<Omit<WeeklyArenaRow, 'rank'>>(db, `SELECT ${RANK_COLUMNS} FROM weekly_arena_entries e
    JOIN app_users u ON u.id=e.user_id WHERE e.week_key=$1 AND e.id=$2::uuid AND ${APPLICABLE}`, [week, entryId]);
  if (!entry) notFound('Ranked entry');
  return { entry, top20Attempts: await snapshotAttempts(db, entryId) };
}

export async function weeklyReplay(db: PlatformDb, week: string, attemptId: string, userId?: number) {
  const visibility = userId == null ? `${APPLICABLE} AND NOT a.review_required AND e.top20_snapshot @> jsonb_build_array($2::text)` : 'e.user_id=$3';
  const [row] = await platformQuery<{ report: DeviceReport; reported_at: Date; penalty: WeeklyArenaPenalty }>(db, `
    SELECT r.report, r.reported_at, a.penalty FROM weekly_arena_device_reports r
    JOIN weekly_arena_attempts a ON a.id=r.attempt_id JOIN weekly_arena_entries e ON e.id=a.entry_id
    WHERE e.week_key=$1 AND a.id=$2::bigint AND a.invalidated_at IS NULL AND ${visibility}`,
  userId == null ? [week, attemptId] : [week, attemptId, userId]);
  const replay = row && competitionReplay(row.report, row.reported_at, row.penalty);
  if (!replay) notFound('Attempt replay');
  return replay;
}

async function lockWeek(db: PlatformDb, week: string, create = false) {
  const window = utcWeekWindow(week)!;
  if (create) {
    const now = await dbClock(db);
    if (currentUtcWeekKey(now) !== week) conflict('Only the current week can issue a scramble');
    await platformQuery(db, `INSERT INTO weekly_arena_seasons (week_key, starts_at, ends_at) VALUES ($1,$2,$3)
      ON CONFLICT DO NOTHING`, [week, window.startsAt, window.endsAt]);
  }
  const [season] = await platformQuery<{ status: string }>(db, 'SELECT status FROM weekly_arena_seasons WHERE week_key=$1 FOR SHARE', [week]);
  if (!season) notFound('Weekly season');
  if (season.status !== 'active' || !withinWeeklyArenaGrace(window.endsAt, await dbClock(db))) conflict('The weekly season is finalized');
  return window;
}

async function lockEntry(db: PlatformDb, scope: WeeklyScope, userId: number, create = false) {
  // Location eligibility is shared across every project in the same week.
  await platformQuery(db, 'SELECT pg_advisory_xact_lock(hashtextextended($1, 0))', [`weekly-arena:${scope.week}:${userId}`]);
  if (create) {
    await platformQuery(db, `INSERT INTO weekly_arena_entries (week_key, project, user_id) VALUES ($1,$2,$3)
      ON CONFLICT DO NOTHING`, [scope.week, scope.project, userId]);
  }
  const [entry] = await platformQuery<Entry>(db, `SELECT * FROM weekly_arena_entries
    WHERE week_key=$1 AND project=$2 AND user_id=$3 FOR UPDATE`, [scope.week, scope.project, userId]);
  if (!entry) notFound('Weekly entry');
  if (entry.disqualified) conflict('The weekly entry is disqualified');
  return entry;
}

async function issueNext(db: PlatformDb, scope: WeeklyScope, entryId: string, scramble: string) {
  const window = utcWeekWindow(scope.week)!;
  const [issued] = await platformQuery<Attempt>(db, `
    WITH stamp AS (SELECT date_trunc('milliseconds', clock_timestamp()) AS now)
    INSERT INTO weekly_arena_attempts (entry_id, attempt_number, scramble, issued_at)
    SELECT $1, COALESCE((SELECT max(attempt_number) FROM weekly_arena_attempts WHERE entry_id=$1),0)+1, $2, now
    FROM stamp WHERE now >= $3 AND now < $4 RETURNING *`, [entryId, scramble, window.startsAt, window.endsAt]);
  return activeAttempt(issued);
}

type Result = { centiseconds: number | null; penalty: WeeklyArenaPenalty; dnfReason?: WeeklyArenaDnf; review?: boolean };
async function finishAttempt(db: PlatformDb, scope: WeeklyScope, entry: Entry, attempt: Attempt, result: Result, userId: number, now: Date) {
  const [saved] = await platformQuery<WeeklyArenaAttempt>(db, `
    WITH saved AS (
      UPDATE weekly_arena_attempts SET centiseconds=$2, penalty=$3, dnf_reason=$4, review_required=$5, recorded_at=$6
      WHERE id=$1 AND recorded_at IS NULL RETURNING *
    ) SELECT ${ATTEMPT_COLUMNS}, a.dnf_reason AS "dnfReason" FROM saved a
      LEFT JOIN weekly_arena_device_reports r ON r.attempt_id=a.id`,
  [attempt.id, result.centiseconds, result.penalty, result.dnfReason ?? null, Boolean(result.review), now]);
  if (!saved) conflict('The attempt has already been recorded');
  const effective = result.review ? null : saved.effectiveCs;
  const rebuild = effective != null && (!entry.qualified || effective < entry.top20_cutoff_cs!);
  if (effective != null && entry.valid_attempts === 0) {
    const { profile, snapshot } = await weeklyLocation(db, scope.week, userId);
    const location = snapshot ?? profile;
    await platformQuery(db, `UPDATE weekly_arena_entries SET country_iso2=$2, region_code=$3, location_locked_at=$4 WHERE id=$1`,
      [entry.id, location?.country_iso2 ?? null, location?.region_code ?? null,
        snapshot ? snapshot.location_locked_at : completeLocation(profile) ? now : null]);
  }
  if (!rebuild) {
    await platformQuery(db, `UPDATE weekly_arena_entries SET total_attempts=total_attempts+1,
      valid_attempts=valid_attempts+$2, flagged=flagged OR $3, updated_at=$4 WHERE id=$1`,
    [entry.id, Number(effective != null), Boolean(result.review), now]);
    return { attempt: saved, enteredTop20: false, replacedCs: null, deltaMeanCs: null };
  }
  await platformQuery(db, `UPDATE weekly_arena_entries SET total_attempts=total_attempts+1, valid_attempts=valid_attempts+1 WHERE id=$1`, [entry.id]);
  const score = (await rebuildWeeklyStanding(db, entry.id, now))!;
  return {
    attempt: saved, enteredTop20: true, replacedCs: entry.qualified ? entry.top20_cutoff_cs : null,
    deltaMeanCs: entry.top20_mean_cs === null ? null : score.top20MeanCs - entry.top20_mean_cs,
  };
}

async function rebuildWeeklyStanding(db: PlatformDb, entryId: string, now: Date) {
  const top = await platformQuery<{ id: string; effective_cs: number }>(db, `SELECT id::text, effective_cs FROM weekly_arena_attempts
    WHERE entry_id=$1 AND effective_cs IS NOT NULL AND invalidated_at IS NULL AND NOT review_required
    ORDER BY effective_cs, recorded_at, id LIMIT ${WEEKLY_ARENA_SLOTS}`, [entryId]);
  const score = weeklyArenaScore(top.map(row => row.effective_cs));
  await platformQuery(db, `UPDATE weekly_arena_entries SET
    qualified=$2, top20_sum_cs=$3, top20_mean_cs=$4, top20_cutoff_cs=$5, best_single_cs=$6, top20_snapshot=$7::jsonb,
    achieved_at=CASE
      WHEN qualified IS DISTINCT FROM $2 OR top20_mean_cs IS DISTINCT FROM $4
        OR best_single_cs IS DISTINCT FROM $6 OR top20_sum_cs IS DISTINCT FROM $3
      THEN $8 ELSE achieved_at END,
    flagged=EXISTS(SELECT 1 FROM weekly_arena_attempts a WHERE a.entry_id=$1 AND a.review_required),
    updated_at=$8 WHERE id=$1`,
  [entryId, top.length === WEEKLY_ARENA_SLOTS, score?.top20SumCs ?? null, score?.top20MeanCs ?? null,
    score?.top20CutoffCs ?? null, score?.bestSingleCs ?? null, top.map(row => row.id), now]);
  return score;
}

export async function reviewWeeklyAttempt(db: PlatformDb, attemptId: string, decision: 'approve' | 'invalidate', note: string) {
  const [target] = await platformQuery<{ entry_id: string; week_key: string; user_id: number }>(db, `SELECT a.entry_id,e.week_key,e.user_id
    FROM weekly_arena_attempts a JOIN weekly_arena_entries e ON e.id=a.entry_id WHERE a.id=$1::bigint`, [attemptId]);
  if (!target) notFound('Weekly attempt');
  await platformQuery(db, 'SELECT week_key FROM weekly_arena_seasons WHERE week_key=$1 FOR SHARE', [target.week_key]);
  await platformQuery(db, 'SELECT id FROM weekly_arena_entries WHERE id=$1 FOR UPDATE', [target.entry_id]);
  const now = await dbClock(db);
  const [reviewed] = await platformQuery<{ effective_cs: number | null }>(db, `UPDATE weekly_arena_attempts
    SET review_required=FALSE, invalidated_at=CASE WHEN $2 THEN $3::timestamptz ELSE NULL END,
      invalidated_reason=CASE WHEN $2 THEN $4 ELSE NULL END
    WHERE id=$1::bigint AND review_required AND invalidated_at IS NULL RETURNING effective_cs`, [attemptId, decision === 'invalidate', now, note]);
  if (!reviewed) conflict('This weekly attempt is no longer awaiting review');
  if (decision === 'approve' && reviewed.effective_cs != null) {
    const { profile, snapshot } = await weeklyLocation(db, target.week_key, target.user_id);
    const location = snapshot ?? profile;
    await platformQuery(db, `UPDATE weekly_arena_entries SET valid_attempts=valid_attempts+1,
      country_iso2=CASE WHEN valid_attempts=0 THEN $2 ELSE country_iso2 END,
      region_code=CASE WHEN valid_attempts=0 THEN $3 ELSE region_code END,
      location_locked_at=CASE WHEN valid_attempts=0 THEN $4 ELSE location_locked_at END WHERE id=$1`,
    [target.entry_id, location?.country_iso2 ?? null, location?.region_code ?? null, snapshot ? snapshot.location_locked_at : completeLocation(profile) ? now : null]);
  }
  await rebuildWeeklyStanding(db, target.entry_id, now);
  return target;
}

const STAMP_TOLERANCE_MS = 1500;
const SOLVE_PHASE_TOLERANCE_MS = Math.max(STAMP_TOLERANCE_MS, 5000);

function expiredReason(attempt: Attempt, now: Date, clientTimeout = false): WeeklyArenaDnf | null {
  if (!attempt.inspect_at) return null;
  // If the solving phase is delayed, the timer still starts at the observation deadline.
  const deadline = competitionDeadline(+attempt.issued_at, +attempt.inspect_at, attempt.solve_at?.getTime());
  const tolerance = clientTimeout ? -STAMP_TOLERANCE_MS : STAMP_TOLERANCE_MS;
  return +now >= deadline + tolerance ? 'solve_timeout' : null;
}

export async function weeklyNext(db: PlatformDb, scope: WeeklyScope, userId: number) {
  await lockWeek(db, scope.week, true);
  const entry = await lockEntry(db, scope, userId, true);
  const now = await dbClock(db);
  if (currentUtcWeekKey(now) !== scope.week) conflict('Only the current week can issue a scramble');
  const [open] = await findOpen(db, entry.id);
  if (open) return { activeAttempt: activeAttempt(open), serverNow: now.toISOString() };
  const [cooldown] = await platformQuery<{ retry: number }>(db, `SELECT
      GREATEST(0, CEIL(EXTRACT(epoch FROM (max(recorded_at)+interval '30 seconds'-clock_timestamp()))))::int AS retry
    FROM (SELECT dnf_reason, recorded_at FROM weekly_arena_attempts WHERE entry_id=$1 AND recorded_at IS NOT NULL
      ORDER BY attempt_number DESC LIMIT 6) recent
    HAVING count(*)=6 AND count(*) FILTER (WHERE dnf_reason='abandoned' AND recorded_at>clock_timestamp()-interval '10 minutes')=6`, [entry.id]);
  if (cooldown?.retry) throw new PlatformApiError('RATE_LIMITED', 429, 'Wait before requesting another scramble', { retryAfter: cooldown.retry });
  const next = await issueNext(db, scope, entry.id, await competitionScramble(scope.project));
  if (!next) conflict('The week ended before a new scramble was issued');
  return { activeAttempt: next, serverNow: (await dbClock(db)).toISOString() };
}

async function lockAttempt(db: PlatformDb, scope: WeeklyScope, userId: number, attemptId: string) {
  const window = await lockWeek(db, scope.week);
  const entry = await lockEntry(db, scope, userId);
  const [attempt] = await platformQuery<Attempt>(db, 'SELECT * FROM weekly_arena_attempts WHERE entry_id=$1 AND id=$2 FOR UPDATE', [entry.id, attemptId]);
  if (!attempt) notFound('Issued attempt');
  if (attempt.recorded_at) conflict('The attempt has already been recorded');
  const now = await dbClock(db);
  if (!withinWeeklyArenaGrace(window.endsAt, now)) conflict('The weekly season is finalized');
  return { entry, attempt, now, current: currentUtcWeekKey(now) === scope.week };
}

function matchIssued(attempt: Attempt, scramble: string, issuedAt: string) {
  if (attempt.scramble !== scramble || +attempt.issued_at !== Date.parse(issuedAt)) conflict('The report does not match the issued scramble');
}

function driverFor(project: string) {
  const entry = WEEKLY_ARENA_SMART_PROJECTS.find(config => config.project === project && config.enabled);
  if (entry?.driver !== 'smart-333') badRequest('Unsupported smart-cube project');
  return {
    targetFacelets: smartCubeTargetFacelets,
    verify: verifyCompletedCompetitionDeviceReport,
  };
}

async function completeDnf(db: PlatformDb, scope: WeeklyScope, userId: number, state: Awaited<ReturnType<typeof lockAttempt>>, reason: WeeklyArenaDnf) {
  const result = await finishAttempt(db, scope, state.entry, state.attempt, { centiseconds: null, penalty: 'DNF', dnfReason: reason }, userId, state.now);
  const me = await weeklyMe(db, scope, userId, state.now);
  return { ...result, status: 'DNF' as const, dnfReason: reason, rank: me.rank, rankDelta: null, me };
}

export async function weeklyStart(db: PlatformDb, scope: WeeklyScope, userId: number, attemptId: string, proof: {
  scramble: string; serverIssuedAt: string; startFacelets: string;
}) {
  const state = await lockAttempt(db, scope, userId, attemptId);
  const { attempt, now } = state;
  matchIssued(attempt, proof.scramble, proof.serverIssuedAt);
  if (proof.startFacelets !== driverFor(scope.project).targetFacelets(attempt.scramble)) badRequest('The cube must match the issued scramble');
  if (attempt.inspect_at) conflict('This attempt already has an active device run');
  const [run] = await platformQuery(db, `INSERT INTO weekly_arena_device_reports (attempt_id,started_at) VALUES ($1,$2)
    RETURNING run_id AS "runId", started_at AS "startedAt"`, [attempt.id, now]);
  await platformQuery(db, 'UPDATE weekly_arena_attempts SET inspect_at=$2 WHERE id=$1', [attempt.id, now]);
  return { status: 'started', ...run };
}

export async function weeklyPhase(db: PlatformDb, scope: WeeklyScope, userId: number, attemptId: string, phase: string, inspectionMs?: number, reason?: WeeklyArenaDnf) {
  const state = await lockAttempt(db, scope, userId, attemptId);
  const { attempt, now } = state;
  const expiry = expiredReason(attempt, now);
  if (expiry) return completeDnf(db, scope, userId, state, expiry);
  if (phase === 'abandoned' || phase === 'disconnected') {
    return completeDnf(db, scope, userId, state, phase);
  }
  if (phase === 'timeout') {
    if (!reason) badRequest('A timeout reason is required');
    if (expiredReason(attempt, now, true) !== reason) conflict('The attempt has not timed out');
    return completeDnf(db, scope, userId, state, reason);
  }
  if (!attempt.inspect_at) conflict('A verified aligned cube is required');
  if (phase === 'solving' && !attempt.solve_at) {
    const estimate = competitionSolveStart(+attempt.inspect_at, inspectionMs == null ? +now : +attempt.inspect_at + inspectionMs);
    const solveAt = new Date(Math.max(+attempt.issued_at, Math.min(+now, estimate)));
    await platformQuery(db, 'UPDATE weekly_arena_attempts SET solve_at=$2 WHERE id=$1', [attempt.id, solveAt]);
    attempt.solve_at = solveAt;
  }
  return { activeAttempt: activeAttempt(attempt) };
}

export async function weeklySubmit(db: PlatformDb, scope: WeeklyScope, userId: number, attemptId: string, report: DeviceReport, next: boolean) {
  const state = await lockAttempt(db, scope, userId, attemptId);
  const { attempt, entry, now, current } = state;
  matchIssued(attempt, report.scramble, report.serverIssuedAt);
  const [run] = await platformQuery<{ run_id: string }>(db, 'SELECT run_id FROM weekly_arena_device_reports WHERE attempt_id=$1', [attempt.id]);
  if (run?.run_id !== report.runId || !attempt.inspect_at) conflict('The report does not match the device run');
  if (report.disconnected) return completeDnf(db, scope, userId, state, 'disconnected');
  driverFor(scope.project).verify(report);
  const inspection = report.inspectionMs;
  if (inspection == null || inspection < 0 || inspection > COMPETITION_OBSERVATION_WINDOW_MS) {
    badRequest('A valid inspection duration is required');
  }
  if (inspection + report.durationMs > +now - +attempt.issued_at + STAMP_TOLERANCE_MS ||
    (attempt.solve_at && report.durationMs > +now - +attempt.solve_at + SOLVE_PHASE_TOLERANCE_MS)) {
    badRequest('Device timing does not match server timing');
  }
  const expiry = expiredReason(attempt, now);
  if (expiry) return completeDnf(db, scope, userId, state, expiry);
  // If the phase request never arrived, the report duration bounds how recently the solve could have started.
  const solveAt = attempt.solve_at ?? new Date(Math.max(+attempt.issued_at, Math.min(+now - report.durationMs, +attempt.inspect_at + inspection)));
  const before = entry.qualified ? (await weeklyPosition(db, scope, entry.id)).rank : null;
  await platformQuery(db, 'UPDATE weekly_arena_device_reports SET report=$2::jsonb, reported_at=$3 WHERE attempt_id=$1', [attempt.id, report, now]);
  await platformQuery(db, 'UPDATE weekly_arena_attempts SET solve_at=$2 WHERE id=$1', [attempt.id, solveAt]);
  const suspicious = report.durationMs < 250 || report.moves.length * 1000 > report.durationMs * 25;
  const result = await finishAttempt(db, scope, entry, attempt, { ...competitionDeviceResult(report), review: suspicious }, userId, now);
  if (current && next) {
    const scramble = await competitionScramble(scope.project).catch(error => {
      console.error('[weekly-arena] next scramble unavailable', error);
      return null;
    });
    if (scramble) await issueNext(db, scope, entry.id, scramble);
  }
  const me = await weeklyMe(db, scope, userId, await dbClock(db));
  return { ...result, me, rank: me.rank, rankDelta: before == null || me.rank == null ? null : before - me.rank };
}

export async function weeklySyncLocation(db: PlatformDb, scope: WeeklyScope, userId: number) {
  await lockWeek(db, scope.week);
  await lockEntry(db, scope, userId);
  const now = await dbClock(db);
  if (currentUtcWeekKey(now) !== scope.week) conflict('Only the current season can sync location');
  const { profile, snapshot } = await weeklyLocation(db, scope.week, userId);
  if (!snapshot || snapshot.location_locked_at || !completeLocation(profile)) conflict('The weekly location cannot be synced');
  await platformQuery(db, `UPDATE weekly_arena_entries SET country_iso2=$3, region_code=$4, location_locked_at=$5
    WHERE week_key=$1 AND user_id=$2 AND valid_attempts>0 AND location_locked_at IS NULL`,
  [scope.week, userId, profile.country_iso2, profile.region_code, now]);
  return weeklyMe(db, scope, userId, now);
}

export async function finalizeWeeklyArena(db: PlatformDb) {
  // A season write lock waits for any in-flight submission before freezing the standings.
  const closed = await platformQuery<{ week_key: string }>(db, `
    UPDATE weekly_arena_seasons SET status='finalized', finalized_at=clock_timestamp()
    WHERE status='active' AND ends_at+make_interval(secs => $1::int)<=clock_timestamp() RETURNING week_key`,
  [WEEKLY_ARENA_GRACE_MS / 1000]);
  if (!closed.length) return;
  await platformQuery(db, `WITH dnf AS (
      UPDATE weekly_arena_attempts a SET penalty='DNF', recorded_at=clock_timestamp(),
        dnf_reason=CASE WHEN a.inspect_at IS NULL THEN 'scramble_timeout' ELSE 'solve_timeout' END
      FROM weekly_arena_entries e WHERE e.week_key=ANY($1::varchar[]) AND a.entry_id=e.id AND a.recorded_at IS NULL
      RETURNING a.entry_id
    ) UPDATE weekly_arena_entries e SET total_attempts=e.total_attempts+1, updated_at=clock_timestamp()
      FROM dnf WHERE e.id=dnf.entry_id`, [closed.map(season => season.week_key)]);
}

export function pruneWeeklyArenaReports(db: PlatformDb) {
  return platformQuery(db, `WITH batch AS (
    SELECT r.attempt_id FROM weekly_arena_device_reports r JOIN weekly_arena_attempts a ON a.id=r.attempt_id
    JOIN weekly_arena_entries e ON e.id=a.entry_id JOIN weekly_arena_seasons s ON s.week_key=e.week_key
    WHERE s.status='finalized' AND s.finalized_at < clock_timestamp()-interval '21 days'
      AND r.report IS NOT NULL AND NOT a.review_required AND NOT (e.top20_snapshot @> jsonb_build_array(a.id::text))
    LIMIT 2000 FOR UPDATE OF r SKIP LOCKED
  ) UPDATE weekly_arena_device_reports r SET report=NULL FROM batch WHERE r.attempt_id=batch.attempt_id`);
}

export function startWeeklyArenaMaintenance() {
  let running = false;
  let nextPruneAt = 0;
  const sweep = async () => {
    if (running) return;
    running = true;
    try {
      await platformTransaction(finalizeWeeklyArena);
      if (Date.now() >= nextPruneAt) {
        await pruneWeeklyArenaReports(platformDb());
        nextPruneAt = Date.now() + 60 * 60_000;
      }
    } catch (error) {
      console.error('[weekly-arena] maintenance failed', error);
    } finally {
      running = false;
    }
  };
  void sweep();
  setInterval(() => { void sweep(); }, 30_000).unref();
}
