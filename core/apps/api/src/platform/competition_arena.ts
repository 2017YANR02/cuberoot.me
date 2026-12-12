import {
  COMPETITION_OBSERVATION_WINDOW_MS, COMPETITION_INTERMISSION_MS, COMPETITION_STAGE_LIMIT_MS, COMPETITION_START_BUFFER_MS,
  competitionDeadline, competitionSolveStart, type CompetitionDnfReason,
} from '@cuberoot/shared/timer';
import { platformQuery, type PlatformDb } from './db.js';
import { competitionCheckInWindow } from './competition_checkin.js';
import { conflict, forbidden, notFound } from './errors.js';
import { competitionScramble } from './competition_workflow.js';
import { finishCompetitionSelfAttempt } from './competitions.js';

export const COMPETITION_DNF = { centiseconds: null, penalty: 'DNF' } as const;
const CAMERA_CHECK_IN_GRACE_MS = 30_000;

type Project = Parameters<typeof competitionScramble>[0];
type Entry = {
  id: string; user_id: number; session_id: string; project: Project; device: string;
  in_check_in_window: boolean; has_started: boolean; status: string; checked: boolean; kind: string; format: string | null; pool_entry: boolean;
};
type Round = { id: string; session_id: string; project: Project; device: string; number: number; starts_at: Date; completed_at: Date | null };

export async function arenaEntry(db: PlatformDb, id: string, userId: number | null, allowPendingCheckIn = false) {
  const [entry] = await platformQuery<Entry>(db, `SELECT r.id::text,r.user_id,s.id::text AS session_id,
    r.competition_project AS project,t.competition_device AS device,s.session_kind AS kind,c.competition_format AS format,s.pool_entry,
    r.status,r.checked_in_at IS NOT NULL AS checked,
    (s.starts_at<=clock_timestamp() AND clock_timestamp()<s.ends_at) AS has_started,
    (e.status='published' AND ${competitionCheckInWindow('s')}) AS in_check_in_window
    FROM platform_event_registrations r JOIN platform_event_ticket_types t ON t.id=r.ticket_type_id
    JOIN platform_competition_sessions s ON s.id=r.competition_session_id
    JOIN platform_competitions c ON c.event_id=r.event_id JOIN platform_events e ON e.id=r.event_id
    WHERE r.id=$1::uuid`, [id]);
  if (!entry) notFound('Competition entry');
  if (userId == null || Number(entry.user_id) !== userId) forbidden('Only the participant can open this seat');
  const pendingCheckIn = allowPendingCheckIn && entry.status === 'confirmed' && entry.in_check_in_window;
  if (!['confirmed', 'attended'].includes(entry.status) || (!entry.checked && !pendingCheckIn) || entry.kind === 'offline' || entry.format === 'advancement') {
    conflict('An active online Ao5 entry is required');
  }
  return entry;
}

export async function lockArenaRound(db: PlatformDb, entry: Pick<Entry, 'session_id' | 'project' | 'device'>) {
  const [round] = await platformQuery<Round>(db, `SELECT id::text,session_id::text,project,device,number,starts_at,completed_at
    FROM platform_competition_arena_rounds WHERE session_id=$1::uuid AND project=$2 AND device=$3 FOR UPDATE`,
  [entry.session_id, entry.project, entry.device]);
  return round;
}

