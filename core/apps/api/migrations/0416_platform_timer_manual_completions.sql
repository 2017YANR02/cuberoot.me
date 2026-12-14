-- A manual completion is not a solve and never changes the measured totals.
CREATE TABLE platform_timer_manual_completions (
  user_id BIGINT NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
  lesson_id UUID NOT NULL,
  task_version UUID NOT NULL,
  lesson_revision INTEGER NOT NULL,
  completed_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
  PRIMARY KEY (user_id, lesson_id, task_version),
  FOREIGN KEY (lesson_id, lesson_revision)
    REFERENCES platform_lesson_revisions(lesson_id, revision) ON DELETE RESTRICT
);
