import { competitionCheckInWindow } from './competition_checkin.js';
import type { WCA_TIMED_EVENT_ORDER } from '@cuberoot/shared/wca-events';
import type { PlatformActor } from './auth.js';
import { platformQuery, type PlatformDb } from './db.js';
import { badRequest, conflict, forbidden, notFound, PlatformApiError } from './errors.js';
import { competitionRefundPolicy, competitionDeviceError } from './competition_workflow.js';
import { COMPETITION_PAID_BRACKET_LEAD_MS, DEFAULT_ROUND_CONFIG, roundResult, type Solve } from '@cuberoot/shared/timer';

export function competitionInteger(value: unknown): number {
  if ((typeof value !== 'number' && typeof value !== 'string') || (typeof value === 'string' && !/^\d+$/.test(value))) {
    throw new PlatformApiError('INVALID_STATE',500,'Invalid stored competition number');
  }
  const result=Number(value);
  if(!Number.isSafeInteger(result)||result<0)throw new PlatformApiError('INVALID_STATE',500,'Competition number exceeds the supported range');
  return result;
}

export function competitionResultSummary(raw:unknown){
  const solves:Solve[]=validateCompetitionAttempts(raw).map((a,index)=>({id:String(index),timeMs:(a.centiseconds??0)*10,penalty:a.penalty==='none'?'ok':a.penalty,scramble:'',event:'333',ts:0}));
  const result=roundResult(solves,{...DEFAULT_ROUND_CONFIG,on:true,format:'ao5',cutoffMs:null,limitMs:null,cumulative:false});
  return {averageCentiseconds:result.official!=null&&Number.isFinite(result.official)?result.official/10:null,
    bestCentiseconds:result.best!=null&&Number.isFinite(result.best)?result.best/10:null};
}

export function competitionEntrant(eventId: string, userId: string) {
  return `EXISTS (SELECT 1 FROM platform_event_registrations entrant
    WHERE entrant.event_id=${eventId} AND entrant.user_id=${userId}
      AND (entrant.status IN ('confirmed','attended')
        OR (entrant.status='reserved' AND entrant.reservation_expires_at>clock_timestamp())))`;
}

// The organization alias is o. Test events require the same current approval
// as a new draft, even if the creator can still host for another organization.
export function competitionOrganizerAccess(userId: string, admin: string, lock = false) {
  return `o.status='active' AND o.competition_organizer_approved_at IS NOT NULL
    AND (${admin} OR EXISTS (SELECT 1 FROM organization_members m
      WHERE m.organization_id=o.id AND m.user_id=${userId} AND m.status='active'
        AND m.role IN ('owner','admin') ${lock ? 'FOR SHARE OF m' : ''}))`;
}

// Access predicates use c for the competition and e for its platform event.
export function competitionManagerRole(userId: string, admin: string) {
  return `(CASE WHEN c.is_test THEN (e.created_by_user_id=${userId} AND EXISTS (
      SELECT 1 FROM organizations o WHERE o.id=c.organization_id AND ${competitionOrganizerAccess(userId, admin)}))
    ELSE (${admin} OR EXISTS (SELECT 1 FROM organization_members member
      JOIN organizations org ON org.id=member.organization_id AND org.status='active'
      WHERE member.organization_id=c.organization_id AND member.user_id=${userId}
        AND member.status='active' AND member.role IN ('owner','admin'))) END) IS TRUE`;
}

export function competitionManagerAccess(userId: string, admin: string) {
  return `(NOT ${competitionEntrant('c.event_id', userId)} AND ${competitionManagerRole(userId, admin)})`;
}

export function competitionOrganizationJudge(organizationId: string, userId: string, chief = false) {
  return `EXISTS (SELECT 1 FROM organization_members referee JOIN organizations organizer
    ON organizer.id=referee.organization_id AND organizer.status='active'
    WHERE referee.organization_id=${organizationId} AND referee.user_id=${userId}
      AND referee.status='active' AND referee.role IN (${chief ? "'owner','admin'" : "'owner','admin','teacher','assistant'"}))`;
}

