-- One private grant per existing image. Removing the first chunk revokes the
-- grant even if a later upload reuses the same file UUID.
CREATE TABLE timing_photo_shares (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id BIGINT NOT NULL,
  viewer_user_id BIGINT NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
  file_id UUID NOT NULL,
  part INTEGER NOT NULL DEFAULT 0 CHECK (part = 0),
  CHECK (owner_user_id <> viewer_user_id),
  FOREIGN KEY (owner_user_id, file_id, part)
    REFERENCES timing_review_chunks(owner_user_id, file_id, part) ON DELETE CASCADE,
  UNIQUE (owner_user_id, file_id, viewer_user_id)
);
CREATE INDEX timing_photo_shares_viewer ON timing_photo_shares(viewer_user_id);