// The caller holds the round row lock, so admission and round advancement see the same field.
async function admitCompetitionArenaEntry(db: PlatformDb, round: Round, entry: Entry) {
  if (round.completed_at) return;
  await platformQuery(db, `WITH entrant AS (
    SELECT r.id FROM platform_event_registrations r
    WHERE r.id=$1::uuid AND r.status='confirmed' AND r.checked_in_at IS NOT NULL AND r.competition_attempts IS NULL
      AND EXISTS (SELECT 1 FROM platform_competition_sessions s
        WHERE s.id=r.competition_session_id AND clock_timestamp()<s.ends_at)
      AND NOT EXISTS (
        SELECT 1 FROM platform_competition_attempts a
        WHERE a.registration_id=r.id AND (a.arena_round_id IS DISTINCT FROM $2::uuid OR a.attempt_number=$3)
      )
    FOR UPDATE OF r
  )
  INSERT INTO platform_competition_attempts AS existing (registration_id,attempt_number,scramble,issued_at,arena_round_id,penalty,recorded_at)
  SELECT entrant.id,n,CASE WHEN n=ar.number THEN ar.scramble ELSE '' END,
    CASE WHEN n=ar.number THEN ar.starts_at ELSE LEAST(ar.starts_at,clock_timestamp()) END,
    ar.id,CASE WHEN n<ar.number THEN 'DNF' END,CASE WHEN n<ar.number THEN clock_timestamp() END
  FROM entrant CROSS JOIN platform_competition_arena_rounds ar
  CROSS JOIN LATERAL generate_series(1,ar.number) AS attempts(n)
  WHERE ar.id=$2::uuid
  ON CONFLICT (registration_id,attempt_number) DO UPDATE SET penalty=EXCLUDED.penalty,recorded_at=EXCLUDED.recorded_at
  WHERE existing.arena_round_id=EXCLUDED.arena_round_id AND existing.recorded_at IS NULL AND EXCLUDED.penalty='DNF'`,
  [entry.id, round.id, round.number]);
}

type ArenaGroup = Pick<Entry, 'session_id' | 'project' | 'device'>;

export async function competitionArenaLobby(db: PlatformDb, group: ArenaGroup) {
  const [lobby] = await platformQuery<{
    sessionStartsAt: Date; hasStarted: boolean; totalEntrants: number;
    checkedInCount: number; readyCount: number; lobbyPlayers: Array<{ id: string; name: string; checkedIn: boolean; ready: boolean; wcaId: string | null; countryCode: string | null }>;
  }>(db, `SELECT s.starts_at AS "sessionStartsAt",s.starts_at<=clock_timestamp() AS "hasStarted",
    roster.*
    FROM platform_competition_sessions s JOIN platform_competitions c ON c.event_id=s.event_id
    CROSS JOIN LATERAL (
      SELECT COUNT(*)::int AS "totalEntrants",COUNT(*) FILTER(WHERE r.checked_in_at IS NOT NULL)::int AS "checkedInCount",
        COUNT(*) FILTER(WHERE readiness.ready)::int AS "readyCount",
        COALESCE(jsonb_agg(jsonb_build_object('id',r.id,'name',o.buyer_display_name_snapshot,
          'checkedIn',r.checked_in_at IS NOT NULL,'ready',readiness.ready,'wcaId',u.wca_id,'countryCode',u.country_iso2) ORDER BY r.created_at,r.id),'[]') AS "lobbyPlayers"
      FROM platform_event_registrations r JOIN platform_event_ticket_types t ON t.id=r.ticket_type_id
      JOIN platform_order_items i ON i.id=r.order_item_id JOIN platform_orders o ON o.id=i.order_id
      LEFT JOIN app_users u ON u.id=r.user_id
      CROSS JOIN LATERAL (SELECT r.status='confirmed' AND r.checked_in_at IS NOT NULL AND r.arena_ready_at IS NOT NULL AS ready) readiness
      WHERE r.competition_session_id=s.id AND r.competition_project=$2 AND t.competition_device=$3 AND r.status IN ('confirmed','attended')
    ) roster WHERE s.id=$1::uuid`, [group.session_id, group.project, group.device]);
  return lobby;
}

export function requireLegacyScrambleWindow(hasStarted: boolean) {
  if (!hasStarted) conflict('Wait for the scheduled start');
}

// Serialize with checkout, which also locks the competition before selecting a session.
export async function lockCompetitionArenaSession(db: PlatformDb, sessionId: string) {
  await platformQuery(db, `SELECT c.event_id FROM platform_competitions c JOIN platform_competition_sessions s ON s.event_id=c.event_id
    WHERE s.id=$1::uuid FOR UPDATE OF c,s`, [sessionId]);
}

