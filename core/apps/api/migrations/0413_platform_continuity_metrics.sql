-- Preserve measured intervals without persisting raw move streams.
ALTER TABLE platform_timer_assignment_attempts
  ADD COLUMN move_count INTEGER,
  ADD COLUMN longest_gap_ms INTEGER,
  ADD COLUMN trace_digest TEXT,
  ADD CONSTRAINT platform_timer_continuity_check CHECK (
    (move_count IS NULL AND longest_gap_ms IS NULL AND trace_digest IS NULL)
    OR (move_count IS NOT NULL AND move_count BETWEEN 2 AND 2000
      AND longest_gap_ms IS NOT NULL AND longest_gap_ms BETWEEN 1 AND ms
      AND trace_digest IS NOT NULL AND trace_digest ~ '^[0-9a-f]{64}$')
  );
