-- Neither half of an installed-app link can start a session or create an account.
CREATE TABLE auth_app_links (
  claim_hash CHAR(64) PRIMARY KEY,
  browser_hash CHAR(64) UNIQUE NOT NULL,
  return_scheme TEXT,
  declined BOOLEAN NOT NULL DEFAULT FALSE,
  state_hash CHAR(64) UNIQUE,
  user_id BIGINT NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
  provider TEXT NOT NULL CHECK (provider IN ('apple','google','wca','wechat','douyin','alipay','qq')),
  provider_uid TEXT CHECK (length(provider_uid) BETWEEN 1 AND 512),
  profile JSONB NOT NULL DEFAULT '{}'::jsonb,
  apple_refresh_token_encrypted BYTEA,
  apple_token_key_version SMALLINT,
  expires_at TIMESTAMPTZ NOT NULL,
  CHECK (provider_uid IS NULL OR state_hash IS NOT NULL),
  CHECK (CASE WHEN provider = 'apple' AND provider_uid IS NOT NULL THEN
    apple_refresh_token_encrypted IS NOT NULL AND octet_length(apple_refresh_token_encrypted) > 28
      AND apple_token_key_version IS NOT NULL AND apple_token_key_version = 1
    ELSE apple_refresh_token_encrypted IS NULL AND apple_token_key_version IS NULL END)
);
CREATE INDEX idx_auth_app_links_expiry ON auth_app_links(expires_at);
CREATE INDEX idx_auth_app_links_uid ON auth_app_links(user_id);