export async function readyCompetitionArena(db: PlatformDb, entry: Entry) {
  await lockCompetitionArenaSession(db, entry.session_id);
  const existing = await lockArenaRound(db, entry);
  const [eligible] = await platformQuery(db, `UPDATE platform_event_registrations r
    SET arena_ready_at=COALESCE(arena_ready_at,clock_timestamp())
    FROM platform_competition_sessions s,platform_events e
    WHERE r.id=$1::uuid AND s.id=r.competition_session_id AND e.id=r.event_id AND e.status='published'
      AND r.status='confirmed' AND r.checked_in_at IS NOT NULL AND ${competitionCheckInWindow('s')}
    RETURNING r.id`, [entry.id]);
  if (!eligible) conflict('The session is closed');
  if (existing) {
    await admitCompetitionArenaEntry(db, existing, entry);
    await advanceCompetitionArena(db, existing);
    return existing.id;
  }
  const [alreadyIssued] = await platformQuery(db, 'SELECT 1 FROM platform_competition_attempts WHERE registration_id=$1::uuid', [entry.id]);
  if (alreadyIssued) conflict('This seat has an attempt from an earlier session format');
  return (await startCompetitionArena(db, entry))?.id ?? null;
}

export async function ensureCompetitionArena(db: PlatformDb, entry: Entry) {
  if (!entry.has_started) return lockArenaRound(db, entry);
  // Match the scheduler's lock order. Only first dispatch needs the session lock.
  let round = await lockArenaRound(db, entry);
  if (!round && !entry.pool_entry) {
    await lockCompetitionArenaSession(db, entry.session_id);
    round = await lockArenaRound(db, entry) ?? await startCompetitionArena(db, entry);
  }
  if (round && entry.checked && entry.status === 'confirmed') await admitCompetitionArenaEntry(db, round, entry);
  return round;
}

/** Caller holds the competition/session lock. */
async function startCompetitionArena(db: PlatformDb, entry: ArenaGroup) {
  const [session] = await platformQuery<{ starts_at: Date }>(db, `SELECT CASE
      WHEN camera_lobby.required THEN clock_timestamp()+$6*INTERVAL '1 millisecond'
      WHEN s.pool_entry THEN clock_timestamp()+$4*INTERVAL '1 millisecond'
      ELSE s.starts_at END AS starts_at
    FROM platform_competition_sessions s JOIN platform_events e ON e.id=s.event_id
    CROSS JOIN LATERAL (SELECT s.session_kind='self_service' AND $3='ordinary' AS required) camera_lobby
    CROSS JOIN LATERAL (
      SELECT COUNT(*) AS entrants, COUNT(r.checked_in_at) AS checked_in, MIN(r.checked_in_at) AS first_check_in
      FROM platform_event_registrations r JOIN platform_event_ticket_types t ON t.id=r.ticket_type_id
      WHERE r.competition_session_id=s.id AND r.competition_project=$2 AND t.competition_device=$3 AND r.status='confirmed'
        AND NOT EXISTS(SELECT 1 FROM platform_competition_attempts a WHERE a.registration_id=r.id)
    ) roster
    WHERE s.id=$1::uuid AND e.status='published' AND s.starts_at<=clock_timestamp() AND clock_timestamp()<s.ends_at
      AND roster.entrants>0
      AND (NOT camera_lobby.required OR (roster.checked_in>0 AND (
        roster.checked_in=roster.entrants OR
        clock_timestamp()>=GREATEST(s.starts_at,roster.first_check_in)+$5*INTERVAL '1 millisecond'
      )))`, [entry.session_id, entry.project, entry.device, COMPETITION_INTERMISSION_MS, CAMERA_CHECK_IN_GRACE_MS, COMPETITION_START_BUFFER_MS]);
  if (!session) return undefined;
  const scramble = await competitionScramble(entry.project);
  const [round] = await platformQuery<Round>(db, `INSERT INTO platform_competition_arena_rounds(session_id,project,device,number,scramble,starts_at)
    SELECT s.id,$2,$3,1,$4,$5 FROM platform_competition_sessions s
    WHERE s.id=$1::uuid AND GREATEST(clock_timestamp(),$5::timestamptz)<s.ends_at
    RETURNING id::text,session_id::text,project,device,number,starts_at,completed_at`,
  [entry.session_id, entry.project, entry.device, scramble, session.starts_at]);
  if (!round) return undefined;
  await platformQuery(db, `INSERT INTO platform_competition_attempts(registration_id,attempt_number,scramble,issued_at,arena_round_id)
    SELECT r.id,1,$4,$5,$6::uuid FROM platform_event_registrations r
    JOIN platform_event_ticket_types t ON t.id=r.ticket_type_id
    WHERE r.competition_session_id=$1::uuid AND r.competition_project=$2 AND t.competition_device=$3 AND r.status='confirmed'
      AND NOT EXISTS(SELECT 1 FROM platform_competition_attempts old WHERE old.registration_id=r.id)`,
  [entry.session_id, entry.project, entry.device, scramble, round.starts_at, round.id]);
  return round;
}

