ALTER TABLE platform_competition_attempts
  ADD COLUMN late_device_connection BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE platform_competition_match_games
  ADD COLUMN late_device_connection_a BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN late_device_connection_b BOOLEAN NOT NULL DEFAULT FALSE;
