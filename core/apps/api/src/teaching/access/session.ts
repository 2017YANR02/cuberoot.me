import { type TeachingActor } from '../../utils/teaching_platform_assertion.js';
import { sql } from '../../db/connection.js';
import { type Tx, type OrganizationAccess } from '../types.js';
import { requireSessionScope } from './organization.js';
import { touchTrainingRelationLock } from './student.js';
import { ConcealedTeachingPermissionDeniedException, TeachingApiException } from '../errors.js';

export async function lockSessionGroup(
  tx: Tx,
  organizationId: string,
  groupId: string,
  startsAt: string,
  expectedGroupStudentIds: string[],
): Promise<{ groupName: string; campusId: string | null }> {
  // Membership writes take the same set lock in their BEFORE trigger. Read the
  // effective roster only after acquiring it, including for an empty class.
  await touchTrainingRelationLock(tx, organizationId, 'student_group', '*', groupId);
  const [group] = await tx`
    SELECT g.name, g.campus_id FROM teaching_groups g
    WHERE g.organization_id = ${organizationId} AND g.id = ${groupId}
      AND g.status = 'active' AND (g.campus_optional OR EXISTS (
        SELECT 1 FROM teaching_campuses campus
        WHERE campus.organization_id = g.organization_id AND campus.id = g.campus_id
          AND campus.status = 'active' FOR SHARE
      ))
    FOR SHARE OF g`;
  if (!group) throw new TeachingApiException('RESOURCE_NOT_FOUND', 404, 'Active group not found');
  const members = await tx`
    SELECT m.student_id FROM student_group_memberships m
    JOIN student_profiles student
      ON student.organization_id = m.organization_id AND student.id = m.student_id
    WHERE m.organization_id = ${organizationId} AND m.group_id = ${groupId}
      AND student.status = 'active'
      AND m.effective_from <= ${startsAt}::timestamptz
      AND (m.effective_to IS NULL OR m.effective_to > ${startsAt}::timestamptz)
    ORDER BY m.student_id
    FOR SHARE OF student`;
  const expected = new Set(expectedGroupStudentIds);
  if (!members.length || members.length !== expected.size || members.some(row => !expected.has(String(row.student_id)))) {
    throw new TeachingApiException('CONFLICT', 409, 'Class roster changed. Review the class before scheduling.');
  }
  return { groupName: String(group.name), campusId: group.campus_id == null ? null : String(group.campus_id) };
}

export async function lockManagedSession(
  tx: Tx,
  access: OrganizationAccess,
  actor: TeachingActor,
  sessionId: string,
): Promise<Record<string, unknown>> {
  const scope = requireSessionScope(access, 'session:manage');
  const rows = scope === 'organization'
    ? await tx`
        SELECT session.* FROM teaching_sessions session
        WHERE session.organization_id = ${access.id} AND session.id = ${sessionId}
        FOR UPDATE OF session`
    : await tx`
        SELECT session.* FROM teaching_sessions session
        WHERE session.organization_id = ${access.id} AND session.id = ${sessionId}
          AND EXISTS (
            SELECT 1 FROM teaching_campus_session_teachers assigned
            WHERE assigned.organization_id = session.organization_id
              AND assigned.session_id = session.id
              AND assigned.teacher_user_id = ${actor.userId}
          )
        FOR UPDATE OF session`;
  if (rows.length) return rows[0] as Record<string, unknown>;
  if (scope === 'assigned') {
    const existing = await tx`
      SELECT 1 FROM teaching_sessions WHERE organization_id = ${access.id} AND id = ${sessionId}`;
    if (existing.length) throw new ConcealedTeachingPermissionDeniedException('Session not found');
  }
  throw new TeachingApiException('RESOURCE_NOT_FOUND', 404, 'Session not found');
}

export async function lockManagedCancellationGraph(
  tx: Tx,
  access: OrganizationAccess,
  actor: TeachingActor,
  sessionId: string,
): Promise<{
  session: Record<string, unknown>;
}> {
  const scope = requireSessionScope(access, 'session:manage');
  const discoveredAttempts = await tx`
    SELECT source_session_id, target_session_id
    FROM makeup_attempts
    WHERE organization_id = ${access.id} AND status = 'scheduled'
      AND (source_session_id = ${sessionId} OR target_session_id = ${sessionId})
    ORDER BY source_session_id, target_session_id, id`;
  const sessionIds = [...new Set([
    sessionId,
    ...discoveredAttempts.flatMap((row) => [
      String(row.source_session_id),
      String(row.target_session_id),
    ]),
  ])].sort();
  const sessions = await tx`
    SELECT session.* FROM teaching_sessions session
    WHERE session.organization_id = ${access.id} AND session.id IN ${sql(sessionIds)}
    ORDER BY session.id
    FOR UPDATE OF session`;
  const session = sessions.find((row) => String(row.id) === sessionId) as
    | Record<string, unknown>
    | undefined;
  if (!session) {
    throw new TeachingApiException('RESOURCE_NOT_FOUND', 404, 'Session not found');
  }
  if (sessions.length !== sessionIds.length) {
    throw new TeachingApiException('CONFLICT', 409, 'A related makeup session no longer exists');
  }
  if (scope === 'assigned') {
    const assigned = await tx`
      SELECT session_id FROM teaching_campus_session_teachers
      WHERE organization_id = ${access.id} AND session_id IN ${sql(sessionIds)}
        AND teacher_user_id = ${actor.userId}
      ORDER BY session_id, id
      FOR SHARE`;
    if (new Set(assigned.map((row) => String(row.session_id))).size !== sessionIds.length) {
      throw new ConcealedTeachingPermissionDeniedException('Session not found');
    }
  }
  const attempts = await tx`
    SELECT source_session_id, target_session_id FROM makeup_attempts
    WHERE organization_id = ${access.id} AND status = 'scheduled'
      AND (source_session_id = ${sessionId} OR target_session_id = ${sessionId})
    ORDER BY source_session_id, target_session_id, id`;
  const lockedSessionIds = new Set(sessionIds);
  if (attempts.some((row) => (
    !lockedSessionIds.has(String(row.source_session_id))
      || !lockedSessionIds.has(String(row.target_session_id))
  ))) {
    throw new TeachingApiException('CONFLICT', 409, 'Makeup scheduling changed; retry cancellation');
  }
  return { session };
}
