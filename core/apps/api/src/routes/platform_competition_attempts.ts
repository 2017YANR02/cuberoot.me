import { competitionCheckInWindow } from '../platform/competition_checkin.js';
import { COMPETITION_OBSERVATION_WINDOW_MS } from '@cuberoot/shared/timer';
import { requirePlatformActor, type PlatformActor } from '../platform/auth.js';
import { platformDb, platformQuery, platformTransaction, sendMutation, withIdempotency, type PlatformDb } from '../platform/db.js';
import { badRequest, conflict, forbidden, notFound } from '../platform/errors.js';
import { platformRouter, privateNoStore } from '../platform/http.js';
import { enumField, integerField, readJsonObject, stringField } from '../platform/validation.js';
import type { WCA_TIMED_EVENT_ORDER } from '@cuberoot/shared/wca-events';
import { competitionAssignedJudge, competitionEntrant, competitionManagerAccess, competitionTestAudience, finishCompetitionSelfAttempt, requireCompetitionManager, requireCompetitionRegistration, validateCompetitionAttempts, validateCompetitionAttempt } from '../platform/competitions.js';
import { competitionId, competitionScramble } from '../platform/competition_workflow.js';
import { advanceCompetitionArena, arenaDnfReason, arenaEntry, arenaSolveAt, competitionArenaSnapshot, ensureCompetitionArena, ORDINARY_ARENA_OBSERVATION_WINDOW_MS, recordArenaDnf, competitionArenaLobby, lockCompetitionArenaSession, readyCompetitionArena, requireLegacyScrambleWindow } from '../platform/competition_arena.js';
import { competitionLiveCredentials, competitionWatchCredentials, competitionWatchPlayer } from '../platform/competition_live.js';
import { competitionSupervisionReady } from './video_rooms.js';

export const platformCompetitionAttemptRoutes = platformRouter();

function registrationId(value: string): string {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)) badRequest('Invalid registration id');
  return value;
}

type Registration = {
  id: string; user_id: number; supervisor_user_id: number; status: string; event_status: string;
  checked_in_at: string | null; judge_entrant: boolean; supervisor_independent: boolean; can_manage: boolean; in_check_in_window: boolean; has_started: boolean; session_id: string; device: string; competition_video_generation: string;
  competition_project: (typeof WCA_TIMED_EVENT_ORDER)[number]; competition_format: string | null; result_recorded_at: string | null; pool_entry: boolean;
};
async function registration(db: PlatformDb, id: string, actor: PlatformActor, lock = false): Promise<Registration> {
  if (lock) {
    const [seat] = await platformQuery<{ session_id: string }>(db,
      'SELECT competition_session_id::text AS session_id FROM platform_event_registrations WHERE id=$1::uuid', [id]);
    if (seat?.session_id) await lockCompetitionArenaSession(db, seat.session_id);
  }
  const [row] = await platformQuery<Registration>(db, `SELECT r.id::text,r.user_id,r.status,r.checked_in_at,t.competition_device AS device,
    r.competition_video_generation::text,r.competition_project,r.result_recorded_at,
    ${competitionAssignedJudge('c','s.supervisor_user_id')} AS supervisor_user_id,s.pool_entry,e.status AS event_status,c.competition_format,
    NOT ${competitionEntrant('e.id',competitionAssignedJudge('c','s.supervisor_user_id'))} AS supervisor_independent,
    ${competitionEntrant('e.id','$2')} AS judge_entrant,((c.is_test OR $3) AND ${competitionManagerAccess('$2','$3')}) AS can_manage,
    s.id::text AS session_id,${competitionCheckInWindow('s')} AS in_check_in_window,
    (s.starts_at<=clock_timestamp() AND clock_timestamp()<s.ends_at) AS has_started
    FROM platform_event_registrations r JOIN platform_competition_sessions s ON s.id=r.competition_session_id
    JOIN platform_event_ticket_types t ON t.id=r.ticket_type_id
    JOIN platform_events e ON e.id=r.event_id JOIN platform_competitions c ON c.event_id=e.id WHERE r.id=$1::uuid ${lock ? 'FOR UPDATE OF r' : ''}`, [id, actor.userId, actor.isAdmin === true]);
  if (!row) notFound('Registration');
  if (actor.userId !== Number(row.user_id) && !(actor.userId === Number(row.supervisor_user_id) && !row.judge_entrant)
    && (lock || !row.can_manage)) forbidden('Only the entrant and authorized competition officials can access attempts');
  return row;
}
function requireIndependentSupervisor(row: Registration, userId: number | null) {
  if (Number(row.supervisor_user_id) !== userId || Number(row.user_id) === userId || row.judge_entrant) {
    forbidden('Only the assigned non-participating supervisor can release or record attempts');
  }
}
type SupervisionAdmission = Pick<Registration, 'competition_video_generation' | 'checked_in_at' | 'user_id' | 'supervisor_user_id' | 'supervisor_independent' | 'status'>;
function admissionKey(row: SupervisionAdmission) {
  return JSON.stringify([row.competition_video_generation, row.checked_in_at, row.user_id, row.supervisor_user_id, row.status]);
}