// Every active owner/admin is also eligible for regular judging. Requiring
// one such non-entrant covers both the queue and chief review.
export function competitionPoolHasChief(eventId: string, organizationId: string, exclude?: string) {
  return `EXISTS (SELECT 1 FROM organization_members chief
    WHERE chief.organization_id=${organizationId} AND chief.status='active' AND chief.role IN ('owner','admin')
      ${exclude ? `AND chief.user_id<>${exclude}` : ''}
      AND NOT ${competitionEntrant(eventId, 'chief.user_id')}
      ${exclude ? 'ORDER BY chief.user_id LIMIT 1 FOR SHARE OF chief' : ''})`;
}

export function competitionAssignedJudge(competition: string, legacy: string, pooled = legacy) {
  return `(CASE WHEN ${competition}.supervisor_pool THEN
    CASE WHEN ${competitionOrganizationJudge(`${competition}.organization_id`, pooled)} THEN ${pooled} END
    ELSE ${legacy} END)`;
}

export function competitionSupervisorAccess(eventId: string, userId: string) {
  return `(NOT ${competitionEntrant(eventId, userId)} AND EXISTS (
    SELECT 1 FROM platform_competitions roster WHERE roster.event_id=${eventId} AND
      CASE WHEN roster.supervisor_pool THEN ${competitionOrganizationJudge('roster.organization_id', userId)}
        ELSE EXISTS (SELECT 1 FROM platform_competition_sessions assigned
          WHERE assigned.event_id=${eventId} AND assigned.supervisor_user_id=${userId}) END))`;
}

export function competitionTestAudience(userId: string) {
  return `(e.created_by_user_id=${userId} OR ${competitionEntrant('e.id', userId)}
    OR ${competitionSupervisorAccess('e.id', userId)})`;
}

export async function requireCompetitionManager(db: PlatformDb, actor: PlatformActor, eventId: string, lock = true) {
  // Checkout takes the same competition lock before writing the registration.
  // Read permissions in a fresh statement after acquiring the exclusive lock.
  if (lock) await platformQuery(db, 'SELECT event_id FROM platform_competitions WHERE event_id=$1::uuid FOR UPDATE', [eventId]);
  const [event] = await platformQuery<{
    organization_id: string; status: string; review_status: string; supervision_mode: string; competition_format: string | null;
    is_test: boolean; is_entrant: boolean; has_manager_role: boolean;
  }>(db, `SELECT c.organization_id::text,e.status,c.review_status,c.supervision_mode,c.competition_format,c.is_test,
      ${competitionEntrant('e.id','$2')} AS is_entrant,${competitionManagerRole('$2','$3')} AS has_manager_role
    FROM platform_competitions c JOIN platform_events e ON e.id=c.event_id
    JOIN organizations o ON o.id=c.organization_id AND o.status='active' WHERE c.event_id=$1::uuid`,
  [eventId, actor.userId, actor.isAdmin]);
  if (event?.is_entrant) forbidden('Competitors cannot manage a competition they entered');
  if (!event?.has_manager_role) forbidden('Competition organizer access required');
  return event;
}

export function validateCompetitionAttempts(raw: unknown): Array<{ centiseconds: number | null; penalty: 'none' | '+2' | 'DNF' | 'DNS' }> {
  if (!Array.isArray(raw) || raw.length !== 5) badRequest('Exactly five attempts are required');
  return raw.map(validateCompetitionAttempt);
}
export function validateCompetitionAttempt(item: unknown): { centiseconds: number | null; penalty: 'none' | '+2' | 'DNF' | 'DNS' } {
    if (!item || typeof item !== 'object') badRequest('Invalid attempt');
    const { centiseconds, penalty } = item as Record<string, unknown>;
    if (!['none','+2','DNF','DNS'].includes(String(penalty))) badRequest('Invalid attempt penalty');
    if (penalty === 'DNF' || penalty === 'DNS') {
      if (centiseconds !== null) badRequest('DNF and DNS must have null centiseconds');
    } else if (!Number.isSafeInteger(centiseconds) || Number(centiseconds) <= 0 || Number(centiseconds) > 86_400_00) {
      badRequest('Attempt time must be positive integer centiseconds up to 24 hours');
    }
    return { centiseconds: centiseconds as number | null, penalty: penalty as 'none' | '+2' | 'DNF' | 'DNS' };
}

