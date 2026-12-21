import { presentLessonTasks } from './lesson-tasks.js';
import { requirePlatformAdmin, requirePlatformActor } from '../auth.js';
import {
  platformDb,
  requireInstructor,
  distributableCourseContent,
  platformQuery,
  withIdempotency,
  enqueuePlatformEvent,
  isPostgresConflict,
  sendMutation,
  type PlatformDb,
} from '../db.js';
import { isPlatformIntroductionLesson, platformCoursePresentationKey, platformTrialAccessChanges, platformTrialLessonIds } from '@cuberoot/shared/platform';
import { notFound, badRequest, conflict } from '../errors.js';
import { platformLessonCoverToken } from '../media_access.js';
import { privateNoStore } from '../http.js';
import { isObject, booleanField, pagination, positiveIntegerParam, readJsonObject, stringField } from '../validation.js';
import { requiredParam, assertCourseSlugAvailable, authorizeCourseWrite, requirePublishedLessonForPaidCourse, rethrowCourseSlugConflict } from './course-access.js';
import { COURSE_PRESENTATION, effectiveCoursePresentation, courseProjection, courseFields, requireBilingualTitle, hashJson } from './course-fields.js';
import { nextContentRevision, withdrawPendingContentReview } from './content-review.js';
import { type Context, type Hono } from 'hono';

const COURSE_EDIT_VERSION = `concat_ws(':', c.id, c.current_revision, c.status, review.candidate_revision, review.status)`;

function courseEditConflict(): never {
  conflict('Course changed since it was loaded. Open the latest version before saving.', { reason: 'course_edit_conflict' });
}

