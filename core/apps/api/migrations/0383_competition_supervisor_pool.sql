ALTER TABLE platform_competitions ADD COLUMN supervisor_pool BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE platform_competition_sessions ADD COLUMN pool_entry BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE platform_competition_matches ADD COLUMN pool_supervisor_user_id BIGINT REFERENCES app_users(id) ON DELETE SET NULL;

CREATE INDEX idx_competition_pool_match_supervisor ON platform_competition_matches (pool_supervisor_user_id, event_id)
  WHERE pool_supervisor_user_id IS NOT NULL AND status IN ('ready','in_progress');
CREATE INDEX idx_competition_pool_entry_supervisor ON platform_competition_sessions (supervisor_user_id, event_id)
  WHERE pool_entry AND supervisor_user_id IS NOT NULL;

-- Move editable and unbooked future competitions to the pool. Keep booked seats and active brackets intact.
UPDATE platform_competitions c SET supervisor_pool=TRUE
FROM platform_events e
WHERE e.id=c.event_id AND c.supervision_mode='supervised' AND NOT c.is_test
  AND (e.status='draft' OR (e.status='published' AND e.starts_at>NOW()))
  AND c.brackets_generated_at IS NULL
  AND NOT EXISTS(SELECT 1 FROM platform_event_registrations r WHERE r.event_id=c.event_id)
  AND EXISTS(SELECT 1 FROM platform_event_ticket_types t
    WHERE t.event_id=c.event_id AND t.status='active' AND t.competition_project IS NOT NULL);

DELETE FROM platform_competition_sessions s USING platform_competitions c
WHERE s.event_id=c.event_id AND c.supervisor_pool;

INSERT INTO platform_competition_sessions(event_id,starts_at,ends_at,capacity)
SELECT c.event_id,e.starts_at,e.ends_at,LEAST(SUM(t.capacity),1000000)::integer
FROM platform_competitions c JOIN platform_events e ON e.id=c.event_id
JOIN platform_event_ticket_types t ON t.event_id=c.event_id AND t.status='active' AND t.competition_project IS NOT NULL
WHERE c.supervisor_pool GROUP BY c.event_id,e.starts_at,e.ends_at;
