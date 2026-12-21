-- Keep the package and its positive charge paired. An explicit null/zero pair
-- records attendance only, including on an approved makeup.
ALTER TABLE attendance_records
  DROP CONSTRAINT attendance_records_billing_shape,
  ADD CONSTRAINT attendance_records_billing_shape CHECK (
    (student_package_id IS NULL AND credit_cost = 0)
    OR (student_package_id IS NOT NULL AND credit_cost BETWEEN 1 AND 1000000)
  );

ALTER TABLE makeup_attempts
  ALTER COLUMN student_package_id DROP NOT NULL,
  DROP CONSTRAINT makeup_attempts_credit_cost_check,
  ADD CONSTRAINT makeup_attempts_billing_shape CHECK (
    (student_package_id IS NULL AND credit_cost = 0)
    OR (student_package_id IS NOT NULL AND credit_cost BETWEEN 1 AND 1000000)
  );

CREATE OR REPLACE FUNCTION trg_validate_makeup_attempt_mutation()
RETURNS TRIGGER AS $$
DECLARE
  source_session teaching_sessions%ROWTYPE;
  target_session teaching_sessions%ROWTYPE;
  source_attendance attendance_records%ROWTYPE;
  target_attendance attendance_records%ROWTYPE;
  target_package student_packages%ROWTYPE;
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'makeup_attempts is auditable and cannot be deleted' USING ERRCODE = '55000';
  END IF;

  IF TG_OP = 'INSERT' AND (
    NEW.created_by_user_id IS NULL
    OR NEW.created_by_user_id_snapshot IS DISTINCT FROM NEW.created_by_user_id
  ) THEN
    RAISE EXCEPTION 'makeup attempt creator live reference must match its snapshot'
      USING ERRCODE = '23514';
  END IF;

  IF TG_OP = 'UPDATE' THEN
    IF NEW.organization_id IS DISTINCT FROM OLD.organization_id
       OR NEW.source_session_id IS DISTINCT FROM OLD.source_session_id
       OR NEW.source_attendance_id IS DISTINCT FROM OLD.source_attendance_id
       OR NEW.target_session_id IS DISTINCT FROM OLD.target_session_id
       OR NEW.target_attendance_id IS DISTINCT FROM OLD.target_attendance_id
       OR NEW.student_id IS DISTINCT FROM OLD.student_id
       OR NEW.student_package_id IS DISTINCT FROM OLD.student_package_id
       OR NEW.credit_cost IS DISTINCT FROM OLD.credit_cost
       OR NEW.reason IS DISTINCT FROM OLD.reason
       OR NEW.created_by_user_id_snapshot IS DISTINCT FROM OLD.created_by_user_id_snapshot
       OR NEW.created_by_display_name_snapshot IS DISTINCT FROM OLD.created_by_display_name_snapshot
       OR NEW.created_by_role_snapshot IS DISTINCT FROM OLD.created_by_role_snapshot
       OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
      RAISE EXCEPTION 'makeup attempt identity and creator snapshot are immutable' USING ERRCODE = '55000';
    END IF;
    IF NEW.created_by_user_id IS DISTINCT FROM OLD.created_by_user_id
       AND NOT (OLD.created_by_user_id IS NOT NULL AND NEW.created_by_user_id IS NULL) THEN
      RAISE EXCEPTION 'makeup attempt actor references can only be cleared by account deletion'
        USING ERRCODE = '55000';
    END IF;
    IF NOT (OLD.status = 'scheduled' AND NEW.status IN ('fulfilled', 'failed', 'cancelled'))
       AND NEW.resolved_by_user_id IS DISTINCT FROM OLD.resolved_by_user_id
       AND NOT (OLD.resolved_by_user_id IS NOT NULL AND NEW.resolved_by_user_id IS NULL) THEN
      RAISE EXCEPTION 'makeup attempt resolver reference cannot be replaced'
        USING ERRCODE = '55000';
    END IF;
    IF OLD.status = 'scheduled' AND NEW.status IN ('fulfilled', 'failed', 'cancelled')
       AND (NEW.resolved_by_user_id IS NULL
         OR NEW.resolved_by_user_id_snapshot IS DISTINCT FROM NEW.resolved_by_user_id) THEN
      RAISE EXCEPTION 'makeup attempt resolver live reference must match its snapshot'
        USING ERRCODE = '23514';
    END IF;
    IF OLD.status <> 'scheduled' OR NEW.status NOT IN ('fulfilled', 'failed', 'cancelled') THEN
      IF NEW.status IS DISTINCT FROM OLD.status
         OR NEW.resolved_by_user_id_snapshot IS DISTINCT FROM OLD.resolved_by_user_id_snapshot
         OR NEW.resolved_by_display_name_snapshot IS DISTINCT FROM OLD.resolved_by_display_name_snapshot
         OR NEW.resolved_by_role_snapshot IS DISTINCT FROM OLD.resolved_by_role_snapshot
         OR NEW.resolution_reason IS DISTINCT FROM OLD.resolution_reason
         OR NEW.resolved_at IS DISTINCT FROM OLD.resolved_at THEN
        RAISE EXCEPTION 'makeup attempt has already reached a terminal state' USING ERRCODE = '55000';
      END IF;
    END IF;
    RETURN NEW;
  END IF;

  PERFORM 1
  FROM teaching_sessions
  WHERE organization_id = NEW.organization_id
    AND id IN (NEW.source_session_id, NEW.target_session_id)
  ORDER BY id
  FOR UPDATE;
  PERFORM 1
  FROM attendance_records
  WHERE organization_id = NEW.organization_id
    AND id IN (NEW.source_attendance_id, NEW.target_attendance_id)
  ORDER BY id
  FOR UPDATE;

  SELECT * INTO source_session FROM teaching_sessions
  WHERE organization_id = NEW.organization_id AND id = NEW.source_session_id;
  SELECT * INTO target_session FROM teaching_sessions
  WHERE organization_id = NEW.organization_id AND id = NEW.target_session_id;
  SELECT * INTO source_attendance FROM attendance_records
  WHERE organization_id = NEW.organization_id AND id = NEW.source_attendance_id;
  SELECT * INTO target_attendance FROM attendance_records
  WHERE organization_id = NEW.organization_id AND id = NEW.target_attendance_id;
  SELECT * INTO target_package FROM student_packages
  WHERE organization_id = NEW.organization_id
    AND id = NEW.student_package_id
    AND student_id = NEW.student_id
  FOR SHARE;

  IF NEW.status <> 'scheduled'
     OR source_session.status NOT IN ('scheduled', 'in_progress', 'completed')
     OR source_attendance.status <> 'excused'
     OR NOT EXISTS (
       SELECT 1 FROM leave_requests
       WHERE organization_id = NEW.organization_id
         AND attendance_id = NEW.source_attendance_id
         AND status = 'approved'
     )
     OR target_session.status <> 'scheduled'
     OR target_session.starts_at <= NOW()
     OR target_session.starts_at <= source_session.ends_at
     OR target_attendance.status <> 'expected'
     OR target_attendance.student_id <> source_attendance.student_id
     OR target_attendance.student_package_id IS DISTINCT FROM source_attendance.student_package_id
     OR target_attendance.credit_cost <> source_attendance.credit_cost
     OR NEW.student_id <> source_attendance.student_id
     OR NEW.student_package_id IS DISTINCT FROM source_attendance.student_package_id
     OR NEW.credit_cost <> source_attendance.credit_cost
     OR (NEW.student_package_id IS NOT NULL AND (
       target_package.id IS NULL
       OR target_package.lifecycle_status <> 'active'
       OR target_package.valid_from > target_session.starts_at
       OR (target_package.valid_until IS NOT NULL
         AND target_package.valid_until <= target_session.starts_at)
     )) THEN
    RAISE EXCEPTION 'makeup attempt does not match an approved leave and future expected target'
      USING ERRCODE = '23514';
  END IF;

  IF EXISTS (
    SELECT 1 FROM makeup_attempts
    WHERE organization_id = NEW.organization_id
      AND (target_attendance_id = NEW.source_attendance_id
        OR source_attendance_id = NEW.target_attendance_id)
  ) THEN
    RAISE EXCEPTION 'nested makeup chains are not allowed' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION trg_validate_makeup_terminal_state()
