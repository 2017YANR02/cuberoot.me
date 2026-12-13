import type { Context } from 'hono';
import { sql } from '../db/connection.js';
import type { PlatformActor } from './auth.js';
import { PlatformApiError, forbidden, notFound } from './errors.js';
import { idempotencyKey, requestHash } from './validation.js';
import { requireCompetitionWrite } from './competition_write.js';

export interface PlatformDb {
  unsafe(query: string, parameters?: readonly unknown[]): Promise<Record<string, unknown>[]>;
}

export interface PlatformMutationResult {
  status: 200 | 201 | 202;
  body: Record<string, unknown> | unknown[];
  resourceType?: string;
  resourceId?: string;
}

export interface PlatformIdempotentResult extends PlatformMutationResult {
  replayed: boolean;
}

export function platformDb(): PlatformDb {
  return sql as unknown as PlatformDb;
}

export async function platformQuery<T extends Record<string, unknown>>(
  db: PlatformDb,
  statement: string,
  parameters: readonly unknown[] = [],
): Promise<T[]> {
  return await db.unsafe(statement, parameters) as T[];
}

export async function platformTransaction<T>(run: (db: PlatformDb) => Promise<T>): Promise<T> {
  return await sql.begin(async (transaction) => run(transaction as unknown as PlatformDb)) as T;
}

/** Serialize membership grants even before their user/plan row exists. */
export async function lockUserMemberships(db: PlatformDb, userId: number): Promise<void> {
  await platformQuery(db, 'SELECT pg_advisory_xact_lock(hashtextextended($1, 0))', [`platform-membership:${userId}`]);
}

export async function withIdempotency(
  c: Context,
  actor: PlatformActor,
  scope: string,
  body: unknown,
  mutation: (db: PlatformDb) => Promise<PlatformMutationResult>,
  authorizeReplay?: (db: PlatformDb, resourceId: string | null) => Promise<unknown>,
): Promise<PlatformIdempotentResult> {
  const key = idempotencyKey(c);
  await requireCompetitionWrite(c, scope, key);
  const hash = requestHash(scope, actor.userId, body);
  return platformTransaction(async (db) => {
    const inserted = await platformQuery<{ id: string }>(db, `
      INSERT INTO platform_idempotency_requests (
        actor_key, actor_user_id, scope, idempotency_key, request_hash,
        state, lease_expires_at, expires_at
      ) VALUES ($1, $2, $3, $4, decode($5, 'hex'), 'processing', NOW() + INTERVAL '5 minutes', NOW() + INTERVAL '24 hours')
      ON CONFLICT (actor_key, scope, idempotency_key) DO NOTHING
      RETURNING id::text AS id
    `, [actor.ownerKey, actor.userId, scope, key, hash]);

    const rows = await platformQuery<{
      id: string;
      request_hash_hex: string;
      state: string;
      response_status: number | null;
      response_body: Record<string, unknown> | unknown[] | null;
      resource_type: string | null;
      resource_id: string | null;
      lease_expired: boolean;
    }>(db, `
      SELECT id::text AS id, encode(request_hash, 'hex') AS request_hash_hex, state,
             response_status, response_body, resource_type, resource_id,
             lease_expires_at <= NOW() AS lease_expired
      FROM platform_idempotency_requests
      WHERE actor_key = $1 AND scope = $2 AND idempotency_key = $3
      FOR UPDATE
    `, [actor.ownerKey, scope, key]);
    const request = rows[0];
    if (!request) throw new Error('Platform idempotency row was not created');
    if (request.request_hash_hex !== hash) {
      throw new PlatformApiError(
        'IDEMPOTENCY_CONFLICT',
        409,
        'Idempotency-Key was already used with a different request',
      );
    }
    if (request.state === 'completed' && request.response_status && request.response_body != null) {
      await authorizeReplay?.(db, request.resource_id);
      if (![200, 201, 202].includes(request.response_status)) {
        throw new Error('Unsupported stored Platform idempotency response status');
      }
      return {
        status: request.response_status as 200 | 201 | 202,
        body: request.response_body,
        resourceType: request.resource_type ?? undefined,
        resourceId: request.resource_id ?? undefined,
        replayed: true,
      };
    }
    if (inserted.length === 0 && request.state === 'processing' && !request.lease_expired) {
      throw new PlatformApiError('CONFLICT', 409, 'An identical request is already processing');
    }
    if (inserted.length === 0) {
      await platformQuery(db, `
        UPDATE platform_idempotency_requests
        SET state = 'processing', response_status = NULL, response_body = NULL,
            resource_type = NULL, resource_id = NULL,
            lease_expires_at = NOW() + INTERVAL '5 minutes', expires_at = NOW() + INTERVAL '24 hours'
        WHERE id = $1::uuid
      `, [request.id]);
    }

    const result = await mutation(db);
    if ((result.resourceType == null) !== (result.resourceId == null)) {
      throw new Error('Platform mutation resource type and id must be stored together');
    }
    await platformQuery(db, `
      UPDATE platform_idempotency_requests
      SET state = 'completed', response_status = $2, response_body = $3::jsonb,
          resource_type = $4, resource_id = $5,
          lease_expires_at = NOW(), expires_at = NOW() + INTERVAL '24 hours'
      WHERE id = $1::uuid
    `, [
      request.id,
      result.status,
      result.body,
      result.resourceType ?? null,
      result.resourceId ?? null,
    ]);
    return { ...result, replayed: false };
  });
}

