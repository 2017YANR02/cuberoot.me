-- Private moderator notes. No FK to the subject's account or public results.
CREATE TABLE timing_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id BIGINT NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
  subject_id VARCHAR(10) NOT NULL,
  attempt_key TEXT NOT NULL,
  entry JSONB NOT NULL CHECK (jsonb_typeof(entry) = 'object'),
  version INTEGER NOT NULL DEFAULT 1,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (owner_user_id, subject_id, attempt_key),
  UNIQUE (owner_user_id, id)
);

-- Staged chunks are invisible until bound to a review in the same transaction as its metadata.
CREATE TABLE timing_review_chunks (
  owner_user_id BIGINT NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
  review_id UUID,
  file_id UUID NOT NULL,
  part INTEGER NOT NULL CHECK (part BETWEEN 0 AND 255),
  content BYTEA NOT NULL CHECK (octet_length(content) BETWEEN 1 AND 1048576),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (owner_user_id, file_id, part),
  FOREIGN KEY (owner_user_id, review_id) REFERENCES timing_reviews(owner_user_id, id) ON DELETE CASCADE
);
CREATE INDEX timing_review_chunks_parent ON timing_review_chunks(review_id);
CREATE INDEX timing_review_chunks_pending ON timing_review_chunks(created_at) WHERE review_id IS NULL;
