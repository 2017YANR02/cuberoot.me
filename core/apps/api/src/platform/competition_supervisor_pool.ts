import { competitionCheckInWindow } from './competition_checkin.js';
import { competitionAssignedJudge, competitionEntrant, competitionOrganizationJudge } from './competitions.js';
import { platformQuery, type PlatformDb } from './db.js';
import { conflict, forbidden } from './errors.js';
import type { PlatformActor } from './auth.js';

type Assignment = { id: string; generation: string; releasable: boolean };
const soloWork = `FROM platform_event_registrations r JOIN platform_competition_sessions s
  ON s.id=r.competition_session_id AND s.pool_entry
  WHERE r.status='confirmed' AND r.checked_in_at IS NOT NULL AND r.result_recorded_at IS NULL`;
const duelWork = `FROM platform_competition_matches m
  JOIN platform_event_registrations a ON a.id=m.player_a_registration_id AND a.status='confirmed' AND a.competition_disqualified_at IS NULL
  JOIN platform_event_registrations b ON b.id=m.player_b_registration_id AND b.status='confirmed' AND b.competition_disqualified_at IS NULL
  WHERE m.status IN ('ready','in_progress') AND a.checked_in_at IS NOT NULL AND b.checked_in_at IS NOT NULL`;

async function competitionPoolEligibility(db: PlatformDb, eventId: string, userId: number) {
  const [event] = await platformQuery<{ competition_format: string | null; active: boolean; organization_id: string }>(db, `
    SELECT c.competition_format,c.organization_id::text,(e.status='published' AND ${competitionCheckInWindow('e')}) AS active
    FROM platform_competitions c JOIN platform_events e ON e.id=c.event_id
    WHERE e.id=$1::uuid AND c.supervisor_pool AND ${competitionOrganizationJudge('c.organization_id','$2')}
      AND NOT ${competitionEntrant('e.id','$2')}`, [eventId, userId]);
  if (!event) forbidden('Only eligible referees from the host organization may claim supervision');
  return event;
}

export async function requireCompetitionChief(db: PlatformDb, eventId: string, actor: PlatformActor) {
  const [row] = await platformQuery<{ allowed: boolean }>(db,`SELECT
    NOT ${competitionEntrant('c.event_id','$2')} AND CASE WHEN c.supervisor_pool
      THEN ${competitionOrganizationJudge('c.organization_id','$2',true)} ELSE $3::boolean END AS allowed
    FROM platform_competitions c WHERE c.event_id=$1::uuid`,[eventId,actor.userId,actor.isAdmin]);
  if (!row?.allowed) forbidden('Chief judge access required');
}

async function currentAssignment(db: PlatformDb, eventId: string, userId: number, duel: boolean) {
  const [current] = await platformQuery<Assignment>(db, duel ? `
    SELECT m.id::text,m.video_generation::text AS generation,m.status='ready' AS releasable
    ${duelWork} AND m.event_id=$1::uuid AND m.pool_supervisor_user_id=$2` : `
    SELECT r.id::text,r.competition_video_generation::text AS generation,
      NOT EXISTS(SELECT 1 FROM platform_competition_attempts a WHERE a.registration_id=r.id) AS releasable
    ${soloWork} AND r.event_id=$1::uuid AND s.supervisor_user_id=$2`, [eventId,userId]);
  return current;
}

export async function competitionPoolQueue(db: PlatformDb, eventId: string, userId: number) {
  const event = await competitionPoolEligibility(db,eventId,userId);
  const duel = event.competition_format === 'advancement';
  const assignment = await currentAssignment(db,eventId,userId,duel);
  const [{waiting}] = await platformQuery<{waiting:number}>(db, duel ? `
    SELECT count(*)::int AS waiting ${duelWork} AND m.event_id=$1::uuid AND m.status='ready'
      AND NOT ${competitionOrganizationJudge('$2::uuid','m.pool_supervisor_user_id')}` : `
    SELECT count(*)::int AS waiting ${soloWork} AND r.event_id=$1::uuid
      AND NOT ${competitionOrganizationJudge('$2::uuid','s.supervisor_user_id')}
      AND NOT EXISTS(SELECT 1 FROM platform_competition_attempts a WHERE a.registration_id=r.id)`,
  [eventId,event.organization_id]);
  return { active: event.active, waiting, assignment: assignment ? { id: assignment.id, duel, releasable: assignment.releasable } : null };
}

