import {
  type ReceivedMusicFile,
  receiveMusicFile,
  COVER_MAX_BYTES,
  sniffMusicCover,
  MusicUploadError,
  COVER_EXT,
} from '../../utils/music_upload.js';
import { requirePlatformAdmin, requirePlatformActor } from '../auth.js';
import { platformDb, platformQuery, requireInstructor, withIdempotency, sendMutation } from '../db.js';
import { notFound, badRequest, conflict } from '../errors.js';
import { privateNoStore } from '../http.js';
import { createPlatformMediaToken, lessonPreviewBinding, platformMediaPath } from '../media_access.js';
import { authorizeCourseWrite, authorizePublishedCourseCover, courseKey, requiredParam, requireUnarchivedCourse } from './course-access.js';
import { registerLessonImageRoutes } from './lesson-images.js';
import { hashJson } from './course-fields.js';
import { nextContentRevision, saveLessonWorkingDraft, withdrawPendingContentReview } from './content-review.js';
import { type Context, type Hono } from 'hono';
import { createHash, randomUUID } from 'node:crypto';
import { createReadStream, promises as fs } from 'node:fs';
import path from 'node:path';

function managedLessonAssetUrl(c: Context, lessonId: string, revision: number, asset: { id: string }, kind: 'media' | 'cover', instructorId: string | null) {
  const binding = lessonPreviewBinding(kind, lessonId, revision, instructorId);
  const signed = createPlatformMediaToken({ mediaId: asset.id, binding });
  const url = new URL(`/v1/platform/lessons/${encodeURIComponent(lessonId)}/${kind}`, c.req.url);
  url.searchParams.set('token', signed.token);
  url.searchParams.set('revision', String(revision));
  if (instructorId) url.searchParams.set('previewInstructor', instructorId);
  return { url: url.toString(), expiresAt: signed.expiresAt };
}

async function managedLessonMedia(c: Context, admin: boolean): Promise<Response> {
  const actor = admin ? await requirePlatformAdmin(c) : await requirePlatformActor(c);
  const db = platformDb();
  const id = await authorizeCourseWrite(db, actor, courseKey(c));
  const lessonKey = requiredParam(c, 'lessonId');
  const rows = await platformQuery<{
    lessonId: string; revision: number;
    mediaId: string | null; mediaMimeType: string | null; mediaSizeBytes: number | string | null;
    coverMediaId: string | null; coverMimeType: string | null; coverSizeBytes: number | string | null;
  }>(db, `
    SELECT lesson.id::text AS "lessonId", revision.revision,
      media.id::text AS "mediaId", media.mime_type AS "mediaMimeType", media.size_bytes AS "mediaSizeBytes",
      cover.id::text AS "coverMediaId", cover.mime_type AS "coverMimeType", cover.size_bytes AS "coverSizeBytes"
    FROM platform_lessons lesson
    LEFT JOIN LATERAL (
      SELECT candidate_revision,status FROM platform_content_reviews
      WHERE lesson_id=lesson.id AND quiz_id IS NULL AND base_revision=lesson.current_revision
        AND lesson.status<>'archived' AND NOT $3::boolean
      ORDER BY candidate_revision DESC,submitted_at DESC,id DESC LIMIT 1
    ) review ON true
    JOIN platform_lesson_revisions revision
      ON revision.lesson_id = lesson.id AND revision.revision = CASE
        WHEN review.status IN ('draft','pending','rejected','withdrawn') THEN review.candidate_revision
        ELSE lesson.current_revision END
    LEFT JOIN platform_media_assets media ON media.id = revision.media_id AND media.status = 'ready'
      AND media.access_scope IN ('public', 'entitled')
    LEFT JOIN platform_media_assets cover ON cover.id = revision.cover_media_id AND cover.status = 'ready'
      AND cover.access_scope IN ('public', 'entitled')
    WHERE lesson.course_id = $1::uuid AND (lesson.id::text = $2 OR lesson.slug = $2)
  `, [id, lessonKey, admin]);
  const row = rows[0];
  if (!row) notFound('Lesson');
  const instructorId = actor.isAdmin ? null : await requireInstructor(db, actor);
  const media = row.mediaId ? managedLessonAssetUrl(c, row.lessonId, row.revision, { id: row.mediaId }, 'media', instructorId) : null;
  const posterId = row.coverMediaId ?? (row.mediaMimeType?.startsWith('video/') ? row.mediaId : null);
  const cover = posterId ? managedLessonAssetUrl(c, row.lessonId, row.revision, { id: posterId }, 'cover', instructorId) : null;
  privateNoStore(c);
  return c.json({
    mediaId: row.mediaId,
    mimeType: row.mediaMimeType,
    sizeBytes: row.mediaSizeBytes == null ? null : Number(row.mediaSizeBytes),
    accessUrl: media?.url ?? null,
    expiresAt: media?.expiresAt ?? null,
    posterUrl: cover?.url ?? null,
    posterMediaId: row.coverMediaId,
    posterMimeType: row.coverMimeType ?? (posterId ? 'image/webp' : null),
    posterSizeBytes: row.coverSizeBytes == null ? null : Number(row.coverSizeBytes),
  });
}

