import { presentLessonTasks } from './lesson-tasks.js';
import { requirePlatformAdmin, requirePlatformActor } from '../auth.js';
import {
  platformDb,
  requireInstructor,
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
import { booleanField, enumField, pagination, positiveIntegerParam, readJsonObject, stringField } from '../validation.js';
import { requiredParam, assertCourseSlugAvailable, authorizeCourseWrite, requirePublishedLessonForPaidCourse, rethrowCourseSlugConflict } from './course-access.js';
import { COURSE_PRESENTATION, effectiveCoursePresentation, courseProjection, courseFields, requireBilingualTitle, hashJson } from './course-fields.js';
import { requiresContentReview, contentReviewIntent, instructorReviewLink, nextContentRevision, submitContentReview, withdrawPendingContentReview, assertNoPendingContentReview } from './content-review.js';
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
  const pendingOnly = admin && c.req.query('pending') === '1';
  const reviewOnly = admin && c.req.query('reviewOnly') === '1';
  const id = c.req.param('id') ? requiredParam(c, 'id') : null;
  const rows = await platformQuery(db, `
    SELECT ${courseProjection(`CASE WHEN review.status IN ('draft','pending','rejected','withdrawn') THEN ${COURSE_PRESENTATION}
      ELSE ${COURSE_PRESENTATION} - 'trialLessonIds' END`)}, COUNT(*) OVER()::int AS "resultTotal",
      ${COURSE_EDIT_VERSION} AS "editVersion", c.is_public AS "isPublic",
      (SELECT COUNT(*)::int FROM platform_content_reviews qr
        WHERE qr.course_id=c.id AND qr.status='pending' AND qr.quiz_id IS NOT NULL) AS "pendingQuizCount",
      COALESCE((SELECT jsonb_agg(jsonb_build_object('id', q.id::text, 'lessonId', q.lesson_id::text,
        'titleZh', qv.title_zh, 'titleEn', qv.title_en) ORDER BY qr.submitted_at, qr.id)
        FROM platform_content_reviews qr JOIN platform_quizzes q ON q.id=qr.quiz_id
        JOIN platform_quiz_revisions qv ON qv.quiz_id=q.id AND qv.revision=qr.candidate_revision
        WHERE qr.course_id=c.id AND qr.status='pending' AND $2::text IS NOT NULL), '[]'::jsonb) AS "pendingQuizzes",
      review.id::text AS "reviewId", review.status AS "reviewStatus", review.decision_note AS "reviewNote",
      CASE WHEN $2::text IS NOT NULL AND live.status='published' AND review.id IS NOT NULL THEN jsonb_build_object(
        'titleZh', live.title_zh, 'titleEn', live.title_en, 'summaryZh', COALESCE(NULLIF(live.summary_zh,''),c.presentation_defaults->>'summaryZh',live.summary_zh),
        'summaryEn', COALESCE(NULLIF(live.summary_en,''),c.presentation_defaults->>'summaryEn',live.summary_en),
        'descriptionZh', live.description_zh, 'descriptionEn', live.description_en, 'presentation', ${effectiveCoursePresentation('live.presentation')}, 'slug', c.slug,
        'status', c.status, 'baseAmountMinor', c.base_amount_minor, 'memberAmountMinor', c.member_amount_minor,
        'currency', c.currency, 'enrollmentMode', c.enrollment_mode
      ) END AS "reviewBase",
      review.target_status AS "reviewTargetStatus", review.metadata AS "reviewMetadata", review.submitted_at AS "reviewSubmittedAt",
      (SELECT display_name_snapshot FROM platform_instructors WHERE user_id=review.submitted_by_user_id) AS "reviewSubmittedBy",
      COALESCE((SELECT jsonb_agg(jsonb_build_object('id', l.id::text, 'slug', COALESCE(lreview.metadata->>'slug',l.slug),
        'ordinal', COALESCE((lreview.metadata->>'ordinal')::int,l.ordinal), 'status', l.status, 'liveAccessScope', l.access_scope,
        'accessScope', CASE WHEN lreview.metadata->>'accessScopeChanged' IS DISTINCT FROM 'false' THEN COALESCE(lreview.metadata->>'accessScope', l.access_scope) ELSE l.access_scope END,
        'lessonType', COALESCE(lreview.metadata->>'lessonType', l.lesson_type),
        'posterId', COALESCE(poster_cover.id, poster_video.id)::text, 'posterRevision', lr.revision,
        'liveSection', jsonb_build_object('lessonType', l.lesson_type, 'slug', l.slug, 'titleZh', llive.title_zh, 'titleEn', llive.title_en),
        'hasVideo', CASE WHEN lr.revision IS NOT NULL AND (NOT $8::boolean OR l.status='published' OR lreview.id IS NOT NULL) THEN lr.media_id IS NOT NULL END,
        'mediaId', CASE WHEN NOT $8::boolean OR l.status='published' OR lreview.id IS NOT NULL THEN lr.media_id::text END,
        'durationSeconds', CASE WHEN NOT $8::boolean OR l.status='published' OR lreview.id IS NOT NULL THEN lr.duration_seconds END,
        'titleZh', lr.title_zh, 'titleEn', lr.title_en,
        'coverMediaId', CASE WHEN NOT $8::boolean OR l.status='published' OR lreview.id IS NOT NULL THEN lr.cover_media_id::text END,
        'bodyZh', CASE WHEN $2::text IS NOT NULL AND (NOT $8::boolean OR l.status='published' OR lreview.id IS NOT NULL) THEN lr.body_zh END,
        'bodyEn', CASE WHEN $2::text IS NOT NULL AND (NOT $8::boolean OR l.status='published' OR lreview.id IS NOT NULL) THEN lr.body_en END,
        'videoChapters', CASE WHEN $2::text IS NOT NULL AND (NOT $8::boolean OR l.status='published' OR lreview.id IS NOT NULL) THEN lr.body_zh->'videoChapters' END,
        'reviewId', lreview.id::text, 'reviewStatus', lreview.status, 'reviewNote', lreview.decision_note,
        'reviewBase', CASE WHEN $2::text IS NOT NULL AND llive.status='published' AND lreview.id IS NOT NULL THEN jsonb_build_object(
          'titleZh', llive.title_zh, 'titleEn', llive.title_en, 'bodyZh', llive.body_zh, 'bodyEn', llive.body_en,
          'videoChapters', llive.body_zh->'videoChapters',
          'mediaId', llive.media_id::text, 'coverMediaId', llive.cover_media_id::text,
          'status', l.status, 'accessScope', l.access_scope, 'lessonType', l.lesson_type,
          'slug', l.slug, 'ordinal', l.ordinal, 'durationSeconds', llive.duration_seconds
        ) END, 'reviewMetadata', lreview.metadata, 'reviewTargetStatus', lreview.target_status, 'reviewSubmittedAt', lreview.submitted_at,
        'reviewSubmittedBy', (SELECT display_name_snapshot FROM platform_instructors WHERE user_id=lreview.submitted_by_user_id),
        'driveVideo', CASE WHEN NOT $8::boolean THEN (SELECT media.metadata->>'driveNodeId' FROM platform_media_assets media WHERE media.id = lr.media_id) END) ORDER BY l.ordinal)
      FROM platform_lessons l LEFT JOIN LATERAL (
        SELECT * FROM platform_content_reviews WHERE lesson_id=l.id AND quiz_id IS NULL AND base_revision=l.current_revision AND l.status<>'archived'
          AND ($1::uuid IS NOT NULL OR status<>'draft')
        ORDER BY candidate_revision DESC, submitted_at DESC, id DESC LIMIT 1
      ) lreview ON (NOT $8::boolean OR lreview.status IN ('pending','rejected'))
      LEFT JOIN platform_lesson_revisions lr ON lr.lesson_id = l.id AND lr.revision =
        CASE WHEN lreview.status IN ('draft','pending','rejected','withdrawn') THEN lreview.candidate_revision ELSE l.current_revision END
      LEFT JOIN platform_lesson_revisions llive ON llive.lesson_id=l.id AND llive.revision=l.current_revision
      LEFT JOIN platform_media_assets poster_cover ON $1::uuid IS NOT NULL AND $2::text IS NOT NULL AND poster_cover.id=lr.cover_media_id
        AND poster_cover.status='ready' AND poster_cover.access_scope IN ('public','entitled')
      LEFT JOIN platform_media_assets poster_video ON $1::uuid IS NOT NULL AND $2::text IS NOT NULL AND poster_video.id=lr.media_id
        AND poster_video.status='ready' AND poster_video.access_scope IN ('public','entitled') AND poster_video.mime_type LIKE 'video/%'
      WHERE l.course_id = c.id AND (NOT $8::boolean OR l.status='published' OR lreview.id IS NOT NULL
        OR (l.status<>'archived' AND EXISTS (
          SELECT 1 FROM platform_content_reviews pending_quiz WHERE pending_quiz.lesson_id=l.id
            AND pending_quiz.quiz_id IS NOT NULL AND pending_quiz.status='pending'
        )))), '[]'::jsonb) AS lessons
    FROM platform_courses c
    LEFT JOIN LATERAL (
      SELECT * FROM platform_content_reviews WHERE course_id=c.id AND lesson_id IS NULL AND base_revision=c.current_revision
        AND c.status<>'archived'
      ORDER BY candidate_revision DESC, submitted_at DESC, id DESC LIMIT 1
    ) review ON ($1::uuid IS NOT NULL OR review.status<>'draft')
      AND (NOT $8::boolean OR review.status IN ('pending','rejected'))
    LEFT JOIN platform_course_revisions r ON r.course_id = c.id AND r.revision =
      CASE WHEN review.status IN ('draft','pending','rejected','withdrawn') THEN review.candidate_revision ELSE c.current_revision END
    LEFT JOIN platform_course_revisions live ON live.course_id=c.id AND live.revision=c.current_revision
    WHERE ($1::uuid IS NULL OR EXISTS (
      SELECT 1 FROM platform_course_owners co WHERE co.course_id = c.id AND co.instructor_id = $1::uuid AND co.status = 'active'
    )) AND ($2::text IS NULL OR c.id::text = $2 OR c.slug = $2)
    AND ($5='' OR r.title_zh ILIKE '%'||$5||'%' OR r.title_en ILIKE '%'||$5||'%')
    AND (NOT $8::boolean OR c.status IN ('published','unlisted') OR (c.status='archived' AND c.published_at IS NOT NULL)
      OR review.id IS NOT NULL OR EXISTS (
        SELECT 1 FROM platform_content_reviews child WHERE child.course_id=c.id AND child.lesson_id IS NOT NULL
          AND (child.status='pending' OR ($2::text IS NOT NULL AND c.status='draft' AND child.status IN ('approved','rejected')))
      ))
    AND (NOT $7::boolean OR (c.status<>'archived' AND EXISTS (
      SELECT 1 FROM platform_content_reviews pending WHERE pending.course_id=c.id AND pending.status='pending'
    )))
    ORDER BY CASE WHEN $1::uuid IS NULL AND (review.status='pending' OR EXISTS (SELECT 1 FROM platform_content_reviews pending WHERE pending.course_id=c.id AND pending.status='pending')) THEN 0 ELSE 1 END,
      CASE WHEN $6='title' THEN COALESCE(NULLIF(r.title_zh,''),r.title_en) END ASC, c.updated_at DESC, c.id LIMIT $3 OFFSET $4
  `, [instructorId, id, pageSize, offset,q,c.req.query('sort')??'updated', pendingOnly, reviewOnly]);
  if (id && !rows[0]) notFound('Course');
  for (const row of rows) {
    if (!Array.isArray(row.lessons)) continue;
    row.lessons = row.lessons.map(({ posterId, posterRevision, ...lesson }) => {
      presentLessonTasks(lesson, true);
      if (lesson.reviewBase) presentLessonTasks(lesson.reviewBase, true);
      if (!posterId || !posterRevision) return lesson;
      const token = platformLessonCoverToken(lesson.id, posterRevision, posterId, true);
      return token ? { ...lesson, posterUrl: `/v1/platform/lessons/${encodeURIComponent(lesson.id)}/cover?${new URLSearchParams({ token, revision: String(posterRevision) })}` } : lesson;
    });
  }
  if (!admin && id && rows[0]) {
    const courseId = String(rows[0].id);
    const history = await platformQuery<{
      id: string; lessonId: string | null; quizId: string | null;
      titleZh: string | null; titleEn: string | null; status: string;
      note: string | null; submittedAt: string; decidedAt: string | null;
    }>(db, `
      SELECT r.id::text, r.lesson_id::text AS "lessonId", r.quiz_id::text AS "quizId",
        COALESCE(qv.title_zh, lv.title_zh, cv.title_zh) AS "titleZh",
        COALESCE(qv.title_en, lv.title_en, cv.title_en) AS "titleEn",
        r.status, r.decision_note AS note, r.submitted_at AS "submittedAt", r.decided_at AS "decidedAt"
      FROM (
        SELECT * FROM platform_content_reviews WHERE course_id=$1::uuid AND status<>'draft'
        ORDER BY submitted_at DESC, id DESC LIMIT 50
      ) r
      LEFT JOIN platform_course_revisions cv ON r.lesson_id IS NULL AND cv.course_id=r.course_id AND cv.revision=r.candidate_revision
      LEFT JOIN platform_lesson_revisions lv ON r.quiz_id IS NULL AND lv.lesson_id=r.lesson_id AND lv.revision=r.candidate_revision
      LEFT JOIN platform_quiz_revisions qv ON qv.quiz_id=r.quiz_id AND qv.revision=r.candidate_revision
      ORDER BY r.submitted_at DESC, r.id DESC
    `, [courseId]);
    rows[0].contentReviewHistory = history.map(record => ({
      ...record, link: instructorReviewLink(courseId, record.lessonId, record.quizId),
    }));
  }
  if (admin && id && rows[0] && !reviewOnly) {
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
  const isPublic = body.status !== 'private_draft';
  const input = courseFields(isPublic ? contentReviewIntent(body, admin) : { ...body, status: 'draft' }, true);
  if (platformTrialLessonIds(input.presentation)?.length) badRequest('Select trial lessons after creating the course');
  const title = requireBilingualTitle(input.titleZh, input.titleEn);
  if (input.presentation) delete input.presentation.trialLessonIds;
  const requestedStatus = input.status ?? 'draft';
  const reviewRequired = requiresContentReview(admin, requestedStatus);
  const status = reviewRequired ? 'draft' : requestedStatus;
  const revisionStatus = status === 'published' || status === 'unlisted' ? 'published' : 'draft';
  if (input.memberAmountMinor != null && input.baseAmountMinor != null && input.memberAmountMinor > input.baseAmountMinor) {
    badRequest('memberAmountMinor cannot exceed baseAmountMinor');
  }
  const result = await withIdempotency(c, actor, `platform.${admin ? 'admin' : 'instructor'}.course.create`, body, async (db) => {
    const instructorId = admin ? null : await requireInstructor(db, actor);
    await assertCourseSlugAvailable(db, input.slug!, null);
    await requirePublishedLessonForPaidCourse(db, null, status, input.enrollmentMode ?? 'purchase', input.baseAmountMinor ?? 0);
    try {
      const rows = await platformQuery<{ id: string; slug: string }>(db, `
        INSERT INTO platform_courses (
          slug, status, current_revision, base_amount_minor, member_amount_minor, currency,
          enrollment_mode, created_by_user_id, published_at, archived_at, is_public
        ) VALUES ($1, $2, 1, $3, $4, $5, $6, $7,
          CASE WHEN $2::varchar IN ('published', 'unlisted') THEN NOW() ELSE NULL END,
          CASE WHEN $2::varchar = 'archived' THEN NOW() ELSE NULL END, $8)
        RETURNING id::text AS id, slug
      `, [input.slug, status, input.baseAmountMinor ?? 0, input.memberAmountMinor ?? null,
        input.currency ?? 'CNY', input.enrollmentMode ?? 'purchase', actor.userId, isPublic]);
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
      if (reviewRequired) await submitContentReview(db, {
        courseId: row.id, baseRevision: 1, candidateRevision: 1, targetStatus: requestedStatus, userId: actor.userId,
        metadata: { slug: row.slug, baseAmountMinor: input.baseAmountMinor ?? 0, memberAmountMinor: input.memberAmountMinor ?? null,
          currency: input.currency ?? 'CNY', enrollmentMode: input.enrollmentMode ?? 'purchase' },
      });
      await enqueuePlatformEvent(db, 'platform.course.created', 'course', row.id,
        `course:${row.id}:created`, { courseId: row.id, status });
      return { status: 201, body: { course: { ...row, status, reviewStatus: reviewRequired ? 'pending' : null } }, resourceType: 'course', resourceId: row.id };
    } catch (error) {
      if (typeof error === 'object' && error !== null && 'constraint_name' in error
        && error.constraint_name === 'platform_courses_slug_key') rethrowCourseSlugConflict(error);
      if (isPostgresConflict(error)) conflict('Course data conflicts with an existing record');
      throw error;
    }
  });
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
  const draftPublicationTarget = enumField(body, 'draftPublicationTarget', ['published', 'unlisted'] as const);
  const editVersion = stringField(body, 'editVersion', { min: 1, max: 128 });
  const input = courseFields(contentReviewIntent(body, admin), false);
  const result = await withIdempotency(c, actor, `platform.${admin ? 'admin' : 'instructor'}.course.update:${key}`, body, async (db) => {
    const id = await authorizeCourseWrite(db, actor, key);
    // Read revisions and review rows in a new statement after acquiring the same lock used by approvals.
    await platformQuery(db, 'SELECT id FROM platform_courses WHERE id=$1::uuid FOR UPDATE', [id]);
    const existing = await platformQuery<Record<string, unknown>>(db, `
      SELECT c.slug, c.status, c.base_amount_minor AS "baseAmountMinor", c.member_amount_minor AS "memberAmountMinor",
        c.currency, c.enrollment_mode AS "enrollmentMode", c.current_revision AS "currentRevision",
        ${COURSE_EDIT_VERSION} AS "editVersion",
        r.title_zh AS "titleZh", r.title_en AS "titleEn", r.summary_zh AS "summaryZh", r.summary_en AS "summaryEn",
        r.description_zh AS "descriptionZh", r.description_en AS "descriptionEn", r.presentation,
        live.presentation AS "livePresentation", review.status AS "editingReviewStatus",
        CASE WHEN review.status IN ('draft','rejected','withdrawn') THEN review.metadata END AS "candidateMetadata"
      FROM platform_courses c
      JOIN platform_course_revisions live ON live.course_id=c.id AND live.revision=c.current_revision
      LEFT JOIN LATERAL (
        SELECT candidate_revision,status,metadata FROM platform_content_reviews WHERE course_id=c.id AND lesson_id IS NULL
          AND base_revision=c.current_revision AND c.status<>'archived'
        ORDER BY candidate_revision DESC,submitted_at DESC,id DESC LIMIT 1
      ) review ON (NOT $2::boolean OR review.status<>'draft')
      JOIN platform_course_revisions r ON r.course_id=c.id AND r.revision=CASE WHEN review.status IN ('draft','rejected','withdrawn') AND c.status<>'archived' THEN review.candidate_revision ELSE c.current_revision END
      WHERE c.id = $1::uuid
    `, [id, admin]);
    const current = existing[0];
    if (!current) notFound('Course');
    if (editVersion !== undefined && editVersion !== current.editVersion) courseEditConflict();
    const status = input.status ?? (current.editingReviewStatus === 'draft' ? 'draft' : String(current.status));
    if (input.status === 'archived') return archiveCourseWrite(db, id);
    if (current.status === 'archived') {
      if (status !== 'draft') conflict('Restore the archived course to draft first');
      await withdrawPendingContentReview(db, id, null, true);
    } else {
      await assertNoPendingContentReview(db, id, null);
    }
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
    const reviewRequired = requiresContentReview(admin, status);
    const keepLive = !admin && status === 'draft' && ['published', 'unlisted'].includes(String(current.status));
    const slug = input.slug ?? String(old.slug);
    if (slug !== current.slug) await assertCourseSlugAvailable(db, slug, id);
    const historicalSelection = platformTrialLessonIds(old.livePresentation);
    const editingCandidate = old.status !== 'archived' && ['draft','rejected','withdrawn'].includes(String(old.editingReviewStatus));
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
      if (reviewRequired || keepLive) presentation.trialLessonIds = selection;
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
    if (reviewRequired && status === current.status && !changesTrialAccess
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
    if (!reviewRequired) await requirePublishedLessonForPaidCourse(db, id, status, metadata.enrollmentMode, baseAmountMinor);
    const nextRevision = await nextContentRevision(db, id);
    const revisionStatus = !reviewRequired && (status === 'published' || status === 'unlisted') ? 'published' : 'draft';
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
      `, [id, current.currentRevision, nextRevision, draftPublicationTarget ?? current.status, metadata, actor.userId]);
      return { status: 200, body: { course: { id, status: current.status, revision: nextRevision, reviewStatus: 'draft' } }, resourceType: 'course', resourceId: id };
    }
    if (reviewRequired) {
      const reviewId = await submitContentReview(db, { courseId: id, baseRevision: Number(old.currentRevision), candidateRevision: nextRevision,
        targetStatus: status, userId: actor.userId, metadata });
      return { status: 200, body: { course: { id, status: old.status, reviewId, reviewStatus: 'pending' } }, resourceType: 'course', resourceId: id };
    }
    await platformQuery(db, `
      UPDATE platform_courses SET slug = $2, status = $3, current_revision = $4,
        base_amount_minor = $5, member_amount_minor = $6, currency = $7, enrollment_mode = $8,
        published_at = CASE WHEN $3::varchar IN ('published', 'unlisted') THEN COALESCE(published_at, NOW()) ELSE published_at END,
        archived_at = NULL
      WHERE id = $1::uuid
    `, [id, slug, status, nextRevision, baseAmountMinor, memberAmountMinor,
      metadata.currency, metadata.enrollmentMode]);
    await enqueuePlatformEvent(db, 'platform.course.updated', 'course', id,
      `course:${id}:revision:${nextRevision}`, { courseId: id, revision: nextRevision, status });
    return { status: 200, body: { course: { id, revision: nextRevision, status } }, resourceType: 'course', resourceId: id };
  }).catch(rethrowCourseSlugConflict);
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
    const id = await authorizeCourseWrite(db, actor, key);
    await platformQuery(db, 'SELECT id FROM platform_courses WHERE id=$1::uuid FOR UPDATE', [id]);
    return archiveCourseWrite(db, id);
  });
  return sendMutation(c, result);
}

async function setCourseVisibility(c: Context): Promise<Response> {
  const actor = await requirePlatformActor(c);
  const key = requiredParam(c, 'id');
  const body = await readJsonObject(c);
  const isPublic = booleanField(body, 'isPublic');
  if (isPublic === undefined) badRequest('isPublic is required');
  const result = await withIdempotency(c, actor, `platform.course.visibility:${hashJson(key)}`, body, async db => {
    const id = await authorizeCourseWrite(db, actor, key);
    await platformQuery(db, 'UPDATE platform_courses SET is_public=$2 WHERE id=$1::uuid AND is_public IS DISTINCT FROM $2', [id, isPublic]);
    return { status: 200, body: { course: { id, isPublic } }, resourceType: 'course', resourceId: id };
  }, db => authorizeCourseWrite(db, actor, key));
  return sendMutation(c, result);
}

export function registerCourseRoutes(platformCatalogRoutes: Hono): void {
  platformCatalogRoutes.get('/platform/instructor/courses', (c) => listManagedCourses(c, false));

  platformCatalogRoutes.get('/platform/instructor/courses/:id', (c) => listManagedCourses(c, false));

  platformCatalogRoutes.get('/platform/admin/courses', (c) => listManagedCourses(c, true));

  platformCatalogRoutes.get('/platform/admin/courses/:id', (c) => listManagedCourses(c, true));

  platformCatalogRoutes.post('/platform/instructor/courses', (c) => createCourse(c, false));

  platformCatalogRoutes.put('/platform/instructor/courses/:id/visibility', setCourseVisibility);
  platformCatalogRoutes.patch('/platform/instructor/courses/:id', (c) => updateCourse(c, false));

  platformCatalogRoutes.post('/platform/admin/courses', (c) => createCourse(c, true));

  platformCatalogRoutes.patch('/platform/admin/courses/:id', (c) => updateCourse(c, true));

  platformCatalogRoutes.delete('/platform/instructor/courses/:id', (c) => archiveCourse(c, false));

  platformCatalogRoutes.delete('/platform/admin/courses/:id', (c) => archiveCourse(c, true));
}
