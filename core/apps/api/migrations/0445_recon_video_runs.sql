-- Operational results belong to the reconstruction, not the administrator.
-- Removing the source also removes its history. No movie or account is stored.
CREATE TABLE IF NOT EXISTS recon_video_runs (
  id UUID PRIMARY KEY,
  recon_id INTEGER NOT NULL REFERENCES recons(id) ON DELETE CASCADE,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  payload JSONB NOT NULL
);
CREATE INDEX IF NOT EXISTS recon_video_runs_latest ON recon_video_runs (recon_id, recorded_at DESC, id DESC);
