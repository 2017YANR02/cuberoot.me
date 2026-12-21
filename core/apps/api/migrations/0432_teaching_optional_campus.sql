-- Only newly created campus-free classes can be used without placement.
-- Existing unplaced classes keep their restrictions until explicitly placed.
ALTER TABLE teaching_groups ADD COLUMN campus_optional BOOLEAN NOT NULL DEFAULT FALSE;

CREATE OR REPLACE FUNCTION trg_require_teaching_group_campus() RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    NEW.campus_optional := NEW.campus_id IS NULL;
  ELSIF OLD.campus_id IS NOT NULL AND OLD.campus_id IS DISTINCT FROM NEW.campus_id THEN
    RAISE EXCEPTION 'a placed class cannot change campuses' USING ERRCODE = '23514';
  ELSE
    -- Never activate historical assignments by toggling a flag.
    NEW.campus_optional := OLD.campus_optional AND NEW.campus_id IS NULL;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER teaching_groups_require_campus ON teaching_groups;
CREATE TRIGGER teaching_groups_require_campus
BEFORE INSERT OR UPDATE OF campus_id, campus_optional ON teaching_groups
FOR EACH ROW EXECUTE FUNCTION trg_require_teaching_group_campus();

CREATE OR REPLACE FUNCTION trg_require_teaching_assignment_campus() RETURNS TRIGGER AS $$
DECLARE
  class_campus UUID;
BEGIN
  SELECT campus_id INTO class_campus FROM teaching_groups
  WHERE organization_id = NEW.organization_id AND id = NEW.group_id AND status = 'active'
    AND (campus_id IS NOT NULL OR campus_optional)
  FOR SHARE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'assignment requires an active class' USING ERRCODE = '23514';
  END IF;
  IF TG_TABLE_NAME = 'teacher_assignments' AND class_campus IS NOT NULL THEN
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

CREATE OR REPLACE VIEW teaching_campus_session_teachers AS
SELECT st.*
FROM session_teachers st
JOIN teaching_sessions s ON s.organization_id = st.organization_id AND s.id = st.session_id
WHERE s.direct_booking OR EXISTS (
  SELECT 1 FROM teaching_groups g
  WHERE g.organization_id = s.organization_id AND g.id = s.group_id
    AND (g.campus_optional OR EXISTS (
      SELECT 1 FROM teaching_member_campuses mc
      JOIN teaching_campuses c ON c.organization_id = mc.organization_id AND c.id = mc.campus_id
      WHERE mc.organization_id = g.organization_id AND mc.user_id = st.teacher_user_id
        AND mc.campus_id = g.campus_id AND c.status = 'active'
    ))
);

CREATE OR REPLACE VIEW teaching_campus_assignments AS
SELECT a.*
FROM teacher_assignments a
JOIN teaching_groups g ON g.organization_id = a.organization_id AND g.id = a.group_id
WHERE g.status = 'active' AND (g.campus_optional OR EXISTS (
  SELECT 1 FROM teaching_member_campuses mc
  JOIN teaching_campuses c ON c.organization_id = mc.organization_id AND c.id = mc.campus_id
  WHERE mc.organization_id = g.organization_id AND mc.user_id = a.teacher_user_id
    AND mc.campus_id = g.campus_id AND c.status = 'active'
));

CREATE OR REPLACE VIEW teaching_current_group_invites AS
SELECT i.id, i.organization_id, i.group_id, i.token_hash, i.created_at, i.expires_at,
       o.name AS organization_name, o.slug, c.name AS campus_name, g.name AS group_name
FROM teaching_group_invites i
JOIN organizations o ON o.id = i.organization_id AND o.status = 'active'
JOIN teaching_groups g ON g.organization_id = i.organization_id AND g.id = i.group_id AND g.status = 'active'
LEFT JOIN teaching_campuses c ON c.organization_id = g.organization_id AND c.id = g.campus_id AND c.status = 'active'
JOIN organization_members m ON m.organization_id = i.organization_id AND m.user_id = i.created_by_user_id
WHERE (g.campus_optional OR c.id IS NOT NULL)
  AND i.revoked_at IS NULL AND i.expires_at > clock_timestamp() AND m.status = 'active'
  AND (m.role IN ('owner', 'admin') OR (m.role = 'teacher' AND EXISTS (
    SELECT 1 FROM teaching_campus_assignments a
    WHERE a.organization_id = i.organization_id AND a.group_id = i.group_id AND a.teacher_user_id = m.user_id
      AND a.created_at <= i.created_at AND a.effective_from <= i.created_at
      AND a.effective_from <= clock_timestamp() AND (a.effective_to IS NULL OR a.effective_to > clock_timestamp())
  )));