/** Called inside the commerce transaction after ticket pricing, before any order writes. */
export async function competitionOrderContext(db: PlatformDb, input: {
  eventId: string; ticketId: string; quantity: number; userId: number; sessionId?: string; device?: string; preview?: boolean;
  allocatedSessions?: readonly string[];
}) {
  const configs = await platformQuery<{ event_id: string; commission_bps: number | null; settlement_days: number | null; settlement_anchor: string | null; refund_policy: string; refund_template: string; recording_policy: string; open: boolean; project: string; device: string; organization_id: string; supervision_mode: string; supervisor_pool: boolean; competition_format: string; is_test: boolean; base_fee_minor: number; amount_minor: string | number }>(db, `
    SELECT c.*, t.competition_project AS project,t.competition_device AS device,t.amount_minor,
      (NOW()>=c.registration_opens_at AND NOW()<c.registration_closes_at AND EXISTS(SELECT 1 FROM organizations o WHERE o.id=c.organization_id AND o.status='active')) AS open
    FROM platform_competitions c JOIN platform_event_ticket_types t ON t.event_id=c.event_id
    WHERE c.event_id=$1::uuid AND t.id=$2::uuid FOR SHARE OF c
  `, [input.eventId,input.ticketId]);
  const config = configs[0];
  if (!config) {
    if (input.sessionId) badRequest('A competition session cannot be used with this ticket');
    return null;
  }
  // A live registration takes precedence over management and judging roles.
  if (!config.open) conflict('Competition registration is closed');
  if (config.is_test) {
    if (config.base_fee_minor > 0 || Number(config.amount_minor) !== 0) conflict('Test competition tickets must be free');
    // Re-read after taking the competition lock so cleanup and early starts cannot race a checkout.
    const [open] = await platformQuery<{ created_by_user_id: string | null }>(db, `SELECT e.created_by_user_id::text FROM platform_competitions c JOIN platform_events e ON e.id=c.event_id
      WHERE c.event_id=$1::uuid AND e.status='published' AND clock_timestamp()<c.registration_closes_at`, [input.eventId]);
    if (!open) conflict('Competition registration is closed');
    if (config.supervisor_pool && Number(open.created_by_user_id) === input.userId) {
      conflict('Use another account to enter your supervised test competition');
    }
  }
  if (input.quantity !== 1) badRequest('Competition registration quantity must be one');
  if (!config.project || input.device !== config.device) badRequest('Select a valid competition project and device');
  const deviceError = competitionDeviceError(config.supervision_mode, config.competition_format, config.device);
  if (deviceError) conflict(deviceError);
  if (config.supervisor_pool) {
    const [judging] = await platformQuery(db, `SELECT 1 FROM platform_competitions c WHERE c.event_id=$1::uuid
      AND (EXISTS(SELECT 1 FROM platform_competition_sessions s JOIN platform_event_registrations r ON r.competition_session_id=s.id
        WHERE s.event_id=c.event_id AND s.pool_entry AND s.supervisor_user_id=$2 AND r.status='confirmed' AND r.result_recorded_at IS NULL)
      OR EXISTS(SELECT 1 FROM platform_competition_matches m
        WHERE m.event_id=c.event_id AND m.pool_supervisor_user_id=$2 AND m.status IN ('ready','in_progress')))`,[input.eventId,input.userId]);
    if (judging) conflict('Finish or release your current supervision assignment before entering');
  }
  if (input.sessionId && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(input.sessionId)) badRequest('Invalid competition session id');
  await platformQuery(db, `SELECT pg_advisory_xact_lock(hashtextextended($1,0))`, [`competition:${input.eventId}:${input.userId}:${input.ticketId}`]);
  const sessions = await platformQuery<{ id: string; supervisor_user_id: number | null; capacity: number; starts_at: Date; ends_at: Date }>(db, `
    SELECT id::text,supervisor_user_id,capacity,starts_at,ends_at
    FROM platform_competition_sessions WHERE ($1::uuid IS NULL OR id=$1::uuid)
      AND event_id=$2::uuid AND session_kind=$3 AND NOT pool_entry
      AND (session_kind<>'supervised' OR (starts_at>NOW() AND ($4 OR supervisor_user_id IS NOT NULL)))
      ORDER BY starts_at,id FOR UPDATE
  `, [config.supervisor_pool ? null : input.sessionId ?? null,input.eventId,config.supervision_mode,config.supervisor_pool]);
  if (!sessions.length) conflict('The supervised session is unavailable');
  // All pool checkouts lock the same non-entry session above, including
  // checkouts for different tickets. Use a fresh statement after waiting so
  // concurrent entrants cannot each count the other as the remaining chief.
  const [live] = await platformQuery<{ starts_at: Date; payment_window: boolean; has_chief: boolean; assigned: boolean }>(db, `
    SELECT e.starts_at, clock_timestamp() < e.starts_at - ${COMPETITION_PAID_BRACKET_LEAD_MS} * INTERVAL '1 millisecond' AS payment_window,
      (NOT c.supervisor_pool OR c.is_test OR ${competitionPoolHasChief('c.event_id','c.organization_id','$2')}) AS has_chief,
      (NOT c.supervisor_pool AND NOT c.is_test AND EXISTS(SELECT 1 FROM platform_competition_sessions assigned
        WHERE assigned.event_id=c.event_id AND assigned.supervisor_user_id=$2)) AS assigned
    FROM platform_competitions c JOIN platform_events e ON e.id=c.event_id
    WHERE c.event_id=$1::uuid AND e.status='published' AND clock_timestamp()<c.registration_closes_at`,
  [input.eventId, input.userId]);
  if (!live) conflict('Competition registration is closed');
  if (config.competition_format === 'advancement' && (config.base_fee_minor > 0 || Number(config.amount_minor) > 0) && !live.payment_window) {
    conflict('Paid elimination registration is closed');
  }
  if (!live.has_chief) conflict('An active non-competing chief judge is required');
  if (live.assigned) conflict('A supervisor cannot enter their own supervised session');
  const [{ duplicate }] = await platformQuery<{ duplicate: boolean }>(db,
    `SELECT EXISTS(SELECT 1 FROM platform_event_registrations r JOIN platform_event_ticket_types t ON t.id=r.ticket_type_id
      WHERE r.event_id=$1::uuid AND r.user_id=$2 AND t.competition_project=$3 AND t.competition_device=$4
        AND (r.status IN ('confirmed','attended')
          OR (r.status='reserved' AND (NOT $5::boolean OR r.reservation_expires_at>clock_timestamp())))) AS duplicate`,
    [input.eventId,input.userId,config.project,config.device,!!input.preview]);
  if (duplicate) conflict('You already have an active registration for this project and device');
  const eligible = sessions.filter(session => Number(session.supervisor_user_id) !== input.userId);
  if (!eligible.length) conflict('A supervisor cannot enter their own supervised session');
  const ownedSeat = config.supervisor_pool && config.competition_format !== 'advancement';
  let sessionId: string | undefined;
  if (ownedSeat && input.preview) {
    sessionId = eligible[0].id;
  } else if (ownedSeat) {
    const [{ id }] = await platformQuery<{ id: string }>(db, `INSERT INTO platform_competition_sessions
      (event_id,starts_at,ends_at,capacity,pool_entry) VALUES($1::uuid,$2,$3,1,TRUE) RETURNING id::text`,
      [input.eventId, eligible[0].starts_at, eligible[0].ends_at]);
    sessionId = id;
  } else {
    const [vacancy] = await platformQuery<{ id: string }>(db, `SELECT s.id::text FROM platform_competition_sessions s
      WHERE s.id=ANY($1::uuid[])
        AND s.capacity > cardinality(array_positions($3::uuid[],s.id)) + (SELECT COUNT(*) FROM platform_event_registrations r
        WHERE r.competition_session_id=s.id AND (r.status IN ('confirmed','attended')
          OR (r.status='reserved' AND (NOT $2::boolean OR r.reservation_expires_at>clock_timestamp()))))
      ORDER BY s.starts_at,s.id LIMIT 1`, [eligible.map(session => session.id), !!input.preview, input.allocatedSessions ?? []]);
    sessionId = vacancy?.id;
  }
  if (!sessionId) conflict('The supervised session is full');
  return { sessionId, project: config.project, device: config.device, organizationId: config.organization_id,
    commissionBps: config.commission_bps, settlementDays: config.settlement_days, settlementAnchor: config.settlement_anchor,
    startsAt: live.starts_at, refundTemplate: config.refund_template,
    refundPolicy: competitionRefundPolicy(config.refund_template, config.refund_policy), recordingPolicy: config.recording_policy };
}