function supervised(row: Registration, userId: number | null) {
  requireIndependentSupervisor(row, userId);
  if (row.competition_format === 'advancement' || row.status !== 'confirmed' || row.event_status !== 'published' || !row.in_check_in_window || !row.checked_in_at || row.result_recorded_at) {
    conflict('Check-in, an active session and an unfinished paid registration are required');
  }
}

async function checkSupervision(row: SupervisionAdmission & { id: string }) {
  return row.supervisor_independent && await competitionSupervisionReady(row.id, row.competition_video_generation, Number(row.user_id), Number(row.supervisor_user_id))
    ? admissionKey(row) : null;
}

function requireSupervision(row: SupervisionAdmission, credential: string | null) {
  if (!row.supervisor_independent || credential !== admissionKey(row)) conflict('The entrant must turn on their camera and the assigned supervisor must be connected');
}

async function supervisionForJudge(id: string, actor: PlatformActor) {
  const row = await registration(platformDb(), id, actor);
  // Preserve idempotent replays after the session closes or the camera disconnects.
  if (Number(row.supervisor_user_id) !== actor.userId) return null;
  return row.checked_in_at && row.in_check_in_window && row.event_status === 'published'
    && row.competition_format !== 'advancement' && !row.judge_entrant && !row.result_recorded_at
    ? checkSupervision(row) : null;
}

const ATTEMPTS = `SELECT a.attempt_number AS "attemptNumber",a.scramble,a.issued_at AS "issuedAt",a.centiseconds,a.penalty,a.recorded_at AS "recordedAt",a.review_required AS "reviewRequired",
  (SELECT jsonb_build_object('runId',d.run_id,'status',CASE WHEN d.report IS NULL THEN 'started' ELSE 'device_reported' END,
    'startedAt',d.started_at,'reportedAt',d.reported_at,'durationMs',d.report->'durationMs','disconnected',d.report->'disconnected',
    'deviceBrand',d.report->'deviceBrand','moveCount',jsonb_array_length(d.report->'moves'))
   FROM platform_competition_device_reports d WHERE d.registration_id=a.registration_id AND d.attempt_number=a.attempt_number) AS telemetry,
  a.arena_round_id IS NOT NULL AS synchronized
  FROM platform_competition_attempts a WHERE a.registration_id=$1::uuid AND a.issued_at<=clock_timestamp() ORDER BY a.attempt_number`;

