-- Public competition discussion, independent of private conversations and result providers.
CREATE TABLE comp_chat_messages (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  comp_id VARCHAR(64) NOT NULL,
  round_key VARCHAR(32) NOT NULL,
  user_id BIGINT REFERENCES app_users(id) ON DELETE SET NULL,
  quote JSONB CHECK (jsonb_typeof(quote) = 'object'),
  mentions JSONB CHECK (jsonb_typeof(mentions) = 'array'),
  reply_to BIGINT REFERENCES comp_chat_messages(id) ON DELETE SET NULL CHECK (reply_to IS NULL OR quote IS NULL),
  body TEXT NOT NULL CHECK (char_length(body) <= 300 AND (body <> '' OR quote IS NOT NULL)),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_record_notification_chat ON record_notification_events (comp_id)
  WHERE payload->>'tag' IN ('WR','CR','NR','AsR','AfR','ER','NAR','SAR','OcR');
CREATE INDEX idx_comp_chat_recent ON comp_chat_messages (comp_id, id DESC);
CREATE INDEX idx_comp_chat_round ON comp_chat_messages (comp_id, round_key, id DESC);
CREATE INDEX idx_comp_chat_reply ON comp_chat_messages (reply_to) WHERE reply_to IS NOT NULL;
CREATE INDEX idx_comp_chat_user ON comp_chat_messages (user_id, created_at DESC);

CREATE TABLE comp_chat_reactions (
  message_id BIGINT NOT NULL REFERENCES comp_chat_messages(id) ON DELETE CASCADE,
  user_id BIGINT NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
  reaction VARCHAR(16) NOT NULL,
  PRIMARY KEY (message_id, user_id)
);
CREATE INDEX idx_comp_chat_reaction_user ON comp_chat_reactions (user_id);

CREATE TABLE comp_chat_broadcast_reactions (
  comp_id VARCHAR(64) NOT NULL,
  target TEXT NOT NULL CHECK (octet_length(target) <= 1024),
  user_id BIGINT NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
  reaction VARCHAR(16) NOT NULL,
  PRIMARY KEY (comp_id, target, user_id)
);
CREATE INDEX idx_comp_chat_broadcast_user ON comp_chat_broadcast_reactions (user_id);
