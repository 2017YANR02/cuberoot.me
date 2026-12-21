-- Internal immutable exercise configurations stay separate from the school's editable library.
ALTER TABLE training_templates ADD COLUMN builtin_key TEXT;
CREATE UNIQUE INDEX uq_training_templates_builtin ON training_templates (organization_id, builtin_key);

CREATE TABLE teaching_smart_cube_attempts (
  organization_id UUID NOT NULL,
  assignment_id UUID NOT NULL,
  student_id UUID NOT NULL,
  solve_id UUID PRIMARY KEY,
  task_version TEXT NOT NULL,
  attempt_index INTEGER NOT NULL CHECK (attempt_index >= 0),
  ms INTEGER NOT NULL CHECK (ms BETWEEN 1 AND 86400000),
  move_count INTEGER NOT NULL CHECK (move_count BETWEEN 2 AND 2000),
  longest_gap_ms INTEGER NOT NULL CHECK (longest_gap_ms BETWEEN 0 AND ms),
  trace_digest TEXT NOT NULL,
  qualified BOOLEAN NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (organization_id, assignment_id, student_id, task_version, attempt_index),
  FOREIGN KEY (organization_id, assignment_id, student_id)
    REFERENCES training_assignment_targets (organization_id, assignment_id, student_id) ON DELETE RESTRICT
);
