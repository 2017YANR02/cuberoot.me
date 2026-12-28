-- Run once with psql -X -v ON_ERROR_STOP=1 on the private test socket.
-- Never part of the migration runner. Reapplying preserves previous usage.
BEGIN;
DO $$
BEGIN
  IF current_database() <> 'site_assistant_acceptance' OR inet_server_addr() IS NOT NULL THEN
    RAISE EXCEPTION 'Expected the local site_assistant_acceptance socket';
  END IF;
END $$;
CREATE TABLE IF NOT EXISTS site_assistant_acceptance_usage (
  day date PRIMARY KEY,
  questions integer NOT NULL
);
-- Upgrade existing isolated fixtures without resetting their counters.
ALTER TABLE site_assistant_acceptance_usage
  DROP CONSTRAINT IF EXISTS site_assistant_acceptance_usage_questions_check,
  ADD CONSTRAINT site_assistant_acceptance_usage_questions_check
    CHECK (questions BETWEEN 1 AND 100000);
COMMIT;
