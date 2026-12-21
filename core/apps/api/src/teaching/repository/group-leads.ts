import { transactionQuery } from '../../db/connection.js';
import { TeachingApiException } from '../errors.js';
import { groupToJson } from '../serialization/organizations.js';
import type { SetGroupLeadInput, Tx } from '../types.js';

// Include outstanding legacy schedules for managers so a replacement cannot
// silently overwrite a lead they did not see. Others only see their own term.
export function groupFields(organizationScope: boolean): string {
  return `teaching_group.id, teaching_group.campus_id, teaching_group.campus_optional, teaching_group.code, teaching_group.name,
    teaching_group.status, teaching_group.archived_at, teaching_group.created_at, teaching_group.updated_at,
    (SELECT JSONB_AGG(JSONB_BUILD_OBJECT(
      'id', a.id, 'teacher_user_id_snapshot', a.teacher_user_id_snapshot,
      'teacher_display_name_snapshot', a.teacher_display_name_snapshot,
      'effective_from', a.effective_from, 'effective_to', a.effective_to,
      'current', a.effective_from <= statement_timestamp()
    ) ORDER BY a.effective_from, a.id)
    FROM teacher_assignments a
    WHERE a.organization_id = teaching_group.organization_id AND a.group_id = teaching_group.id
      AND a.effective_to IS DISTINCT FROM a.effective_from
      AND (a.effective_to IS NULL OR a.effective_to > statement_timestamp())
      ${organizationScope ? '' : 'AND a.teacher_user_id = ? AND a.effective_from <= statement_timestamp()'}
    ) AS leads`;
}

export async function managedGroup(tx: Tx, organizationId: string, groupId: string) {
  const [group] = await transactionQuery(tx)<Record<string, unknown>>(
    `SELECT ${groupFields(true)} FROM teaching_groups teaching_group
     WHERE teaching_group.organization_id = ? AND teaching_group.id = ?`,
    [organizationId, groupId],
  );
  return groupToJson(group);
}

// The caller holds both organization and class locks. Use the database's exact
// timestamp for both ends of the handover; JS Dates lose sub-millisecond precision.
export async function endGroupLeads(
  tx: Tx, organizationId: string, groupId: string, replacement?: SetGroupLeadInput, placing = false,
) {
  const rows = await tx`
    SELECT id, teacher_user_id, statement_timestamp()::text AS cutover,
           effective_from <= statement_timestamp() AND effective_to IS NULL AS permanent
    FROM teacher_assignments
    WHERE organization_id = ${organizationId} AND group_id = ${groupId}
      AND effective_to IS DISTINCT FROM effective_from
      AND (effective_to IS NULL OR effective_to > statement_timestamp())
    ORDER BY id FOR UPDATE`;
  const ids = rows.map(row => String(row.id));
  if (replacement) {
    const expected = replacement.expectedAssignmentIds;
    if (ids.length !== expected.length || ids.some((id, index) => id !== expected[index])) {
      throw new TeachingApiException('CONFLICT', 409, 'Class lead changed. Refresh before replacing the lead');
    }
    if (!placing && rows.length === 1 && rows[0].permanent && Number(rows[0].teacher_user_id) === replacement.teacherUserId) {
      throw new TeachingApiException('CONFLICT', 409, 'This member is already the class lead');
    }
  }
  const cutover = rows.length ? String(rows[0].cutover) : null;
  if (rows.length) {
    await tx`
      UPDATE teacher_assignments
      SET effective_to = GREATEST(effective_from, ${cutover}::timestamptz)
      WHERE organization_id = ${organizationId} AND group_id = ${groupId} AND id = ANY(${ids}::uuid[])`;
  }
  return { ids, cutover };
}

export async function addGroupLead(
  tx: Tx, organizationId: string, groupId: string, teacherUserId: number, actorId: number, cutover: string | null = null,
) {
  const [lead] = await tx`
    INSERT INTO teacher_assignments (
      organization_id, teacher_user_id, teacher_user_id_snapshot, teacher_display_name_snapshot,
      teacher_role_snapshot, group_id, effective_from, created_by_user_id, created_at
    )
    SELECT m.organization_id, m.user_id, m.user_id, u.display_name, m.role, g.id,
           COALESCE(${cutover}::timestamptz, statement_timestamp()), ${actorId}, statement_timestamp()
    FROM organization_members m
    JOIN app_users u ON u.id = m.user_id
    JOIN teaching_groups g ON g.organization_id = m.organization_id AND g.id = ${groupId}
    LEFT JOIN teaching_campuses c ON c.organization_id = g.organization_id AND c.id = g.campus_id
    WHERE m.organization_id = ${organizationId} AND m.user_id = ${teacherUserId}
      AND m.status = 'active' AND g.status = 'active' AND (g.campus_optional OR c.status = 'active')
      AND (m.role IN ('owner', 'admin') OR (m.role IN ('teacher', 'assistant') AND (g.campus_optional OR EXISTS (
        SELECT 1 FROM teaching_member_campuses mc
        WHERE mc.organization_id = m.organization_id AND mc.user_id = m.user_id AND mc.campus_id = c.id
      ))))
    RETURNING id`;
  if (!lead) throw new TeachingApiException('CONFLICT', 409, 'Choose an active instructor from the class campus');
  return String(lead.id);
}