platformCompetitionAttemptRoutes.get('/platform/competitions/:eventId/solo-watch', async c => {
  privateNoStore(c);
  const eventId = competitionId(c.req.param('eventId'));
  const requested = c.req.query('entry');
  const entry = requested === undefined ? null : registrationId(requested);
  const actor = c.req.header('Authorization') ? await requirePlatformActor(c) : null;
  const [snapshot] = await platformQuery<{ serverNow: Date; seats: Array<{
    id: string; attemptNumber: number | null; liveRoom: string | null; liveUser: string | null;
  }> }>(platformDb(), `WITH clock AS (SELECT clock_timestamp() AS now)
    SELECT clock.now AS "serverNow",COALESCE((SELECT jsonb_agg(seat ORDER BY seat.status,seat.project,seat.device,seat.name,seat.id) FROM (
      SELECT r.id::text,o.buyer_display_name_snapshot AS name,u.wca_id AS "wcaId",u.country_iso2 AS "countryCode",
        r.competition_project AS project,t.competition_device AS device,
        CASE WHEN r.result_recorded_at IS NOT NULL THEN 'finished'
          WHEN e.status='completed' OR s.ends_at<=clock.now THEN 'closed'
          WHEN current_attempt.issued_at<=clock.now AND current_attempt.recorded_at IS NULL THEN 'active'
          ELSE 'waiting' END AS status,
        current_attempt.attempt_number AS "attemptNumber",current_attempt.issued_at AS "startsAt",
        current_attempt.inspect_at AS "inspectAt",current_attempt.solve_at AS "solveAt",
        CASE WHEN $3::uuid IS NOT NULL AND e.status='published' AND current_attempt.issued_at<=clock.now
          AND r.result_recorded_at IS NULL THEN current_attempt.arena_round_id END AS "liveRoom",
        CASE WHEN $3::uuid IS NOT NULL THEN r.user_id::text END AS "liveUser",
        COALESCE(current_attempt.arena_round_id IS NOT NULL,false) AS synchronized,
        CASE WHEN $3::uuid IS NOT NULL THEN COALESCE((SELECT jsonb_agg(jsonb_build_object(
          'attemptNumber',a.attempt_number,'centiseconds',a.centiseconds,'penalty',a.penalty) ORDER BY a.attempt_number)
          FROM platform_competition_attempts a WHERE a.registration_id=r.id AND a.recorded_at IS NOT NULL),'[]'::jsonb) END AS results
      FROM platform_event_registrations r JOIN platform_competition_sessions s ON s.id=r.competition_session_id
      JOIN platform_event_ticket_types t ON t.id=r.ticket_type_id
      JOIN platform_order_items i ON i.id=r.order_item_id JOIN platform_orders o ON o.id=i.order_id
      LEFT JOIN app_users u ON u.id=r.user_id
      LEFT JOIN LATERAL (SELECT a.attempt_number,a.issued_at,a.recorded_at,a.arena_round_id,
        COALESCE(a.inspect_at,d.started_at) AS inspect_at,a.solve_at FROM platform_competition_attempts a
        LEFT JOIN platform_competition_device_reports d ON d.registration_id=a.registration_id AND d.attempt_number=a.attempt_number
        WHERE a.registration_id=r.id ORDER BY a.attempt_number DESC LIMIT 1) current_attempt ON true
      WHERE r.event_id=e.id AND r.status IN ('confirmed','attended') AND r.checked_in_at IS NOT NULL
        AND t.competition_device='smart' AND r.competition_disqualified_at IS NULL
        AND s.session_kind<>'offline' AND ($3::uuid IS NULL OR r.id=$3::uuid)
        AND NOT EXISTS (SELECT 1 FROM platform_competition_disputes dispute WHERE dispute.registration_id=r.id AND dispute.resolved_at IS NULL)
    ) seat),'[]'::jsonb) AS seats
    FROM platform_competitions c JOIN platform_events e ON e.id=c.event_id
    JOIN organizations org ON org.id=c.organization_id AND org.status='active' CROSS JOIN clock
    WHERE e.id=$1::uuid AND e.status IN ('published','completed') AND c.competition_format IS DISTINCT FROM 'advancement'
      AND (NOT c.is_test OR ${competitionTestAudience('$2')})`, [eventId, actor?.userId ?? null, entry]);
  if (!snapshot || (entry && !snapshot.seats.length)) notFound(entry ? 'Competition seat' : 'Competition');
  return c.json({ serverNow: snapshot.serverNow, seats: snapshot.seats.map(({ liveRoom, liveUser, ...seat }) => {
    const playerId = liveRoom && competitionWatchPlayer(liveRoom, liveUser);
    return { ...seat, live: liveRoom && playerId && seat.attemptNumber
      ? { roomId: liveRoom, round: seat.attemptNumber, credentials: competitionWatchCredentials(liveRoom, seat.attemptNumber, seat.id), playerId }
      : null };
  }) });
});

