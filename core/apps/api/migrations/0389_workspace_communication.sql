-- Team discussions retain their content when the existing workspace member is anonymized.
CREATE TABLE workspace_posts (
  id UUID PRIMARY KEY,
  member_id INTEGER NOT NULL REFERENCES workspace_members(id),
  kind TEXT NOT NULL CHECK (kind IN ('text', 'help', 'feedback', 'announcement')),
  title TEXT NOT NULL CHECK (char_length(title) <= 120 AND (title = '') = (kind = 'text')),
  body TEXT NOT NULL CHECK (char_length(body) BETWEEN 1 AND 5000),
  link TEXT NOT NULL DEFAULT '' CHECK (char_length(link) <= 2000 AND (kind <> 'text' OR link = '')),
  resolved BOOLEAN NOT NULL DEFAULT FALSE CHECK (kind = 'help' OR NOT resolved),
  created_at BIGINT NOT NULL
);
CREATE INDEX workspace_posts_latest ON workspace_posts(created_at DESC, id DESC);

CREATE TABLE workspace_post_replies (
  id UUID PRIMARY KEY,
  post_id UUID NOT NULL REFERENCES workspace_posts(id) ON DELETE CASCADE,
  member_id INTEGER NOT NULL REFERENCES workspace_members(id),
  body TEXT NOT NULL CHECK (char_length(body) BETWEEN 1 AND 2000),
  created_at BIGINT NOT NULL
);
CREATE INDEX workspace_post_replies_thread ON workspace_post_replies(post_id, created_at, id);
