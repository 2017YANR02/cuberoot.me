-- Existing sessions keep their original attendance without inferring a class.
ALTER TABLE teaching_sessions
  ADD COLUMN group_id UUID,
  ADD COLUMN group_name_snapshot VARCHAR(160),
  ADD CONSTRAINT teaching_sessions_group_fk
    FOREIGN KEY (organization_id, group_id)
    REFERENCES teaching_groups(organization_id, id) ON DELETE RESTRICT,
  ADD CONSTRAINT teaching_sessions_group_snapshot CHECK (
    (group_id IS NULL AND group_name_snapshot IS NULL)
    OR (group_id IS NOT NULL AND group_name_snapshot IS NOT NULL
      AND group_name_snapshot = BTRIM(group_name_snapshot)
      AND CHAR_LENGTH(group_name_snapshot) BETWEEN 1 AND 160)
  );

CREATE INDEX idx_teaching_sessions_org_group_starts
  ON teaching_sessions (organization_id, group_id, starts_at DESC, id)
  WHERE group_id IS NOT NULL;