export async function claimCompetitionPoolWork(db: PlatformDb, eventId: string, userId: number, release: boolean) {
  await platformQuery(db,'SELECT event_id FROM platform_competitions WHERE event_id=$1::uuid FOR UPDATE',[eventId]);
  const event = await competitionPoolEligibility(db,eventId,userId);
  if (!event.active) conflict('The supervision queue is outside the check-in window');
  await platformQuery(db,'SELECT pg_advisory_xact_lock(hashtextextended($1,0))',[`competition-pool-claim:${userId}`]);
  const duel = event.competition_format === 'advancement';
  const current = await currentAssignment(db,eventId,userId,duel);
  if (release) {
    if (!current?.releasable) conflict('Only an unstarted assignment may be released');
    const [released] = await platformQuery(db,duel ? `
      UPDATE platform_competition_matches SET pool_supervisor_user_id=NULL,video_generation=gen_random_uuid()
      WHERE id=$1::uuid AND pool_supervisor_user_id=$2 AND status='ready' RETURNING id` : `
      UPDATE platform_competition_sessions s SET supervisor_user_id=NULL FROM platform_event_registrations r
      WHERE r.id=$1::uuid AND r.competition_session_id=s.id AND s.supervisor_user_id=$2 RETURNING s.id`,[current.id,userId]);
    if (!released) conflict('Only an unstarted assignment may be released');
    if (!duel) await platformQuery(db,`UPDATE platform_event_registrations SET competition_video_generation=gen_random_uuid(),arena_ready_at=NULL WHERE id=$1::uuid`,[current.id]);
    return { assignment: null, retired: {id:current.id,generation:current.generation,duel} };
  }
  if (current) return { assignment: {id:current.id,duel,releasable:current.releasable}, retired:null };
  const [busy] = await platformQuery(db,`SELECT 1 FROM platform_competitions c JOIN platform_events e ON e.id=c.event_id
    WHERE c.supervisor_pool AND c.event_id<>$1::uuid AND e.status='published' AND ${competitionCheckInWindow('e')}
      AND (${competitionOrganizationJudge('c.organization_id','$2')} AND NOT ${competitionEntrant('c.event_id','$2')})
      AND (EXISTS(SELECT 1 ${soloWork} AND r.event_id=c.event_id AND s.supervisor_user_id=$2)
        OR EXISTS(SELECT 1 ${duelWork} AND m.event_id=c.event_id AND m.pool_supervisor_user_id=$2)) LIMIT 1`,[eventId,userId]);
  if (busy) conflict('Finish or release your current supervision assignment first');
  const [seat] = await platformQuery<Assignment & { session_id?:string; prior_judge:number|null }>(db,duel ? `
    SELECT m.id::text,m.video_generation::text AS generation,m.pool_supervisor_user_id AS prior_judge
    ${duelWork} AND m.event_id=$1::uuid AND m.status='ready'
      AND NOT ${competitionOrganizationJudge('$2::uuid','m.pool_supervisor_user_id')}
    ORDER BY GREATEST(a.checked_in_at,b.checked_in_at),m.ready_at,m.id LIMIT 1 FOR UPDATE OF m` : `
    SELECT r.id::text,s.id::text AS session_id,r.competition_video_generation::text AS generation,s.supervisor_user_id AS prior_judge
    ${soloWork} AND r.event_id=$1::uuid AND NOT ${competitionOrganizationJudge('$2::uuid','s.supervisor_user_id')}
      AND NOT EXISTS(SELECT 1 FROM platform_competition_attempts a WHERE a.registration_id=r.id)
    ORDER BY r.checked_in_at,r.id LIMIT 1 FOR UPDATE OF r,s`,[eventId,event.organization_id]);
  if (!seat) return {assignment:null,retired:null};
  if (duel) await platformQuery(db,`UPDATE platform_competition_matches SET pool_supervisor_user_id=$2,
    video_generation=CASE WHEN pool_supervisor_user_id IS NOT NULL THEN gen_random_uuid() ELSE video_generation END
    WHERE id=$1::uuid`,[seat.id,userId]);
  else {
    await platformQuery(db,'UPDATE platform_competition_sessions SET supervisor_user_id=$2 WHERE id=$1::uuid',[seat.session_id,userId]);
    if (seat.prior_judge) await platformQuery(db,`UPDATE platform_event_registrations SET competition_video_generation=gen_random_uuid() WHERE id=$1::uuid`,[seat.id]);
  }
  return {assignment:{id:seat.id,duel,releasable:true}, retired: seat.prior_judge ? {id:seat.id,generation:seat.generation,duel} : null};
}

export const pooledMatchJudge = (legacy: string, match = 'm') => competitionAssignedJudge('c',legacy,`${match}.pool_supervisor_user_id`);
