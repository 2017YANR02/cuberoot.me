import { platformTaskQualifies, type PlatformTimerAssignment } from '@cuberoot/shared/platform';
import { isTeachingSmartTask } from '@cuberoot/shared/teaching';
import { sql } from '../../db/connection.js';
import { PlatformApiError } from '../../platform/errors.js';
import { readContinuityTrace, verifyContinuity, withContinuityScramble } from '../../platform/learning/lesson-continuity.js';
import { withDeniedAccessAudit } from '../access/audit.js';
import { boundSelfStudentForUpdate } from '../access/learner.js';
import { sha256, stableJson } from '../encoding.js';
import { ConcealedTeachingPermissionDeniedException, TeachingApiException, crmConflict } from '../errors.js';
import type { TeachingSaasRepository } from '../repository-contract.js';
import { iso } from '../serialization/common.js';
import { consumeMutationAttempt } from '../transactions.js';

export const smartCubeRepository: Pick<TeachingSaasRepository, 'smartCubeTask'> = {
  async smartCubeTask(actor, slug, assignmentId, requestId, input) {
    return withDeniedAccessAudit(actor, slug, 'training.smart-cube.self', requestId, async () => {
      if (input) await consumeMutationAttempt(actor.userId, 'training-smart-cube', 240, '1 minute');
      try {
        return await sql.begin(async tx => {
          // At READ COMMITTED, the count below sees the prior round committed by
          // any concurrent request that held this same student's row lock.
          const student = await boundSelfStudentForUpdate(tx, actor.userId, slug);
          const { organizationId, studentId } = student;
          const [row] = await tx`
            SELECT a.title, a.template_version_id, a.schedule_kind, a.timezone_snapshot,
              a.expected_count, v.tool_config
            FROM training_assignment_targets t
            JOIN training_assignments a ON a.organization_id = t.organization_id AND a.id = t.assignment_id
            JOIN training_template_versions v ON v.organization_id = a.organization_id AND v.id = a.template_version_id
            WHERE t.organization_id = ${organizationId} AND t.student_id = ${studentId}
              AND t.assignment_id = ${assignmentId} AND t.target_kind = 'student'
              AND a.status = 'published' AND v.source = 'timer' AND v.activity = 'solve'
            ${input ? tx`FOR UPDATE OF a, t` : tx`FOR SHARE OF a`}`;
          const timerTask = row?.tool_config?.smartCubeTask;
          if (!row || !isTeachingSmartTask(timerTask) || timerTask.targetCount !== row.expected_count) {
            throw new ConcealedTeachingPermissionDeniedException('Training assignment not found');
          }
          // Capture one instant after acquiring the locks, including at local midnight.
          const [clock] = await tx`
            WITH instant AS MATERIALIZED (SELECT clock_timestamp() AS ts)
            SELECT ts::text AS occurred_at, (ts AT TIME ZONE ${row.timezone_snapshot})::date::text AS day
            FROM instant CROSS JOIN training_assignments a
            WHERE a.organization_id = ${organizationId} AND a.id = ${assignmentId}
              AND ts >= a.starts_at AND (a.ends_at IS NULL OR ts < a.ends_at)`;
          if (!clock) throw new TeachingApiException('CONFLICT', 409, 'Training assignment is outside its practice window');
          // Progress belongs to the learner profile across account relinking.
          // withContinuityScramble still binds each challenge to the current login.
          const taskVersion = sha256(JSON.stringify([
            organizationId, assignmentId, row.template_version_id, studentId,
            row.schedule_kind === 'daily' ? clock.day : null,
          ]));
          if (input && input.taskVersion !== taskVersion) {
            throw new TeachingApiException('CONFLICT', 409, 'The practice period has changed');
          }
          const [progress] = await tx`
            SELECT count(*)::int AS attempts, count(*) FILTER (WHERE qualified)::int AS passed,
                   max(created_at) FILTER (WHERE qualified) AS last_pass
            FROM teaching_smart_cube_attempts
            WHERE organization_id = ${organizationId} AND assignment_id = ${assignmentId}
              AND student_id = ${studentId} AND task_version = ${taskVersion}`;
          function snapshot(attemptCount: number, qualifiedCount: number, lastPass: unknown): PlatformTimerAssignment {
            const completed = qualifiedCount >= timerTask.targetCount;
            return withContinuityScramble({
              lessonId: assignmentId, courseId: slug, titleZh: row.title, titleEn: row.title, timerTask,
              taskVersion, attemptCount, qualifiedCount, completed, completedAt: completed ? iso(lastPass) : null,
              completionMethod: completed ? 'automatic' : null,
            }, actor.userId);
          }
          const task = snapshot(progress.attempts, progress.passed, progress.last_pass);
          if (!input) return { task };
          const { ms, solveId } = input;
          const trace = readContinuityTrace(input.trace, ms);
          if (trace.attemptIndex === undefined) throw new TeachingApiException('INVALID_INPUT', 400, 'Missing round');
          const [existing] = await tx`
            SELECT attempt_index, trace_digest, ms FROM teaching_smart_cube_attempts
            WHERE solve_id = ${solveId} AND organization_id = ${organizationId} AND assignment_id = ${assignmentId}
              AND student_id = ${studentId} AND task_version = ${taskVersion}`;
          if (existing) {
            if (existing.attempt_index !== trace.attemptIndex || existing.trace_digest !== trace.digest || existing.ms !== ms) {
              throw new TeachingApiException('CONFLICT', 409, 'Solve already recorded with different data');
            }
            return { task };
          }
          if (task.completed) throw new TeachingApiException('CONFLICT', 409, 'Training assignment already completed');
          verifyContinuity(task, trace);
          const qualified = platformTaskQualifies(timerTask, { ms, penalty: 'ok' }, trace.moveTimesMs);
          await tx`
            INSERT INTO teaching_smart_cube_attempts (
              organization_id, assignment_id, student_id, solve_id, task_version, attempt_index, ms,
              move_count, longest_gap_ms, trace_digest, qualified, created_at
            ) VALUES (
              ${organizationId}, ${assignmentId}, ${studentId}, ${solveId}, ${taskVersion}, ${task.attemptCount}, ${ms},
              ${trace.moveCount}, ${trace.longestGapMs}, ${trace.digest}, ${qualified}, ${clock.occurred_at}
            )`;
          if (qualified) {
            const payload = { event: timerTask.eventId, drill: timerTask.drill ?? 'full',
              moveCount: trace.moveCount, longestGapMs: trace.longestGapMs, estimatedTime: !!trace.estimatedTime, traceDigest: trace.digest };
            const metrics = { success: true, resultMs: ms };
            const hash = sha256(stableJson({ taskVersion, solveId, payload, metrics }));
            const [evidence] = await tx`
              INSERT INTO training_evidence (
                organization_id, student_id, source, source_event_id, payload_sha256, trust_level, occurred_at,
                timezone_snapshot, local_date, activity, duration_ms, result_ms, success, metrics, payload_version,
                payload, submitted_by_user_id
              ) VALUES (
                ${organizationId}, ${studentId}, 'timer', ${'smart-cube:' + solveId}, ${hash},
                'server_challenge_recomputed', ${clock.occurred_at}, ${student.organizationTimezone}, ${clock.day},
                'solve', ${ms}, ${ms}, TRUE, ${sql.json(metrics)}, 1, ${sql.json(payload)}, ${actor.userId}
              ) RETURNING id`;
            await tx`
              INSERT INTO training_evidence_assignments (organization_id, evidence_id, assignment_id, student_id)
              VALUES (${organizationId}, ${evidence.id}, ${assignmentId}, ${studentId})`;
          }
          return { task: snapshot(task.attemptCount + 1, task.qualifiedCount + Number(qualified), clock.occurred_at) };
        });
      } catch (error) {
        if (error instanceof PlatformApiError) {
          if (error.status === 409) throw new TeachingApiException('CONFLICT', 409, error.message);
          throw new TeachingApiException('EVIDENCE_INVALID', 400, error.message);
        }
        crmConflict(error, 'Smart cube attempt could not be saved');
      }
    });
  },
};
