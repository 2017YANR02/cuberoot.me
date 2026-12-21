import { hasTeachingPermission, type TeachingPermission } from '@cuberoot/shared/teaching';
import { query } from '../../db/connection.js';
import { withDeniedAccessAudit } from '../access/audit.js';
import {
  accessForRead, asAccess, hasOrganizationCrmScope, requireReportScope, requireSessionScope, requireWritable,
} from '../access/organization.js';
import { ACTIVE_TRAINING_SCOPE_CTE, activeTrainingScopeParams, hasOrganizationTrainingScope } from '../access/student.js';
import { TeachingApiException } from '../errors.js';
import type { TeachingSaasRepository } from '../repository-contract.js';
import { sessionSummaryToJson } from '../serialization/sessions.js';
import type { JsonObject } from '../types.js';
import { VISIBLE_TRAINING_STUDENT_SQL } from '../training/assignments.js';
import { SESSION_SUMMARY_FIELDS } from './sessions.js';

interface DashboardRow extends Record<string, unknown> {
  local_date: string;
  member_count: number | null;
  student_count: number | null;
  group_count: number | null;
  session_count: number | null;
  completed_count: number | null;
  sessions: Record<string, unknown>[];
  pending_leaves: JsonObject | null;
  pending_reviews: JsonObject | null;
  draft_reports: JsonObject | null;
}

// Session assignments are independent of the class and student teaching scopes.
const assignedSession = `AND EXISTS (
  SELECT 1 FROM teaching_campus_session_teachers st
  WHERE st.organization_id = s.organization_id
    AND st.session_id = s.id AND st.teacher_user_id = school.user_id
)`;

