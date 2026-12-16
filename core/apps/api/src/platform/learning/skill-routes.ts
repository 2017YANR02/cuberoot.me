import type { Hono } from 'hono';
import { z } from 'zod';
import { PLATFORM_COURSE_EVENT_IDS, type PlatformSkillProfile, type PlatformSkillStatus } from '@cuberoot/shared/platform';
import { requirePlatformActor, type PlatformActor } from '../auth.js';
import { catalogTags, puzzleCatalog } from '../catalog/course-fields.js';
import { platformDb, platformQuery, publicCourse, type PlatformDb } from '../db.js';
import { badRequest, conflict } from '../errors.js';
import { privateNoStore } from '../http.js';
import { readJsonObject } from '../validation.js';
import { readAssignments } from './timer-task-routes.js';

const event = z.enum(PLATFORM_COURSE_EVENT_IDS);
const identifier = z.string().regex(/^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/)
  .refine(id => !Object.hasOwn(Object.prototype, id));
const statuses = ['unlearned', 'learning', 'mastered', 'fluent'] as const satisfies readonly PlatformSkillStatus[];
const profileSchema = z.strictObject({
  eventId: event,
  version: z.int().min(0).max(2147483646),
  method: identifier.nullable(),
  skills: z.record(identifier, z.enum(statuses))
    .refine(values => Object.keys(values).length <= 256),
  dismissed: z.array(z.uuid().toLowerCase()).max(500).transform(ids => [...new Set(ids)]),
}) satisfies z.ZodType<Omit<PlatformSkillProfile, 'evidence'>>;
type Evidence = NonNullable<PlatformSkillProfile['evidence']>[number];

// These are learning signals, never automatic changes to the learner's skill ratings.
// Use the same access, task-version and qualification rules as the homework panel.
async function courseEvidence(db: PlatformDb, actor: PlatformActor, eventId: string) {
  const assignments = await readAssignments(db, actor);
  const completed = assignments.filter(({ assignment }) =>
    assignment.completed && assignment.isPublic && assignment.timerTask.eventId === eventId)
    .map(({ assignment }) => assignment.lessonId);
  // Count each lesson once, even if it has multiple quizzes or repeated attempts.
  // Passing a quiz clears the need to review that quiz, not any other quiz.
  const rows = await platformQuery<Evidence & { quizNeedsReview: boolean }>(db, `
    WITH quiz_results AS (
      SELECT q.lesson_id, q.id, BOOL_OR(a.passed) AS passed FROM platform_quiz_attempts a
      JOIN platform_quizzes q ON q.id=a.quiz_id AND q.current_revision=a.quiz_revision
      JOIN platform_quiz_revisions qr ON qr.quiz_id=q.id AND qr.revision=q.current_revision
      WHERE a.user_id=$1 AND a.status='graded' AND q.status='published' AND qr.status='published'
      GROUP BY q.lesson_id, q.id
    ), quizzes AS (
      SELECT lesson_id, BOOL_OR(passed) AS passed, BOOL_OR(NOT passed) AS needs_review
      FROM quiz_results GROUP BY lesson_id
    ), studied AS (
      SELECT lesson_id FROM platform_lesson_progress WHERE user_id=$1 AND progress_bps>0
      UNION SELECT lesson_id FROM quizzes
      UNION SELECT unnest($2::uuid[])
    ), activity AS (
      SELECT l.course_id,
        FLOOR(AVG(CASE WHEN p.status='completed' THEN 10000 ELSE LEAST(9999, COALESCE(p.progress_bps, 0)) END))::int AS "progressBps",
        COALESCE(BOOL_OR(quizzes.passed), FALSE) AS "quizPassed",
        COALESCE(BOOL_OR(quizzes.needs_review), FALSE) AS "quizNeedsReview",
        BOOL_OR(l.id=ANY($2::uuid[])) AS "homeworkCompleted"
      FROM platform_lessons l
      JOIN platform_lesson_revisions lr ON lr.lesson_id=l.id AND lr.revision=l.current_revision AND lr.status='published'
      LEFT JOIN platform_lesson_progress p ON p.user_id=$1 AND p.lesson_id=l.id AND p.lesson_revision=l.current_revision
      LEFT JOIN quizzes ON quizzes.lesson_id=l.id
      WHERE l.status='published' AND l.course_id IN (
        SELECT course_id FROM platform_lessons JOIN studied ON studied.lesson_id=platform_lessons.id
      )
      GROUP BY l.course_id
    )
    SELECT c.id::text AS "courseId", catalog_tags.tags,
      a."progressBps", a."quizPassed", a."quizNeedsReview", a."homeworkCompleted"
    FROM activity a
    JOIN platform_courses c ON c.id=a.course_id
    JOIN platform_course_revisions r ON r.course_id=c.id AND r.revision=c.current_revision
    ${catalogTags('$4')}
    WHERE ${publicCourse('c', true)} AND r.status='published'
      AND (a."progressBps">0 OR a."quizPassed" OR a."quizNeedsReview" OR a."homeworkCompleted")
      AND catalog_tags.tags ? $3
    ORDER BY c.updated_at DESC, c.id LIMIT 256
  `, [actor.userId, completed, 'puzzle:' + eventId, puzzleCatalog]);
  return rows.map(({ quizNeedsReview, ...entry }) => quizNeedsReview ? { ...entry, quizNeedsReview } : entry);
}

export function registerSkillRoutes(platformLearningRoutes: Hono) {
  platformLearningRoutes.get('/me/skills', async c => {
    privateNoStore(c);
    const actor = await requirePlatformActor(c);
    const parsed = event.safeParse(c.req.query('eventId'));
    if (!parsed.success) badRequest('Invalid eventId');
    const eventId = parsed.data;
    const db = platformDb();
    const [[profile], evidence] = await Promise.all([
      platformQuery<Omit<PlatformSkillProfile, 'eventId' | 'evidence'>>(db, `
        SELECT version, method, skills, dismissed FROM platform_learning_skills
        WHERE user_id=$1 AND event_id=$2
      `, [actor.userId, eventId]),
      courseEvidence(db, actor, eventId),
    ]);
    return c.json({ eventId, ...(profile ?? { version: 0, method: null, skills: {}, dismissed: [] }), evidence });
  });

  platformLearningRoutes.put('/me/skills', async c => {
    privateNoStore(c);
    const actor = await requirePlatformActor(c);
    const parsed = profileSchema.safeParse(await readJsonObject(c));
    if (!parsed.success) badRequest('Invalid skill profile');
    const { eventId, version, method, skills, dismissed } = parsed.data;
    const params = [actor.userId, eventId, method, skills, dismissed];
    // Version zero only creates. A stale client cannot re-create a missing profile
    // or replace a newer edit from another session.
    const [saved] = version === 0
      ? await platformQuery<{ version: number }>(platformDb(), `
          INSERT INTO platform_learning_skills (user_id, event_id, method, skills, dismissed)
          VALUES ($1, $2, $3, $4::jsonb, $5::uuid[])
          ON CONFLICT (user_id, event_id) DO NOTHING RETURNING version
        `, params)
      : await platformQuery<{ version: number }>(platformDb(), `
          UPDATE platform_learning_skills
          SET method=$3, skills=$4::jsonb, dismissed=$5::uuid[], version=version+1
          WHERE user_id=$1 AND event_id=$2 AND version=$6 RETURNING version
        `, [...params, version]);
    if (!saved) conflict('Skill profile changed. Reload before saving.');
    return c.json({ ...parsed.data, version: saved.version });
  });
}