async function listManagedCourses(c: Context, admin: boolean): Promise<Response> {
  const actor = admin ? await requirePlatformAdmin(c) : await requirePlatformActor(c);
  const { page, pageSize, offset } = pagination(c, 100);
  const db = platformDb();
  const q=c.req.query('q')?.trim().slice(0,200)??'';
  let instructorId: string | null = null;
  if (!admin) instructorId = await requireInstructor(db, actor);
  const id = c.req.param('id') ? requiredParam(c, 'id') : null;
  const rows = await platformQuery(db, `
    SELECT ${courseProjection(`CASE WHEN review.id IS NOT NULL THEN ${COURSE_PRESENTATION}
      ELSE ${COURSE_PRESENTATION} - 'trialLessonIds' END`)}, COUNT(*) OVER()::int AS "resultTotal",
      c.is_public AS "isPublic", ${COURSE_EDIT_VERSION} AS "editVersion",
      CASE WHEN review.id IS NOT NULL THEN 'draft' ELSE c.status END AS "editStatus",
      review.metadata AS "draftMetadata",
      COALESCE((SELECT jsonb_agg(jsonb_build_object('id', l.id::text, 'slug', COALESCE(lreview.metadata->>'slug',l.slug),
        'ordinal', COALESCE((lreview.metadata->>'ordinal')::int,l.ordinal), 'status', l.status, 'liveAccessScope', l.access_scope,
        'accessScope', CASE WHEN lreview.metadata->>'accessScopeChanged' IS DISTINCT FROM 'false' THEN COALESCE(lreview.metadata->>'accessScope', l.access_scope) ELSE l.access_scope END,
        'lessonType', COALESCE(lreview.metadata->>'lessonType', l.lesson_type),
        'posterId', COALESCE(poster_cover.id, poster_video.id)::text, 'posterRevision', lr.revision,
        'liveSection', jsonb_build_object('lessonType', l.lesson_type, 'slug', l.slug, 'titleZh', llive.title_zh, 'titleEn', llive.title_en),
        'hasVideo', lr.media_id IS NOT NULL, 'mediaId', lr.media_id::text,
        'durationSeconds', lr.duration_seconds, 'titleZh', lr.title_zh, 'titleEn', lr.title_en,
        'coverMediaId', lr.cover_media_id::text,
        'bodyZh', CASE WHEN $2::text IS NOT NULL THEN lr.body_zh END,
        'bodyEn', CASE WHEN $2::text IS NOT NULL THEN lr.body_en END,
        'videoChapters', CASE WHEN $2::text IS NOT NULL THEN lr.body_zh->'videoChapters' END,
        'editStatus', CASE WHEN lreview.id IS NOT NULL THEN 'draft' ELSE l.status END,
        'driveVideo', (SELECT media.metadata->>'driveNodeId' FROM platform_media_assets media WHERE media.id = lr.media_id)) ORDER BY l.ordinal)
      FROM platform_lessons l LEFT JOIN LATERAL (
        SELECT * FROM platform_content_reviews WHERE lesson_id=l.id AND quiz_id IS NULL AND base_revision=l.current_revision AND l.status<>'archived'
          AND $1::uuid IS NOT NULL AND status IN ('draft','pending','rejected','withdrawn')
        ORDER BY candidate_revision DESC, submitted_at DESC, id DESC LIMIT 1
      ) lreview ON true
      LEFT JOIN platform_lesson_revisions lr ON lr.lesson_id = l.id AND lr.revision =
        COALESCE(lreview.candidate_revision, l.current_revision)
      LEFT JOIN platform_lesson_revisions llive ON llive.lesson_id=l.id AND llive.revision=l.current_revision
      LEFT JOIN platform_media_assets poster_cover ON $1::uuid IS NOT NULL AND $2::text IS NOT NULL AND poster_cover.id=lr.cover_media_id
        AND poster_cover.status='ready' AND poster_cover.access_scope IN ('public','entitled')
      LEFT JOIN platform_media_assets poster_video ON $1::uuid IS NOT NULL AND $2::text IS NOT NULL AND poster_video.id=lr.media_id
        AND poster_video.status='ready' AND poster_video.access_scope IN ('public','entitled') AND poster_video.mime_type LIKE 'video/%'
      WHERE l.course_id = c.id), '[]'::jsonb) AS lessons
    FROM platform_courses c
    LEFT JOIN LATERAL (
      SELECT * FROM platform_content_reviews WHERE course_id=c.id AND lesson_id IS NULL AND base_revision=c.current_revision
        AND c.status<>'archived' AND $1::uuid IS NOT NULL AND status IN ('draft','pending','rejected','withdrawn')
      ORDER BY candidate_revision DESC, submitted_at DESC, id DESC LIMIT 1
    ) review ON true
    LEFT JOIN platform_course_revisions r ON r.course_id = c.id AND r.revision =
      COALESCE(review.candidate_revision,c.current_revision)
    WHERE ($1::uuid IS NULL OR EXISTS (
      SELECT 1 FROM platform_course_owners co WHERE co.course_id = c.id AND co.instructor_id = $1::uuid AND co.status = 'active'
    )) AND ($2::text IS NULL OR c.id::text = $2 OR c.slug = $2)
    AND ($5='' OR r.title_zh ILIKE '%'||$5||'%' OR r.title_en ILIKE '%'||$5||'%')
    ORDER BY
      CASE WHEN $6='title' THEN COALESCE(NULLIF(r.title_zh,''),r.title_en) END ASC, c.updated_at DESC, c.id LIMIT $3 OFFSET $4
  `, [instructorId, id, pageSize, offset,q,c.req.query('sort')??'updated']);
  if (id && !rows[0]) notFound('Course');
  for (const row of rows) {
    if (isObject(row.draftMetadata)) {
      // A draft slug can differ from the public address that opened this editor.
      if (!admin && id && row.draftMetadata.slug !== undefined && row.draftMetadata.slug !== row.slug) row.liveSlug = row.slug;
      for (const key of ['slug', 'baseAmountMinor', 'memberAmountMinor', 'currency', 'enrollmentMode']) {
        if (key in row.draftMetadata) row[key] = row.draftMetadata[key];
      }
    }
    delete row.draftMetadata;
    if (!Array.isArray(row.lessons)) continue;
    row.lessons = row.lessons.map(({ posterId, posterRevision, ...lesson }) => {
      presentLessonTasks(lesson, true);
      if (!posterId || !posterRevision || !instructorId) return lesson;
      const token = platformLessonCoverToken(lesson.id, posterRevision, posterId, instructorId);
      return token ? { ...lesson, posterUrl: `/v1/platform/lessons/${encodeURIComponent(lesson.id)}/cover?${new URLSearchParams({ token, revision: String(posterRevision), previewInstructor: instructorId })}` } : lesson;
    });
  }
  if (admin && id && rows[0]) {
    const moderationPage = positiveIntegerParam(c.req.query('moderationPage') ?? '1', 'moderationPage');
    if (moderationPage > 10000) badRequest('moderationPage is out of range');
    const reviews = await platformQuery(db, `
      SELECT review.id::text, review.rating, review.title, review.body, review.status,
        review.moderation_note AS "moderationNote", author.display_name AS "authorName"
      FROM platform_course_reviews review JOIN app_users author ON author.id=review.user_id
      WHERE review.course_id=$1::uuid AND review.status IN ('published', 'hidden')
      ORDER BY review.created_at DESC, review.id DESC LIMIT 21 OFFSET $2
    `, [rows[0].id, (moderationPage - 1) * 20]);
    rows[0].reviewsForModeration = reviews.slice(0, 20);
    rows[0].reviewModerationHasMore = reviews.length > 20;
  }
  privateNoStore(c);
  return c.json(id ? { course: rows[0] } : { courses: rows, page, pageSize, total:Number(rows[0]?.resultTotal??0) });
}

