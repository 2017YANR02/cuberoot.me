import { withContinuityScramble, readContinuityTrace, verifyContinuity } from './lesson-continuity.js';
import type { Hono } from 'hono';
import { z } from 'zod';
import {
  PLATFORM_COURSE_EVENT_IDS, isPlatformTimerTask, platformTaskQualifies, platformTaskRequiresTrace, type PlatformTimerAssignment,
} from '@cuberoot/shared/platform';
import { isAssessmentSolve } from '@cuberoot/shared/timer/stage-assessment';
import { requirePlatformActor, type PlatformActor } from '../auth.js';
import {
  publicCourse, CURRENT_COURSE_GRANT_PREDICATE, courseEntitlementPredicate, platformDb, platformQuery, sendMutation, withIdempotency, type PlatformDb,
} from '../db.js';
import { badRequest, conflict, forbidden, notFound } from '../errors.js';
import { privateNoStore } from '../http.js';
import { enumField, idempotencyKey, readJsonObject } from '../validation.js';

const uuid = z.uuid();
const manualCompletion = z.strictObject({ taskVersion: uuid, completionMethod: z.literal('manual') });

function lessonUuid(value: string) {
  if (!uuid.safeParse(value).success) badRequest('Invalid lessonId');
  return value.toLowerCase();
}

type AssignmentRow = {
  lessonId: string; courseId: string; titleZh: string; titleEn: string; revision: number; hasVideo: boolean;
  courseTitleZh: string; courseTitleEn: string; taskIndex: number; taskCount: number;
  taskVersion: string; timerTask: unknown; qualifiedCount: number; attemptCount: number;
  untracedCount: number; lastQualifiedAt: Date | null; manualAt: Date | null; allowed: boolean; isPublic: boolean;
};

const ACTIVITY_ORDER = 'studied.last_activity DESC, course.id, lesson.ordinal, lesson.id, task.ordinal';
const PUBLISHED_LESSON = `course.status IN ('published','unlisted')
      AND lesson.status='published' AND lr.status='published'`;

// Enrollment discovers the lessons. The per-lesson access check below still
// applies to each one, including grants restricted to part of the course.
function assignmentSource({ lessonId, taskVersion, signals }: { lessonId?: string; taskVersion?: string; signals?: boolean }) {
  return `
    FROM platform_lessons lesson
    JOIN platform_courses course ON course.id=lesson.course_id
    JOIN platform_course_revisions cr ON cr.course_id=course.id AND cr.revision=course.current_revision
    JOIN platform_lesson_revisions lr ON lr.lesson_id=lesson.id AND lr.revision=lesson.current_revision
    CROSS JOIN LATERAL (
      SELECT ${publicCourse('course')} AS distributed,
        ${courseEntitlementPredicate('lesson.course_id', 'lesson.id')} AS entitled
    ) access
    ${lessonId ? '' : `JOIN (
      SELECT lesson_id, MAX(touched) AS last_activity FROM (
        SELECT lesson_id, updated_at AS touched FROM platform_lesson_progress
        WHERE user_id=$1 AND (status IN ('in_progress','completed') OR progress_bps>0 OR position_seconds>0)
        UNION ALL
        ${signals ? 'SELECT lesson_id, touched FROM attempts' :
          'SELECT lesson_id, created_at FROM platform_timer_assignment_attempts WHERE user_id=$1'}
        UNION ALL
        SELECT lesson_id, completed_at FROM platform_timer_manual_completions WHERE user_id=$1
        UNION ALL
        SELECT l.id, e.updated_at FROM platform_course_entitlements e
          JOIN platform_lessons l ON l.course_id=e.course_id
          WHERE e.user_id=$1 AND ${CURRENT_COURSE_GRANT_PREDICATE}
      ) activity GROUP BY lesson_id
    ) studied ON studied.lesson_id=lesson.id`}
    CROSS JOIN LATERAL (
      SELECT CASE WHEN jsonb_typeof(lr.body_zh->'timerTasks')='array' THEN lr.body_zh->'timerTasks'
        WHEN lr.body_zh ? 'timerTask' THEN jsonb_build_array(jsonb_build_object(
          'timerTask', lr.body_zh->'timerTask', 'taskVersion', lr.body_zh->'timerTaskVersion'))
        ELSE '[]'::jsonb END AS entries
    ) tasks
    LEFT JOIN LATERAL jsonb_array_elements(tasks.entries) WITH ORDINALITY task(entry, ordinal)
      ON ${taskVersion ? "task.entry->>'taskVersion'=$4" : 'true'}
    LEFT JOIN platform_timer_manual_completions manual
      ON manual.user_id=$1 AND manual.lesson_id=lesson.id AND manual.task_version::text=task.entry->>'taskVersion'
  `;
}