platformCompetitionAttemptRoutes.get('/platform/competitions/registrations/:id/arena', async c => {
  privateNoStore(c);
  const actor = await requirePlatformActor(c);
  const id = registrationId(c.req.param('id'));
  return c.json(await platformTransaction(async db => {
    const entry = await arenaEntry(db, id, actor.userId, true);
    const lobby = entry.in_check_in_window ? await competitionArenaLobby(db, entry) : undefined;
    const lobbyState = lobby ? {
      sessionStartsAt: lobby.sessionStartsAt, totalEntrants: lobby.totalEntrants,
      checkedInCount: lobby.checkedInCount, readyCount: lobby.readyCount, lobbyPlayers: lobby.lobbyPlayers,
      ownReady: lobby.lobbyPlayers.some(player => player.id === id && player.ready),
    } : {};
    const round = entry.checked || entry.has_started ? await ensureCompetitionArena(db, entry) : undefined;
    if (round) await advanceCompetitionArena(db, round);
    const snapshot = await competitionArenaSnapshot(db, entry);
    const cameraCheckInRequired = entry.kind === 'self_service' && entry.device === 'ordinary';
    const pendingSeat = !cameraCheckInRequired && entry.has_started && round && snapshot?.seated && !snapshot.completed;
    if (!entry.checked && !pendingSeat) return {
      ...lobbyState, waitingForStart: !!lobby && !lobby.hasStarted && snapshot?.roundNumber == null,
      serverNow: snapshot?.serverNow ?? new Date(), roundNumber: snapshot?.roundNumber ?? null,
      completed: snapshot?.completed ?? false, players: snapshot?.players ?? [],
      checkedIn: false, seated: false, roomId: null, startsAt: null,
      scramble: null, credentials: null, inspectAt: null, solveAt: null,
    };
    const roomId = typeof snapshot?.roomId === 'string' && snapshot.seated && entry.checked ? snapshot.roomId : null;
    return {
      ...lobbyState, ...snapshot, waitingForStart: !!lobby && !lobby.hasStarted && !round && !snapshot?.legacy,
      checkedIn: entry.checked, credentials: roomId ? competitionLiveCredentials(roomId, actor.userId) : null,
      ...(!entry.checked ? { inspectAt: null, solveAt: null } : {}),
    };
  }));
});

platformCompetitionAttemptRoutes.post('/platform/competitions/registrations/:id/arena', async c => {
  const actor = await requirePlatformActor(c);
  const id = registrationId(c.req.param('id'));
  const body = await readJsonObject(c);
  const previous = await arenaEntry(platformDb(), id, actor.userId);
  const supervision = previous.kind === 'supervised' && previous.in_check_in_window
    ? await checkSupervision(await registration(platformDb(), id, actor)) : null;
  return sendMutation(c, await withIdempotency(c, actor, `competition.arena.ready:${id}`, body, async db => {
    await lockCompetitionArenaSession(db, previous.session_id);
    const entry = await arenaEntry(db, id, actor.userId);
    if (!entry.in_check_in_window || entry.session_id !== previous.session_id) conflict('The session is closed or has changed');
    if (entry.kind === 'supervised') {
      const row = await registration(db, id, actor, true);
      if (!row.checked_in_at || row.result_recorded_at || !row.in_check_in_window || row.session_id !== entry.session_id) {
        conflict('Check-in and an active unfinished registration are required');
      }
      requireSupervision(row, supervision);
      if (row.pool_entry) conflict('The assigned referee starts the pooled seat');
    }
    const roomId = await readyCompetitionArena(db, entry);
    return { status: 200, body: { roomId, waitingForStart: roomId === null } };
  }));
});