async function createCourse(c: Context, admin: boolean): Promise<Response> {
  const actor = admin ? await requirePlatformAdmin(c) : await requirePlatformActor(c);
  const body = await readJsonObject(c);
  const input = courseFields(body, true);
  if (platformTrialLessonIds(input.presentation)?.length) badRequest('Select trial lessons after creating the course');
  const title = requireBilingualTitle(input.titleZh, input.titleEn);
  if (input.presentation) delete input.presentation.trialLessonIds;
  const status = input.status ?? 'draft';
  const revisionStatus = status === 'published' ? 'published' : 'draft';
  if (input.memberAmountMinor != null && input.baseAmountMinor != null && input.memberAmountMinor > input.baseAmountMinor) {
    badRequest('memberAmountMinor cannot exceed baseAmountMinor');
  }
  const result = await withIdempotency(c, actor, `platform.${admin ? 'admin' : 'instructor'}.course.create`, body, async (db) => {
    const instructorId = admin ? null : await requireInstructor(db, actor, true);
    await assertCourseSlugAvailable(db, input.slug!, null);
    await requirePublishedLessonForPaidCourse(db, null, status, input.enrollmentMode ?? 'purchase', input.baseAmountMinor ?? 0);
    try {
      const rows = await platformQuery<{ id: string; slug: string }>(db, `
        INSERT INTO platform_courses (
          slug, status, current_revision, base_amount_minor, member_amount_minor, currency,
          enrollment_mode, created_by_user_id, published_at, archived_at
        ) VALUES ($1, $2, 1, $3, $4, $5, $6, $7,
          CASE WHEN $2::varchar = 'published' THEN NOW() ELSE NULL END,
          CASE WHEN $2::varchar = 'archived' THEN NOW() ELSE NULL END)
        RETURNING id::text AS id, slug
      `, [input.slug, status, input.baseAmountMinor ?? 0, input.memberAmountMinor ?? null,
        input.currency ?? 'CNY', input.enrollmentMode ?? 'purchase', actor.userId]);
      const row = rows[0];
      const revision = {
        ...title, summaryZh: input.summaryZh ?? '',
        summaryEn: input.summaryEn ?? '', descriptionZh: input.descriptionZh ?? '', descriptionEn: input.descriptionEn ?? '', presentation: input.presentation ?? {},
      };
      await platformQuery(db, `
        INSERT INTO platform_course_revisions (
          course_id, revision, title_zh, title_en, summary_zh, summary_en,
          description_zh, description_en, status, content_hash,
          created_by_user_id, published_by_user_id, published_at, presentation
        ) VALUES ($1::uuid, 1, $2, $3, $4, $5, $6, $7, $8, decode($9, 'hex'), $10,
          CASE WHEN $8::varchar = 'published' THEN $10::bigint ELSE NULL END,
          CASE WHEN $8::varchar = 'published' THEN NOW() ELSE NULL END, $11::jsonb)
      `, [row.id, revision.titleZh, revision.titleEn, revision.summaryZh, revision.summaryEn,
        revision.descriptionZh, revision.descriptionEn, revisionStatus, hashJson(revision), actor.userId, revision.presentation]);
      if (instructorId) {
        await platformQuery(db, `
          INSERT INTO platform_course_owners (course_id, instructor_id, role, revenue_share_bps, created_by_user_id)
          VALUES ($1::uuid, $2::uuid, 'owner', 10000, $3)
        `, [row.id, instructorId, actor.userId]);
      }
      await enqueuePlatformEvent(db, 'platform.course.created', 'course', row.id,
        `course:${row.id}:created`, { courseId: row.id, status });
      return { status: 201, body: { course: { ...row, status } }, resourceType: 'course', resourceId: row.id };
    } catch (error) {
      if (typeof error === 'object' && error !== null && 'constraint_name' in error
        && error.constraint_name === 'platform_courses_slug_key') rethrowCourseSlugConflict(error);
      if (isPostgresConflict(error)) conflict('Course data conflicts with an existing record');
      throw error;
    }
  }, admin ? undefined : (db, id) => authorizeCourseWrite(db, actor, id!, true));
  return sendMutation(c, result);
}

