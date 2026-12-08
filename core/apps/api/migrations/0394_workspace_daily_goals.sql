ALTER TABLE workspace_posts
  DROP CONSTRAINT workspace_posts_kind_check,
  DROP CONSTRAINT workspace_posts_check,
  ADD CONSTRAINT workspace_posts_kind_check CHECK (kind IN ('text', 'help', 'feedback', 'announcement', 'goal')),
  ADD CONSTRAINT workspace_posts_title_kind CHECK (char_length(title) <= 120 AND (title = '') = (kind IN ('text', 'goal'))),
  ADD CONSTRAINT workspace_posts_plain_goal CHECK (kind <> 'goal' OR (btrim(body) <> '' AND link = '' AND image_count = 0));
