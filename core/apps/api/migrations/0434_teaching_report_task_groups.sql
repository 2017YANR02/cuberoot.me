-- A directly named student may also belong to a selected class.
CREATE OR REPLACE FUNCTION trg_snapshot_teaching_task_groups() RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO teaching_task_groups (organization_id, assignment_id, student_id, group_id)
  SELECT s.organization_id, s.assignment_id, s.student_id, g.group_id
  FROM training_assignment_targets g
  JOIN student_group_memberships m ON m.organization_id = g.organization_id AND m.group_id = g.group_id
    AND m.effective_from <= NEW.published_at AND (m.effective_to IS NULL OR m.effective_to > NEW.published_at)
  JOIN training_assignment_targets s ON s.organization_id = g.organization_id AND s.assignment_id = g.assignment_id
    AND s.student_id = m.student_id AND s.source_group_id IS DISTINCT FROM g.group_id
  WHERE g.organization_id = NEW.organization_id AND g.assignment_id = NEW.id AND g.target_kind = 'group';
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- A weekly report includes all classes recorded when each task was published.
CREATE OR REPLACE FUNCTION teaching_can_read_report_week(
  p_org UUID, p_teacher BIGINT, p_student UUID, p_week DATE, p_zone TEXT
) RETURNS BOOLEAN LANGUAGE SQL STABLE AS $$
  WITH bounds AS (
    SELECT p_week::timestamp AT TIME ZONE p_zone AS lo,
           (p_week + 7)::timestamp AT TIME ZONE p_zone AS hi
  ), weekly_targets AS (
    SELECT t.assignment_id, t.source_group_id
    FROM training_assignment_targets t
    JOIN training_assignments a ON a.organization_id = t.organization_id AND a.id = t.assignment_id
    CROSS JOIN bounds b
    WHERE t.organization_id = p_org AND t.student_id = p_student AND t.target_kind = 'student'
      AND a.status IN ('published', 'closed')
      AND a.starts_at < b.hi AND (a.ends_at IS NULL OR a.ends_at > b.lo)
  ), contributing_groups AS (
    SELECT s.group_id
    FROM attendance_records a
    JOIN teaching_sessions s ON s.organization_id = a.organization_id AND s.id = a.session_id
    CROSS JOIN bounds b
    WHERE a.organization_id = p_org AND a.student_id = p_student
      AND s.starts_at >= b.lo AND s.starts_at < b.hi
    UNION
    SELECT source_group_id FROM weekly_targets WHERE source_group_id IS NOT NULL
    UNION
    SELECT extra.group_id
    FROM weekly_targets t
    JOIN teaching_task_groups extra ON extra.organization_id = p_org
      AND extra.assignment_id = t.assignment_id AND extra.student_id = p_student
  )
  SELECT NOT EXISTS (
    SELECT 1 FROM contributing_groups cg WHERE NOT EXISTS (
      SELECT 1 FROM teaching_campus_assignments ca
      WHERE ca.organization_id = p_org AND ca.teacher_user_id = p_teacher AND ca.group_id = cg.group_id
        AND ca.effective_from <= NOW() AND (ca.effective_to IS NULL OR ca.effective_to > NOW())
    )
  )
$$;
