import type { Tx } from '../types.js';

// Only hydrate the already authorized page. Daily totals use calendar
// boundaries in the assignment's zone, including 23- and 25-hour days.
export async function pageProgress(tx: Tx, organizationId: string, targetIds: string[]) {
  const result = new Map<string, Record<string, unknown>>();
  if (!targetIds.length) return result;
  const rows = await tx`
    WITH period AS (
      SELECT target.id, target.student_id, target.assignment_id, a.expected_count, a.timezone_snapshot,
        CASE WHEN a.schedule_kind = 'daily'
          THEN (LEAST(statement_timestamp(), a.ends_at - INTERVAL '1 microsecond', a.closed_at - INTERVAL '1 microsecond')
            AT TIME ZONE a.timezone_snapshot)::date
        END AS day,
        v.tool_config ? 'smartCubeTask' AS smart
      FROM training_assignments a JOIN training_template_versions v
        ON v.organization_id = a.organization_id AND v.id = a.template_version_id
      JOIN training_assignment_targets target ON target.organization_id = a.organization_id AND target.assignment_id = a.id
      WHERE a.organization_id = ${organizationId} AND target.id = ANY(${targetIds}::uuid[])
        AND target.target_kind = 'student' AND a.status IN ('published', 'closed')
    ), bounds AS (
      SELECT *, day::timestamp AT TIME ZONE timezone_snapshot AS lo,
        (day + 1)::timestamp AT TIME ZONE timezone_snapshot AS hi FROM period
    ), totals AS (
      SELECT b.id, p.account_user_id IS NOT NULL AS linked, COUNT(e.id)::int AS count,
        COALESCE(SUM(e.duration_ms), 0) AS duration_ms,
        COUNT(e.id) FILTER (WHERE e.success) AS successes,
        MIN(e.result_ms) FILTER (WHERE e.success AND e.result_ms > 0) AS best_ms
      FROM bounds b JOIN student_profiles p ON p.organization_id = ${organizationId} AND p.id = b.student_id
      LEFT JOIN training_evidence_assignments l
        ON l.organization_id = p.organization_id AND l.assignment_id = b.assignment_id AND l.student_id = p.id
      LEFT JOIN training_evidence e ON e.organization_id = l.organization_id AND e.id = l.evidence_id
        AND e.student_id = p.id AND (b.day IS NULL OR (e.occurred_at >= b.lo AND e.occurred_at < b.hi))
      GROUP BY b.id, p.account_user_id
    )
    SELECT t.id, t.linked, t.count, b.day::text AS date,
      CASE WHEN b.smart THEN (
        SELECT COUNT(*)::int FROM teaching_smart_cube_attempts a
        WHERE a.organization_id = ${organizationId} AND a.assignment_id = b.assignment_id AND a.student_id = b.student_id
          AND (b.day IS NULL OR (a.created_at >= b.lo AND a.created_at < b.hi))
      ) ELSE t.count END AS attempts,
      t.count >= b.expected_count AND NOT EXISTS (
        SELECT 1 FROM training_assignment_goal_metrics goal
        WHERE goal.organization_id = ${organizationId} AND goal.assignment_id = b.assignment_id
          AND NOT COALESCE(CASE goal.metric_key
            WHEN 'evidence_count' THEN t.count >= goal.target_value
            WHEN 'duration_ms' THEN t.duration_ms >= goal.target_value
            WHEN 'success_count' THEN t.successes >= goal.target_value
            WHEN 'best_result_ms' THEN t.best_ms <= goal.target_value
            ELSE false END, false)
      ) AS completed
    FROM totals t JOIN bounds b ON b.id = t.id`;
  for (const { id, ...progress } of rows) result.set(String(id), progress);
  return result;
}
