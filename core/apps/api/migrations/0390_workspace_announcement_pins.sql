ALTER TABLE workspace_posts ADD COLUMN pinned_at BIGINT
  CONSTRAINT workspace_posts_pinned_announcement CHECK (pinned_at IS NULL OR kind = 'announcement');

CREATE INDEX workspace_posts_pinned ON workspace_posts(pinned_at DESC, id DESC) WHERE pinned_at IS NOT NULL;
