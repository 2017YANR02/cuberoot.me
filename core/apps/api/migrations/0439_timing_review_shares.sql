-- Explicit ongoing read access. Existing per-photo grants stay limited to their original files.
CREATE TABLE timing_review_shares (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id BIGINT NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
  viewer_user_id BIGINT NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
  CHECK (owner_user_id <> viewer_user_id),
  UNIQUE (owner_user_id, viewer_user_id)
);
CREATE INDEX timing_review_shares_viewer ON timing_review_shares(viewer_user_id);