export async function recordArenaDnf(db: PlatformDb, id: string, number: number, reason: CompetitionDnfReason) {
  await platformQuery(db, `UPDATE platform_competition_attempts SET dnf_reason=$3
    WHERE registration_id=$1::uuid AND attempt_number=$2 AND recorded_at IS NULL`, [id, number, reason]);
  await finishCompetitionSelfAttempt(db, id, number, null, COMPETITION_DNF, false);
}

export const ORDINARY_ARENA_OBSERVATION_WINDOW_MS = 16_000;

function arenaObservationWindow(smart: boolean) {
  return smart ? COMPETITION_OBSERVATION_WINDOW_MS : ORDINARY_ARENA_OBSERVATION_WINDOW_MS;
}

export function arenaDnfReason(issued: Date, inspected: Date | null, solved: Date | null, now: Date, smart = true, lateConnection = false): CompetitionDnfReason | null {
  const deadline = lateConnection ? +issued + COMPETITION_STAGE_LIMIT_MS
    : competitionDeadline(+issued, inspected?.getTime(), solved?.getTime(), arenaObservationWindow(smart));
  if (+now < deadline) return null;
  return inspected ? 'solve_timeout' : 'scramble_timeout';
}

export function arenaSolveAt(inspectAt: Date, now: Date, inspectionMs?: number, smart = true) {
  return new Date(competitionSolveStart(+inspectAt, inspectionMs === undefined ? +now : +inspectAt + inspectionMs, arenaObservationWindow(smart)));
}