export async function requireCompetitionRegistration(db: PlatformDb, id: string, lock = true) {
  const rows = await platformQuery<{ id: string; user_id: number; status: string; event_id: string; session_id: string; competition_project: (typeof WCA_TIMED_EVENT_ORDER)[number]; competition_video_generation: string; supervisor_user_id: number | null; pool_entry: boolean; session_kind: string; competition_format: string | null; device: string; in_check_in_window: boolean; has_started: boolean; checked_in_at: string | null }>(db, `
    SELECT r.id::text,r.user_id,r.status,r.event_id::text,s.id::text AS session_id,r.checked_in_at,r.competition_project,r.competition_video_generation::text,
      ${competitionAssignedJudge('c','s.supervisor_user_id')} AS supervisor_user_id,s.pool_entry,s.session_kind,c.competition_format,t.competition_device AS device,t.amount_minor,
      ${competitionCheckInWindow('s')} AS in_check_in_window,
      (clock_timestamp()>=s.starts_at AND clock_timestamp()<s.ends_at) AS has_started
    FROM platform_event_registrations r JOIN platform_competition_sessions s ON s.id=r.competition_session_id
    JOIN platform_events e ON e.id=r.event_id AND e.status='published'
    JOIN platform_competitions c ON c.event_id=r.event_id
    JOIN platform_event_ticket_types t ON t.id=r.ticket_type_id
    WHERE r.id=$1::uuid ${lock ? 'FOR UPDATE OF r' : ''}
  `, [id]);
  if (!rows[0]) notFound('Competition registration');
  return rows[0];
}

