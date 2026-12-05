CREATE TABLE IF NOT EXISTS calendar_delete_undo (
  owner_key VARCHAR(20) PRIMARY KEY,
  calendar_id BIGINT NOT NULL REFERENCES calendars(id) ON DELETE CASCADE,
  token UUID NOT NULL,
  event_id BIGINT NOT NULL,
  parent_version BIGINT,
  old_rrule TEXT NOT NULL,
  old_exdates TEXT NOT NULL,
  snapshot JSONB NOT NULL
);
