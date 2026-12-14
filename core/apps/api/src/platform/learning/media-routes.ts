import { videoFirstFrame } from '../../utils/image_thumbnail.js';
import { requireLessonRead } from './lesson-access.js';
import { platformDb, platformQuery, publicCourse } from '../db.js';
import { badRequest, notFound, PlatformApiError } from '../errors.js';
import { privateNoStore } from '../http.js';
import { lessonPreviewBinding, verifyPlatformMediaToken, servePlatformMedia, checkedPlatformMediaFile, createPlatformMediaToken } from '../media_access.js';
import { resourceId } from '../validation.js';
import { type Context, type Hono } from 'hono';

const PLAYBACK_TTL_SECONDS = 45 * 60;

async function lessonMediaContext(c: Context, resource: 'media' | 'cover') {
  const lessonKey = c.req.param('lessonId');
  if (!lessonKey) badRequest('lessonId is required');
  const lessonId = resourceId(lessonKey, 'lessonId');
  const token = c.req.query('token');
  const previewRevision = c.req.query('revision');
  if (previewRevision !== undefined && (!token || !/^[1-9][0-9]{0,8}$/.test(previewRevision))) badRequest('Invalid preview revision');
  const previewInstructor = c.req.query('previewInstructor') ?? null;
  if (previewInstructor !== null && (previewRevision == null || !/^[a-f0-9-]{36}$/.test(previewInstructor))) badRequest('Invalid preview');
  const db = platformDb();
  const lessons = await platformQuery<{
    current_revision: number; course_id: string; access_scope: string; distributed: boolean;
    media_id: string | null; media_storage_key: string | null; media_mime_type: string | null; media_size_bytes: number | string | null;
    poster_id: string | null; cover_id: string | null; cover_storage_key: string | null; cover_mime_type: string | null; cover_size_bytes: number | string | null;
  }>(db, `
    SELECT revision.revision AS current_revision, lesson.course_id::text, lesson.access_scope,
      ${publicCourse('course')} AS distributed,
      media.id::text AS media_id, media.storage_key AS media_storage_key,
      media.mime_type AS media_mime_type, media.size_bytes AS media_size_bytes,
      COALESCE(cover.id, CASE WHEN media.mime_type LIKE 'video/%' THEN media.id END)::text AS poster_id,
      cover.id::text AS cover_id, cover.storage_key AS cover_storage_key,
      cover.mime_type AS cover_mime_type, cover.size_bytes AS cover_size_bytes
    FROM platform_lessons lesson JOIN platform_courses course ON course.id = lesson.course_id
    JOIN platform_lesson_revisions revision
      ON revision.lesson_id = lesson.id AND revision.revision = COALESCE($3::int, lesson.current_revision)
    LEFT JOIN platform_media_assets media
      ON media.id = revision.media_id AND media.status = 'ready' AND media.access_scope IN ('public', 'entitled')
    LEFT JOIN platform_media_assets cover
      ON cover.id = revision.cover_media_id AND cover.status = 'ready' AND cover.access_scope IN ('public', 'entitled')
      AND cover.mime_type IN ('image/jpeg', 'image/png', 'image/webp')
    WHERE lesson.id = $1::uuid AND lesson.current_revision IS NOT NULL
      AND ($2::boolean OR (lesson.status = 'published' AND revision.status='published' AND course.status IN ('published', 'unlisted')))
      AND (NOT $4::boolean OR (course.current_revision IS NOT NULL AND revision.status='published'))
      AND ($5::text IS NULL OR EXISTS (
        SELECT 1 FROM platform_course_owners co JOIN platform_instructors i ON i.id=co.instructor_id
        WHERE co.course_id=course.id AND co.status='active' AND i.status='active' AND i.id::text=$5
          AND co.role IN ('owner','co_instructor','editor') AND i.user_id IS NOT NULL
      ))
  `, [lessonId, previewRevision !== undefined,
    previewRevision ?? null, resource === 'cover' && previewRevision === undefined, previewInstructor]);
  const lesson = lessons[0];
  if (!lesson) notFound('Lesson');
  // No unsigned posters or automatic trials once public distribution ends.
  if (token == null) {
    if (resource === 'cover' && !lesson.distributed) notFound('Lesson cover');
    if (resource === 'media') await requireLessonRead(c, db, lesson.course_id, lessonId, lesson.distributed, lesson.access_scope);
  }
  const preview = previewRevision !== undefined;
  // Changing a lesson from a free trial to entitled access must invalidate trial URLs,
  // even if the media bytes and revision stay unchanged.
  const audience = !lesson.distributed ? '-private' : resource === 'cover' ? '' : lesson.access_scope === 'public' ? '-trial' : '-entitled';
  const binding = preview ? lessonPreviewBinding(resource, lessonId, lesson.current_revision, previewInstructor)
    : `lesson${audience}${resource === 'cover' ? '-cover' : ''}:${lessonId}:${lesson.current_revision}`;
  return { lessonId, token, lesson, preview, binding };
}