platformCompetitionAttemptRoutes.post('/platform/competitions/registrations/:id/arena/phase', async c => {
  const actor = await requirePlatformActor(c);
  const id = registrationId(c.req.param('id'));
  const body = await readJsonObject(c);
  const number = integerField(body, 'attemptNumber', { required: true, min: 1, max: 5 })!;
  const phase = enumField(body, 'phase', ['inspecting', 'solving', 'timeout', 'disconnected', 'abandoned'], { required: true })!;
  const inspectionMs = integerField(body, 'inspectionMs', { min: 0, max: COMPETITION_OBSERVATION_WINDOW_MS });
  return sendMutation(c, await withIdempotency(c, actor, `competition.arena.phase:${id}:${number}`, body, async db => {
    const entry = await arenaEntry(db, id, actor.userId, phase === 'disconnected');
    if (!entry.checked && entry.device !== 'smart') conflict('Check in before playing');
    const registration = await requireCompetitionRegistration(db, id);
    const [attempt] = await platformQuery<{
      issued_at: Date; inspect_at: Date | null; solve_at: Date | null; recorded_at: Date | null; now: Date; dnf_reason: string | null; late_device_connection: boolean;
    }>(db, `SELECT a.*,clock_timestamp() AS now FROM platform_competition_attempts a
      WHERE a.registration_id=$1::uuid AND a.attempt_number=$2`, [id, number]);
    if (!attempt || attempt.issued_at > attempt.now) conflict('The round has not started');
    if (attempt.recorded_at) return { status: 200, body: { dnfReason: attempt.dnf_reason } };
    if (registration.status !== 'confirmed' || !registration.has_started) conflict('The session is closed');
    const smart = entry.device === 'smart';
    if (phase === 'abandoned' && (!attempt.solve_at || attempt.solve_at > attempt.now)) {
      conflict('Start the timer before abandoning an attempt');
    }
    const reason = arenaDnfReason(attempt.issued_at, attempt.inspect_at, attempt.solve_at, attempt.now, smart, attempt.late_device_connection)
      ?? (phase === 'abandoned' ? 'abandoned' : phase === 'disconnected' && smart ? 'disconnected' : null);
    if (reason) {
      await recordArenaDnf(db, id, number, reason);
      return { status: 200, body: { dnfReason: reason } };
    }
    if (phase === 'inspecting' && !attempt.inspect_at && entry.device === 'ordinary') {
      await platformQuery(db, 'UPDATE platform_competition_attempts SET inspect_at=$3 WHERE registration_id=$1::uuid AND attempt_number=$2', [id, number, attempt.now]);
    }
    if (phase === 'solving' && !attempt.solve_at && (attempt.inspect_at || !smart)) {
      if (!smart && inspectionMs !== undefined && inspectionMs > ORDINARY_ARENA_OBSERVATION_WINDOW_MS) badRequest('Invalid inspection duration');
      const inspect = attempt.inspect_at ?? attempt.now;
      const solve = attempt.inspect_at ? arenaSolveAt(inspect, attempt.now, inspectionMs, smart) : attempt.now;
      if (+solve > +attempt.now + 1000) badRequest('The inspection duration exceeds the server clock');
      await platformQuery(db, `UPDATE platform_competition_attempts SET inspect_at=COALESCE(inspect_at,$4),solve_at=$3
        WHERE registration_id=$1::uuid AND attempt_number=$2 AND solve_at IS NULL`, [id, number, solve, inspect]);
    }
    return { status: 200, body: {} };
  }));
});

platformCompetitionAttemptRoutes.get('/platform/competitions/registrations/:id/attempts', async (c) => {
  privateNoStore(c);
  const actor = await requirePlatformActor(c);
  const id = registrationId(c.req.param('id'));
  const row = await registration(platformDb(),id,actor);
  if (!['confirmed','attended'].includes(row.status) || (row.device === 'smart' && !row.checked_in_at)) forbidden('An active checked-in registration is required');
  return c.json({ attempts: await platformQuery(platformDb(),ATTEMPTS,[id]) });
});

async function issueLegacyAttempt(db: PlatformDb, id: string, number: number, scramble: string) {
  const [issued] = await platformQuery(db, `INSERT INTO platform_competition_attempts(registration_id,attempt_number,scramble)
    SELECT r.id,$2,$3 FROM platform_event_registrations r JOIN platform_competition_sessions s ON s.id=r.competition_session_id
    WHERE r.id=$1::uuid AND r.status='confirmed' AND r.competition_attempts IS NULL AND clock_timestamp()<s.ends_at
    RETURNING registration_id`, [id, number, scramble]);
  if (!issued) conflict('The session is closed');
  return platformQuery(db, ATTEMPTS, [id]);
}

