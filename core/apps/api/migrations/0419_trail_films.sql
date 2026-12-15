-- One personal film per account. A refresh keeps the old file until the new one is published.
CREATE TABLE trail_films (
  user_id BIGINT PRIMARY KEY REFERENCES app_users(id) ON DELETE CASCADE,
  wca_id VARCHAR(20) NOT NULL CHECK (wca_id ~ '^[0-9]{4}[A-Z]{4}[0-9]{2}$'),
  job_id UUID NOT NULL UNIQUE,
  state TEXT NOT NULL CHECK (state IN ('queued', 'rendering', 'ready', 'failed')),
  requested_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  attempts SMALLINT NOT NULL DEFAULT 0 CHECK (attempts BETWEEN 0 AND 3),
  lease UUID,
  lease_until TIMESTAMPTZ,
  progress SMALLINT NOT NULL DEFAULT 0 CHECK (progress BETWEEN 0 AND 100),
  failure TEXT CHECK (failure IN ('unavailable', 'no_results', 'expired')),
  media_id UUID UNIQUE,
  media_size INTEGER,
  fingerprint TEXT,
  checked_at TIMESTAMPTZ,
  CHECK ((state = 'rendering') = (lease IS NOT NULL) AND (lease IS NULL) = (lease_until IS NULL)),
  CHECK ((state = 'failed') = (failure IS NOT NULL)),
  CHECK ((media_id IS NULL) = (media_size IS NULL) AND (media_id IS NULL) = (fingerprint IS NULL)
    AND (media_id IS NULL) = (checked_at IS NULL) AND (state <> 'ready' OR media_id IS NOT NULL))
);
CREATE INDEX trail_films_queue ON trail_films(requested_at, job_id) WHERE state IN ('queued', 'rendering');
CREATE UNIQUE INDEX trail_films_single_worker ON trail_films(state) WHERE state = 'rendering';
