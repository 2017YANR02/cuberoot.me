import { createHash, randomUUID } from 'node:crypto';
import { createReadStream, promises as fs } from 'node:fs';
import path from 'node:path';
import type { Context, Hono } from 'hono';
import { COVER_EXT, COVER_MAX_BYTES, MusicUploadError, receiveMusicFile, sniffMusicCover } from '../../utils/music_upload.js';
import { requirePlatformActor } from '../auth.js';
import { requireLessonRead } from '../learning/lesson-access.js';
import { platformDb, platformQuery, publicCourse, sendMutation, withIdempotency } from '../db.js';
import { badRequest, notFound } from '../errors.js';
import { platformMediaPath, servePlatformMedia } from '../media_access.js';
import { isObject } from '../validation.js';
import { authorizeCourseWrite, courseKey, requiredParam, requireUnarchivedCourse } from './course-access.js';

const UUID = /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i;

async function uploadLessonImage(c: Context) {
  const actor = await requirePlatformActor(c);
  if (actor.userId == null) badRequest('A signed-in account is required to upload a lesson image');
  const key = courseKey(c);
  const courseId = await authorizeCourseWrite(platformDb(), actor, key);
  await requireUnarchivedCourse(platformDb(), courseId);
  const file = await receiveMusicFile(c.req.raw.body, platformMediaPath('.tmp'), COVER_MAX_BYTES, sniffMusicCover, 'cover')
    .catch(error => {
      if (error instanceof MusicUploadError) badRequest('Choose a PNG, JPEG, or WebP image up to 5 MB');
      throw error;
    });
  const storageKey = `lesson-images/${randomUUID()}.${COVER_EXT[file.mime]}`;
  const finalPath = platformMediaPath(storageKey);
  let stored = false;
  try {
    const hash = createHash('sha256');
    for await (const chunk of createReadStream(file.tempPath)) hash.update(chunk);
    const sha256 = hash.digest('hex');
    const result = await withIdempotency(c, actor, `platform.lesson.image:${courseId}`,
      { sha256, sizeBytes: file.sizeBytes, mimeType: file.mime }, async db => {
        await authorizeCourseWrite(db, actor, courseId, true);
        await requireUnarchivedCourse(db, courseId);
        await fs.mkdir(path.dirname(finalPath), { recursive: true });
        await fs.rename(file.tempPath, finalPath);
        stored = true;
        const [asset] = await platformQuery<{ id: string }>(db, `
          INSERT INTO platform_media_assets (owner_user_id, storage_key, mime_type, size_bytes, sha256, access_scope, status, metadata)
          VALUES ($1, $2, $3, $4, decode($5, 'hex'), 'entitled', 'ready', $6::jsonb)
          RETURNING id::text AS id
        `, [actor.userId, storageKey, file.mime, file.sizeBytes, sha256, { source: 'lesson_image', courseId }]);
        return { status: 201, body: { imageId: asset!.id }, resourceType: 'media', resourceId: asset!.id };
      }, db => authorizeCourseWrite(db, actor, courseId));
    stored = false;
    return sendMutation(c, result);
  } catch (error) {
    if (stored) await fs.unlink(finalPath).catch(() => {});
    throw error;
  } finally {
    await fs.unlink(file.tempPath).catch(() => {});
  }
}

function referencesImage(body: unknown, imageId: string): boolean {
  if (!isObject(body)) return false;
  const content = [body.markdown, body.text, body.content].find(value => typeof value === 'string' && value.trim());
  return typeof content === 'string' && content.includes(`](/platform/lesson-image/${imageId})`);
}

async function readLessonImage(c: Context, editor: boolean) {
  const key = courseKey(c);
  const imageId = requiredParam(c, 'imageId').toLowerCase();
  if (!UUID.test(imageId)) notFound('Lesson image');
  const db = platformDb();
  let courseId: string;
  if (editor) {
    courseId = await authorizeCourseWrite(db, await requirePlatformActor(c), key);
  } else {
    const lessonKey = requiredParam(c, 'lessonId');
    const [lesson] = await platformQuery<{ id: string; courseId: string; accessScope: string; distributed: boolean; bodyZh: unknown; bodyEn: unknown }>(db, `
      SELECT l.id::text AS id, c.id::text AS "courseId", l.access_scope AS "accessScope", ${publicCourse('c')} AS distributed, r.body_zh AS "bodyZh", r.body_en AS "bodyEn"
      FROM platform_courses c
      JOIN platform_lessons l ON l.course_id = c.id
      JOIN platform_lesson_revisions r ON r.lesson_id = l.id AND r.revision = l.current_revision
      WHERE (c.id::text = $1 OR c.slug = $1) AND (l.id::text = $2 OR l.slug = $2)
        AND c.status IN ('published', 'unlisted') AND l.status = 'published' AND r.status='published'
    `, [key, lessonKey]);
    if (!lesson) notFound('Lesson');
    await requireLessonRead(c, db, lesson.courseId, lesson.id, lesson.distributed, lesson.accessScope);
    if (!referencesImage(lesson.bodyZh, imageId) && !referencesImage(lesson.bodyEn, imageId)) notFound('Lesson image');
    courseId = lesson.courseId;
  }
  const [image] = await platformQuery<{ storageKey: string; mimeType: string; sizeBytes: number }>(db, `
    SELECT storage_key AS "storageKey", mime_type AS "mimeType", size_bytes AS "sizeBytes"
    FROM platform_media_assets WHERE id = $1::uuid AND status = 'ready'
      AND metadata->>'source' = 'lesson_image' AND metadata->>'courseId' = $2
  `, [imageId, courseId]);
  if (!image) notFound('Lesson image');
  return servePlatformMedia(c, image, 'private, no-store');
}

export function registerLessonImageRoutes(routes: Hono) {
  routes.post('/platform/instructor/courses/:courseId/lesson-images', uploadLessonImage);
  routes.get('/platform/instructor/courses/:courseId/lesson-images/:imageId', c => readLessonImage(c, true));
  routes.get('/platform/courses/:courseId/lessons/:lessonId/images/:imageId', c => readLessonImage(c, false));
}
