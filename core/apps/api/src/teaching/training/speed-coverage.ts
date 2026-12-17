import { SPEED_QUESTION_IDS, isSpeedTrack } from '@cuberoot/shared/teaching';
import type { JsonObject, Tx } from '../types.js';

/** Only aggregate target IDs from the already authorised, paged roster.
 * Both learner and staff pages use this same definition of question coverage.
 * A choice cannot erase an unsuccessful attempt on the virtual cube. */
export async function speedCoverage(tx: Tx, organizationId: string, targetIds: string[]) {
  const result = new Map<string, JsonObject>();
  if (!targetIds.length) return result;
  const rows = await tx`
    SELECT DISTINCT ON (t.id, e.payload->>'questionId', (e.payload->>'choice' IS NULL))
      t.id AS target_id, v.tool_config AS config, e.payload->>'questionId' AS question,
      (e.payload->>'choice' IS NULL) AS by_hand, e.success
    FROM training_assignment_targets t
    JOIN training_assignments a ON a.organization_id = t.organization_id AND a.id = t.assignment_id
    JOIN training_template_versions v ON v.organization_id = a.organization_id AND v.id = a.template_version_id
    JOIN training_evidence_assignments l ON l.organization_id = t.organization_id
      AND l.student_id = t.student_id AND l.assignment_id = t.assignment_id
    JOIN training_evidence e ON e.organization_id = l.organization_id
      AND e.student_id = l.student_id AND e.id = l.evidence_id
    WHERE t.organization_id = ${organizationId} AND t.id = ANY(${targetIds}::uuid[])
      AND t.target_kind = 'student' AND v.source = 'predict'
      AND e.payload->>'speedTrack' = v.tool_config->>'speedTrack'
    ORDER BY t.id, e.payload->>'questionId', (e.payload->>'choice' IS NULL), e.occurred_at DESC, e.id DESC`;
  const groups = new Map<string, (typeof rows)[number][]>();
  for (const row of rows) {
    const key = String(row.target_id);
    const group = groups.get(key);
    if (group) group.push(row);
    else groups.set(key, [row]);
  }
  for (const [targetId, group] of groups) {
    const config = group[0].config;
    const track = config?.speedTrack;
    if (!isSpeedTrack(track)) continue;
    const assigned = SPEED_QUESTION_IDS[track].filter(id =>
      !Array.isArray(config.questionIds) || config.questionIds.includes(id));
    const tried = new Set(group.map(item => String(item.question)));
    const retries = group.filter(item => !item.success);
    const firstMissing = assigned.find(id => !tried.has(id));
    const retry = retries.find(item => item.by_hand) ?? retries[0];
    result.set(targetId, {
      tried: tried.size, retry: new Set(retries.map(item => item.question)).size,
      ...(firstMissing ? { next: firstMissing } : retry
        ? { next: String(retry.question), nextMode: retry.by_hand ? 'turn' : 'plan' } : {}),
    });
  }
  return result;
}