export function sendMutation(c: Context, result: PlatformIdempotentResult): Response {
  c.header('Cache-Control', 'private, no-store');
  c.header('Idempotency-Replayed', result.replayed ? 'true' : 'false');
  switch (result.status) {
    case 200: return c.json(result.body, 200);
    case 201: return c.json(result.body, 201);
    case 202: return c.json(result.body, 202);
  }
}

export async function enqueuePlatformEvent(
  db: PlatformDb,
  eventType: string,
  aggregateType: string,
  aggregateId: string,
  dedupeKey: string,
  payload: Record<string, unknown>,
): Promise<void> {
  await platformQuery(db, `
    INSERT INTO platform_outbox_events (
      event_type, aggregate_type, aggregate_id, dedupe_key, payload
    ) VALUES ($1, $2, $3, $4, $5::jsonb)
    ON CONFLICT (dedupe_key) DO NOTHING
  `, [eventType, aggregateType, aggregateId, dedupeKey, payload]);
}

export async function requireInstructor(db: PlatformDb, actor: PlatformActor, lock = false): Promise<string> {
  if (actor.userId == null) forbidden('A user-backed instructor account is required');
  const rows = await platformQuery<{ id: string }>(db, `
    SELECT id::text AS id
    FROM platform_instructors
    WHERE user_id = $1 AND status = 'active'
    ${lock ? 'FOR SHARE' : ''}
  `, [actor.userId]);
  if (!rows[0]) forbidden('Active instructor access required');
  return rows[0].id;
}

export async function requireCourseOwner(
  db: PlatformDb,
  actor: PlatformActor,
  courseId: string,
  lock = false,
): Promise<string> {
  const instructorId = await requireInstructor(db, actor, lock);
  const rows = await platformQuery<{ role: string }>(db, `
    SELECT role
    FROM platform_course_owners
    WHERE course_id = $1::uuid AND instructor_id = $2::uuid AND status = 'active'
      AND role IN ('owner', 'co_instructor', 'editor')
    ${lock ? 'FOR SHARE' : ''}
  `, [courseId, instructorId]);
  if (!rows[0]) notFound('Course');
  return instructorId;
}

/** A current grant can cover only selected lessons. For playback, use
 * courseEntitlementPredicate with the requested lesson. The alias is e. */
export const CURRENT_COURSE_GRANT_PREDICATE = `
  e.user_id IS NOT NULL AND e.status='active' AND e.valid_from<=NOW()
  AND (e.valid_until IS NULL OR e.valid_until>NOW())
  AND (NOT EXISTS (SELECT 1 FROM platform_entitlement_ledger l WHERE l.entitlement_id=e.id)
    OR EXISTS (SELECT 1 FROM platform_entitlement_ledger l WHERE l.entitlement_id=e.id AND l.delta_access=1
      AND l.valid_from<=NOW() AND (l.valid_until IS NULL OR l.valid_until>NOW())
      AND NOT EXISTS (SELECT 1 FROM platform_entitlement_ledger reversal WHERE reversal.reversal_of_ledger_id=l.id)))
`;

/** Analytics excludes members of the course's teaching team. */
export const ACTIVE_COURSE_LEARNER_PREDICATE = `
  ${CURRENT_COURSE_GRANT_PREDICATE}
  AND NOT EXISTS (
    SELECT 1 FROM platform_course_owners teaching_owner
    JOIN platform_instructors teaching_instructor ON teaching_instructor.id=teaching_owner.instructor_id
    WHERE teaching_owner.course_id=e.course_id AND teaching_instructor.user_id=e.user_id
      AND teaching_owner.status='active' AND teaching_instructor.status='active'
  )
`;

type CourseAlias = 'c' | 'course' | 'lesson_course';

/** A hidden profile can still teach. An editor alone cannot distribute a course. */
export function hasActiveCourseInstructor(courseId: `${CourseAlias}.id`): string {
  return `EXISTS (
    SELECT 1 FROM platform_course_owners distribution_owner
    JOIN platform_instructors distribution_instructor ON distribution_instructor.id=distribution_owner.instructor_id
    WHERE distribution_owner.course_id=${courseId} AND distribution_owner.status='active'
      AND distribution_owner.role IN ('owner', 'co_instructor')
      AND distribution_instructor.status='active' AND distribution_instructor.user_id IS NOT NULL
  )`;
}