RETURNS TRIGGER AS $$
DECLARE
  attempt makeup_attempts%ROWTYPE;
  source_session_status VARCHAR(20);
  target_session_status VARCHAR(20);
  target_attendance_status VARCHAR(20);
  consume_count BIGINT;
BEGIN
  FOR attempt IN
    SELECT * FROM makeup_attempts
    WHERE organization_id = NEW.organization_id
      AND (
        (TG_TABLE_NAME = 'makeup_attempts' AND id = NEW.id)
        OR (TG_TABLE_NAME = 'teaching_sessions'
          AND (source_session_id = NEW.id OR target_session_id = NEW.id))
        OR (TG_TABLE_NAME = 'attendance_records' AND target_attendance_id = NEW.id)
      )
  LOOP
    SELECT status INTO source_session_status FROM teaching_sessions
    WHERE organization_id = attempt.organization_id AND id = attempt.source_session_id;
    SELECT status INTO target_session_status FROM teaching_sessions
    WHERE organization_id = attempt.organization_id AND id = attempt.target_session_id;
    SELECT status INTO target_attendance_status FROM attendance_records
    WHERE organization_id = attempt.organization_id AND id = attempt.target_attendance_id;
    SELECT COUNT(*) INTO consume_count FROM lesson_credit_ledger
    WHERE organization_id = attempt.organization_id
      AND attendance_id = attempt.target_attendance_id
      AND entry_type = 'consume';

    IF (attempt.status = 'scheduled' AND NOT (
          source_session_status IN ('scheduled', 'in_progress', 'completed')
          AND target_session_status IN ('scheduled', 'in_progress')
          AND target_attendance_status IN ('expected', 'present', 'late', 'absent', 'excused')
          AND consume_count = 0))
       OR (attempt.status = 'fulfilled' AND NOT (
          target_session_status = 'completed' AND target_attendance_status IN ('present', 'late')
          AND consume_count = CASE WHEN attempt.student_package_id IS NULL THEN 0 ELSE 1 END))
       OR (attempt.status = 'failed' AND NOT (
          target_session_status = 'completed' AND target_attendance_status IN ('absent', 'excused') AND consume_count = 0))
       OR (attempt.status = 'cancelled' AND NOT (
          (target_session_status = 'cancelled' OR EXISTS (
            SELECT 1 FROM teaching_sessions source_session
            WHERE source_session.organization_id = attempt.organization_id
              AND source_session.id = attempt.source_session_id
              AND source_session.status = 'cancelled'
          )) AND consume_count = 0)) THEN
      RAISE EXCEPTION 'makeup attempt status does not match its target fulfilment state'
        USING ERRCODE = '23514';
    END IF;
  END LOOP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
