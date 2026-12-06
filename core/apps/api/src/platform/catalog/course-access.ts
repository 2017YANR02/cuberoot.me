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

export async function requirePublicCourseInstructors(db: PlatformDb, courseId: string, submittedBy: number | string | null, listed: boolean): Promise<void> {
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
    conflict('Public instructor profile required for course publication');
  }
  if (!profileIds.length) return;
  // Hold the directory rows through publication to serialize against hiding a profile.
  const profiles = await platformQuery(db, `
    SELECT id FROM teacher_directory_entries
    WHERE id=ANY($1::bigint[]) AND kind='teacher' AND is_visible=TRUE
    ORDER BY id FOR SHARE
  `, [profileIds]);
  if (profiles.length !== profileIds.length) conflict('Public instructor profile required for course publication');
}