export const dashboardRepository: Pick<TeachingSaasRepository, 'getOrganizationDashboard'> = {
  async getOrganizationDashboard(actor, slug, requestId) {
    return withDeniedAccessAudit(actor, slug, 'organization.dashboard', requestId, async () => {
      const access = await accessForRead(actor.userId, slug);
      requireWritable(access);
      const can = (permission: TeachingPermission) => hasTeachingPermission(access.role, permission);
      const allStudents = hasOrganizationCrmScope(access.role);
      const sessionScope = can('session:read') && requireSessionScope(access, 'session:read');
      const leaveScope = can('session:manage') && requireSessionScope(access, 'session:manage');
      const reportScope = can('report:manage') && requireReportScope(access, 'report:manage');
      const reviewScope = can('training:review') && can('training:assignment:read');
      const allReviews = hasOrganizationTrainingScope(access.role);
      const needsAssignments = (!allStudents && (can('student:read') || can('group:read')))
        || reportScope === 'assigned' || (reviewScope && !allReviews);

      // Recheck the membership in the same snapshot as every projection. Only
      // server-defined permission fragments are interpolated into the query.
      const [row] = await query<DashboardRow>(`
        ${needsAssignments ? ACTIVE_TRAINING_SCOPE_CTE + ',' : 'WITH'}
        school AS (
          SELECT o.id, o.slug, o.name, o.timezone, o.status, o.version, m.role, m.user_id,
                 (CURRENT_TIMESTAMP AT TIME ZONE o.timezone)::date AS today
          FROM organizations o
          JOIN organization_members m ON m.organization_id = o.id
          WHERE o.id = ? AND o.slug = ? AND o.status = 'active'
            AND m.user_id = ? AND m.role = ? AND m.status = 'active'
        )
        ${sessionScope ? `, today_sessions AS (
          SELECT s.* FROM teaching_sessions s
          JOIN school ON school.id = s.organization_id
          WHERE s.status <> 'cancelled'
            AND s.starts_at >= (school.today::timestamp AT TIME ZONE school.timezone)
            AND s.starts_at < ((school.today + 1)::timestamp AT TIME ZONE school.timezone)
            ${sessionScope === 'assigned' ? assignedSession : ''}
        )` : ''}
        SELECT school.*, school.today::text AS local_date,
          ${can('member:read') ? '(SELECT COUNT(*)::int FROM organization_members WHERE organization_id = school.id)' : 'NULL'} AS member_count,
          ${!can('student:read') ? 'NULL' : allStudents
            ? '(SELECT COUNT(*)::int FROM student_profiles WHERE organization_id = school.id)'
            : '(SELECT COUNT(*)::int FROM scoped_student_ids)'} AS student_count,
          ${!can('group:read') ? 'NULL' : allStudents
            ? '(SELECT COUNT(*)::int FROM teaching_groups WHERE organization_id = school.id)'
            : '(SELECT COUNT(DISTINCT id)::int FROM scoped_group_ids)'} AS group_count,
          ${sessionScope ? `
            (SELECT COUNT(*)::int FROM today_sessions) AS session_count,
            (SELECT COUNT(*)::int FROM today_sessions WHERE status = 'completed') AS completed_count,
            (SELECT COALESCE(JSONB_AGG(lesson ORDER BY lesson.status = 'in_progress' DESC, lesson.starts_at, lesson.id), '[]'::jsonb)
             FROM (
               SELECT ${SESSION_SUMMARY_FIELDS}
               FROM today_sessions s
               WHERE s.status IN ('scheduled', 'in_progress')
               ORDER BY s.status = 'in_progress' DESC, s.starts_at, s.id LIMIT 5
             ) lesson) AS sessions`
            : "NULL AS session_count, NULL AS completed_count, '[]'::jsonb AS sessions"},
          ${leaveScope ? `(
            SELECT JSONB_BUILD_OBJECT('count', COUNT(*) OVER (), 'sessionId', s.id, 'title', s.title)
            FROM leave_requests lr
            JOIN teaching_sessions s ON s.organization_id = lr.organization_id AND s.id = lr.session_id
            WHERE lr.organization_id = school.id AND lr.status = 'pending'
              AND s.status IN ('scheduled', 'in_progress')
              ${leaveScope === 'assigned' ? assignedSession : ''}
            ORDER BY s.starts_at, lr.created_at, lr.id LIMIT 1
          )` : 'NULL'} AS pending_leaves,
          ${reviewScope ? `(
            SELECT JSONB_BUILD_OBJECT('count', COUNT(*) OVER (), 'assignmentId', a.id, 'studentId', t.student_id, 'title', a.title)
            FROM training_assignment_targets t
            JOIN training_assignments a ON a.organization_id = t.organization_id AND a.id = t.assignment_id
            WHERE t.organization_id = school.id AND t.target_kind = 'student' AND t.evidence_count > 0
              AND a.status IN ('published', 'closed')
              ${allReviews ? '' : 'AND ' + VISIBLE_TRAINING_STUDENT_SQL}
              AND (t.latest_review_revision = 0 OR EXISTS (
                SELECT 1 FROM training_submission_reviews r
                JOIN training_evidence_assignments e ON e.organization_id = r.organization_id
                  AND e.assignment_id = r.assignment_id AND e.student_id = r.student_id
                WHERE r.organization_id = t.organization_id AND r.assignment_id = t.assignment_id
                  AND r.student_id = t.student_id AND r.revision = t.latest_review_revision
                  AND e.created_at > r.created_at
              ))
            ORDER BY t.last_evidence_at, t.id LIMIT 1
          )` : 'NULL'} AS pending_reviews,
          ${reportScope ? `(
            SELECT JSONB_BUILD_OBJECT('count', COUNT(*) OVER (), 'reportId', r.id)
            FROM teaching_weekly_reports r
            WHERE r.organization_id = school.id AND r.status = 'draft'
              ${reportScope === 'assigned' ? `AND r.student_id IN (SELECT id FROM scoped_student_ids)
                AND teaching_can_read_report_week(r.organization_id, school.user_id, r.student_id, r.week_start, r.timezone_snapshot)` : ''}
            ORDER BY r.week_start DESC, r.id LIMIT 1
          )` : 'NULL'} AS draft_reports
        FROM school`, [
        ...(needsAssignments ? activeTrainingScopeParams(access, actor) : []),
        access.id, slug, actor.userId, access.role,
      ]);
      if (!row) throw new TeachingApiException('ORGANIZATION_NOT_FOUND', 404, 'Organization not found');
      return {
        organization: { ...asAccess(row) }, today: row.local_date,
        memberCount: row.member_count, studentCount: row.student_count, groupCount: row.group_count,
        sessionCount: row.session_count, completedCount: row.completed_count,
        sessions: row.sessions.map(sessionSummaryToJson),
        pendingLeaves: row.pending_leaves, pendingReviews: row.pending_reviews, draftReports: row.draft_reports,
      };
    });
  },
};