platformCompetitionAttemptRoutes.post('/platform/competitions/registrations/:id/attempts/next', async (c) => {
  const actor = await requirePlatformActor(c);
  const id = registrationId(c.req.param('id'));
  const body = await readJsonObject(c);
  const supervision = await supervisionForJudge(id, actor);
  return sendMutation(c,await withIdempotency(c,actor,`competition.attempt.next:${id}`,body,async(db) => {
    // One supervisor can actively supervise only one solve, even across competitions.
    await platformQuery(db,`SELECT pg_advisory_xact_lock(hashtextextended('competition-supervisor:' || $1::text,0))`,[actor.userId]);
    const row = await registration(db,id,actor,true);
    supervised(row,actor.userId);
    requireSupervision(row, supervision);
    const attempts = await platformQuery(db,ATTEMPTS,[id]);
    const pending = attempts.find(attempt => !attempt.recordedAt);
    if (pending) return { status:200,body:{attempt:pending} };
    if (row.pool_entry && attempts.length === 0) {
      requireLegacyScrambleWindow(row.has_started);
      const entry = await arenaEntry(db,id,Number(row.user_id));
      const roomId = await readyCompetitionArena(db,entry);
      return {status:201,body:{roomId},resourceType:'competition_attempt',resourceId:id};
    }
    const [arena] = await platformQuery(db, `SELECT 1 FROM platform_competition_arena_rounds ar
      JOIN platform_event_registrations r ON r.competition_session_id=ar.session_id AND r.competition_project=ar.project
      JOIN platform_event_ticket_types t ON t.id=r.ticket_type_id AND t.competition_device=ar.device
      WHERE r.id=$1::uuid AND EXISTS (SELECT 1 FROM platform_competition_attempts a WHERE a.registration_id=r.id AND a.arena_round_id=ar.id)`, [id]);
    if (arena || !attempts.length) conflict('The arena releases the next scramble automatically');
    if (attempts.length >= 5) conflict('All five attempts have already been recorded');
    const busy = await platformQuery(db,`SELECT a.registration_id FROM platform_competition_attempts a
      JOIN platform_event_registrations r ON r.id=a.registration_id JOIN platform_competition_sessions s ON s.id=r.competition_session_id
      WHERE s.supervisor_user_id=$1 AND a.recorded_at IS NULL AND a.registration_id<>$2::uuid
        AND r.status IN ('confirmed','attended') AND NOW()<s.ends_at LIMIT 1`,[actor.userId,id]);
    if (busy.length) conflict('Finish the currently supervised attempt before starting another entrant');
    requireLegacyScrambleWindow(row.has_started);
    const scramble = await competitionScramble(row.competition_project);
    const fresh = await issueLegacyAttempt(db, id, attempts.length + 1, scramble);
    return { status:201,body:{attempt:fresh[fresh.length-1]},resourceType:'competition_attempt',resourceId:id };
  }, async db => requireIndependentSupervisor(await registration(db, id, actor, true), actor.userId)));
});

platformCompetitionAttemptRoutes.post('/platform/competitions/registrations/:id/attempts/:number/result', async (c) => {
  const actor = await requirePlatformActor(c);
  const id = registrationId(c.req.param('id'));
  const number = c.req.param('number');
  if (!/^[1-5]$/.test(number)) badRequest('Attempt number must be between one and five');
  const body = await readJsonObject(c);
  const result = validateCompetitionAttempt(body);
  const supervision = await supervisionForJudge(id, actor);
  return sendMutation(c,await withIdempotency(c,actor,`competition.attempt.result:${id}:${number}`,body,async(db) => {
    const row = await registration(db,id,actor,true);
    supervised(row,actor.userId);
    requireSupervision(row, supervision);
    if (row.device === 'smart') conflict('Smart cube results require a verified device report');
    const [arena] = await platformQuery<{ issued_at: Date; inspect_at: Date | null; solve_at: Date | null; now: Date }>(db, `SELECT a.*,clock_timestamp() AS now
      FROM platform_competition_attempts a
      WHERE a.registration_id=$1::uuid AND a.attempt_number=$2 AND a.arena_round_id IS NOT NULL AND a.recorded_at IS NULL`, [id, Number(number)]);
    if (arena) {
      if (arena.issued_at > arena.now) conflict('This arena seat requires its active timing flow');
      const reason = arenaDnfReason(arena.issued_at, arena.inspect_at, arena.solve_at, arena.now, false);
      if (reason) await recordArenaDnf(db, id, Number(number), reason);
      else await finishCompetitionSelfAttempt(db, id, Number(number), actor.userId, result, false);
      return { status: 200, body: { attempts: await platformQuery(db, ATTEMPTS, [id]) } };
    }
    const changed = await platformQuery(db,`UPDATE platform_competition_attempts SET centiseconds=$3,penalty=$4,recorded_at=NOW(),recorded_by=$5
      WHERE registration_id=$1::uuid AND attempt_number=$2 AND recorded_at IS NULL AND issued_at<=clock_timestamp()
        AND EXISTS (SELECT 1 FROM platform_competition_sessions s WHERE s.id=$6::uuid AND clock_timestamp()<s.ends_at)
      RETURNING attempt_number`,[id,Number(number),result.centiseconds,result.penalty,actor.userId,row.session_id]);
    if (!changed.length) conflict('The attempt has not been issued or was already recorded');
    return { status:200,body:{attempts:await platformQuery(db,ATTEMPTS,[id])},resourceType:'competition_attempt',resourceId:id };
  }, async db => requireIndependentSupervisor(await registration(db, id, actor, true), actor.userId)));
});

async function selfServiceRegistration(db: PlatformDb, id: string, userId: number | null) {
  const row = await requireCompetitionRegistration(db, id);
  if (Number(row.user_id) !== userId) forbidden('Only the participant can manage their attempts');
  if (row.session_kind !== 'self_service' || row.competition_format === 'advancement' || !row.checked_in_at || !row.in_check_in_window) {
    conflict('An active checked-in self-service registration is required');
  }
  return row;
}

