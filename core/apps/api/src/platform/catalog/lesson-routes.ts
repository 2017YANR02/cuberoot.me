import { requestedLessonTasks, withTimerTasks } from './lesson-tasks.js';
import { requirePlatformAdmin, requirePlatformActor } from '../auth.js';
import { withIdempotency, platformQuery, isPostgresConflict, sendMutation, type PlatformDb } from '../db.js';
import { badRequest, conflict, notFound } from '../errors.js';
import { type JsonObject, isObject, stringField, integerField, enumField, booleanField, readJsonObject } from '../validation.js';
import { courseKey, requiredParam, authorizeCourseWrite, requireUnarchivedCourse } from './course-access.js';
import { SLUG, requireBilingualTitle, hashJson } from './course-fields.js';
import { driveVideoNodeId, driveVideoMediaId, cleanupUnattachedCourseVideo, previewCourseUpload } from './drive-media.js';
import { requiresContentReview, contentReviewIntent, nextContentRevision, submitContentReview, submitDraftCourseWithLesson, publishVideoCourse, assertNoPendingContentReview, saveLessonWorkingDraft, withdrawPendingContentReview } from './content-review.js';
import { courseDriveUploadHandlers } from '../../routes/drive.js';
import { type Context, type Hono } from 'hono';
import { normalizePlatformLessonVideoChapters } from '@cuberoot/shared/platform';

const LESSON_STATUSES = ['draft', 'published', 'archived'] as const;

const ACCESS_SCOPES = ['public', 'entitled'] as const;

function lessonFields(body: JsonObject, required: boolean) {
  const bodyZh = body.bodyZh === undefined ? undefined : body.bodyZh;
  const bodyEn = body.bodyEn === undefined ? undefined : body.bodyEn;
  if (bodyZh !== undefined && !isObject(bodyZh)) badRequest('bodyZh must be an object');
  if (bodyEn !== undefined && !isObject(bodyEn)) badRequest('bodyEn must be an object');
  return {
    slug: stringField(body, 'slug', { required, max: 120, pattern: SLUG }),
    lessonType: enumField(body, 'lessonType', ['introduction', 'core'] as const),
    ordinal: integerField(body, 'ordinal', { required, min: 0, max: 1_000_000 }),
    appendToCourse: booleanField(body, 'appendToCourse'),
    publishCourseWithLesson: booleanField(body, 'publishCourseWithLesson'),
    titleZh: stringField(body, 'titleZh', { max: 240 }),
    titleEn: stringField(body, 'titleEn', { max: 240 }),
    bodyZh, bodyEn,
    videoChapters: body.videoChapters,
    timerTask: body.timerTask,
    timerTasks: requestedLessonTasks(body),
    timerTasksRevision: body.timerTasksRevision,
    durationSeconds: body.durationSeconds === null ? null : integerField(body, 'durationSeconds', { min: 0, max: 86_400 }),
    driveVideo: driveVideoNodeId(body.driveVideo),
    status: enumField(body, 'status', LESSON_STATUSES),
    accessScope: enumField(body, 'accessScope', ACCESS_SCOPES),
  };
}

// Store lesson-wide video metadata in the existing structured revision body, once for both languages.
// The same immutable body is carried through cover changes, review and approval.
function lessonBodyWithVideoChapters(body: unknown, source: unknown, hasVideo: boolean, duration: number | null) {
  const content = { ...(isObject(body) ? body : {}) };
  delete content.videoChapters;
  if (source === undefined) return content;
  const chapters = normalizePlatformLessonVideoChapters(source, duration);
  if (!chapters) badRequest('Video chapters need a title and unique, increasing start times within the video');
  if (chapters.length && !hasVideo) badRequest('Video chapters require a video lesson');
  if (chapters.length) content.videoChapters = chapters;
  return content;
}