async function courseTrialLessons(db: PlatformDb, courseId: string) {
  const lessons = await platformQuery<{ id: string; accessScope: string } & Record<string, unknown>>(db, `
    SELECT l.id::text AS id, l.slug, l.lesson_type AS "lessonType", l.access_scope AS "accessScope",
      r.title_zh AS "titleZh", r.title_en AS "titleEn"
    FROM platform_lessons l JOIN platform_lesson_revisions r ON r.lesson_id = l.id AND r.revision = l.current_revision
    WHERE l.course_id = $1::uuid AND l.status <> 'archived' FOR UPDATE OF l
  `, [courseId]);
  return lessons.filter(lesson => !isPlatformIntroductionLesson(lesson));
}

/** Apply deliberate selection changes under the course write lock. */
export async function saveCourseTrialLessonSelection(db: PlatformDb, courseId: string, selectedIds: readonly string[],
  baseline?: readonly string[]): Promise<void> {
  const eligible = await courseTrialLessons(db, courseId);
  const selected = new Set(selectedIds);
  const eligibleIds = new Set(eligible.map(lesson => lesson.id));
  if (!baseline && selectedIds.some(id => !eligibleIds.has(id))) badRequest('Select available lessons in this course');
  const before = baseline && new Set(baseline);
  const affected = eligible.filter(lesson => !before || before.has(lesson.id) !== selected.has(lesson.id)).map(lesson => lesson.id);
  if (!affected.length) return;
  await platformQuery(db, `
    UPDATE platform_lessons SET access_scope = CASE WHEN id::text = ANY($2::text[]) THEN 'public' ELSE 'entitled' END
    WHERE course_id = $1::uuid AND id::text = ANY($3::text[])
      AND access_scope IS DISTINCT FROM CASE WHEN id::text = ANY($2::text[]) THEN 'public' ELSE 'entitled' END
  `, [courseId, selectedIds, affected]);
}

