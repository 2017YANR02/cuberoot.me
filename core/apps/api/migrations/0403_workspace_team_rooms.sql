CREATE TABLE workspace_room_members (
  project_id UUID NOT NULL REFERENCES workspace_project_tasks(id) ON DELETE CASCADE,
  user_id BIGINT NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
  PRIMARY KEY (project_id,user_id)
);
CREATE INDEX workspace_room_members_user ON workspace_room_members(user_id);
CREATE TABLE workspace_room_messages (
  seq BIGSERIAL PRIMARY KEY,
  id UUID NOT NULL UNIQUE,
  project_id UUID NOT NULL REFERENCES workspace_project_tasks(id) ON DELETE CASCADE,
  user_id BIGINT REFERENCES app_users(id) ON DELETE SET NULL,
  body TEXT NOT NULL CHECK (length(body) BETWEEN 1 AND 4000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX workspace_room_messages_project ON workspace_room_messages(project_id,seq);
CREATE TABLE workspace_room_summaries (
  project_id UUID PRIMARY KEY REFERENCES workspace_project_tasks(id) ON DELETE CASCADE,
  body TEXT NOT NULL CHECK (length(body) BETWEEN 1 AND 12000),
  version INTEGER NOT NULL CHECK (version > 0),
  editor BIGINT REFERENCES app_users(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE workspace_weekly_reports (
  user_id BIGINT NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
  week_start DATE NOT NULL CHECK (extract(isodow from week_start)=1),
  status TEXT NOT NULL CHECK (status IN ('draft','submitted')),
  visibility TEXT NOT NULL CHECK (visibility IN ('company','managers')),
  body TEXT NOT NULL CHECK (length(body) BETWEEN 1 AND 12000),
  version INTEGER NOT NULL CHECK (version > 0),
  PRIMARY KEY (user_id,week_start)
);
CREATE INDEX workspace_weekly_reports_week ON workspace_weekly_reports(week_start);