// The caller holds the course lock. Never leave a paid listing with nothing to watch.
async function archiveLessonWrite(db: PlatformDb, courseId: string, lessonId: string) {
  const [last] = await platformQuery(db, `
    SELECT 1 FROM platform_courses c JOIN platform_lessons l ON l.course_id=c.id
    WHERE c.id=$1::uuid AND c.status='published' AND c.enrollment_mode='purchase' AND c.base_amount_minor>0
      AND l.id=$2::uuid AND l.status='published'
      AND NOT EXISTS (SELECT 1 FROM platform_lessons other
        WHERE other.course_id=c.id AND other.status='published' AND other.id<>l.id)
  `, [courseId, lessonId]);
  if (last) conflict('Cannot remove the last published lesson of a paid course');
  await platformQuery(db, "UPDATE platform_lessons SET status='archived' WHERE id=$1::uuid AND course_id=$2::uuid", [lessonId, courseId]);
  await platformQuery(db, `
    UPDATE platform_content_reviews SET status='withdrawn', decided_at=NOW()
    WHERE course_id=$1::uuid AND lesson_id=$2::uuid AND status='pending'
  `, [courseId, lessonId]);
  return { status: 200 as const, body: { lesson: { id: lessonId, status: 'archived' } }, resourceType: 'lesson', resourceId: lessonId };
}