// Entry needs the first pending public task in dashboard order. Skills only
// needs completed public lessons for one event. Neither needs titles, trace
// statistics or playback data. Reuse the per-version totals for activity.
export async function readPublicTaskSignals(db: PlatformDb, actor: PlatformActor, completedEvent?: string) {
  type Signal = Pick<AssignmentRow, 'lessonId' | 'timerTask' | 'taskVersion' | 'qualifiedCount' | 'manualAt'>;
  const rows = await platformQuery<Signal>(db, `
    WITH attempts AS MATERIALIZED (
      SELECT lesson_id, task_version::text AS version, MAX(created_at) AS touched,
        COUNT(*) FILTER (WHERE qualified)::int AS qualified
      FROM platform_timer_assignment_attempts WHERE user_id=$1
      GROUP BY lesson_id, task_version
    )
    SELECT lesson.id::text AS "lessonId", task.entry->'timerTask' AS "timerTask",
      task.entry->>'taskVersion' AS "taskVersion", manual.completed_at AS "manualAt",
      COALESCE(attempts.qualified,0) AS "qualifiedCount"
    ${assignmentSource({ signals: true })}
    LEFT JOIN attempts ON attempts.lesson_id=lesson.id AND attempts.version=task.entry->>'taskVersion'
    WHERE ${PUBLISHED_LESSON}
      AND lr.body_zh ?| ARRAY['timerTask','timerTasks']
      AND access.distributed AND ($2::boolean OR lesson.access_scope='public' OR access.entitled)
      ${completedEvent ? `AND task.entry->'timerTask'->>'eventId'=$3
        AND (manual.completed_at IS NOT NULL OR attempts.qualified>0)` :
        `AND manual.completed_at IS NULL
         AND task.entry->'timerTask'->'targetCount' > to_jsonb(COALESCE(attempts.qualified,0))
         ORDER BY ${ACTIVITY_ORDER}`}
  `, [actor.userId, actor.isAdmin, ...(completedEvent ? [completedEvent] : [])]);

  const signals: { lessonId: string; eventId: string }[] = [];
  for (const { lessonId, timerTask, taskVersion, qualifiedCount, manualAt } of rows) {
    if (!isPlatformTimerTask(timerTask) || !uuid.safeParse(taskVersion).success) continue;
    if ((!!manualAt || qualifiedCount >= timerTask.targetCount) !== !!completedEvent) continue;
    signals.push({ lessonId, eventId: timerTask.eventId });
    if (!completedEvent) break;
  }
  return signals;
}

export async function readAssignments(db: PlatformDb, actor: PlatformActor,
  { lessonId, taskVersion, lock }: { lessonId?: string; taskVersion?: string; lock?: boolean } = {}) {
  const rows = await platformQuery<AssignmentRow>(db, `
    SELECT lesson.id::text AS "lessonId", lesson.course_id::text AS "courseId",
      lr.title_zh AS "titleZh", lr.title_en AS "titleEn", lr.revision, lr.media_id IS NOT NULL AS "hasVideo",
      access.distributed AS "isPublic",
      cr.title_zh AS "courseTitleZh", cr.title_en AS "courseTitleEn",
      (task.ordinal - 1)::int AS "taskIndex", jsonb_array_length(tasks.entries) AS "taskCount",
      task.entry->'timerTask' AS "timerTask", task.entry->>'taskVersion' AS "taskVersion",
      attempts."qualifiedCount", attempts."attemptCount", attempts."untracedCount", attempts."lastQualifiedAt", manual.completed_at AS "manualAt",
      ($2::boolean OR (lesson.access_scope='public' AND access.distributed) OR access.entitled) AS allowed
    ${assignmentSource({ lessonId, taskVersion })}
    CROSS JOIN LATERAL (
      SELECT COUNT(*)::int AS "attemptCount", COUNT(*) FILTER (WHERE qualified)::int AS "qualifiedCount",
        COUNT(*) FILTER (WHERE qualified AND trace_digest IS NULL)::int AS "untracedCount",
        MAX(created_at) FILTER (WHERE qualified) AS "lastQualifiedAt"
      FROM platform_timer_assignment_attempts a
      WHERE a.user_id=$1 AND a.lesson_id=lesson.id AND a.task_version::text=task.entry->>'taskVersion'
    ) attempts
    WHERE ${PUBLISHED_LESSON}
      ${lessonId ? 'AND lesson.id=$3::uuid' : `AND (access.distributed OR access.entitled)
        AND lr.body_zh ?| ARRAY['timerTask','timerTasks']`}
    ORDER BY ${lessonId ? 'task.ordinal' : ACTIVITY_ORDER}
    ${lock ? 'FOR SHARE OF course, lesson' : ''}
  `, [actor.userId, actor.isAdmin, ...(lessonId ? [lessonId] : []), ...(taskVersion ? [taskVersion] : [])]);

  if (lessonId && !rows.length) notFound('Timer assignment');
  const entries = rows.flatMap(({ allowed, revision, timerTask, lastQualifiedAt, manualAt, untracedCount, ...row }) => {
    if (!allowed && lessonId) forbidden('An active course entitlement is required');
    if (!allowed || !isPlatformTimerTask(timerTask) || !uuid.safeParse(row.taskVersion).success) return [];
    const automatic = row.qualifiedCount >= timerTask.targetCount;
    const assignment: PlatformTimerAssignment = {
      ...row, timerTask, completed: automatic || !!manualAt,
      ...(platformTaskRequiresTrace(timerTask) && untracedCount > 0 && { selfReportedCount: untracedCount }),
      completedAt: (automatic ? lastQualifiedAt : manualAt)?.toISOString() ?? null,
      completionMethod: automatic ? 'automatic' : manualAt ? 'manual' : null,
    };
    return [{ revision, assignment }];
  });
  if (taskVersion && !entries.length) conflict('Timer assignment has changed');
  return entries;
}

