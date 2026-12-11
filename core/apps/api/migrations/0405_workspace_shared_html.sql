CREATE TABLE workspace_shared_html (
  id UUID PRIMARY KEY,
  owner BIGINT NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
  title VARCHAR(160) NOT NULL,
  html TEXT,
  version INTEGER NOT NULL CHECK (version > 0),
  updated_at BIGINT NOT NULL
);
CREATE INDEX workspace_shared_html_owner ON workspace_shared_html (owner, updated_at);
