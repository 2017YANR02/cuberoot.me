import type { Hono } from 'hono';
import { PLATFORM_COURSE_EVENT_IDS } from '@cuberoot/shared/platform';
import { requirePlatformActor } from '../auth.js';
import { catalogTags, puzzleCatalog } from '../catalog/course-fields.js';
import {
  CURRENT_COURSE_GRANT_PREDICATE, courseEntitlementPredicate,
  platformDb, platformQuery, publicCourse, type PlatformDb,
} from '../db.js';
import { privateNoStore } from '../http.js';
import { readPublicTaskSignals } from './timer-task-routes.js';

type Entry = {
  resumeEvent: string | null;
  courseEvent: string | null;
  skillEvent: string | null;
  hasStage: boolean;
};

// Restrict work to this account's courses, regardless of the current puzzle.
// Only a readable lesson can supply a resume target. Playback still goes
// through the regular access check.
async function readEntry(db: PlatformDb, userId: number | null) {
  const [entry] = await platformQuery<Entry>(db, `
    WITH studied AS (
      SELECT lesson.course_id, p.lesson_id, p.lesson_revision, p.status, p.updated_at
      FROM platform_lesson_progress p JOIN platform_lessons lesson ON lesson.id=p.lesson_id
      WHERE p.user_id=$1 AND (p.status IN ('in_progress','completed') OR p.progress_bps>0 OR p.position_seconds>0)
    ), owned AS (
      SELECT e.course_id, e.updated_at FROM platform_course_entitlements e
      WHERE e.user_id=$1 AND ${CURRENT_COURSE_GRANT_PREDICATE}
    -- Keep this per-account aggregation out of the public catalog join loop.
    ), accessible AS MATERIALIZED (
      SELECT lesson.course_id, owned.updated_at AS unlocked,
        MAX(studied.updated_at) AS checkpoint
      FROM (SELECT course_id FROM studied UNION SELECT course_id FROM owned) candidates
      JOIN platform_lessons lesson ON lesson.course_id=candidates.course_id
      JOIN platform_lesson_revisions lr ON lr.lesson_id=lesson.id AND lr.revision=lesson.current_revision
      LEFT JOIN owned ON owned.course_id=lesson.course_id
      LEFT JOIN studied ON studied.lesson_id=lesson.id AND studied.lesson_revision=lesson.current_revision
      WHERE lesson.status='published' AND lr.status='published'
        AND (lesson.access_scope='public' OR ${courseEntitlementPredicate('lesson.course_id', 'lesson.id')})
        AND (owned.course_id IS NOT NULL OR studied.status='in_progress')
      GROUP BY lesson.course_id, owned.updated_at
      HAVING BOOL_OR(studied.status IS DISTINCT FROM 'completed')
    ), projects AS (
      SELECT a.*, (
        SELECT substr(tag,8) FROM jsonb_array_elements_text(catalog_tags.tags) tag
        WHERE tag LIKE 'puzzle:%' AND substr(tag,8)=ANY($3::text[]) LIMIT 1
      ) AS event_id
      FROM accessible a
      JOIN platform_courses c ON c.id=a.course_id
      JOIN platform_course_revisions r ON r.course_id=c.id AND r.revision=c.current_revision
      ${catalogTags('$2')}
      WHERE ${publicCourse('c', true)} AND r.status='published'
    )
    SELECT
      (SELECT event_id FROM projects WHERE checkpoint IS NOT NULL AND event_id IS NOT NULL
        ORDER BY checkpoint DESC, course_id LIMIT 1) AS "resumeEvent",
      (SELECT event_id FROM projects WHERE unlocked IS NOT NULL AND event_id IS NOT NULL
        ORDER BY unlocked DESC, course_id LIMIT 1) AS "courseEvent",
      (SELECT s.event_id FROM platform_learning_skills s
        LEFT JOIN platform_learning_practice_preferences p ON p.user_id=s.user_id
        WHERE s.user_id=$1 AND s.event_id=ANY($3::text[]) AND (s.method IS NOT NULL OR s.skills<>'{}'::jsonb)
        ORDER BY (p.event_id=s.event_id) DESC NULLS LAST, s.event_id LIMIT 1) AS "skillEvent",
      EXISTS(SELECT 1 FROM platform_learning_stage_preferences WHERE user_id=$1) AS "hasStage"
  `, [userId, puzzleCatalog, PLATFORM_COURSE_EVENT_IDS]);
  return entry;
}

export function registerEntryRoutes(platformLearningRoutes: Hono) {
  platformLearningRoutes.get('/me/entry', async c => {
    privateNoStore(c);
    const actor = await requirePlatformActor(c);
    const db = platformDb();
    const [summary, tasks] = await Promise.all([readEntry(db, actor.userId), readPublicTaskSignals(db, actor)]);
    return c.json({ ...summary, homeworkEvent: tasks[0]?.eventId ?? null });
  });
}
