CREATE TABLE platform_learning_skills (
  user_id BIGINT NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
  event_id TEXT NOT NULL CHECK (length(event_id) BETWEEN 1 AND 32),
  version INTEGER NOT NULL DEFAULT 1 CHECK (version > 0),
  method TEXT CHECK (length(method) BETWEEN 1 AND 64),
  skills JSONB NOT NULL CHECK (jsonb_typeof(skills) = 'object'),
  dismissed UUID[] NOT NULL CHECK (cardinality(dismissed) <= 500),
  PRIMARY KEY (user_id, event_id)
);
