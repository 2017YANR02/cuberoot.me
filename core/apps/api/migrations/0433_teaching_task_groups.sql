-- Student targets have NULL group_id. A non-partial key also supports the
-- selector FK, without changing the one-student-per-assignment constraint.
DROP INDEX uq_training_assignment_targets_group_selector;
CREATE UNIQUE INDEX uq_training_assignment_targets_group_selector
  ON training_assignment_targets (organization_id, assignment_id, group_id);

-- Retain source_group_id as the canonical source. Only additional classes
-- from the original publish instant belong here. Do not infer past rosters.
CREATE TABLE teaching_task_groups (
  organization_id UUID NOT NULL,
  assignment_id UUID NOT NULL,
  student_id UUID NOT NULL,
  group_id UUID NOT NULL,
  PRIMARY KEY (organization_id, assignment_id, student_id, group_id),
  FOREIGN KEY (organization_id, assignment_id, student_id)
    REFERENCES training_assignment_targets (organization_id, assignment_id, student_id) ON DELETE RESTRICT,
  FOREIGN KEY (organization_id, assignment_id, group_id)
    REFERENCES training_assignment_targets (organization_id, assignment_id, group_id) ON DELETE RESTRICT
);

CREATE FUNCTION trg_snapshot_teaching_task_groups() RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO teaching_task_groups (organization_id, assignment_id, student_id, group_id)
  SELECT s.organization_id, s.assignment_id, s.student_id, g.group_id
  FROM training_assignment_targets g
  JOIN student_group_memberships m ON m.organization_id = g.organization_id AND m.group_id = g.group_id
    AND m.effective_from <= NEW.published_at AND (m.effective_to IS NULL OR m.effective_to > NEW.published_at)
  JOIN training_assignment_targets s ON s.organization_id = g.organization_id AND s.assignment_id = g.assignment_id
    AND s.student_id = m.student_id AND s.source_group_id <> g.group_id
  WHERE g.organization_id = NEW.organization_id AND g.assignment_id = NEW.id AND g.target_kind = 'group';
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER training_assignments_snapshot_groups
AFTER UPDATE OF status ON training_assignments
FOR EACH ROW WHEN (OLD.status = 'draft' AND NEW.status = 'published')
EXECUTE FUNCTION trg_snapshot_teaching_task_groups();

CREATE FUNCTION trg_guard_teaching_task_groups() RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP <> 'INSERT' OR pg_trigger_depth() < 2 THEN
    RAISE EXCEPTION 'task groups are frozen at publication' USING ERRCODE = '55000';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER teaching_task_groups_guard
BEFORE INSERT OR UPDATE OR DELETE ON teaching_task_groups
FOR EACH ROW EXECUTE FUNCTION trg_guard_teaching_task_groups();