platformCompetitionAttemptRoutes.post('/platform/competitions/registrations/:id/self-attempts/next', async c => {
  const actor = await requirePlatformActor(c);
  const id = registrationId(c.req.param('id'));
  const body = await readJsonObject(c);
  return sendMutation(c, await withIdempotency(c, actor, `competition.self.next:${id}`, body, async db => {
    const seat = await requireCompetitionRegistration(db, id, false);
    if (Number(seat.user_id) !== actor.userId) forbidden('Only the participant can manage their attempts');
    await lockCompetitionArenaSession(db, seat.session_id);
    const row = await selfServiceRegistration(db, id, actor.userId);
    if (row.status !== 'confirmed') conflict('This registration is no longer open for attempts');
    const attempts = await platformQuery(db, ATTEMPTS, [id]);
    const pending = attempts.find(attempt => !attempt.recordedAt);
    if (pending) return { status: 200, body: { attempt: pending } };
    const [arena] = await platformQuery(db, `SELECT 1 FROM platform_competition_arena_rounds ar
      WHERE ar.session_id=$1::uuid AND ar.project=$2 AND ar.device=$3
        AND EXISTS (SELECT 1 FROM platform_competition_attempts a WHERE a.registration_id=$4::uuid AND a.arena_round_id=ar.id)`,
    [row.session_id, row.competition_project, row.device, id]);
    if (arena || !attempts.length) conflict('The arena releases the next scramble automatically');
    if (attempts.length >= 5) conflict('All attempts are recorded');
    requireLegacyScrambleWindow(row.has_started);
    const scramble = await competitionScramble(row.competition_project);
    const fresh = await issueLegacyAttempt(db, id, attempts.length + 1, scramble);
    return { status: 201, body: { attempt: fresh.at(-1) } };
  }));
});

platformCompetitionAttemptRoutes.post('/platform/competitions/registrations/:id/self-attempts/:number/complete', async c => {
  const actor = await requirePlatformActor(c);
  const id = registrationId(c.req.param('id'));
  const number = c.req.param('number');
  if (!/^[1-5]$/.test(number)) badRequest('Attempt number must be between one and five');
  const body = await readJsonObject(c);
  const result = validateCompetitionAttempt(body);
  if (result.penalty === 'DNS') badRequest('An issued attempt cannot be marked DNS');
  return sendMutation(c, await withIdempotency(c, actor, `competition.self.complete:${id}:${number}`, body, async db => {
    const row = await selfServiceRegistration(db, id, actor.userId);
    if (!['confirmed', 'attended'].includes(row.status) || row.device !== 'ordinary') conflict('Only ordinary self-service results can be entered manually');
    const attemptNumber = Number(number);
    const [attempt] = await platformQuery<{ recorded_at: string | null; centiseconds: number | null; penalty: string | null; issued_at: Date; arena_round_id: string | null; inspect_at: Date | null; solve_at: Date | null; now: Date }>(
      db, `SELECT recorded_at,centiseconds,penalty,issued_at,arena_round_id,inspect_at,solve_at,clock_timestamp() AS now
      FROM platform_competition_attempts WHERE registration_id=$1::uuid AND attempt_number=$2`, [id, attemptNumber]);
    if (!attempt) notFound('Issued attempt');
    if (attempt.recorded_at) {
      if (attempt.centiseconds !== result.centiseconds || attempt.penalty !== result.penalty) conflict('This attempt already has a different result');
      return { status: 200, body: { finished: row.status === 'attended' } };
    }
    if (attempt.issued_at > attempt.now) conflict('The round has not started');
    if (attempt.arena_round_id) {
      const reason = arenaDnfReason(attempt.issued_at, attempt.inspect_at, attempt.solve_at, attempt.now, false);
      if (reason) {
        await recordArenaDnf(db, id, attemptNumber, reason);
        return { status: 200, body: { finished: attemptNumber === 5, dnfReason: reason } };
      }
    }
    const evidenceId = stringField(body, 'recordingEvidenceId', { max: 36 });
    if (evidenceId) {
      const [evidence] = await platformQuery(db, `SELECT id FROM platform_competition_evidence
        WHERE id=$1::uuid AND registration_id=$2::uuid AND attempt_number=$3 AND uploaded_by=$4`,
      [registrationId(evidenceId), id, attemptNumber, actor.userId]);
      if (!evidence) badRequest('The recording evidence must belong to this attempt');
    }
    // A delayed start acknowledgement is not the actual beginning of a local solve.
    // The issue time bounds the duration; arenaDnfReason still enforces stage deadlines.
    if ((result.centiseconds ?? 0) * 10 > +attempt.now - +attempt.issued_at + 1000) badRequest('The result exceeds the time since the attempt was issued');
    const finished = await finishCompetitionSelfAttempt(db, id, attemptNumber, actor.userId, result, true);
    return { status: 200, body: { finished } };
  }));
});

