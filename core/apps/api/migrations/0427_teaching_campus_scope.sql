-- Existing records need explicit placement. Never infer authority from a
-- legacy teacher assignment or from a session's attendance.
CREATE TABLE teaching_member_campuses (
  organization_id UUID NOT NULL,
  user_id BIGINT NOT NULL,
  campus_id UUID NOT NULL,
  PRIMARY KEY (organization_id, user_id, campus_id),
  CONSTRAINT teaching_member_campuses_member_fk
    FOREIGN KEY (organization_id, user_id)
    REFERENCES organization_members(organization_id, user_id) ON DELETE CASCADE,
  CONSTRAINT teaching_member_campuses_campus_fk
    FOREIGN KEY (organization_id, campus_id)
    REFERENCES teaching_campuses(organization_id, id) ON DELETE RESTRICT
);

CREATE INDEX idx_teaching_member_campuses_campus
  ON teaching_member_campuses (organization_id, campus_id);

-- CRM and training readers still apply their own effective time, role and
-- student filters. The underlying table remains available for history/revocation.
-- Roster access follows current campus bindings. Historical teacher snapshots
-- remain on session_teachers and are still visible to organization managers.
CREATE VIEW teaching_campus_session_teachers AS
SELECT st.*
FROM session_teachers st
JOIN teaching_sessions s ON s.organization_id = st.organization_id AND s.id = st.session_id
JOIN teaching_groups g ON g.organization_id = s.organization_id AND g.id = s.group_id
JOIN teaching_member_campuses mc ON mc.organization_id = st.organization_id
  AND mc.user_id = st.teacher_user_id AND mc.campus_id = g.campus_id
JOIN teaching_campuses c ON c.organization_id = g.organization_id AND c.id = g.campus_id
WHERE c.status = 'active';

CREATE VIEW teaching_campus_assignments AS
SELECT a.*
FROM teacher_assignments a
JOIN teaching_groups g ON g.organization_id = a.organization_id AND g.id = a.group_id
JOIN teaching_member_campuses mc ON mc.organization_id = a.organization_id
  AND mc.user_id = a.teacher_user_id AND mc.campus_id = g.campus_id
JOIN teaching_campuses c ON c.organization_id = g.organization_id AND c.id = g.campus_id
WHERE g.status = 'active' AND c.status = 'active';

-- Weekly reports are a single school-wide snapshot. Never expose a partial
-- report as complete or let a teacher publish another class's feedback.
CREATE FUNCTION teaching_can_read_report_week(
  p_org UUID, p_teacher BIGINT, p_student UUID, p_week DATE, p_zone TEXT
) RETURNS BOOLEAN LANGUAGE SQL STABLE AS $$
  WITH bounds AS (
    SELECT p_week::timestamp AT TIME ZONE p_zone AS lo,
           (p_week + 7)::timestamp AT TIME ZONE p_zone AS hi
  ), contributing_groups AS (
    SELECT s.group_id
    FROM attendance_records a
    JOIN teaching_sessions s ON s.organization_id = a.organization_id AND s.id = a.session_id
    CROSS JOIN bounds b
    WHERE a.organization_id = p_org AND a.student_id = p_student
      AND s.starts_at >= b.lo AND s.starts_at < b.hi
    UNION
    SELECT t.source_group_id
    FROM training_assignment_targets t
    JOIN training_assignments a ON a.organization_id = t.organization_id AND a.id = t.assignment_id
    CROSS JOIN bounds b
    WHERE t.organization_id = p_org AND t.student_id = p_student AND t.target_kind = 'student'
      AND t.source_group_id IS NOT NULL AND a.status IN ('published', 'closed')
      AND a.starts_at < b.hi AND (a.ends_at IS NULL OR a.ends_at > b.lo)
  )
  SELECT NOT EXISTS (
    SELECT 1 FROM contributing_groups cg WHERE NOT EXISTS (
      SELECT 1 FROM teaching_campus_assignments ca
      WHERE ca.organization_id = p_org AND ca.teacher_user_id = p_teacher AND ca.group_id = cg.group_id
        AND ca.effective_from <= NOW() AND (ca.effective_to IS NULL OR ca.effective_to > NOW())
    )
  )
$$;

CREATE FUNCTION trg_validate_teaching_member_campus() RETURNS TRIGGER AS $$
BEGIN
  PERFORM 1 FROM organization_members m
  JOIN teaching_campuses c ON c.organization_id = m.organization_id
  WHERE m.organization_id = NEW.organization_id AND m.user_id = NEW.user_id
    AND m.status = 'active' AND m.role IN ('teacher', 'assistant')
    AND c.id = NEW.campus_id AND c.status = 'active'
  FOR SHARE OF m, c;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'campus binding requires an active instructor and campus' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER teaching_member_campuses_validate
BEFORE INSERT OR UPDATE ON teaching_member_campuses
FOR EACH ROW EXECUTE FUNCTION trg_validate_teaching_member_campus();

CREATE FUNCTION trg_guard_teaching_campus_members() RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status = 'archived' AND EXISTS (
    SELECT 1 FROM teaching_member_campuses mc
    WHERE mc.organization_id = NEW.organization_id AND mc.campus_id = NEW.id
  ) THEN
    RAISE EXCEPTION 'campus still has instructors' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER teaching_campuses_guard_members
BEFORE UPDATE OF status ON teaching_campuses
FOR EACH ROW EXECUTE FUNCTION trg_guard_teaching_campus_members();

-- Existing unplaced classes can be assigned once. Reassigning a placed
-- class would silently move its teachers, roster and session history.
CREATE FUNCTION trg_require_teaching_group_campus() RETURNS TRIGGER AS $$
BEGIN
  IF NEW.campus_id IS NULL OR (TG_OP = 'UPDATE' AND OLD.campus_id IS NOT NULL
      AND OLD.campus_id IS DISTINCT FROM NEW.campus_id) THEN
    RAISE EXCEPTION 'class requires a permanent campus' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER teaching_groups_require_campus
BEFORE INSERT OR UPDATE OF campus_id ON teaching_groups
FOR EACH ROW EXECUTE FUNCTION trg_require_teaching_group_campus();

CREATE FUNCTION trg_require_teaching_assignment_campus() RETURNS TRIGGER AS $$
DECLARE
  class_campus UUID;
BEGIN
  SELECT campus_id INTO class_campus FROM teaching_groups
  WHERE organization_id = NEW.organization_id AND id = NEW.group_id AND status = 'active'
  FOR SHARE;
  IF class_campus IS NULL THEN
    RAISE EXCEPTION 'assignment requires a class at an active campus' USING ERRCODE = '23514';
  END IF;
  IF TG_TABLE_NAME = 'teacher_assignments' THEN
    PERFORM 1 FROM organization_members m
    WHERE m.organization_id = NEW.organization_id AND m.user_id = NEW.teacher_user_id
      AND (m.role IN ('owner', 'admin') OR EXISTS (
        SELECT 1 FROM teaching_member_campuses mc
        WHERE mc.organization_id = m.organization_id AND mc.user_id = m.user_id
          AND mc.campus_id = class_campus
      ))
    FOR SHARE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'instructor is not assigned to the class campus' USING ERRCODE = '23514';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER student_group_memberships_validate_campus
BEFORE INSERT ON student_group_memberships
FOR EACH ROW EXECUTE FUNCTION trg_require_teaching_assignment_campus();
CREATE TRIGGER teacher_assignments_validate_campus
BEFORE INSERT ON teacher_assignments
FOR EACH ROW EXECUTE FUNCTION trg_require_teaching_assignment_campus();