async function saveLesson(c: Context, admin: boolean, creating: boolean): Promise<Response> {
  const actor = admin ? await requirePlatformAdmin(c) : await requirePlatformActor(c);
  const courseKeyValue = courseKey(c);
  const lessonKey = creating ? null : requiredParam(c, 'lessonId');
  const body = await readJsonObject(c);
  const move = !creating ? enumField(body, 'move', ['up', 'down'] as const) : undefined;
  const moveAfterLessonId = body.moveAfterLessonId === null ? null : stringField(body, 'moveAfterLessonId', { min: 1, max: 120 });
  if (moveAfterLessonId !== undefined && (creating || move)) badRequest('Invalid lesson reorder');
  const workingDraft = body.status === 'working_draft';
  if (workingDraft && (admin || creating || move || moveAfterLessonId !== undefined)) badRequest('Invalid lesson draft intent');
  const input = lessonFields(workingDraft ? { ...body, status: 'draft' } : contentReviewIntent(body, admin), creating);
  const newTitle = creating ? requireBilingualTitle(input.titleZh, input.titleEn) : undefined;
  let stagedVideo: string | undefined;
  const onStage = (nodeId: string) => { stagedVideo = nodeId; };
  const scope = `platform.${admin ? 'admin' : 'instructor'}.lesson.${creating ? 'create' : 'update'}:${courseKeyValue}${lessonKey ? `:${lessonKey}` : ''}`;
  const result = await withIdempotency(c, actor, scope, body, async (db) => {
    const id = await authorizeCourseWrite(db, actor, courseKeyValue, true);
    // Serialize creation and reordering within the course.
    await requireUnarchivedCourse(db, id);
    if (move || moveAfterLessonId !== undefined) {
      const rows = await platformQuery<{ id: string; ordinal: number; slug: string }>(db, `
        SELECT id::text, ordinal, slug FROM platform_lessons
        WHERE course_id=$1::uuid AND status<>'archived' ORDER BY ordinal
      `, [id]);
      const index = rows.findIndex(row => row.id === lessonKey || row.slug === lessonKey);
      if (index === -1) notFound('Lesson');
      const selected = rows[index]!;
      let destination = 0;
      if (move) destination = index + (move === 'up' ? -1 : 1);
      else if (moveAfterLessonId) {
        const after = rows.findIndex(row => row.id === moveAfterLessonId);
        if (after === -1) conflict('Lesson order changed; refresh and try again');
        if (after === index) badRequest('A lesson cannot be placed after itself');
        destination = after < index ? after + 1 : after;
      }
      if (destination !== index && rows[destination]) {
        const start = Math.min(index, destination);
        const end = Math.max(index, destination) + 1;
        const affected = rows.slice(start, end);
        const [pending] = await platformQuery(db, `
          SELECT id FROM platform_content_reviews WHERE course_id=$1::uuid AND lesson_id=ANY($2::uuid[])
            AND quiz_id IS NULL AND status='pending' LIMIT 1
        `, [id, affected.map(row => row.id)]);
        if (pending) conflict('Content is awaiting review; withdraw or decide the submission first');
        const reordered = [...affected];
        reordered.splice(index - start, 1);
        reordered.splice(destination - start, 0, selected);
        await platformQuery(db, `
          UPDATE platform_lessons lesson SET ordinal=slots.ordinal
          FROM unnest($2::uuid[], $3::int[]) AS slots(id, ordinal)
          WHERE lesson.course_id=$1::uuid AND lesson.id=slots.id
        `, [id, reordered.map(row => row.id), affected.map(row => row.ordinal)]);
      }
      return { status: 200, body: { lesson: { id: selected.id } }, resourceType: 'lesson', resourceId: selected.id };
    }
    const submitLinkedCourse = (lessonId: string, revision: number) => !admin && input.status === 'published' && input.publishCourseWithLesson
      ? submitDraftCourseWithLesson(db, id, actor.userId, lessonId, revision) : { courseReviewId: null };
    if (creating) {
      const requestedStatus = input.status ?? 'draft';
      const reviewRequired = requiresContentReview(admin, requestedStatus);
      const status = reviewRequired ? 'draft' : requestedStatus;
      const revisionStatus = status === 'published' ? 'published' : 'draft';
      const accessScope = input.accessScope ?? 'entitled';
      const ordinal = input.appendToCourse
        ? Number((await platformQuery<{ ordinal: number }>(db, 'SELECT COALESCE(MAX(ordinal), 0) + 1 AS ordinal FROM platform_lessons WHERE course_id = $1::uuid', [id]))[0]?.ordinal)
        : input.ordinal;
      if (ordinal == null || !Number.isSafeInteger(ordinal) || ordinal > 1_000_000) badRequest('Lesson order is out of range');
      const bodyZh = withTimerTasks(lessonBodyWithVideoChapters(input.bodyZh, input.videoChapters,
        Boolean(input.driveVideo), input.durationSeconds ?? null), input);
      const mediaId = input.driveVideo ? await driveVideoMediaId(db, actor, input.driveVideo, onStage) : null;
      try {
        const rows = await platformQuery<{ id: string }>(db, `
          INSERT INTO platform_lessons (course_id, slug, ordinal, status, access_scope, lesson_type, current_revision)
          VALUES ($1::uuid, $2, $3, $4, $5, $6, 1) RETURNING id::text AS id
        `, [id, input.slug, ordinal, status, accessScope, input.lessonType ?? null]);
        const revision = { ...newTitle!, bodyZh, bodyEn: input.bodyEn ?? {}, mediaId };
        await platformQuery(db, `
          INSERT INTO platform_lesson_revisions (
            lesson_id, revision, title_zh, title_en, body_zh, body_en, media_id, duration_seconds,
            status, content_hash, created_by_user_id, published_by_user_id, published_at
          ) VALUES ($1::uuid, 1, $2, $3, $4::jsonb, $5::jsonb, $6::uuid, $7, $8, decode($9, 'hex'), $10,
            CASE WHEN $8::varchar = 'published' THEN $10::bigint ELSE NULL END, CASE WHEN $8::varchar = 'published' THEN NOW() ELSE NULL END)
        `, [rows[0].id, revision.titleZh, revision.titleEn, revision.bodyZh, revision.bodyEn,
          mediaId, input.durationSeconds ?? null, revisionStatus, hashJson(revision), actor.userId]);
        if (admin && status === 'published' && mediaId) await publishVideoCourse(db, id, actor.userId);
        const linkedCourse = await submitLinkedCourse(rows[0].id, 1);
        if (reviewRequired) await submitContentReview(db, { courseId: id, lessonId: rows[0].id, baseRevision: 1, candidateRevision: 1,
          targetStatus: requestedStatus, userId: actor.userId, metadata: { slug: input.slug, ordinal, accessScope, lessonType: input.lessonType ?? null } });
        return { status: 201, body: { lesson: { ...rows[0], status, reviewStatus: reviewRequired ? 'pending' : null, ...linkedCourse } }, resourceType: 'lesson', resourceId: rows[0].id };
      } catch (error) {
        if (isPostgresConflict(error)) conflict('Lesson slug or order conflicts with an existing lesson');
        throw error;
      }
    }
    const found = await platformQuery<Record<string, unknown>>(db, `
      SELECT l.id::text AS id, l.slug, l.ordinal, l.status, l.access_scope AS "liveAccessScope", l.current_revision AS "currentRevision", l.lesson_type AS "lessonType",
        review.status AS "editingReviewStatus",
        (SELECT jsonb_build_object('timerTask', live.body_zh->'timerTask', 'timerTaskVersion', live.body_zh->'timerTaskVersion',
          'timerTasks', live.body_zh->'timerTasks', 'timerTaskKey', live.body_zh->'timerTaskKey')
          FROM platform_lesson_revisions live WHERE live.lesson_id=l.id AND live.revision=l.current_revision) AS "liveTask",
        CASE WHEN review.status IN ('draft','rejected','withdrawn') THEN review.metadata END AS "candidateMetadata",
        r.title_zh AS "titleZh", r.title_en AS "titleEn", r.body_zh AS "bodyZh", r.body_en AS "bodyEn",
        r.media_id::text AS "mediaId", r.cover_media_id::text AS "coverMediaId",
        (SELECT metadata->>'driveNodeId' FROM platform_media_assets WHERE id = r.media_id) AS "driveNodeId",
        r.duration_seconds AS "durationSeconds"
      FROM platform_lessons l
      LEFT JOIN LATERAL (
        SELECT candidate_revision,status,metadata FROM platform_content_reviews
        WHERE lesson_id=l.id AND quiz_id IS NULL AND base_revision=l.current_revision AND l.status<>'archived'
          AND (NOT $3::boolean OR status<>'draft')
        ORDER BY candidate_revision DESC,submitted_at DESC,id DESC LIMIT 1
      ) review ON true
      JOIN platform_lesson_revisions r ON r.lesson_id = l.id AND r.revision =
        CASE WHEN review.status IN ('draft','rejected','withdrawn') THEN review.candidate_revision ELSE l.current_revision END
      WHERE l.course_id = $1::uuid AND (l.id::text = $2 OR l.slug = $2) ORDER BY (l.id::text=$2) DESC LIMIT 1 FOR UPDATE OF l
    `, [id, lessonKey, admin]);
    const old = found[0];
    if (!old) notFound('Lesson');
    if (input.status === 'archived') return archiveLessonWrite(db, id, String(old.id));
    if (old.status === 'archived' && old.mediaId) conflict('Deleted videos must be submitted as new lessons');
    if (admin && old.status === 'published' && input.status === 'draft') conflict('Published lessons cannot return to draft');
    if (workingDraft && old.status !== 'published') conflict('This lesson is no longer published; refresh and try again');
    if (!admin && old.status === 'archived' && input.status !== 'draft') {
      conflict('Restore the archived lesson to draft first');
    }
    if (old.status === 'archived' && (input.status === 'draft' || input.status === 'published')) {
      await withdrawPendingContentReview(db, id, String(old.id));
    } else {
      await assertNoPendingContentReview(db, id, String(old.id));
    }
    const replacingVideo = Boolean(input.driveVideo && input.driveVideo !== old.driveNodeId);
    const previousChapters = isObject(old.bodyZh) ? old.bodyZh.videoChapters : undefined;
    const duration = input.durationSeconds === undefined ? (replacingVideo ? null : old.durationSeconds as number | null) : input.durationSeconds;
    const revision = {
      ...requireBilingualTitle(input.titleZh ?? String(old.titleZh), input.titleEn ?? String(old.titleEn)),
      bodyZh: withTimerTasks(lessonBodyWithVideoChapters(input.bodyZh ?? old.bodyZh,
        input.videoChapters === undefined ? (replacingVideo ? undefined : previousChapters) : input.videoChapters,
        Boolean(input.driveVideo || old.mediaId), duration), input, old.bodyZh, old.liveTask),
      bodyEn: input.bodyEn ?? old.bodyEn,
    };
    const candidate = isObject(old.candidateMetadata) ? old.candidateMetadata : {};
    const accessScope = input.accessScope ?? (candidate.accessScopeChanged === false ? old.liveAccessScope : candidate.accessScope ?? old.liveAccessScope);
    const status = input.status ?? (old.editingReviewStatus === 'draft' ? 'draft' : String(old.status));
    const keepLive = !admin && status === 'draft' && old.status === 'published';
    const slug = input.slug ?? candidate.slug ?? old.slug;
    const ordinal = input.ordinal ?? candidate.ordinal ?? old.ordinal;
    const lessonType = input.lessonType ?? candidate.lessonType ?? old.lessonType;
    const metadata = { slug, ordinal, accessScope, accessScopeChanged: accessScope !== old.liveAccessScope, lessonType };
    const reviewRequired = requiresContentReview(admin, status);
    const revisionStatus = !reviewRequired && status === 'published' ? 'published' : 'draft';
    const nextRevision = await nextContentRevision(db, id, String(old.id));
    const mediaId = input.driveVideo && input.driveVideo !== old.driveNodeId ? await driveVideoMediaId(db, actor, input.driveVideo, onStage) : old.mediaId ?? null;
    const coverMediaId = old.coverMediaId ?? null;
    if (reviewRequired && old.status === 'published' && !replacingVideo
      && slug === old.slug && ordinal === old.ordinal
      && accessScope === old.liveAccessScope && lessonType === old.lessonType) {
      const [match] = await platformQuery(db, `
        SELECT 1 FROM platform_lesson_revisions r WHERE r.lesson_id=$1 AND r.revision=$2
          AND COALESCE(NULLIF(TRIM(r.title_zh),''),TRIM(r.title_en))=$3 AND COALESCE(NULLIF(TRIM(r.title_en),''),TRIM(r.title_zh))=$4
          AND ('{"markdown":""}'::jsonb || r.body_zh)=('{"markdown":""}'::jsonb || $5::jsonb)
          AND ('{"markdown":""}'::jsonb || r.body_en)=('{"markdown":""}'::jsonb || $6::jsonb)
          AND r.media_id IS NOT DISTINCT FROM $7::uuid AND r.cover_media_id IS NOT DISTINCT FROM $8::uuid
          AND r.duration_seconds IS NOT DISTINCT FROM $9::int
      `, [old.id, old.currentRevision, revision.titleZh, revision.titleEn, revision.bodyZh, revision.bodyEn, mediaId, coverMediaId, duration]);
      if (match) return { status: 200, body: { lesson: { id: old.id, status, unchanged: true } }, resourceType: 'lesson', resourceId: String(old.id) };
    }
    const linkedCourse = await submitLinkedCourse(String(old.id), nextRevision);
    const revisionWithMedia = { ...revision, mediaId, coverMediaId };
    await platformQuery(db, `
      INSERT INTO platform_lesson_revisions (
        lesson_id, revision, title_zh, title_en, body_zh, body_en, media_id, cover_media_id, duration_seconds,
        status, content_hash, created_by_user_id, published_by_user_id, published_at
      ) VALUES ($1::uuid, $2, $3, $4, $5::jsonb, $6::jsonb, $7::uuid, $8::uuid, $9, $10, decode($11, 'hex'), $12,
        CASE WHEN $10::varchar = 'published' THEN $12::bigint ELSE NULL END, CASE WHEN $10::varchar = 'published' THEN NOW() ELSE NULL END)
    `, [old.id, nextRevision, revision.titleZh, revision.titleEn, revision.bodyZh, revision.bodyEn,
      mediaId, coverMediaId, duration,
      revisionStatus, hashJson(revisionWithMedia), actor.userId]);
    if (keepLive) {
      // Inherit live values that can change independently while the draft is open.
      const draftMetadata = { slug, lessonType, accessScopeChanged: metadata.accessScopeChanged,
        ...(metadata.accessScopeChanged && { accessScope }), ...(ordinal !== old.ordinal && { ordinal }) };
      await saveLessonWorkingDraft(db, { courseId: id, lessonId: String(old.id), baseRevision: Number(old.currentRevision),
        candidateRevision: nextRevision, userId: actor.userId, metadata: draftMetadata });
      return { status: 200, body: { lesson: { id: old.id, status: old.status, revision: nextRevision, reviewStatus: 'draft' } }, resourceType: 'lesson', resourceId: String(old.id) };
    }
    if (reviewRequired) {
      const reviewId = await submitContentReview(db, { courseId: id, lessonId: String(old.id), baseRevision: Number(old.currentRevision),
        candidateRevision: nextRevision, targetStatus: status, userId: actor.userId, metadata });
      return { status: 200, body: { lesson: { id: old.id, status: old.status, reviewId, reviewStatus: 'pending', ...linkedCourse } }, resourceType: 'lesson', resourceId: String(old.id) };
    }
    await platformQuery(db, `
      UPDATE platform_lessons SET slug=$2, ordinal=$3, status=$4, access_scope=$5, current_revision=$6, lesson_type=$7
      WHERE id=$1::uuid
    `, [old.id, slug, ordinal, status, accessScope, nextRevision, lessonType]);
    if (admin && status === 'published' && mediaId) await publishVideoCourse(db, id, actor.userId);
    return { status: 200, body: { lesson: { id: old.id, revision: nextRevision, status } }, resourceType: 'lesson', resourceId: String(old.id) };
  }).catch(async error => {
    if (stagedVideo) await cleanupUnattachedCourseVideo(stagedVideo).catch(cleanupError => console.error('[platform] failed to clean unattached course media', cleanupError));
    throw error;
  });
  return sendMutation(c, result);
}

