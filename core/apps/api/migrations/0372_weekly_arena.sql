CREATE TABLE weekly_arena_seasons (
  week_key VARCHAR(10) PRIMARY KEY,
  starts_at TIMESTAMPTZ NOT NULL,
  ends_at TIMESTAMPTZ NOT NULL CHECK (ends_at > starts_at),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'finalized')),
  finalized_at TIMESTAMPTZ
);

CREATE TABLE weekly_arena_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  week_key VARCHAR(10) NOT NULL REFERENCES weekly_arena_seasons(week_key) ON DELETE RESTRICT,
  project TEXT NOT NULL,
  user_id BIGINT NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
  country_iso2 VARCHAR(2),
  region_code VARCHAR(8),
  location_locked_at TIMESTAMPTZ,
  total_attempts INTEGER NOT NULL DEFAULT 0,
  valid_attempts INTEGER NOT NULL DEFAULT 0,
  qualified BOOLEAN NOT NULL DEFAULT FALSE,
  top20_sum_cs INTEGER,
  top20_mean_cs INTEGER,
  top20_cutoff_cs INTEGER,
  best_single_cs INTEGER,
  top20_snapshot JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(top20_snapshot) = 'array'),
  achieved_at TIMESTAMPTZ,
  flagged BOOLEAN NOT NULL DEFAULT FALSE,
  disqualified BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (week_key, project, user_id)
);

CREATE INDEX idx_weekly_arena_world_rank ON weekly_arena_entries
  (week_key, project, top20_mean_cs, best_single_cs, top20_sum_cs, achieved_at, user_id)
  WHERE qualified AND NOT disqualified;
CREATE INDEX idx_weekly_arena_country_rank ON weekly_arena_entries
  (week_key, project, country_iso2, top20_mean_cs, best_single_cs, top20_sum_cs, achieved_at, user_id)
  WHERE qualified AND NOT disqualified AND country_iso2 IS NOT NULL;
CREATE INDEX idx_weekly_arena_region_rank ON weekly_arena_entries
  (week_key, project, country_iso2, region_code, top20_mean_cs, best_single_cs, top20_sum_cs, achieved_at, user_id)
  WHERE qualified AND NOT disqualified AND region_code IS NOT NULL;
CREATE INDEX idx_weekly_arena_user ON weekly_arena_entries (user_id, week_key);

CREATE TABLE weekly_arena_attempts (
  id BIGSERIAL PRIMARY KEY,
  entry_id UUID NOT NULL REFERENCES weekly_arena_entries(id) ON DELETE CASCADE,
  attempt_number INTEGER NOT NULL CHECK (attempt_number >= 1),
  scramble TEXT NOT NULL,
  issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  inspect_at TIMESTAMPTZ,
  solve_at TIMESTAMPTZ,
  centiseconds INTEGER CHECK (centiseconds BETWEEN 1 AND 8640000),
  penalty TEXT CHECK (penalty IN ('none', '+2', 'DNF')),
  effective_cs INTEGER GENERATED ALWAYS AS (
    CASE WHEN penalty = 'none' THEN centiseconds WHEN penalty = '+2' THEN centiseconds + 200 ELSE NULL END
  ) STORED,
  dnf_reason TEXT CHECK (dnf_reason IN ('scramble_timeout', 'solve_timeout', 'disconnected', 'abandoned')),
  recorded_at TIMESTAMPTZ,
  review_required BOOLEAN NOT NULL DEFAULT FALSE,
  invalidated_at TIMESTAMPTZ,
  invalidated_reason TEXT,
  UNIQUE (entry_id, attempt_number)
);

CREATE UNIQUE INDEX uq_weekly_arena_attempt_open ON weekly_arena_attempts (entry_id) WHERE recorded_at IS NULL;
CREATE INDEX idx_weekly_arena_top20 ON weekly_arena_attempts (entry_id, effective_cs, recorded_at, id)
  WHERE effective_cs IS NOT NULL AND invalidated_at IS NULL;

CREATE TABLE weekly_arena_device_reports (
  attempt_id BIGINT PRIMARY KEY REFERENCES weekly_arena_attempts(id) ON DELETE CASCADE,
  run_id UUID NOT NULL UNIQUE DEFAULT gen_random_uuid(),
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  report JSONB CHECK (jsonb_typeof(report) = 'object'),
  reported_at TIMESTAMPTZ
);
