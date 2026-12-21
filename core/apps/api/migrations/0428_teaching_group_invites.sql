CREATE TABLE teaching_group_invites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL,
  group_id UUID NOT NULL,
  created_by_user_id BIGINT REFERENCES app_users(id) ON DELETE SET NULL,
  token_hash CHAR(64) NOT NULL UNIQUE CHECK (token_hash ~ '^[0-9a-f]{64}$'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp() + INTERVAL '168 hours',
  revoked_at TIMESTAMPTZ,
  CONSTRAINT teaching_group_invites_group_fk
    FOREIGN KEY (organization_id, group_id)
    REFERENCES teaching_groups(organization_id, id) ON DELETE RESTRICT,
  CHECK (expires_at > created_at),
  CHECK (revoked_at IS NULL OR revoked_at >= created_at)
);

CREATE UNIQUE INDEX uq_teaching_group_invites_current
  ON teaching_group_invites (organization_id, group_id) WHERE revoked_at IS NULL;

-- All readers recheck the issuer's authority at redemption time, including
-- campus affiliation and the half-open assignment window.
CREATE VIEW teaching_current_group_invites AS
SELECT i.id, i.organization_id, i.group_id, i.token_hash, i.created_at, i.expires_at,
       o.name AS organization_name, o.slug, c.name AS campus_name, g.name AS group_name
FROM teaching_group_invites i
JOIN organizations o ON o.id = i.organization_id AND o.status = 'active'
JOIN teaching_groups g ON g.organization_id = i.organization_id AND g.id = i.group_id AND g.status = 'active'
JOIN teaching_campuses c ON c.organization_id = g.organization_id AND c.id = g.campus_id AND c.status = 'active'
JOIN organization_members m ON m.organization_id = i.organization_id AND m.user_id = i.created_by_user_id
WHERE i.revoked_at IS NULL AND i.expires_at > clock_timestamp() AND m.status = 'active'
  AND (m.role IN ('owner', 'admin') OR (m.role = 'teacher' AND EXISTS (
    SELECT 1 FROM teaching_campus_assignments a
    WHERE a.organization_id = i.organization_id AND a.group_id = i.group_id AND a.teacher_user_id = m.user_id
      AND a.created_at <= i.created_at AND a.effective_from <= i.created_at
      AND a.effective_from <= clock_timestamp() AND (a.effective_to IS NULL OR a.effective_to > clock_timestamp())
  )));