// Do not distribute archived footage or footage from an inactive instructor.
export function distributableCourseContent(courseId: `${CourseAlias}.id`): string {
  return `(${hasActiveCourseInstructor(courseId)} AND NOT EXISTS (
    SELECT 1 FROM platform_lessons video_lesson
    JOIN platform_lesson_revisions video_revision ON video_revision.lesson_id=video_lesson.id
      AND video_revision.revision=video_lesson.current_revision
    JOIN platform_media_assets video_asset ON video_asset.id=video_revision.media_id
    WHERE video_lesson.course_id=${courseId} AND video_lesson.status='published'
      AND (video_asset.status='archived' OR EXISTS (
        SELECT 1 FROM platform_instructors uploader
        WHERE (uploader.id=video_asset.owner_instructor_id OR uploader.user_id=video_asset.owner_user_id)
          AND uploader.status<>'active'
      ))
  ))`;
}

/** Direct links may include legacy unlisted courses. Catalogs pass listedOnly. */
export function publicCourse(alias: CourseAlias, listedOnly = false): string {
  const status = listedOnly ? "= 'published'" : "IN ('published', 'unlisted')";
  return `(${alias}.is_public AND ${alias}.status ${status} AND ${distributableCourseContent(`${alias}.id`)})`;
}

/** Public directory and associated content share this eligibility rule.
 * t.is_visible is the user's preference; only an active instructor can publish
 * a teacher profile. Organization directory entries retain their own behavior. */
export const PUBLIC_DIRECTORY_ENTRY_PREDICATE = `
  t.is_visible=TRUE AND (t.kind='organization' OR EXISTS (
    SELECT 1 FROM platform_instructors directory_instructor
    WHERE directory_instructor.teacher_entry_id=t.id
      AND directory_instructor.status='active' AND directory_instructor.user_id IS NOT NULL
  ))
`;

/** Shared with the course directory. Arguments are fixed SQL expressions from our queries. */
export function courseEntitlementPredicate(courseId: '$2::uuid' | 'lesson.course_id', lessonId: '$3::uuid' | 'lesson.id'): string {
  return `EXISTS (
      SELECT 1 FROM platform_course_entitlements entitlement
      WHERE user_id = $1 AND course_id = ${courseId} AND status = 'active'
        AND valid_from <= NOW() AND (valid_until IS NULL OR valid_until > NOW())
        AND (
          NOT EXISTS (SELECT 1 FROM platform_entitlement_ledger WHERE entitlement_id = entitlement.id)
          OR EXISTS (
            SELECT 1 FROM platform_entitlement_ledger grant_entry
            WHERE grant_entry.entitlement_id = entitlement.id AND grant_entry.delta_access = 1
              AND grant_entry.valid_from <= NOW()
              AND (grant_entry.valid_until IS NULL OR grant_entry.valid_until > NOW())
              AND (grant_entry.lesson_ids IS NULL OR ${lessonId} = ANY(grant_entry.lesson_ids))
              AND NOT EXISTS (
                SELECT 1 FROM platform_entitlement_ledger reversal
                WHERE reversal.reversal_of_ledger_id = grant_entry.id
              )
          )
        )
    ) OR EXISTS (
      SELECT 1
      FROM platform_course_owners co
      JOIN platform_instructors i ON i.id = co.instructor_id
      WHERE i.user_id = $1 AND i.status = 'active' AND co.course_id = ${courseId} AND co.status = 'active'
    )`;
}

export async function requireCourseEntitlement(
  db: PlatformDb,
  actor: PlatformActor,
  courseId: string,
  lessonId?: string,
): Promise<void> {
  if (actor.isAdmin) return;
  if (actor.userId == null) forbidden('A user-backed account is required');
  const rows = await platformQuery<{ allowed: boolean }>(db,
    `SELECT (${courseEntitlementPredicate('$2::uuid', '$3::uuid')}) AS allowed`,
    [actor.userId, courseId, lessonId ?? null]);
  if (!rows[0]?.allowed) forbidden('An active course entitlement is required');
}

export async function findCourseReviewEntitlement(db: PlatformDb, userId: number | null, courseId: string): Promise<string | undefined> {
  const [entitlement] = await platformQuery<{ id: string }>(db, `
    SELECT id::text FROM platform_course_entitlements
    WHERE EXISTS (SELECT 1 FROM platform_courses c WHERE c.id=$2::uuid AND ${publicCourse('c')}) AND user_id = $1 AND course_id = $2::uuid AND status = 'active'
      AND valid_from <= NOW() AND (valid_until IS NULL OR valid_until > NOW())
  `, [userId, courseId]);
  return entitlement?.id;
}

export function isPostgresConflict(error: unknown): boolean {
  return typeof error === 'object' && error !== null
    && 'code' in error && ['23505', '23514', '23503'].includes(String((error as { code: unknown }).code));
}
