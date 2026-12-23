-- Explicit publication only. Later private edits cannot change a public snapshot.
CREATE TABLE timing_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  review_id UUID NOT NULL UNIQUE REFERENCES timing_reviews(id) ON DELETE CASCADE,
  snapshot JSONB NOT NULL CHECK (jsonb_typeof(snapshot) = 'object'),
  start_png BYTEA,
  stop_png BYTEA,
  CHECK ((start_png IS NULL) = (stop_png IS NULL))
);
CREATE INDEX timing_reviews_subject_attempt ON timing_reviews(subject_id, attempt_key);