export async function advanceCompetitionArena(db: PlatformDb, round: Round) {
  if (round.completed_at) return;
  const [clock] = await platformQuery<{ now: Date; ends_at: Date }>(db, `SELECT clock_timestamp() AS now,s.ends_at
    FROM platform_competition_arena_rounds ar JOIN platform_competition_sessions s ON s.id=ar.session_id
    JOIN platform_competitions c ON c.event_id=s.event_id JOIN platform_events e ON e.id=s.event_id
    WHERE ar.id=$1::uuid AND ar.number=$2 AND ar.completed_at IS NULL AND clock_timestamp()<s.ends_at
      AND e.status='published' AND c.finished_at IS NULL`, [round.id, round.number]);
  if (!clock || round.starts_at > clock.now) return;
  const attempts = await platformQuery<{
    id: string; checked_in_at: Date | null; recorded_at: Date | null; inspect_at: Date | null; solve_at: Date | null; late_device_connection: boolean;
  }>(db, `SELECT a.registration_id AS id,r.checked_in_at,a.recorded_at,a.inspect_at,a.solve_at,a.late_device_connection
    FROM platform_competition_attempts a JOIN platform_event_registrations r ON r.id=a.registration_id
    WHERE a.arena_round_id=$1::uuid AND a.attempt_number=$2 AND r.status='confirmed' AND r.competition_attempts IS NULL
    ORDER BY r.id FOR UPDATE OF r`, [round.id, round.number]);
  for (const attempt of attempts) {
    if (attempt.recorded_at) continue;
    const reason = arenaDnfReason(round.starts_at, attempt.inspect_at, attempt.solve_at, clock.now, round.device === 'smart', attempt.late_device_connection);
    if (!reason) continue;
    if (attempt.checked_in_at) await recordArenaDnf(db, attempt.id, round.number, reason);
    else await platformQuery(db, `UPDATE platform_competition_attempts SET penalty='DNF',dnf_reason=$3,recorded_at=clock_timestamp()
      WHERE registration_id=$1::uuid AND attempt_number=$2 AND recorded_at IS NULL AND clock_timestamp()<$4::timestamptz`,
    [attempt.id, round.number, reason, clock.ends_at]);
    attempt.recorded_at = clock.now;
  }
  if (attempts.some(attempt => !attempt.recorded_at)) return;
  if (round.number === 5 || attempts.length === 0) {
    await platformQuery(db, 'UPDATE platform_competition_arena_rounds SET completed_at=clock_timestamp() WHERE id=$1::uuid', [round.id]);
    return;
  }
  if (+clock.now + COMPETITION_INTERMISSION_MS >= +clock.ends_at) return;
  const scramble = await competitionScramble(round.project);
  const [next] = await platformQuery<{ number: number; starts_at: Date }>(db, `UPDATE platform_competition_arena_rounds ar
    SET number=ar.number+1,scramble=$2,starts_at=dispatch.at
    FROM platform_competition_sessions s CROSS JOIN (SELECT clock_timestamp()+$3*INTERVAL '1 millisecond' AS at) dispatch
    WHERE ar.id=$1::uuid AND ar.completed_at IS NULL AND s.id=ar.session_id AND dispatch.at<s.ends_at
    RETURNING ar.number,ar.starts_at`, [round.id, scramble, COMPETITION_INTERMISSION_MS]);
  if (!next) return;
  await platformQuery(db, `INSERT INTO platform_competition_attempts(registration_id,attempt_number,scramble,issued_at,arena_round_id)
    SELECT unnest($1::uuid[]),$2,$3,$4,$5::uuid`, [attempts.map(attempt => attempt.id), next.number, scramble, next.starts_at, round.id]);
}

