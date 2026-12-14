import { enqueuePlatformEvent, platformQuery, type PlatformDb } from '../db.js';
import { conflict, PlatformApiError } from '../errors.js';
import { checkedPlatformMediaFile } from '../media_access.js';

// Revisions are immutable. Working drafts and historical candidates share the same sequence.
export async function nextContentRevision(db: PlatformDb, courseId: string, lessonId?: string, quizId?: string): Promise<number> {
  const rows = await platformQuery<{ revision: number }>(db, quizId
    ? 'SELECT COALESCE(MAX(revision),0)+1 AS revision FROM platform_quiz_revisions WHERE quiz_id=$1::uuid'
    : lessonId
    ? 'SELECT COALESCE(MAX(revision),0)+1 AS revision FROM platform_lesson_revisions WHERE lesson_id=$1::uuid'
    : 'SELECT COALESCE(MAX(revision),0)+1 AS revision FROM platform_course_revisions WHERE course_id=$1::uuid', [quizId ?? lessonId ?? courseId]);
  return Number(rows[0]?.revision);
}

export async function withdrawPendingContentReview(db: PlatformDb, courseId: string, lessonId: string | null, all = false, quizId: string | null = null) {
  await platformQuery(db, `
    UPDATE platform_content_reviews SET status='withdrawn', decided_at=NOW()
    WHERE course_id=$1::uuid AND status='pending' AND ($3::boolean OR (lesson_id IS NOT DISTINCT FROM $2::uuid AND quiz_id IS NOT DISTINCT FROM $4::uuid))
  `, [courseId, lessonId, all, quizId]);
}

export async function saveLessonWorkingDraft(db: PlatformDb, input: {
  courseId: string; lessonId: string; baseRevision: number; candidateRevision: number;
  metadata: Record<string, unknown>; userId: number | null;
}) {
  await platformQuery(db, `
    INSERT INTO platform_content_reviews
      (course_id,lesson_id,base_revision,candidate_revision,target_status,metadata,status,submitted_by_user_id)
    VALUES ($1::uuid,$2::uuid,$3,$4,'published',$5::jsonb,'draft',$6)
  `, [input.courseId, input.lessonId, input.baseRevision, input.candidateRevision, input.metadata, input.userId]);
}

/** Recheck both metadata and the stored bytes when publishing a previously uploaded draft. */
export async function requireReadyLessonVideo(db: PlatformDb, mediaId: string) {
  const [video] = await platformQuery<{ storageKey: string; sizeBytes: number | string }>(db, `
    SELECT storage_key AS "storageKey", size_bytes AS "sizeBytes" FROM platform_media_assets m
    WHERE id=$1::uuid AND NOT EXISTS (
      SELECT 1 FROM platform_instructors uploader
      WHERE (uploader.id=m.owner_instructor_id OR uploader.user_id=m.owner_user_id) AND uploader.status<>'active'
    ) AND status='ready' AND mime_type LIKE 'video/%' AND access_scope IN ('public', 'entitled')
    FOR SHARE
  `, [mediaId]);
  const available = video && await checkedPlatformMediaFile(video).catch(error => {
    if (error instanceof PlatformApiError) return null;
    throw error;
  });
  if (!available) conflict('The lesson video is unavailable');
}

// The course is locked and the first published lesson already exists, even for a paid course.
// A linked publication can copy the current draft, never an unrelated historical submission.
export async function publishLesson(db: PlatformDb, courseId: string, lessonId: string, revision: number,
  actor: number | null, linked: boolean, video: boolean) {
  await enqueuePlatformEvent(db, 'platform.lesson.updated', 'lesson', lessonId,
    `lesson:${lessonId}:revision:${revision}`, { courseId, lessonId, revision, status: 'published' });
  if (linked) {
    const [draft] = await platformQuery(db, `
      SELECT c.id FROM platform_courses c WHERE c.id=$1::uuid AND c.status='draft'
        AND NOT EXISTS (
          SELECT 1 FROM platform_content_reviews r WHERE r.course_id=c.id AND r.lesson_id IS NULL
            AND r.base_revision=c.current_revision AND r.status<>'approved'
        )
    `, [courseId]);
    if (draft) {
      const next = await nextContentRevision(db, courseId);
      await platformQuery(db, `
        INSERT INTO platform_course_revisions (course_id,revision,title_zh,title_en,summary_zh,summary_en,
          description_zh,description_en,cover_media_id,status,content_hash,created_by_user_id,published_by_user_id,published_at,presentation)
        SELECT r.course_id,$2,r.title_zh,r.title_en,r.summary_zh,r.summary_en,r.description_zh,r.description_en,
          r.cover_media_id,'published',r.content_hash,r.created_by_user_id,$3,NOW(),r.presentation
        FROM platform_courses c JOIN platform_course_revisions r ON r.course_id=c.id AND r.revision=c.current_revision
        WHERE c.id=$1::uuid
      `, [courseId, next, actor]);
      await platformQuery(db, `
        UPDATE platform_courses SET status='published',current_revision=$2,published_at=COALESCE(published_at,NOW()) WHERE id=$1::uuid
      `, [courseId, next]);
      await enqueuePlatformEvent(db, 'platform.course.updated', 'course', courseId,
        `course:${courseId}:revision:${next}`, { courseId, revision: next, status: 'published' });
      return;
    }
  }
  // Standalone videos get a minimal listing. Unpublished course details remain editable.
  if (video) await platformQuery(db, 'SELECT platform_publish_video_course($1::uuid,$2::bigint)', [courseId, actor]);
}
