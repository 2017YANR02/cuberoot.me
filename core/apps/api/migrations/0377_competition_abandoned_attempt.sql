ALTER TABLE platform_competition_attempts
  DROP CONSTRAINT platform_competition_attempts_dnf_reason_check,
  ADD CONSTRAINT platform_competition_attempts_dnf_reason_check
    CHECK (dnf_reason IN ('scramble_timeout', 'solve_timeout', 'disconnected', 'abandoned'));
