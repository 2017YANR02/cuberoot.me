CREATE TABLE platform_learning_practice_preferences (
  user_id BIGINT PRIMARY KEY REFERENCES app_users(id) ON DELETE CASCADE,
  event_id TEXT NOT NULL CHECK (length(event_id) BETWEEN 1 AND 32)
);

CREATE TABLE platform_timer_assignment_attempts (
  user_id BIGINT NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
  solve_id UUID NOT NULL,
  lesson_id UUID NOT NULL,
  lesson_revision INTEGER NOT NULL,
  task_version UUID NOT NULL,
  ms INTEGER NOT NULL CHECK (ms BETWEEN 1 AND 86400000),
  penalty TEXT NOT NULL CHECK (penalty IN ('ok', '+2', 'dnf')),
  qualified BOOLEAN NOT NULL CHECK (NOT qualified OR penalty <> 'dnf'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
  PRIMARY KEY (user_id, solve_id),
  FOREIGN KEY (lesson_id, lesson_revision)
    REFERENCES platform_lesson_revisions(lesson_id, revision) ON DELETE RESTRICT
);
CREATE INDEX idx_platform_timer_assignment_progress
  ON platform_timer_assignment_attempts(user_id, lesson_id, task_version) INCLUDE (qualified, created_at);