export async function finishCompetitionSelfAttempt(db: PlatformDb, id: string, number: number, userId: number | null, result: ReturnType<typeof validateCompetitionAttempt>, review: boolean) {
  const [updated] = await platformQuery(db, `UPDATE platform_competition_attempts a
    SET centiseconds=$3,penalty=$4,recorded_at=NOW(),recorded_by=$5,review_required=$6
    FROM platform_event_registrations r JOIN platform_competition_sessions s ON s.id=r.competition_session_id
      JOIN platform_competitions c ON c.event_id=s.event_id
    WHERE a.registration_id=$1::uuid AND a.attempt_number=$2 AND a.recorded_at IS NULL
      AND a.registration_id=r.id AND r.status='confirmed' AND r.competition_attempts IS NULL
      AND clock_timestamp()<s.ends_at AND c.finished_at IS NULL
    RETURNING a.attempt_number`,
  [id, number, result.centiseconds, result.penalty, userId, review]);
  if (!updated) conflict('The attempt has not been issued or was already recorded');
  if (number !== 5) return false;
  const recorded = await platformQuery(db, `SELECT centiseconds,penalty FROM platform_competition_attempts
    WHERE registration_id=$1::uuid AND recorded_at IS NOT NULL ORDER BY attempt_number`, [id]);
  const attempts = validateCompetitionAttempts(recorded);
  const [finished] = await platformQuery(db, `UPDATE platform_event_registrations SET competition_attempts=$2::jsonb,result_recorded_by=$3,
    result_recorded_at=NOW(),status='attended' WHERE id=$1::uuid AND status='confirmed' AND competition_attempts IS NULL
    RETURNING id`, [id, attempts, userId]);
  if (!finished) conflict('This registration is no longer open for attempts');
  return true;
}
