import { COMPETITION_MATCH_CAN_CLOSE, closeEndedCompetitionBrackets, generateCompetitionBrackets } from './competition_brackets.js';
import { COMPETITION_REGISTRATION_CLOSED } from './competition_checkin.js';
import { validateCompetitionAttempts } from './competitions.js';
import { platformQuery, type PlatformDb } from './db.js';

export type CompetitionRoomToRetire = { id: string; generation: string; duel: boolean };

const missingAverageResults = `r.event_id=c.event_id AND r.status='confirmed' AND r.competition_attempts IS NULL`;
const openMatches = `m.event_id=c.event_id AND m.status NOT IN ('completed','bye')`;

export async function closeElapsedAo5Sessions(
  db: PlatformDb, eventId: string, actorId: number | null, limit: number | null = null,
) {
  // Follow the arena's lock order (round, registration, attempts). Use the same
  // transaction cutoff for both scans, even if another session ends while waiting.
  await platformQuery(db, `UPDATE platform_competition_arena_rounds ar SET completed_at=s.ends_at
    FROM platform_competition_sessions s
    WHERE s.event_id=$1::uuid AND s.ends_at<=NOW() AND ar.session_id=s.id AND ar.completed_at IS NULL`, [eventId]);
  const rows = await platformQuery<{ id: string; generation: string; retire: boolean }>(db, `
    SELECT r.id::text,r.competition_video_generation::text AS generation,
      s.session_kind='supervised' AND c.auto_finish AS retire
    FROM platform_event_registrations r JOIN platform_competition_sessions s ON s.id=r.competition_session_id
    JOIN platform_competitions c ON c.event_id=r.event_id
    WHERE ${missingAverageResults} AND c.event_id=$1::uuid AND s.ends_at<=NOW()
    ORDER BY s.ends_at,r.id LIMIT $2 FOR UPDATE OF r`, [eventId, limit]);
  if (!rows.length) return { closed: 0, rooms: [] };
  const ids = rows.map(row => row.id);
  await platformQuery(db, `UPDATE platform_competition_attempts a SET centiseconds=NULL,
      penalty=CASE WHEN a.arena_round_id IS NOT NULL AND a.issued_at>=s.ends_at THEN 'DNS' ELSE 'DNF' END,
      recorded_at=s.ends_at,recorded_by=$2
    FROM platform_event_registrations r JOIN platform_competition_sessions s ON s.id=r.competition_session_id
    WHERE a.registration_id=r.id AND r.id=ANY($1::uuid[]) AND a.recorded_at IS NULL`, [ids, actorId]);
  // Preserve reviewed attempts. Unissued slots exist only in the five-result summary.
  const results = await platformQuery<{ id: string; attempts: unknown }>(db, `
    SELECT entry.id::text,jsonb_agg(jsonb_build_object('centiseconds',a.centiseconds,
      'penalty',COALESCE(a.penalty,'DNS')) ORDER BY n) AS attempts
    FROM unnest($1::uuid[]) entry(id) CROSS JOIN generate_series(1,5) n
    LEFT JOIN platform_competition_attempts a ON a.registration_id=entry.id AND a.attempt_number=n
    GROUP BY entry.id`, [ids]);
  await platformQuery(db, `UPDATE platform_event_registrations r SET competition_attempts=result.attempts,
      result_recorded_by=$2,result_recorded_at=CASE WHEN c.auto_finish THEN s.ends_at ELSE NOW() END,
      status='attended',competition_video_generation=gen_random_uuid()
    FROM jsonb_to_recordset($1::jsonb) result(id uuid, attempts jsonb),
      platform_competition_sessions s JOIN platform_competitions c ON c.event_id=s.event_id
    WHERE r.id=result.id AND r.competition_session_id=s.id AND ${missingAverageResults}`,
  [results.map(row => ({ id: row.id, attempts: validateCompetitionAttempts(row.attempts) })), actorId]);
  const rooms = rows.filter(row => row.retire).map(({ id, generation }) => ({ id, generation, duel: false }));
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
      AND CASE WHEN c.competition_format='advancement' THEN
        (e.ends_at<=NOW() AND (c.brackets_generated_at IS NULL OR EXISTS(
          SELECT 1 FROM platform_competition_matches m WHERE m.event_id=c.event_id AND ${COMPETITION_MATCH_CAN_CLOSE})))
        OR (c.brackets_generated_at IS NOT NULL AND NOT EXISTS(SELECT 1 FROM platform_competition_matches m WHERE ${openMatches})
          AND (e.ends_at<=NOW() OR EXISTS(SELECT 1 FROM platform_competition_matches m
            WHERE m.event_id=c.event_id AND m.finished_at IS NOT NULL)))
      ELSE
        EXISTS(SELECT 1 FROM platform_event_registrations r JOIN platform_competition_sessions s ON s.id=r.competition_session_id
          WHERE ${missingAverageResults} AND s.ends_at<=NOW())
        OR (NOT EXISTS(SELECT 1 FROM platform_event_registrations r WHERE ${missingAverageResults})
          AND (e.ends_at<=NOW() OR EXISTS(SELECT 1 FROM platform_event_registrations r
            WHERE r.event_id=c.event_id AND r.status='attended' AND r.result_recorded_at IS NOT NULL)))
      END
    ORDER BY e.ends_at,c.event_id LIMIT 1 FOR UPDATE OF c SKIP LOCKED`);
  if (!event) return [];
  let rooms: CompetitionRoomToRetire[] = [];
  if (!event.duel) {
    ({ rooms } = await closeElapsedAo5Sessions(db, event.id, null, 64));
  } else if (event.cutoff) {
    if (!event.generated) await generateCompetitionBrackets(db, event.id);
    const matches = await closeEndedCompetitionBrackets(db, event.id);
    if (event.supervised) rooms = matches.map(row => ({ id: row.id, generation: row.video_generation, duel: true }));
  }
  await recordCompetitionCompletion(db, event.id);
  return rooms;
}
