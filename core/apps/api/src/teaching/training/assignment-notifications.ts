import type { Tx } from '../types.js';

type Delivery = { assignmentId: string; studentIds: string[] } | { studentId: string };

/** Called after freezing the class roster or accepting a student account link. */
export async function notifyAssignedStudents(tx: Tx, organizationId: string, delivery: Delivery) {
  const studentIds = 'studentId' in delivery ? [delivery.studentId] : delivery.studentIds;
  // Both callers hold the student locks under REPEATABLE READ. If publication
  // commits while a binding waits, its older snapshot would miss the new task.
  // Write the same revision in both transactions so the waiter retries.
  await tx`
    INSERT INTO teaching_relation_locks (organization_id, relation_kind, subject_key, target_key)
    SELECT ${organizationId}, 'training_evidence', 'homework-notification', id::text
    FROM unnest(${studentIds}::uuid[]) AS profiles(id) ORDER BY id
    ON CONFLICT (organization_id, relation_kind, subject_key, target_key)
    DO UPDATE SET revision = teaching_relation_locks.revision + 1, touched_at = clock_timestamp()`;

  // Only a linked student can launch homework. Guardians, classmates added
  // after publication and the rest of the school's staff are not recipients.
  await tx`
    INSERT INTO notifications (user_key, kind, actor_key, actor_name, title, excerpt, link, dedupe_key)
    SELECT COALESCE(NULLIF(learner.wca_id, ''), 'u' || learner.id::text),
           'teaching_message', COALESCE(NULLIF(teacher.wca_id, ''), 'u' || teacher.id::text, ''),
           LEFT(COALESCE(NULLIF(teacher.display_name, ''), school.name), 100),
           a.title, school.name, '/training/' || school.slug || '?start=' || a.id::text,
           'teaching-homework:' || a.id::text
    FROM training_assignment_targets t
    JOIN training_assignments a ON a.organization_id = t.organization_id AND a.id = t.assignment_id
    JOIN organizations school ON school.id = a.organization_id AND school.status = 'active'
    JOIN student_profiles s ON s.organization_id = t.organization_id AND s.id = t.student_id AND s.status = 'active'
    JOIN app_users learner ON learner.id = s.account_user_id AND learner.merged_into_user_id IS NULL
    LEFT JOIN app_users teacher ON teacher.id = a.published_by_user_id
    WHERE t.organization_id = ${organizationId} AND t.target_kind = 'student'
      AND ${'assignmentId' in delivery ? tx`t.assignment_id = ${delivery.assignmentId}` : tx`t.student_id = ${delivery.studentId}`}
      AND a.status = 'published' AND (a.ends_at IS NULL OR a.ends_at > clock_timestamp())
    ON CONFLICT (user_key, kind, dedupe_key) WHERE dedupe_key IS NOT NULL DO NOTHING`;
}
