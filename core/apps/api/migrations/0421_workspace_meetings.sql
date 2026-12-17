CREATE TABLE workspace_meetings (
  id UUID PRIMARY KEY,
  title TEXT NOT NULL,
  meeting_at BIGINT NOT NULL,
  attendees INTEGER[] NOT NULL CHECK (cardinality(attendees) > 0),
  all_hands BOOLEAN NOT NULL,
  share_url TEXT NOT NULL UNIQUE,
  archive_html TEXT NOT NULL,
  search_text TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  created_by INTEGER NOT NULL REFERENCES workspace_members(id),
  updated_by INTEGER NOT NULL REFERENCES workspace_members(id),
  updated_at BIGINT NOT NULL,
  version INTEGER NOT NULL DEFAULT 1
);
CREATE INDEX workspace_meetings_date ON workspace_meetings (meeting_at DESC, id);
