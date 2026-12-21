-- Incremental, append-only stream. A transaction lock per owner orders commits.
CREATE TABLE timer_sync (
  revision BIGSERIAL PRIMARY KEY,
  wca_id VARCHAR(20) NOT NULL,
  solve_id TEXT NOT NULL,
  entry JSONB NOT NULL,
  UNIQUE (wca_id, solve_id)
);
CREATE INDEX timer_sync_owner_revision ON timer_sync(wca_id, revision);
