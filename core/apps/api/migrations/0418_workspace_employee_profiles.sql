CREATE TABLE workspace_application_links (
  user_id BIGINT PRIMARY KEY REFERENCES app_users(id) ON DELETE CASCADE,
  application_id UUID NOT NULL UNIQUE REFERENCES career_applications(id) ON DELETE CASCADE
);
CREATE TABLE workspace_employee_profiles (
  user_id BIGINT PRIMARY KEY REFERENCES app_users(id) ON DELETE CASCADE,
  payload BYTEA NOT NULL,
  pending BOOLEAN NOT NULL DEFAULT FALSE,
  version INTEGER NOT NULL DEFAULT 1 CHECK (version > 0)
);
ALTER TABLE workspace_project_tasks ALTER COLUMN status SET DEFAULT 'in_progress';
UPDATE workspace_project_tasks SET status='in_progress' WHERE status='proposed';