export async function sweepCompetitionArenas(db: PlatformDb) {
  const waiting = await platformQuery<ArenaGroup>(db, `SELECT s.id::text AS session_id,division.project,division.device
    FROM platform_competitions c JOIN platform_events e ON e.id=c.event_id
    JOIN platform_competition_sessions s ON s.event_id=e.id
    CROSS JOIN LATERAL (
      SELECT DISTINCT r.competition_project AS project,t.competition_device AS device
      FROM platform_event_registrations r JOIN platform_event_ticket_types t ON t.id=r.ticket_type_id
      WHERE r.competition_session_id=s.id AND r.status='confirmed'
        AND (s.session_kind<>'self_service' OR t.competition_device<>'ordinary' OR r.checked_in_at IS NOT NULL)
        AND NOT EXISTS(SELECT 1 FROM platform_competition_attempts a WHERE a.registration_id=r.id)
        AND NOT EXISTS(SELECT 1 FROM platform_competition_arena_rounds ar
          WHERE ar.session_id=s.id AND ar.project=r.competition_project AND ar.device=t.competition_device)
    ) division
    WHERE e.status='published' AND c.finished_at IS NULL AND COALESCE(c.competition_format,'average')='average' AND s.session_kind<>'offline' AND NOT s.pool_entry
      AND s.starts_at<=clock_timestamp() AND clock_timestamp()<s.ends_at
    ORDER BY c.event_id,s.id,division.project,division.device LIMIT 32 FOR UPDATE OF c,s SKIP LOCKED`);
  for (const group of waiting) {
    if (!await lockArenaRound(db, group)) await startCompetitionArena(db, group);
  }

  const rounds = await platformQuery<Round>(db, `SELECT ar.id,ar.session_id,ar.project,ar.device,ar.number,ar.starts_at,ar.completed_at
    FROM platform_competition_arena_rounds ar JOIN platform_competition_sessions s ON s.id=ar.session_id
    JOIN platform_competitions c ON c.event_id=s.event_id
    JOIN platform_events e ON e.id=s.event_id WHERE e.status='published' AND ar.completed_at IS NULL AND ar.starts_at<=clock_timestamp()
      AND s.ends_at>clock_timestamp() AND c.finished_at IS NULL
      AND (NOT EXISTS (SELECT 1 FROM platform_competition_attempts a JOIN platform_event_registrations r ON r.id=a.registration_id
        WHERE a.arena_round_id=ar.id AND a.attempt_number=ar.number AND a.recorded_at IS NULL AND r.status='confirmed' AND r.competition_attempts IS NULL)
      OR EXISTS (SELECT 1 FROM platform_competition_attempts a JOIN platform_event_registrations r ON r.id=a.registration_id
        WHERE a.arena_round_id=ar.id AND a.attempt_number=ar.number AND a.recorded_at IS NULL AND r.status='confirmed' AND r.competition_attempts IS NULL
          AND (CASE WHEN a.late_device_connection THEN a.issued_at ELSE
            COALESCE(a.solve_at,a.inspect_at+(CASE WHEN ar.device='smart' THEN $2::int ELSE $3::int END)*INTERVAL '1 millisecond',a.issued_at)
          END)+$1*INTERVAL '1 millisecond'<=clock_timestamp()))
    ORDER BY ar.starts_at LIMIT 16 FOR UPDATE OF ar SKIP LOCKED`, [COMPETITION_STAGE_LIMIT_MS, COMPETITION_OBSERVATION_WINDOW_MS, ORDINARY_ARENA_OBSERVATION_WINDOW_MS]);
  for (const round of rounds) await advanceCompetitionArena(db, round);
}

