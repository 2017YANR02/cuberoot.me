import { closeEndedCompetitionBrackets, generateCompetitionBrackets } from './competition_brackets.js';
import { COMPETITION_REGISTRATION_CLOSED } from './competition_checkin.js';
import { validateCompetitionAttempts } from './competitions.js';
import { platformQuery, type PlatformDb } from './db.js';

export type CompetitionRoomToRetire = { id: string; generation: string; duel: boolean };

const missingAverageResults = `r.event_id=c.event_id AND r.status='confirmed' AND r.competition_attempts IS NULL`;
const openMatches = `m.event_id=c.event_id AND m.status NOT IN ('completed','bye')`;

export async function closeElapsedAo5Sessions(
  db: PlatformDb, eventId: string, actorId: number | null, limit: number | null = null,
) {
  const rows = await platformQuery<{ id: string; endsAt: Date; generation: string; supervised: boolean; automatic: boolean }>(db, `
    SELECT r.id::text,s.ends_at AS "endsAt",r.competition_video_generation::text AS generation,
      s.session_kind='supervised' AS supervised,c.auto_finish AS automatic
    FROM platform_event_registrations r JOIN platform_competition_sessions s ON s.id=r.competition_session_id
    JOIN platform_competitions c ON c.event_id=r.event_id
    WHERE ${missingAverageResults} AND c.event_id=$1::uuid AND s.ends_at<=clock_timestamp()
    ORDER BY s.ends_at,r.id LIMIT $2 FOR UPDATE OF r`, [eventId, limit]);
  const rooms: CompetitionRoomToRetire[] = [];
  for (const row of rows) {
    const attempts = await platformQuery(db, `SELECT a.centiseconds,
      CASE WHEN a.recorded_at IS NOT NULL THEN a.penalty WHEN a.issued_at IS NOT NULL THEN 'DNF' ELSE 'DNS' END AS penalty
      FROM generate_series(1,5) n LEFT JOIN platform_competition_attempts a ON a.registration_id=$1::uuid AND a.attempt_number=n ORDER BY n`, [row.id]);
    await platformQuery(db, `UPDATE platform_event_registrations SET competition_attempts=$2::jsonb,
      result_recorded_by=$3,result_recorded_at=COALESCE($4::timestamptz,NOW()),status='attended',
      competition_video_generation=gen_random_uuid() WHERE id=$1::uuid`,
    [row.id, validateCompetitionAttempts(attempts), actorId, row.automatic ? row.endsAt : null]);
    if (row.supervised && row.automatic) rooms.push({ id: row.id, generation: row.generation, duel: false });
  }
  return { closed: rows.length, rooms };
}

/** The caller holds the competition row lock. Keep intake, the cutoff, and result finalization separate. */
export async function recordCompetitionCompletion(db: PlatformDb, eventId: string) {
  const [finished] = await platformQuery<{ id: string }>(db, `UPDATE platform_competitions c
    SET finished_at=GREATEST(e.starts_at, LEAST(e.ends_at, COALESCE(
      CASE WHEN c.competition_format='advancement' THEN (
        SELECT MAX(m.finished_at) FROM platform_competition_matches m WHERE m.event_id=c.event_id
      ) ELSE (
        SELECT MAX(r.result_recorded_at) FROM platform_event_registrations r
        WHERE r.event_id=c.event_id AND r.status='attended'
      ) END, e.ends_at)))
    FROM platform_events e
    WHERE c.event_id=$1::uuid AND e.id=c.event_id AND c.auto_finish AND c.finished_at IS NULL
      AND e.status='published' AND e.starts_at<=clock_timestamp() AND ${COMPETITION_REGISTRATION_CLOSED}
      AND CASE WHEN c.competition_format='advancement' THEN
        c.brackets_generated_at IS NOT NULL
        AND NOT EXISTS(SELECT 1 FROM platform_competition_matches m WHERE ${openMatches})
        AND (e.ends_at<=clock_timestamp() OR EXISTS(
          SELECT 1 FROM platform_competition_matches m WHERE m.event_id=c.event_id AND m.finished_at IS NOT NULL
        ))
      ELSE
        NOT EXISTS(SELECT 1 FROM platform_event_registrations r WHERE ${missingAverageResults})
        AND (e.ends_at<=clock_timestamp() OR EXISTS(
          SELECT 1 FROM platform_event_registrations r WHERE r.event_id=c.event_id AND r.status='attended' AND r.result_recorded_at IS NOT NULL
        ))
      END
    RETURNING e.id::text`, [eventId]);
  return !!finished;
}

/** Process one eligible event per transaction. Parallel schedulers skip locked events. */
export async function sweepCompetitionCompletion(db: PlatformDb) {
  const [event] = await platformQuery<{
    id: string; duel: boolean; supervised: boolean; generated: boolean; cutoff: boolean;
  }>(db, `SELECT e.id::text, c.competition_format='advancement' AS duel, c.supervision_mode='supervised' AS supervised,
      c.brackets_generated_at IS NOT NULL AS generated, e.ends_at<=clock_timestamp() AS cutoff
    FROM platform_competitions c JOIN platform_events e ON e.id=c.event_id
    WHERE c.auto_finish AND c.finished_at IS NULL AND e.status='published' AND e.starts_at<=clock_timestamp()
      AND ${COMPETITION_REGISTRATION_CLOSED}
      AND (e.ends_at<=clock_timestamp() OR CASE WHEN c.competition_format='advancement' THEN
        c.brackets_generated_at IS NOT NULL AND NOT EXISTS(SELECT 1 FROM platform_competition_matches m WHERE ${openMatches})
          AND EXISTS(SELECT 1 FROM platform_competition_matches m WHERE m.event_id=c.event_id AND m.finished_at IS NOT NULL)
      ELSE
        EXISTS(SELECT 1 FROM platform_event_registrations r JOIN platform_competition_sessions s ON s.id=r.competition_session_id
          WHERE ${missingAverageResults} AND s.ends_at<=clock_timestamp())
        OR (NOT EXISTS(SELECT 1 FROM platform_event_registrations r WHERE ${missingAverageResults})
          AND EXISTS(SELECT 1 FROM platform_event_registrations r WHERE r.event_id=c.event_id AND r.status='attended' AND r.result_recorded_at IS NOT NULL))
      END)
    ORDER BY e.ends_at,c.event_id LIMIT 1 FOR UPDATE OF c SKIP LOCKED`);
  if (!event) return [];
  let rooms: CompetitionRoomToRetire[] = [];
  if (!event.duel) {
    ({ rooms } = await closeElapsedAo5Sessions(db, event.id, null, 64));
  } else if (event.cutoff) {
    if (!event.generated) await generateCompetitionBrackets(db, event.id);
    if (event.supervised) {
      rooms = await platformQuery<CompetitionRoomToRetire>(db, `SELECT id::text,video_generation::text AS generation,TRUE AS duel
        FROM platform_competition_matches WHERE event_id=$1::uuid AND status IN ('ready','in_progress')`, [event.id]);
    }
    await closeEndedCompetitionBrackets(db, event.id);
  }
  await recordCompetitionCompletion(db, event.id);
  return rooms;
}