export function registerTimerTaskRoutes(platformLearningRoutes: Hono) {
  platformLearningRoutes.get('/me/practice-event', async c => {
    privateNoStore(c);
    const actor = await requirePlatformActor(c);
    const [preference] = await platformQuery(platformDb(), `
      SELECT event_id AS "eventId" FROM platform_learning_practice_preferences WHERE user_id=$1
    `, [actor.userId]);
    return c.json(preference ?? { eventId: null });
  });

  platformLearningRoutes.put('/me/practice-event', async c => {
    privateNoStore(c);
    const actor = await requirePlatformActor(c);
    const body = await readJsonObject(c);
    const eventId = body.eventId === null ? null : enumField(body, 'eventId', PLATFORM_COURSE_EVENT_IDS, { required: true });
    if (eventId === null) {
      await platformQuery(platformDb(), 'DELETE FROM platform_learning_practice_preferences WHERE user_id=$1', [actor.userId]);
    } else {
      await platformQuery(platformDb(), `
        INSERT INTO platform_learning_practice_preferences (user_id, event_id) VALUES ($1, $2)
        ON CONFLICT (user_id) DO UPDATE SET event_id=EXCLUDED.event_id
      `, [actor.userId, eventId]);
    }
    return c.json({ eventId });
  });

  platformLearningRoutes.get('/me/lesson-tasks', async c => {
    privateNoStore(c);
    const actor = await requirePlatformActor(c);
    const entries = await readAssignments(platformDb(), actor);
    const items = entries.map(entry => entry.assignment).sort((a, b) => Number(a.completed) - Number(b.completed));
    return c.json({ items });
  });

  platformLearningRoutes.get('/learning/lessons/:lessonId/timer-task', async c => {
    privateNoStore(c);
    const actor = await requirePlatformActor(c);
    const lessonId = lessonUuid(c.req.param('lessonId'));
    const all = c.req.query('all') === '1';
    const taskVersion = c.req.query('taskVersion')?.toLowerCase();
    if (taskVersion !== undefined && (all || !uuid.safeParse(taskVersion).success)) badRequest('Invalid taskVersion');
    const entries = await readAssignments(platformDb(), actor, { lessonId, taskVersion });
    const items = entries.map(({ assignment }) => withContinuityScramble(assignment, actor.userId!));
    if (all) return c.json({ items });
    if (!items.length) notFound('Timer assignment');
    return c.json(items[0]);
  });

  platformLearningRoutes.post('/learning/lessons/:lessonId/timer-task', async c => {
    privateNoStore(c);
    const actor = await requirePlatformActor(c);
    const lessonId = lessonUuid(c.req.param('lessonId'));
    const body = await readJsonObject(c);
    const taskVersion = typeof body.taskVersion === 'string' ? body.taskVersion.toLowerCase() : '';
    if (!uuid.safeParse(taskVersion).success) badRequest('Invalid taskVersion');
    if (body.completionMethod !== undefined && !manualCompletion.safeParse(body).success) badRequest('Invalid manual completion');
    const currentTask = async (db: PlatformDb) => {
      const [entry] = await readAssignments(db, actor, { lessonId, taskVersion, lock: true });
      return entry;
    };

    let replayBody: Record<string, unknown> | undefined;
    const result = await withIdempotency(c, actor, `learning.timer_task:${lessonId}`, body, async db => {
      // Manual and automatic completion must agree on the first final result.
      await platformQuery(db, 'SELECT pg_advisory_xact_lock(hashtextextended($1, 0))',
        [`platform-timer-task:${actor.userId}:${lessonId}`]);
      const { assignment, revision } = await currentTask(db);
      if (body.completionMethod === 'manual') {
        if (!assignment.completed) {
          const [saved] = await platformQuery<{ completed_at: Date }>(db, `
            INSERT INTO platform_timer_manual_completions (user_id, lesson_id, task_version, lesson_revision)
            VALUES ($1, $2, $3, $4) RETURNING completed_at
          `, [actor.userId, lessonId, taskVersion, revision]);
          assignment.completed = true;
          assignment.completionMethod = 'manual';
          assignment.completedAt = saved.completed_at.toISOString();
        }
        return { status: 200, body: { ...assignment }, resourceType: 'timer_assignment', resourceId: taskVersion };
      }
      const { solveId, drill, trace, eventId, selfQualified } = body;
      if (!uuid.safeParse(solveId).success || solveId !== idempotencyKey(c)) badRequest('Invalid solveId or Idempotency-Key');
      if (!isAssessmentSolve(body)) badRequest('Invalid timer attempt');
      const { ms, penalty } = body;
      if (assignment.timerTask.eventId !== eventId) badRequest('Incorrect event for this assignment');
      if ((assignment.timerTask.drill ?? 'full') !== (drill === undefined ? 'full' : drill)) badRequest('Incorrect drill');
      // On a regular cube, record the time even when the learner doesn't claim a pass.
      // A supplied trace always goes through replay and cannot be overridden.
      if (selfQualified !== undefined && (typeof selfQualified !== 'boolean' || trace !== undefined
        || !platformTaskRequiresTrace(assignment.timerTask))) badRequest('Invalid self-assessment');
      const evidence = trace === undefined ? undefined : readContinuityTrace(trace, ms);
      if (evidence) {
        // A late retry can outlive the idempotency cache and its original scramble.
        const [saved] = await platformQuery(db, `
          SELECT 1 FROM platform_timer_assignment_attempts WHERE user_id=$1 AND solve_id=$2
            AND lesson_id=$3 AND task_version=$4 AND ms=$5 AND penalty=$6 AND trace_digest=$7
        `, [actor.userId, solveId, lessonId, taskVersion, ms, penalty, evidence.digest]);
        const current = withContinuityScramble(assignment, actor.userId!);
        if (saved) return { status: 200, body: { ...current }, resourceType: 'timer_assignment_attempt', resourceId: solveId };
        verifyContinuity(current, evidence);
      }
      const qualified = platformTaskQualifies(assignment.timerTask, { ms, penalty, selfQualified }, evidence?.moveTimesMs);
      const inserted = await platformQuery<{ created_at: Date }>(db, `
        INSERT INTO platform_timer_assignment_attempts
          (user_id, solve_id, lesson_id, lesson_revision, task_version, ms, penalty, qualified,
           move_count, longest_gap_ms, trace_digest)
        SELECT $1, $2, $3, $4, $5, $6, $7, $8, $10, $11, $12 WHERE NOT $9::boolean
        ON CONFLICT (user_id, solve_id) DO NOTHING RETURNING created_at
      `, [actor.userId, solveId, lessonId, revision, taskVersion, ms, penalty, qualified, assignment.completed,
        evidence?.moveCount ?? null, evidence?.longestGapMs ?? null, evidence?.digest ?? null]);
      if (inserted.length) {
        assignment.attemptCount++;
        if (qualified) assignment.qualifiedCount++;
        if (qualified && selfQualified) assignment.selfReportedCount = (assignment.selfReportedCount ?? 0) + 1;
        assignment.completed = assignment.qualifiedCount >= assignment.timerTask.targetCount;
        if (assignment.completed) {
          assignment.completedAt = inserted[0].created_at.toISOString();
          assignment.completionMethod = 'automatic';
        }
      } else {
        // The short-lived idempotency record may already have been purged.
        const [existing] = await platformQuery(db, `
          SELECT 1 FROM platform_timer_assignment_attempts WHERE user_id=$1 AND solve_id=$2
            AND lesson_id=$3 AND task_version=$4 AND ms=$5 AND penalty=$6
            AND trace_digest IS NOT DISTINCT FROM $7 AND qualified=$8
        `, [actor.userId, solveId, lessonId, taskVersion, ms, penalty, evidence?.digest ?? null, qualified]);
        if (!existing) conflict(assignment.completed ? 'Timer assignment already completed' : 'Solve already submitted');
      }
      return { status: 200, body: { ...withContinuityScramble(assignment, actor.userId!) }, resourceType: 'timer_assignment_attempt', resourceId: solveId };
    }, async db => {
      // Another device can have finished the task since this solve was saved.
      const { assignment } = await currentTask(db);
      replayBody = { ...withContinuityScramble(assignment, actor.userId!) };
    });
    return sendMutation(c, { ...result, body: replayBody ?? result.body });
  });
}
