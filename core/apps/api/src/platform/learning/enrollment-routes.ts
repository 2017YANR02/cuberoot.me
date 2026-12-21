import { requirePlatformActor } from '../auth.js';
import {
  publicCourse,
  platformQuery,
  platformDb,
  withIdempotency,
  requireCourseEntitlement,
  courseEntitlementPredicate,
  CURRENT_COURSE_GRANT_PREDICATE,
  enqueuePlatformEvent,
  sendMutation,
} from '../db.js';
import { notFound, conflict, PlatformApiError } from '../errors.js';
import { privateNoStore } from '../http.js';
import { pagination, resourceId, readJsonObject } from '../validation.js';
import { type Hono } from 'hono';

export function registerEnrollmentRoutes(platformLearningRoutes: Hono): void {
  platformLearningRoutes.get('/entitlements', async (c) => {
    const actor = await requirePlatformActor(c);
    const rows = await platformQuery(platformDb(), `
      SELECT e.id::text, e.course_id::text AS "courseId", e.status,
             e.valid_from AS "validFrom", e.valid_until AS "validUntil",
             COALESCE(NULLIF(cr.title_zh, ''), cr.title_en) AS title,
             cr.title_zh AS "titleZh", cr.title_en AS "titleEn"
      FROM platform_course_entitlements e
      JOIN platform_courses course ON course.id = e.course_id
      LEFT JOIN platform_course_revisions cr
        ON cr.course_id = course.id AND cr.revision = course.current_revision
      WHERE e.user_id = $1
      ORDER BY e.updated_at DESC, e.id
    `, [actor.userId]);
    privateNoStore(c);
    return c.json({ items: rows });
  });

  platformLearningRoutes.get('/me/courses', async (c) => {
    const actor = await requirePlatformActor(c);
    const {page,pageSize,offset}=pagination(c);
    const paged=c.req.query('page')!==undefined;
    const library = c.req.query('v') === '5';
    const courseIds = c.req.query('courseIds')?.split(',').slice(0, 100).map(id => resourceId(id, 'courseIds')) ?? [];
    const rows = await platformQuery(platformDb(), `
      WITH enrolled AS MATERIALIZED (
        SELECT e.course_id, e.status, e.updated_at, course.slug, course.status AS "courseStatus",
          course.current_revision, ${publicCourse('course')} AS "isPublic",
          (${CURRENT_COURSE_GRANT_PREDICATE}) AS "hasCurrentGrant"
        FROM platform_course_entitlements e
        JOIN platform_courses course ON course.id=e.course_id
        WHERE e.user_id=$1 AND ($4::text IS NULL OR ((e.course_id::text=$4 OR course.slug=$4)
          AND e.status='active' AND e.valid_from<=NOW() AND (e.valid_until IS NULL OR e.valid_until>NOW())))
        AND (cardinality($5::text[])=0 OR (
          e.course_id::text=ANY($5::text[]) AND e.status='active' AND e.valid_from<=NOW() AND (e.valid_until IS NULL OR e.valid_until>NOW())
        ))
      ), directory AS MATERIALIZED (
        SELECT e.course_id, lesson.id, lesson.ordinal, lesson.current_revision,
          e."courseStatus" IN ('published','unlisted') AND lesson.current_revision IS NOT NULL
          AND ((lesson.access_scope='public' AND e."isPublic") OR ${courseEntitlementPredicate('lesson.course_id', 'lesson.id')}) AS available
        FROM enrolled e
        JOIN platform_lessons lesson ON lesson.course_id=e.course_id AND lesson.status='published'
      ), stats AS (
        SELECT e.course_id, COUNT(directory.id)::int AS "totalLessons",
          COUNT(directory.id) FILTER (WHERE progress.status='completed')::int AS "completedLessons",
          COUNT(directory.id) FILTER (WHERE directory.available)::int AS "availableLessons",
          ${library ? `MAX(progress.updated_at) FILTER (WHERE directory.available AND progress.status='in_progress'
            AND progress.lesson_revision=directory.current_revision AND e."hasCurrentGrant") AS "lastInProgressAt",` : ''}
          (array_agg(directory.id::text ORDER BY
            CASE progress.status WHEN 'in_progress' THEN 0 WHEN 'completed' THEN 2 ELSE 1 END,
            CASE WHEN progress.status='in_progress' THEN progress.updated_at END DESC NULLS LAST,
            directory.ordinal, directory.id) FILTER (WHERE directory.available))[1] AS "continueLessonId",
          COALESCE(ROUND(AVG(COALESCE(progress.progress_bps, 0)))::integer, 0) AS "progressBps"
        FROM enrolled e
        LEFT JOIN directory ON directory.course_id=e.course_id
        LEFT JOIN platform_lesson_progress progress ON progress.lesson_id=directory.id AND progress.user_id=$1
        GROUP BY e.course_id
      )
      SELECT COUNT(*) OVER()::int AS "resultTotal", e.course_id::text AS id, e.slug, e.status,
        e."courseStatus", e."isPublic", e."hasCurrentGrant",
        COALESCE(NULLIF(cr.title_zh, ''), cr.title_en) AS title,
        cr.title_zh AS "titleZh", cr.title_en AS "titleEn", cr.presentation,
        stats."totalLessons", stats."completedLessons", stats."availableLessons",
        ${library ? 'stats."lastInProgressAt",' : ''}
        stats."continueLessonId", stats."progressBps"
      FROM enrolled e
      JOIN stats ON stats.course_id=e.course_id
      LEFT JOIN platform_course_revisions cr ON cr.course_id=e.course_id AND cr.revision=e.current_revision
      ORDER BY ${library ? 'stats."lastInProgressAt" DESC NULLS LAST,' : ''} e.updated_at DESC, e.course_id LIMIT $2 OFFSET $3
    `, [actor.userId,paged?pageSize:null,paged?offset:0,c.req.query('courseId')??null,courseIds]);
    privateNoStore(c);
    return c.json({items:rows,page,pageSize,total:Number(rows[0]?.resultTotal??0)});
  });

  platformLearningRoutes.post('/courses/:courseId/enrollment', async (c) => {
    const actor = await requirePlatformActor(c);
    const courseKey = resourceId(c.req.param('courseId'), 'courseId');
    const [resolved] = await platformQuery<{ id: string }>(platformDb(), `
      SELECT id::text FROM platform_courses WHERE id::text = $1 OR slug = $1
      ORDER BY (id::text = $1) DESC LIMIT 1
    `, [courseKey]);
    if (!resolved) notFound('Course');
    const courseId = resolved.id;
    const body = await readJsonObject(c);
    const result = await withIdempotency(c, actor, `learning.enrollment:${courseId}`, body, async (db) => {
      const courses = await platformQuery<{ enrollment_mode: string }>(db, `
        SELECT enrollment_mode FROM platform_courses c
        WHERE id = $1::uuid AND ${publicCourse('c')} FOR SHARE
      `, [courseId]);
      const course = courses[0];
      if (!course) notFound('Course');
      if (course.enrollment_mode === 'purchase') {
        conflict('This course requires an order');
      }
      if (course.enrollment_mode === 'invite') {
        conflict('This course requires an invitation code');
      }
      if (course.enrollment_mode !== 'free') {
        throw new PlatformApiError('FORBIDDEN', 403, 'This course requires an administrator grant');
      }
      // Serialize first enrollment as well as renewals, before any entitlement row exists.
      await platformQuery(db, 'SELECT id FROM app_users WHERE id = $1 FOR NO KEY UPDATE', [actor.userId]);
      const existing = await platformQuery<{ id: string; status: string }>(db, `
        SELECT id::text, status FROM platform_course_entitlements
        WHERE user_id = $1 AND course_id = $2::uuid FOR UPDATE
      `, [actor.userId, courseId]);
      if (existing[0]?.status === 'active') {
        try {
          await requireCourseEntitlement(db, actor, courseId);
          return { status: 200, body: { id: existing[0].id, courseId, status: 'active' }, resourceType: 'course_entitlement', resourceId: existing[0].id };
        } catch (error) {
          if (!(error instanceof PlatformApiError) || error.code !== 'FORBIDDEN') throw error;
        }
      }
      const rows = await platformQuery<{ id: string }>(db, `
        INSERT INTO platform_course_entitlements (user_id, course_id, status, valid_from, valid_until)
        VALUES ($1, $2::uuid, 'active', NOW(), NULL)
        ON CONFLICT (user_id, course_id) DO UPDATE
          SET status = 'active', valid_from = NOW(), valid_until = NULL
        RETURNING id::text
      `, [actor.userId, courseId]);
      await platformQuery(db, `
        INSERT INTO platform_entitlement_ledger (
          entitlement_id, entry_type, delta_access, valid_from, reason, actor_user_id
        ) VALUES ($1::uuid, 'grant', 1, NOW(), 'free course self-enrollment', $2)
      `, [rows[0].id, actor.userId]);
      await enqueuePlatformEvent(db, 'learning.course_enrolled', 'course_entitlement', rows[0].id,
        `learning.enrollment:${rows[0].id}:${Date.now()}`, { courseId });
      return { status: 201, body: { id: rows[0].id, courseId, status: 'active' }, resourceType: 'course_entitlement', resourceId: rows[0].id };
    });
    return sendMutation(c, result);
  });
}
