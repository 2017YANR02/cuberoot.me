import { type PlatformActor } from '../auth.js';
import { type PlatformDb, platformQuery, requireCourseOwner } from '../db.js';
import { badRequest, conflict, forbidden, notFound } from '../errors.js';
import { resourceId } from '../validation.js';
import { type Context } from 'hono';

export function requiredParam(c: Context, name: string): string {
  const value = c.req.param(name);
  if (!value) badRequest(`${name} is required`);
  return resourceId(value, name);
}

export function courseKey(c: Context): string {
  const value = c.req.param('courseId') ?? c.req.param('id');
  if (!value) badRequest('courseId is required');
  return resourceId(value, 'courseId');
}

async function courseId(db: PlatformDb, key: string): Promise<string> {
  const rows = await platformQuery<{ id: string }>(db, `
    SELECT id::text AS id FROM platform_courses
    WHERE id::text = $1 OR slug = $1
  `, [key]);
  if (!rows[0]) notFound('Course');
  return rows[0].id;
}

export async function authorizeCourseWrite(db: PlatformDb, actor: PlatformActor, key: string): Promise<string> {
  const id = await courseId(db, key);
  if (!actor.isAdmin) await requireCourseOwner(db, actor, id);
  return id;
}

export async function requireUnarchivedCourse(db: PlatformDb, id: string, lock = false): Promise<void> {
  const [course] = await platformQuery<{ status: string }>(db, `
    SELECT status FROM platform_courses WHERE id=$1::uuid ${lock ? 'FOR UPDATE' : ''}
  `, [id]);
  if (!course) notFound('Course');
  if (course.status === 'archived') conflict('Restore the archived course to draft first');
}

export async function assertCourseSlugAvailable(db: PlatformDb, slug: string, id: string | null, checkPending = true): Promise<void> {
  await platformQuery(db, 'SELECT pg_advisory_xact_lock(hashtextextended($1, 0))', [`platform-course-slug:${slug}`]);
  const [taken] = await platformQuery(db, `
    SELECT 1 FROM platform_courses WHERE slug=$1 AND id IS DISTINCT FROM $2::uuid
    UNION ALL
    SELECT 1 FROM platform_content_reviews review JOIN platform_courses course ON course.id=review.course_id
    WHERE $3::boolean AND review.lesson_id IS NULL AND review.status='pending' AND course.status<>'archived'
      AND review.base_revision=course.current_revision AND review.metadata->>'slug'=$1
      AND course.id IS DISTINCT FROM $2::uuid
    LIMIT 1
  `, [slug, id, checkPending]);
  if (taken) conflict('Course URL identifier is already in use');
}

export function rethrowCourseSlugConflict(error: unknown): never {
  if (typeof error === 'object' && error !== null && 'code' in error && error.code === '23505'
    && 'constraint_name' in error && error.constraint_name === 'platform_courses_slug_key') {
    conflict('Course URL identifier is already in use');
  }
  throw error;
}

export async function requirePublishedLessonForPaidCourse(db: PlatformDb, id: string | null,
  status: string, enrollmentMode: unknown, baseAmountMinor: unknown): Promise<void> {
  if (!['published', 'unlisted'].includes(status) || enrollmentMode !== 'purchase' || Number(baseAmountMinor) <= 0) return;
  const [lesson] = id == null ? [] : await platformQuery(db, `
    SELECT 1 FROM platform_lessons WHERE course_id=$1::uuid AND status='published' LIMIT 1
  `, [id]);
  if (!lesson) conflict('Publish at least one lesson before publishing a paid course');
}

export async function isCoursePublisher(db: PlatformDb, courseId: string, userId: number | null, lock = false): Promise<boolean> {
  if (userId == null) return false;
  const [owner] = await platformQuery(db, `
    SELECT 1 FROM platform_course_owners co JOIN platform_instructors i ON i.id = co.instructor_id
    WHERE co.course_id = $1::uuid AND i.user_id = $2
      AND co.role = 'owner' AND co.status = 'active' AND i.status = 'active'
    ${lock ? 'FOR SHARE OF co, i' : ''}
  `, [courseId, userId]);
  return Boolean(owner);
}

export async function authorizePublishedCourseCover(db: PlatformDb, actor: PlatformActor, key: string, lock = false): Promise<string> {
  const [course] = await platformQuery<{ id: string }>(db, `
    SELECT id::text AS id FROM platform_courses
    WHERE (id::text = $1 OR slug = $1) AND status IN ('published', 'unlisted')
    ${lock ? 'FOR UPDATE' : ''}
  `, [key]);
  if (!course) notFound('Course');
  if (!await isCoursePublisher(db, course.id, actor.userId, lock)) forbidden('Course publisher access required');
  return course.id;
}

export async function hasPublicCourseInstructors(db: PlatformDb, courseId: string, submittedBy: number | string | null, listed: boolean): Promise<boolean> {
  const instructors = await platformQuery<{ userId: number | string | null; teacherEntryId: number | string | null }>(db, `
    SELECT i.user_id AS "userId", i.teacher_entry_id AS "teacherEntryId"
    FROM platform_course_owners o JOIN platform_instructors i ON i.id = o.instructor_id
    WHERE o.course_id=$1::uuid AND o.status='active' AND i.status='active'
      AND (i.user_id=$2::bigint OR ($3::boolean AND o.role IN ('owner', 'co_instructor')))
  `, [courseId, submittedBy, listed]);
  const profileIds = [...new Set(instructors.flatMap(instructor => instructor.userId != null && instructor.teacherEntryId != null
    ? [String(instructor.teacherEntryId)] : []))];
  const submitterMissing = submittedBy != null && !instructors.some(instructor => String(instructor.userId) === String(submittedBy));
  if (submitterMissing || instructors.some(instructor => instructor.userId == null || instructor.teacherEntryId == null)) {
    return false;
  }
  if (!profileIds.length) return true;
  // Hold the directory rows through publication to serialize against hiding a profile.
  const profiles = await platformQuery(db, `
    SELECT id FROM teacher_directory_entries
    WHERE id=ANY($1::bigint[]) AND kind='teacher' AND is_visible=TRUE
    ORDER BY id FOR SHARE
  `, [profileIds]);
  return profiles.length === profileIds.length;
}

export async function requirePublicCourseInstructors(db: PlatformDb, courseId: string, submittedBy: number | string | null, listed: boolean): Promise<void> {
  if (!await hasPublicCourseInstructors(db, courseId, submittedBy, listed)) {
    conflict('Public instructor profile required for course publication');
  }
}