async function uploadLessonCover(c: Context, scope: 'admin' | 'instructor' | 'classroom'): Promise<Response> {
  const actor = scope === 'admin' ? await requirePlatformAdmin(c) : await requirePlatformActor(c);
  if (actor.userId == null) badRequest('A signed-in account is required to upload a lesson cover');
  const courseKeyValue = courseKey(c);
  const lessonKey = requiredParam(c, 'lessonId');
  const classroom = scope === 'classroom';
  const instructor = scope === 'instructor';
  if (classroom) await authorizePublishedCourseCover(platformDb(), actor, courseKeyValue);
  let received: ReceivedMusicFile;
  try {
    received = await receiveMusicFile(c.req.raw.body, platformMediaPath('.tmp'), COVER_MAX_BYTES, sniffMusicCover, 'cover');
  } catch (error) {
    if (error instanceof MusicUploadError) badRequest(error.message);
    throw error;
  }
  const storageKey = `lesson-covers/${randomUUID()}.${COVER_EXT[received.mime]}`;
  const finalPath = platformMediaPath(storageKey);
  let stored = false;
  try {
    const hash = createHash('sha256');
    for await (const chunk of createReadStream(received.tempPath)) hash.update(chunk);
    const sha256 = hash.digest('hex');
    const result = await withIdempotency(c, actor,
      `platform.${scope}.lesson.cover:${courseKeyValue}:${lessonKey}`,
      { sha256, sizeBytes: received.sizeBytes, mimeType: received.mime }, async (db) => {
        const id = classroom ? await authorizePublishedCourseCover(db, actor, courseKeyValue, true)
          : await authorizeCourseWrite(db, actor, courseKeyValue, true);
        if (!classroom) await requireUnarchivedCourse(db, id);
        const rows = await platformQuery<{
          id: string; currentRevision: number; status: string;
          titleZh: string; titleEn: string; bodyZh: unknown; bodyEn: unknown;
          mediaId: string | null; durationSeconds: number | null;
          draftMetadata: Record<string, unknown> | null;
          liveCoverId: string | null; candidateCoverId: string | null; selectedRevision: number;
        }>(db, `
          SELECT lesson.id::text AS id, lesson.current_revision AS "currentRevision",
            revision.title_zh AS "titleZh", revision.title_en AS "titleEn",
            revision.body_zh AS "bodyZh", revision.body_en AS "bodyEn",
            revision.media_id::text AS "mediaId", revision.duration_seconds AS "durationSeconds",
            lesson.status,
            review.metadata AS "draftMetadata",
            live_cover.id::text AS "liveCoverId", candidate_cover.id::text AS "candidateCoverId",
            revision.revision AS "selectedRevision"
          FROM platform_lessons lesson
          JOIN platform_lesson_revisions live ON live.lesson_id=lesson.id AND live.revision=lesson.current_revision
          LEFT JOIN LATERAL (
            SELECT candidate_revision,metadata FROM platform_content_reviews
            WHERE lesson_id=lesson.id AND quiz_id IS NULL AND base_revision=lesson.current_revision
              AND $4::boolean AND lesson.status<>'archived' AND status IN ('draft','pending','rejected','withdrawn')
            ORDER BY candidate_revision DESC,submitted_at DESC,id DESC LIMIT 1
          ) review ON true
          JOIN platform_lesson_revisions revision
            ON revision.lesson_id = lesson.id AND revision.revision = COALESCE(review.candidate_revision,lesson.current_revision)
          LEFT JOIN platform_media_assets live_cover ON live_cover.id=live.cover_media_id
            AND live_cover.status='ready' AND live_cover.sha256=decode($5,'hex')
          LEFT JOIN platform_media_assets candidate_cover ON candidate_cover.id=revision.cover_media_id
            AND candidate_cover.status='ready' AND candidate_cover.sha256=decode($5,'hex')
          WHERE lesson.course_id = $1::uuid AND (lesson.id::text = $2 OR lesson.slug = $2)
            AND (NOT $3::boolean OR (lesson.status = 'published' AND revision.media_id IS NOT NULL))
          FOR UPDATE OF lesson
        `, [id, lessonKey, classroom, instructor, sha256]);
        const old = rows[0];
        if (!old) notFound('Lesson');
        if (instructor && old.status === 'archived') conflict('Restore the archived lesson to draft first');
        await withdrawPendingContentReview(db, id, old.id);
        if (!classroom && old.candidateCoverId) {
          return {
            status: 200,
            body: { lesson: { id: old.id, revision: old.selectedRevision, coverMediaId: old.candidateCoverId, unchanged: true } },
            resourceType: 'lesson', resourceId: old.id,
          };
        }
        let coverMediaId = classroom ? null : old.liveCoverId ?? old.candidateCoverId;
        if (!coverMediaId) {
          await fs.mkdir(path.dirname(finalPath), { recursive: true });
          await fs.rename(received.tempPath, finalPath);
          stored = true;
          const assets = await platformQuery<{ id: string }>(db, `
            INSERT INTO platform_media_assets (
              owner_user_id, storage_key, mime_type, size_bytes, sha256, access_scope, status, metadata
            ) VALUES ($1, $2, $3, $4, decode($5, 'hex'), 'entitled', 'ready', $6::jsonb)
            RETURNING id::text AS id
          `, [actor.userId, storageKey, received.mime, received.sizeBytes, sha256, { source: 'lesson_cover' }]);
          coverMediaId = assets[0]!.id;
        }
        const nextRevision = await nextContentRevision(db, id, old.id);
        const revision = {
          titleZh: old.titleZh, titleEn: old.titleEn, bodyZh: old.bodyZh, bodyEn: old.bodyEn,
          mediaId: old.mediaId ?? null, coverMediaId,
        };
        await platformQuery(db, `
          INSERT INTO platform_lesson_revisions (
            lesson_id, revision, title_zh, title_en, body_zh, body_en, media_id, cover_media_id,
            duration_seconds, status, content_hash, created_by_user_id, published_by_user_id, published_at
          ) VALUES ($1::uuid, $2, $3, $4, $5::jsonb, $6::jsonb, $7::uuid, $8::uuid,
            $9, $10, decode($11, 'hex'), $12,
            CASE WHEN $10::varchar = 'published' THEN $12::bigint ELSE NULL END,
            CASE WHEN $10::varchar = 'published' THEN NOW() ELSE NULL END)
        `, [old.id, nextRevision, old.titleZh, old.titleEn, old.bodyZh, old.bodyEn, old.mediaId ?? null,
          coverMediaId, old.durationSeconds, old.draftMetadata || old.status !== 'published' ? 'draft' : 'published', hashJson(revision), actor.userId]);
        if (old.draftMetadata) {
          await saveLessonWorkingDraft(db, { courseId: id, lessonId: old.id, baseRevision: old.currentRevision,
            candidateRevision: nextRevision, userId: actor.userId, metadata: old.draftMetadata });
        } else {
          await platformQuery(db, `UPDATE platform_lessons SET current_revision = $2 WHERE id = $1::uuid`, [old.id, nextRevision]);
          // A classroom cover update must not discard an instructor's private text/video draft.
          if (!instructor) await platformQuery(db, `
            UPDATE platform_content_reviews SET base_revision=$3
            WHERE lesson_id=$1::uuid AND quiz_id IS NULL AND base_revision=$2
              AND status IN ('draft','rejected','withdrawn')
          `, [old.id, old.currentRevision, nextRevision]);
        }
        return {
          status: 200,
          body: { lesson: { id: old.id, revision: nextRevision, coverMediaId, editStatus: old.draftMetadata ? 'draft' : old.status } },
          resourceType: 'lesson', resourceId: String(old.id),
        };
      }, db => classroom ? authorizePublishedCourseCover(db, actor, courseKeyValue, true)
        : authorizeCourseWrite(db, actor, courseKeyValue, true));
    stored = false;
    return sendMutation(c, result);
  } catch (error) {
    if (stored) await fs.unlink(finalPath).catch(() => {});
    throw error;
  } finally {
    await fs.unlink(received.tempPath).catch(() => {});
  }
}

export function registerLessonMediaRoutes(platformCatalogRoutes: Hono): void {
  registerLessonImageRoutes(platformCatalogRoutes);
  platformCatalogRoutes.get('/platform/instructor/courses/:courseId/lessons/:lessonId/media', (c) => managedLessonMedia(c, false));

  platformCatalogRoutes.get('/platform/admin/courses/:courseId/lessons/:lessonId/media', (c) => managedLessonMedia(c, true));

  platformCatalogRoutes.put('/platform/courses/:courseId/lessons/:lessonId/cover', (c) => uploadLessonCover(c, 'classroom'));

  platformCatalogRoutes.put('/platform/instructor/courses/:courseId/lessons/:lessonId/cover', (c) => uploadLessonCover(c, 'instructor'));

  platformCatalogRoutes.put('/platform/admin/courses/:courseId/lessons/:lessonId/cover', (c) => uploadLessonCover(c, 'admin'));
}