export function registerMediaRoutes(platformLearningRoutes: Hono): void {
  platformLearningRoutes.get('/lessons/:lessonId/media', async (c) => {
    const { lessonId, token, lesson, preview, binding } = await lessonMediaContext(c, 'media');
    const revision = lesson.current_revision;
    if (!lesson.media_id || !lesson.media_storage_key || !lesson.media_mime_type || lesson.media_size_bytes == null) notFound('Lesson media');
    const asset = {
      id: lesson.media_id,
      storage_key: lesson.media_storage_key,
      mime_type: lesson.media_mime_type,
      size_bytes: lesson.media_size_bytes,
    };
    if (token != null) {
      if (!verifyPlatformMediaToken({ token, mediaId: asset.id, binding, ttlSeconds: preview ? undefined : PLAYBACK_TTL_SECONDS })) {
        throw new PlatformApiError('FORBIDDEN', 403, 'Media access token is invalid or expired');
      }
      return servePlatformMedia(c, {
        storageKey: asset.storage_key,
        mimeType: asset.mime_type,
        sizeBytes: asset.size_bytes,
      }, 'private, no-store');
    }
    const signed = createPlatformMediaToken({ mediaId: asset.id, binding, ttlSeconds: PLAYBACK_TTL_SECONDS });
    const accessUrl = new URL(c.req.url);
    accessUrl.search = '';
    accessUrl.searchParams.set('token', signed.token);
    const posterUrl = lesson.poster_id ? new URL(c.req.url) : null;
    if (posterUrl) {
      posterUrl.pathname = posterUrl.pathname.replace(/\/media$/, '/cover');
      posterUrl.search = '';
      if (!lesson.distributed && lesson.poster_id) {
        const poster = createPlatformMediaToken({ mediaId: lesson.poster_id, binding: `lesson-private-cover:${lessonId}:${revision}` });
        posterUrl.searchParams.set('token', poster.token);
      }
    }
    privateNoStore(c);
    return c.json({
      mediaId: asset.id,
      mimeType: asset.mime_type,
      sizeBytes: Number(asset.size_bytes),
      accessUrl: accessUrl.toString(),
      expiresAt: signed.expiresAt,
      posterUrl: posterUrl?.toString() ?? null,
    });
  });

  platformLearningRoutes.get('/lessons/:lessonId/cover', async (c) => {
    const { token, lesson, binding } = await lessonMediaContext(c, 'cover');
    const posterId = lesson.poster_id;
    if (!posterId) notFound('Lesson cover');
    if (token != null && !verifyPlatformMediaToken({ token, mediaId: posterId, binding })) {
      throw new PlatformApiError('FORBIDDEN', 403, 'Media access token is invalid or expired');
    }
    const video = lesson.media_id && lesson.media_mime_type?.startsWith('video/') && lesson.media_storage_key && lesson.media_size_bytes != null
      ? { id: lesson.media_id, storageKey: lesson.media_storage_key, sizeBytes: lesson.media_size_bytes }
      : null;
    if (lesson.cover_storage_key && lesson.cover_mime_type && lesson.cover_size_bytes != null) {
      try {
        return await servePlatformMedia(c, {
          storageKey: lesson.cover_storage_key,
          mimeType: lesson.cover_mime_type,
          sizeBytes: lesson.cover_size_bytes,
        }, 'private, no-store');
      } catch (error) {
        if (!video || !(error instanceof PlatformApiError) || (error.code !== 'NOT_FOUND' && error.code !== 'PRIVATE_DATA_UNREADABLE')) throw error;
      }
    }
    if (!video) notFound('Lesson cover');
    const { filePath } = await checkedPlatformMediaFile(video);
    const frame = await videoFirstFrame(video.id, filePath);
    if (!frame) throw new PlatformApiError('SERVICE_UNAVAILABLE', 503, 'Lesson frame is unavailable');
    privateNoStore(c);
    return c.body(new Uint8Array(frame), 200, {
      'Content-Type': 'image/webp', 'Content-Length': String(frame.length), 'X-Content-Type-Options': 'nosniff',
    });
  });
}
