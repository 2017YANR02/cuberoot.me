ALTER TABLE platform_competitions
  ADD COLUMN auto_finish BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN finished_at TIMESTAMPTZ;

ALTER TABLE platform_competition_matches
  ADD COLUMN finished_at TIMESTAMPTZ;

CREATE INDEX idx_competition_auto_finish ON platform_competitions(event_id)
  WHERE auto_finish AND finished_at IS NULL;