async function updateCourse(c: Context, admin: boolean): Promise<Response> {
  const actor = admin ? await requirePlatformAdmin(c) : await requirePlatformActor(c);
  const key = requiredParam(c, 'id');
  const body = await readJsonObject(c);
  const isPublic = booleanField(body, 'isPublic');
  if (isPublic !== undefined && (!admin || Object.keys(body).length !== 1)) badRequest('Invalid course visibility change');
  const editVersion = stringField(body, 'editVersion', { min: 1, max: 128 });
  const input = courseFields(body, false);
  const result = await withIdempotency(c, actor, `platform.${admin ? 'admin' : 'instructor'}.course.update:${key}`, body, async (db) => {
    const id = await authorizeCourseWrite(db, actor, key, true);
    if (isPublic !== undefined) {
      const [course] = await platformQuery(db, `
        UPDATE platform_courses c SET is_public=$2 WHERE c.id=$1::uuid AND c.status='published'
          AND (NOT $2::boolean OR ${distributableCourseContent('c.id')})
        RETURNING id::text,status,is_public AS "isPublic"
      `, [id, isPublic]);
      if (!course) conflict('Only published courses with active instructors and eligible videos can be listed');
      return { status: 200, body: { course }, resourceType: 'course', resourceId: id };
    }
    // Read the latest working draft only after acquiring the parent lock.
    const existing = await platformQuery<Record<string, unknown>>(db, `
      SELECT c.slug, c.status, c.base_amount_minor AS "baseAmountMinor", c.member_amount_minor AS "memberAmountMinor",
        c.currency, c.enrollment_mode AS "enrollmentMode", c.current_revision AS "currentRevision",
        ${COURSE_EDIT_VERSION} AS "editVersion",
        r.title_zh AS "titleZh", r.title_en AS "titleEn", r.summary_zh AS "summaryZh", r.summary_en AS "summaryEn",
        r.description_zh AS "descriptionZh", r.description_en AS "descriptionEn", r.presentation,
        live.presentation AS "livePresentation", review.status AS "workingDraftStatus",
        review.metadata AS "candidateMetadata"
      FROM platform_courses c
      JOIN platform_course_revisions live ON live.course_id=c.id AND live.revision=c.current_revision
      LEFT JOIN LATERAL (
        SELECT candidate_revision,status,metadata FROM platform_content_reviews WHERE course_id=c.id AND lesson_id IS NULL
          AND base_revision=c.current_revision AND c.status<>'archived'
          AND NOT $2::boolean AND status IN ('draft','pending','rejected','withdrawn')
        ORDER BY candidate_revision DESC,submitted_at DESC,id DESC LIMIT 1
      ) review ON true
      JOIN platform_course_revisions r ON r.course_id=c.id AND r.revision=COALESCE(review.candidate_revision,c.current_revision)
      WHERE c.id = $1::uuid
    `, [id, admin]);
    const current = existing[0];
    if (!current) notFound('Course');
    if (editVersion !== undefined && editVersion !== current.editVersion) courseEditConflict();
    const status = input.status ?? (current.workingDraftStatus != null ? 'draft' : String(current.status));
    if (input.status === 'archived') return archiveCourseWrite(db, id);
    if (current.status === 'archived') conflict('Deleted courses cannot be restored');
    if (admin && status === 'draft' && current.status === 'published') conflict('Published courses cannot return to draft');
    await withdrawPendingContentReview(db, id, null);
    const old = { ...current, ...(current.status !== 'archived' && current.candidateMetadata && typeof current.candidateMetadata === 'object' ? current.candidateMetadata : {}) };
    // A legacy editor always sent both titles and the enrollment mode, including for title-only edits.
    // Sparse API patches carry explicit field intent and retain their existing behavior.
    const legacyFormSnapshot = editVersion === undefined && input.titleZh !== undefined
      && input.titleEn !== undefined && input.enrollmentMode !== undefined;
    if (legacyFormSnapshot && (
      (input.baseAmountMinor !== undefined && input.baseAmountMinor !== Number(old.baseAmountMinor))
      || (input.memberAmountMinor !== undefined && input.memberAmountMinor !== (old.memberAmountMinor == null ? null : Number(old.memberAmountMinor)))
      || (input.currency !== undefined && input.currency !== old.currency)
      || (input.enrollmentMode !== undefined && input.enrollmentMode !== old.enrollmentMode)
    )) courseEditConflict();
    const keepLive = !admin && status === 'draft' && current.status === 'published';
    const slug = input.slug ?? String(old.slug);
    if (slug !== current.slug) await assertCourseSlugAvailable(db, slug, id);
    const historicalSelection = platformTrialLessonIds(old.livePresentation);
    const editingCandidate = current.workingDraftStatus != null;
    const requestedSelection = platformTrialLessonIds(input.presentation);
    const explicitSelection = booleanField(body, 'trialSelectionChanged') === true;
    // Older clients may submit an unchanged selection from a sealed live revision.
    const staleSnapshot = !editingCandidate && !explicitSelection && historicalSelection !== undefined
      && JSON.stringify(requestedSelection) === JSON.stringify([...historicalSelection].sort());
    // Only legacy clients submit a course-wide selection; course edits otherwise leave lesson access alone.
    const selection = staleSnapshot ? undefined : requestedSelection ?? (editingCandidate ? platformTrialLessonIds(old.presentation) : undefined);
    const presentation = { ...(input.presentation ?? old.presentation as Record<string, unknown> ?? {}) };
    if (input.presentation && old.presentation && typeof old.presentation === 'object') {
      for (const key of ['target', 'targetZh', 'targetEn']) {
        const value = (old.presentation as Record<string, unknown>)[key];
        if (typeof value === 'string') presentation[key] = value;
      }
    }
    delete presentation.trialLessonIds;
    let trialSelectionBase: string[] | undefined;
    let changesTrialAccess = false;
    if (selection !== undefined) {
      const eligible = await courseTrialLessons(db, id);
      const eligibleIds = new Set(eligible.map(lesson => lesson.id));
      if (requestedSelection && selection.some(lessonId => !eligibleIds.has(lessonId))) badRequest('Select available lessons in this course');
      const savedBase = platformTrialLessonIds({ trialLessonIds: old.trialSelectionBase });
      const effective = eligible.filter(lesson => lesson.accessScope === 'public').map(lesson => lesson.id);
      trialSelectionBase = editingCandidate && !explicitSelection && savedBase ? savedBase : effective;
      changesTrialAccess = platformTrialAccessChanges(eligible, selection, trialSelectionBase);
      if (keepLive) presentation.trialLessonIds = selection;
      else await saveCourseTrialLessonSelection(db, id, selection, trialSelectionBase);
    }
    const revision = {
      ...requireBilingualTitle(input.titleZh ?? String(old.titleZh), input.titleEn ?? String(old.titleEn)),
      summaryZh: input.summaryZh ?? String(old.summaryZh), summaryEn: input.summaryEn ?? String(old.summaryEn),
      descriptionZh: input.descriptionZh ?? String(old.descriptionZh), descriptionEn: input.descriptionEn ?? String(old.descriptionEn), presentation,
    };
    const baseAmountMinor = input.baseAmountMinor ?? Number(old.baseAmountMinor);
    const memberAmountMinor = input.memberAmountMinor === undefined ? old.memberAmountMinor : input.memberAmountMinor;
    if (memberAmountMinor != null && Number(memberAmountMinor) > baseAmountMinor) badRequest('memberAmountMinor cannot exceed baseAmountMinor');
    const metadata = { slug, baseAmountMinor, memberAmountMinor, currency: input.currency ?? old.currency,
      enrollmentMode: input.enrollmentMode ?? old.enrollmentMode, ...(trialSelectionBase && { trialSelectionBase }) };
    // Publishing an existing draft retires its pointer even when it restores the live values.
    if (!editingCandidate && status === 'published' && status === current.status && !changesTrialAccess
      && slug === current.slug && baseAmountMinor === Number(current.baseAmountMinor)
      && String(memberAmountMinor ?? '') === String(current.memberAmountMinor ?? '')
      && metadata.currency === current.currency && metadata.enrollmentMode === current.enrollmentMode) {
      const [live] = await platformQuery(db, `
        SELECT ${COURSE_PRESENTATION} AS presentation, ${effectiveCoursePresentation('($2::jsonb)')} AS proposed
        FROM platform_courses c JOIN platform_course_revisions r ON r.course_id=c.id AND r.revision=c.current_revision
        WHERE c.id=$1::uuid AND r.status='published'
          AND COALESCE(NULLIF(TRIM(r.title_zh),''), TRIM(r.title_en))=$3 AND COALESCE(NULLIF(TRIM(r.title_en),''), TRIM(r.title_zh))=$4
          AND COALESCE(NULLIF(r.summary_zh,''),c.presentation_defaults->>'summaryZh','')=COALESCE(NULLIF($5,''),c.presentation_defaults->>'summaryZh','')
          AND COALESCE(NULLIF(r.summary_en,''),c.presentation_defaults->>'summaryEn','')=COALESCE(NULLIF($6,''),c.presentation_defaults->>'summaryEn','')
          AND r.description_zh=$7 AND r.description_en=$8
      `, [id, presentation, revision.titleZh, revision.titleEn, revision.summaryZh, revision.summaryEn, revision.descriptionZh, revision.descriptionEn]);
      if (live && platformCoursePresentationKey(live.presentation) === platformCoursePresentationKey(live.proposed)) {
        return { status: 200, body: { course: { id, status, revision: current.currentRevision, unchanged: true } }, resourceType: 'course', resourceId: id };
      }
    }
    await requirePublishedLessonForPaidCourse(db, id, status, metadata.enrollmentMode, baseAmountMinor);
    const nextRevision = await nextContentRevision(db, id);
    const revisionStatus = status === 'published' ? 'published' : 'draft';
    await platformQuery(db, `
      INSERT INTO platform_course_revisions (
        course_id, revision, title_zh, title_en, summary_zh, summary_en, description_zh, description_en,
        status, content_hash, created_by_user_id, published_by_user_id, published_at, presentation
      ) VALUES ($1::uuid, $2, $3, $4, $5, $6, $7, $8, $9, decode($10, 'hex'), $11,
        CASE WHEN $9::varchar = 'published' THEN $11::bigint ELSE NULL END, CASE WHEN $9::varchar = 'published' THEN NOW() ELSE NULL END, $12::jsonb)
    `, [id, nextRevision, revision.titleZh, revision.titleEn, revision.summaryZh, revision.summaryEn,
      revision.descriptionZh, revision.descriptionEn, revisionStatus, hashJson(revision), actor.userId, revision.presentation]);
    if (keepLive) {
      await platformQuery(db, `
        INSERT INTO platform_content_reviews (course_id,base_revision,candidate_revision,target_status,metadata,status,submitted_by_user_id)
        VALUES ($1::uuid,$2,$3,$4,$5::jsonb,'draft',$6)
      `, [id, current.currentRevision, nextRevision, 'published', metadata, actor.userId]);
      return { status: 200, body: { course: { id, status: current.status, revision: nextRevision, editStatus: 'draft' } }, resourceType: 'course', resourceId: id };
    }
    await platformQuery(db, `
      UPDATE platform_courses SET slug = $2, status = $3, current_revision = $4,
        base_amount_minor = $5, member_amount_minor = $6, currency = $7, enrollment_mode = $8,
        published_at = CASE WHEN $3::varchar = 'published' THEN COALESCE(published_at, NOW()) ELSE published_at END,
        archived_at = NULL
      WHERE id = $1::uuid
    `, [id, slug, status, nextRevision, baseAmountMinor, memberAmountMinor,
      metadata.currency, metadata.enrollmentMode]);
    await enqueuePlatformEvent(db, 'platform.course.updated', 'course', id,
      `course:${id}:revision:${nextRevision}`, { courseId: id, revision: nextRevision, status });
    return { status: 200, body: { course: { id, revision: nextRevision, status } }, resourceType: 'course', resourceId: id };
  }, admin ? undefined : (db, id) => authorizeCourseWrite(db, actor, id!, true)).catch(rethrowCourseSlugConflict);
  return sendMutation(c, result);
}

