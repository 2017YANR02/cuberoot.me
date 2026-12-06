CREATE TABLE teacher_profile_mcp_tokens (
  id UUID PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
  teacher_entry_id BIGINT NOT NULL REFERENCES teacher_directory_entries(id) ON DELETE CASCADE,
  label VARCHAR(80) NOT NULL,
  token_prefix VARCHAR(20) NOT NULL,
  token_hash CHAR(64) NOT NULL UNIQUE,
  scopes JSONB NOT NULL CHECK (scopes IN ('["profile:read"]'::jsonb, '["profile:read","profile:write"]'::jsonb)),
  expires_at TIMESTAMPTZ NOT NULL,
  last_used_at TIMESTAMPTZ,
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_teacher_profile_mcp_tokens_owner
  ON teacher_profile_mcp_tokens (user_id, teacher_entry_id, created_at DESC)
  WHERE revoked_at IS NULL;