async function archiveLesson(c: Context, admin: boolean): Promise<Response> {
  const actor = admin ? await requirePlatformAdmin(c) : await requirePlatformActor(c);
  const courseKeyValue = courseKey(c);
  const lessonKey = requiredParam(c, 'lessonId');
  const scope = `platform.${admin ? 'admin' : 'instructor'}.lesson.archive:${courseKeyValue}:${lessonKey}`;
  const result = await withIdempotency(c, actor, scope, {}, async (db) => {
    const id = await authorizeCourseWrite(db, actor, courseKeyValue, true);
    await requireUnarchivedCourse(db, id);
    const [lesson] = await platformQuery<{ id: string }>(db, `
      SELECT id::text FROM platform_lessons WHERE course_id=$1::uuid AND (id::text=$2 OR slug=$2)
      ORDER BY (id::text=$2) DESC LIMIT 1 FOR UPDATE
    `, [id, lessonKey]);
    if (!lesson) notFound('Lesson');
    return archiveLessonWrite(db, id, lesson.id);
  });
  return sendMutation(c, result);
}

export function registerLessonRoutes(platformCatalogRoutes: Hono): void {
  platformCatalogRoutes.post('/platform/instructor/courses/:courseId/lesson-uploads', courseDriveUploadHandlers.create);
  platformCatalogRoutes.get('/platform/instructor/courses/:courseId/lesson-uploads/:id/preview', previewCourseUpload);
  // HEAD uses Hono's GET dispatch; the shared handler rejects ordinary GET.
  platformCatalogRoutes.on(['GET', 'HEAD'], '/platform/instructor/courses/:courseId/lesson-uploads/:id', courseDriveUploadHandlers.head);
  platformCatalogRoutes.patch('/platform/instructor/courses/:courseId/lesson-uploads/:id', courseDriveUploadHandlers.patch);
  platformCatalogRoutes.delete('/platform/instructor/courses/:courseId/lesson-uploads/:id', courseDriveUploadHandlers.cancel);

  platformCatalogRoutes.post('/platform/instructor/courses/:courseId/lessons', (c) => saveLesson(c, false, true));

  platformCatalogRoutes.patch('/platform/instructor/courses/:courseId/lessons/:lessonId', (c) => saveLesson(c, false, false));

  platformCatalogRoutes.post('/platform/admin/courses/:courseId/lessons', (c) => saveLesson(c, true, true));

  platformCatalogRoutes.patch('/platform/admin/courses/:courseId/lessons/:lessonId', (c) => saveLesson(c, true, false));

  platformCatalogRoutes.delete('/platform/instructor/courses/:courseId/lessons/:lessonId', (c) => archiveLesson(c, false));

  platformCatalogRoutes.delete('/platform/admin/courses/:courseId/lessons/:lessonId', (c) => archiveLesson(c, true));
}
