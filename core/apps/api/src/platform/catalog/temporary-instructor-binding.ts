import type { Context } from 'hono';
import { requirePlatformAdmin } from '../auth.js';
import { platformQuery, sendMutation, withIdempotency, type PlatformDb } from '../db.js';
import { badRequest, conflict, forbidden, notFound } from '../errors.js';
import { readJsonObject } from '../validation.js';

// One course, one verified instructor profile. Remove this repair after the admin checks the result.
export const REPAIR_COURSE_ID = '638caa4e-50f4-49d6-9683-f33f75436aab';
const INSTRUCTOR_ID = 'f3bce704-6ef3-4b37-8ef2-5f907827fa24';
const ACTION = 'platform.course.temporary_instructor_binding';

type Assignment = {
  instructorId: string;
  displayName: string;
  status: 'active' | 'inactive';
  role: 'owner' | 'co_instructor' | 'editor';
  share: number;
};

export async function temporaryInstructorBinding(db: PlatformDb, lock = false) {
  const [teacher] = await platformQuery<{ displayName: string; eligible: boolean }>(db, `
    SELECT COALESCE(NULLIF(t.name_zh,''), i.display_name_snapshot) AS "displayName",
      i.status='active' AND i.user_id IS NOT NULL AND i.teacher_entry_id=4 AND t.kind='teacher' AS eligible
    FROM platform_instructors i LEFT JOIN teacher_directory_entries t ON t.id=i.teacher_entry_id
    WHERE i.id=$1::uuid ${lock ? 'FOR UPDATE OF i' : ''}
  `, [INSTRUCTOR_ID]);
  const [course] = await platformQuery(db, `
    SELECT status FROM platform_courses WHERE id=$1::uuid ${lock ? 'FOR UPDATE' : ''}
  `, [REPAIR_COURSE_ID]);
  const assignments = await platformQuery<Assignment>(db, `
    SELECT o.instructor_id::text AS "instructorId", o.status, o.role, o.revenue_share_bps AS share,
      COALESCE(NULLIF(t.name_zh,''), NULLIF(t.name_en,''), i.display_name_snapshot) AS "displayName"
    FROM platform_course_owners o JOIN platform_instructors i ON i.id=o.instructor_id
    LEFT JOIN teacher_directory_entries t ON t.id=i.teacher_entry_id
    WHERE o.course_id=$1::uuid ORDER BY o.role='owner' DESC, o.instructor_id
    ${lock ? 'FOR UPDATE OF o' : ''}
  `, [REPAIR_COURSE_ID]);
  const current = assignments.filter(a => a.status === 'active' && a.role !== 'editor');
  const existing = assignments.find(a => a.instructorId === INSTRUCTOR_ID);
  const bound = current.find(a => a.instructorId === INSTRUCTOR_ID);
  const info = {
    instructorId: INSTRUCTOR_ID, displayName: teacher?.displayName ?? '小朱老师',
    currentInstructors: current.map(a => a.displayName),
  };
  const blocked = { ...info, status: 'blocked', role: null } as const;
  if (!teacher?.eligible || teacher.displayName !== '小朱老师') return blocked;
  if (bound) return { ...info, status: 'bound', role: bound.role } as const;
  // A previous nonzero split must never be silently restored or overwritten.
  if (!course || !['draft', 'published'].includes(String(course.status)) || existing?.share) return blocked;
  const [used] = await platformQuery(db, `
    SELECT 1 FROM platform_audit_events WHERE resource_type='course' AND resource_id=$1
      AND action=$2 AND outcome='allowed' LIMIT 1
  `, [REPAIR_COURSE_ID, ACTION]);
  if (used) return blocked;
  return { ...info, status: 'available', role: current.some(a => a.role === 'owner') ? 'co_instructor' : 'owner' } as const;
}

export async function bindTemporaryInstructor(c: Context) {
  const actor = await requirePlatformAdmin(c);
  if (actor.userId == null || actor.viaApiKey) forbidden();
  if (c.req.param('id') !== REPAIR_COURSE_ID) notFound('Course');
  const body = await readJsonObject(c);
  if (body.instructorId !== INSTRUCTOR_ID || !['owner', 'co_instructor'].includes(String(body.role))
    || Object.keys(body).some(key => key !== 'instructorId' && key !== 'role')) badRequest('Invalid course binding');
  const result = await withIdempotency(c, actor, ACTION, body, async db => {
    const before = await temporaryInstructorBinding(db, true);
    if (before.status === 'blocked' || before.role !== body.role) conflict('Course binding changed. Refresh before retrying.');
    if (before.status === 'available') {
      const updated = await platformQuery(db, `
        INSERT INTO platform_course_owners (course_id, instructor_id, role, revenue_share_bps, created_by_user_id)
        VALUES ($1::uuid, $2::uuid, $3, 0, $4)
        ON CONFLICT (course_id, instructor_id) DO UPDATE SET status='active', role=EXCLUDED.role
          WHERE platform_course_owners.revenue_share_bps=0
            AND (platform_course_owners.status='inactive' OR platform_course_owners.role='editor')
        RETURNING instructor_id
      `, [REPAIR_COURSE_ID, INSTRUCTOR_ID, before.role, actor.userId]);
      if (!updated.length) conflict('Course binding changed');
      await platformQuery(db, `
        INSERT INTO platform_audit_events (actor_user_id,actor_key,action,resource_type,resource_id,outcome,metadata)
        VALUES ($1,$2,$3,'course',$4,'allowed',$5::jsonb)
      `, [actor.userId, actor.ownerKey, ACTION, REPAIR_COURSE_ID, { instructorId: INSTRUCTOR_ID, role: before.role }]);
    }
    const binding = before.status === 'bound' ? before : await temporaryInstructorBinding(db);
    if (binding.status !== 'bound') conflict('Course binding could not be verified');
    return { status: 200, body: { temporaryInstructorBinding: binding }, resourceType: 'course', resourceId: REPAIR_COURSE_ID };
  });
  return sendMutation(c, result);
}
