ALTER TABLE workspace_posts
  DROP CONSTRAINT workspace_posts_body_check,
  ADD COLUMN images JSONB NOT NULL DEFAULT '[]' CHECK (jsonb_typeof(images) = 'array' AND jsonb_array_length(images) <= 9),
  ADD COLUMN image_count INTEGER GENERATED ALWAYS AS (jsonb_array_length(images)) STORED,
  ADD CONSTRAINT workspace_posts_body_check CHECK (char_length(body) <= 5000 AND (body <> '' OR image_count > 0));

ALTER TABLE workspace_post_replies
  DROP CONSTRAINT workspace_post_replies_body_check,
  ADD COLUMN images JSONB NOT NULL DEFAULT '[]' CHECK (jsonb_typeof(images) = 'array' AND jsonb_array_length(images) <= 9),
  ADD COLUMN image_count INTEGER GENERATED ALWAYS AS (jsonb_array_length(images)) STORED,
  ADD CONSTRAINT workspace_post_replies_body_check CHECK (char_length(body) <= 2000 AND (body <> '' OR image_count > 0));

ALTER TABLE workspace_comments
  DROP CONSTRAINT workspace_comments_body_check,
  ADD COLUMN images JSONB NOT NULL DEFAULT '[]' CHECK (jsonb_typeof(images) = 'array' AND jsonb_array_length(images) <= 9),
  ADD COLUMN image_count INTEGER GENERATED ALWAYS AS (jsonb_array_length(images)) STORED,
  ADD CONSTRAINT workspace_comments_body_check CHECK (char_length(body) <= 2000 AND (body <> '' OR image_count > 0));
