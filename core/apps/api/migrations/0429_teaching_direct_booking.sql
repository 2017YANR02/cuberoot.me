-- Only explicitly scheduled direct lessons grant access without a campus.
-- Older ungrouped lessons retain their existing manager-only scope.
ALTER TABLE teaching_sessions
  ADD COLUMN direct_booking BOOLEAN NOT NULL DEFAULT FALSE,
  ADD CONSTRAINT teaching_sessions_direct_booking CHECK (NOT direct_booking OR group_id IS NULL);

CREATE OR REPLACE VIEW teaching_campus_session_teachers AS
SELECT st.*
FROM session_teachers st
JOIN teaching_sessions s ON s.organization_id = st.organization_id AND s.id = st.session_id
WHERE s.direct_booking OR EXISTS (
  SELECT 1 FROM teaching_groups g
  JOIN teaching_member_campuses mc ON mc.organization_id = g.organization_id
    AND mc.user_id = st.teacher_user_id AND mc.campus_id = g.campus_id
  JOIN teaching_campuses c ON c.organization_id = g.organization_id AND c.id = g.campus_id
  WHERE g.organization_id = s.organization_id AND g.id = s.group_id AND c.status = 'active'
);