async function archiveCourseWrite(db: PlatformDb, id: string) {
  await withdrawPendingContentReview(db, id, null, true);
  await platformQuery(db, `
    UPDATE platform_courses SET status='archived', archived_at=COALESCE(archived_at,NOW()) WHERE id=$1::uuid
  `, [id]);
  await enqueuePlatformEvent(db, 'platform.course.archived', 'course', id,
    `course:${id}:archived`, { courseId: id });
  return { status: 200 as const, body: { course: { id, status: 'archived' } }, resourceType: 'course', resourceId: id };
}

async function archiveCourse(c: Context, admin: boolean): Promise<Response> {
  const actor = admin ? await requirePlatformAdmin(c) : await requirePlatformActor(c);
  const key = requiredParam(c, 'id');
  const result = await withIdempotency(c, actor, `platform.${admin ? 'admin' : 'instructor'}.course.archive:${key}`, {}, async (db) => {
    const id = await authorizeCourseWrite(db, actor, key, true);
    return archiveCourseWrite(db, id);
  }, admin ? undefined : (db, id) => authorizeCourseWrite(db, actor, id!, true));
  return sendMutation(c, result);
}

export function registerCourseRoutes(platformCatalogRoutes: Hono): void {
  platformCatalogRoutes.get('/platform/instructor/courses', (c) => listManagedCourses(c, false));

  platformCatalogRoutes.get('/platform/instructor/courses/:id', (c) => listManagedCourses(c, false));

  platformCatalogRoutes.get('/platform/admin/courses', (c) => listManagedCourses(c, true));

  platformCatalogRoutes.get('/platform/admin/courses/:id', (c) => listManagedCourses(c, true));

  platformCatalogRoutes.post('/platform/instructor/courses', (c) => createCourse(c, false));

  platformCatalogRoutes.patch('/platform/instructor/courses/:id', (c) => updateCourse(c, false));

  platformCatalogRoutes.post('/platform/admin/courses', (c) => createCourse(c, true));

  platformCatalogRoutes.patch('/platform/admin/courses/:id', (c) => updateCourse(c, true));

  platformCatalogRoutes.delete('/platform/instructor/courses/:id', (c) => archiveCourse(c, false));

  platformCatalogRoutes.delete('/platform/admin/courses/:id', (c) => archiveCourse(c, true));
}