export async function competitionArenaSnapshot(db: PlatformDb, entry: Entry) {
  const [snapshot] = await platformQuery(db, `WITH clock AS (SELECT clock_timestamp() AS now), arena AS (
    SELECT ar.* FROM platform_competition_arena_rounds ar WHERE ar.session_id=$1::uuid AND ar.project=$2 AND ar.device=$3
  )
  SELECT clock.now AS "serverNow",arena.number AS "roundNumber",
    CASE WHEN $6::boolean THEN arena.id END AS "roomId",CASE WHEN $6::boolean THEN arena.starts_at END AS "startsAt",
    (arena.completed_at IS NOT NULL OR EXISTS (SELECT 1 FROM platform_event_registrations r
      WHERE r.id=$4::uuid AND r.status='attended')) AS completed,
    CASE WHEN $6::boolean AND arena.starts_at<=clock.now THEN arena.scramble END AS scramble,
    (SELECT a.inspect_at FROM platform_competition_attempts a WHERE $6::boolean AND a.registration_id=$4::uuid AND a.attempt_number=arena.number) AS "inspectAt",
    (SELECT COALESCE(a.solve_at,CASE WHEN arena.device='smart' AND a.inspect_at+$5*INTERVAL '1 millisecond'<=clock.now
      THEN a.inspect_at+$5*INTERVAL '1 millisecond' END) FROM platform_competition_attempts a WHERE $6::boolean AND a.registration_id=$4::uuid AND a.attempt_number=arena.number) AS "solveAt",
    EXISTS(SELECT 1 FROM platform_competition_attempts a
      WHERE $6::boolean AND a.registration_id=$4::uuid AND a.arena_round_id=arena.id) AS seated,
    COALESCE((SELECT jsonb_agg(player) FROM (
      SELECT r.id,o.buyer_display_name_snapshot AS name,u.wca_id AS "wcaId",u.country_iso2 AS "countryCode",
        jsonb_agg(jsonb_build_object('attemptNumber',a.attempt_number,'centiseconds',a.centiseconds,'penalty',a.penalty,
          'inspectAt',a.inspect_at,'solveAt',COALESCE(a.solve_at,CASE WHEN arena.device='smart'
            AND a.inspect_at+$5*INTERVAL '1 millisecond'<=clock.now THEN a.inspect_at+$5*INTERVAL '1 millisecond' END),'dnfReason',a.dnf_reason,
          'replay',d.reported_at IS NOT NULL AND a.penalty IN ('none','+2')) ORDER BY a.attempt_number) AS attempts
      FROM platform_competition_attempts a JOIN platform_event_registrations r ON r.id=a.registration_id
      JOIN platform_order_items i ON i.id=r.order_item_id JOIN platform_orders o ON o.id=i.order_id
      LEFT JOIN app_users u ON u.id=r.user_id
      LEFT JOIN platform_competition_device_reports d ON d.registration_id=a.registration_id AND d.attempt_number=a.attempt_number
      WHERE a.arena_round_id=arena.id AND a.issued_at<=clock.now AND r.status IN ('confirmed','attended')
      GROUP BY r.id,o.buyer_display_name_snapshot,u.wca_id,u.country_iso2
    ) player),'[]'::jsonb) AS players
  FROM clock LEFT JOIN arena ON TRUE`, [entry.session_id, entry.project, entry.device, entry.id, COMPETITION_OBSERVATION_WINDOW_MS,
    entry.checked || (entry.has_started && entry.in_check_in_window)]);
  if (!entry.checked) return snapshot;
  if (snapshot?.seated !== true) {
    const legacy = await platformQuery<{
      attemptNumber: number; scramble: string; issuedAt: Date; centiseconds: number | null;
      penalty: string | null; inspectAt: Date | null; solveAt: Date | null; dnfReason: string | null; replay: boolean;
    }>(db, `SELECT a.attempt_number AS "attemptNumber",a.issued_at AS "issuedAt",a.scramble,a.centiseconds,a.penalty,
      COALESCE(a.inspect_at,d.started_at) AS "inspectAt",a.solve_at AS "solveAt",a.dnf_reason AS "dnfReason",
      d.reported_at IS NOT NULL AND a.penalty IN ('none','+2') AS replay
      FROM platform_competition_attempts a LEFT JOIN platform_competition_device_reports d
      ON d.registration_id=a.registration_id AND d.attempt_number=a.attempt_number
      WHERE a.registration_id=$1::uuid AND a.arena_round_id IS NULL AND a.issued_at<=clock_timestamp() ORDER BY a.attempt_number`, [entry.id]);
    if (legacy.length) {
      const current = legacy.find(attempt => !attempt.penalty);
      const [identity] = await platformQuery(db, `SELECT r.id,o.buyer_display_name_snapshot AS name,u.wca_id AS "wcaId",u.country_iso2 AS "countryCode"
        FROM platform_event_registrations r JOIN platform_order_items i ON i.id=r.order_item_id JOIN platform_orders o ON o.id=i.order_id
        LEFT JOIN app_users u ON u.id=r.user_id WHERE r.id=$1::uuid`, [entry.id]);
      return { ...snapshot, roomId: null, seated: true, legacy: true, completed: entry.status === 'attended',
        roundNumber: current?.attemptNumber ?? Math.min(5, legacy.length + 1), scramble: current?.scramble ?? null,
        startsAt: current?.issuedAt ?? null, inspectAt: current?.inspectAt ?? null, solveAt: current?.solveAt ?? null,
        players: [{ ...identity, attempts: legacy.map(({ scramble: _scramble, ...attempt }) => attempt) }] };
    }
    if (snapshot?.roomId) return { ...snapshot, scramble: null };
  }
  return snapshot;
}