platformCompetitionAttemptRoutes.post('/platform/competitions/registrations/:id/review-clear', async c => {
  const actor = await requirePlatformActor(c);
  const id = registrationId(c.req.param('id'));
  const body = await readJsonObject(c);
  const number = integerField(body, 'attemptNumber', { required: true, min: 1, max: 5 })!;
  const decision = enumField(body, 'decision', ['approve', 'DNF'], { required: true })!;
  const note = stringField(body, 'note', { max: 1000 })?.trim() ?? '';
  const evidenceId = stringField(body, 'evidenceId', { max: 36 });
  if (decision === 'DNF' && !note) badRequest('A reason is required to rule DNF');
  async function authorize(db: PlatformDb) {
    const [entry] = await platformQuery<{ event_id: string }>(db,
      'SELECT event_id::text FROM platform_event_registrations WHERE id=$1::uuid AND competition_session_id IS NOT NULL', [id]);
    if (!entry) notFound('Competition registration');
    return requireCompetitionManager(db, actor, entry.event_id);
  }
  return sendMutation(c, await withIdempotency(c, actor, `competition.self.review:${id}:${number}`, body, async db => {
    const event = await authorize(db);
    if (event.status !== 'published' || event.supervision_mode !== 'self_service' || event.competition_format === 'advancement') {
      conflict('Only an active self-service competition result can be reviewed');
    }
    const registration = await requireCompetitionRegistration(db, id);
    if (registration.session_kind !== 'self_service' || !['confirmed', 'attended'].includes(registration.status)) {
      conflict('The registration is no longer eligible for review');
    }
    const [previous] = await platformQuery<ReturnType<typeof validateCompetitionAttempt>>(db, `SELECT centiseconds,penalty
      FROM platform_competition_attempts WHERE registration_id=$1::uuid AND attempt_number=$2
        AND recorded_at IS NOT NULL AND review_required`, [id, number]);
    if (!previous) conflict('This attempt is not awaiting a spot check');
    if (decision === 'approve' && previous.centiseconds !== null) {
      if (!evidenceId) badRequest('Select a recording for this attempt');
      const [evidence] = await platformQuery(db, `SELECT id FROM platform_competition_evidence
        WHERE id=$1::uuid AND registration_id=$2::uuid AND match_id IS NULL
          AND (attempt_number=$3 OR attempt_number IS NULL)`, [registrationId(evidenceId), id, number]);
      if (!evidence) badRequest('The recording does not belong to this attempt');
    }
    const result = decision === 'DNF' ? { centiseconds: null, penalty: 'DNF' } : previous;
    await platformQuery(db, `UPDATE platform_competition_attempts SET review_required=FALSE,centiseconds=$3,penalty=$4
      WHERE registration_id=$1::uuid AND attempt_number=$2`, [id, number, result.centiseconds, result.penalty]);
    if (decision === 'DNF' && registration.status === 'attended') {
      const [stored] = await platformQuery<{ competition_attempts: unknown }>(db, 'SELECT competition_attempts FROM platform_event_registrations WHERE id=$1::uuid', [id]);
      const scores = validateCompetitionAttempts(stored.competition_attempts);
      scores[number - 1] = { centiseconds: null, penalty: 'DNF' };
      await platformQuery(db, 'UPDATE platform_event_registrations SET competition_attempts=$2::jsonb WHERE id=$1::uuid', [id, scores]);
    }
    await platformQuery(db, `INSERT INTO platform_audit_events(actor_user_id,actor_key,action,resource_type,resource_id,outcome,metadata)
      VALUES($1,$2,'competition.self_attempt_review','competition_registration',$3,'allowed',$4::jsonb)`,
    [actor.userId, actor.ownerKey, id, { attemptNumber: number, decision, note, evidenceId, previous, result }]);
    return { status: 200, body: { attemptNumber: number, reviewRequired: false, ...result } };
  }, authorize));
});
