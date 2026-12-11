-- Apply the exact approved video revision when its first publication was left incomplete.
DO $$
DECLARE
  locked_courses UUID[];
BEGIN
  -- Platform content writers take this same course lock before changing lessons or reviews.
  SELECT ARRAY(
    SELECT course.id FROM platform_courses AS course
    WHERE course.status IN ('published', 'unlisted') AND EXISTS (
      SELECT 1 FROM platform_lessons AS lesson
      JOIN platform_content_reviews AS review ON review.course_id = lesson.course_id AND review.lesson_id = lesson.id
      WHERE lesson.course_id = course.id AND lesson.status = 'draft'
        AND review.quiz_id IS NULL AND review.status = 'approved' AND review.base_revision = lesson.current_revision
    )
    ORDER BY course.id FOR UPDATE OF course
  ) INTO locked_courses;

  WITH recoverable AS (
    SELECT lesson.id, review.candidate_revision, review.decided_by_user_id, review.decided_at
    FROM platform_lessons AS lesson
    JOIN platform_courses AS course ON course.id = lesson.course_id AND course.status IN ('published', 'unlisted')
    JOIN platform_course_revisions AS live_course
      ON live_course.course_id = course.id AND live_course.revision = course.current_revision AND live_course.status = 'published'
    JOIN platform_lesson_revisions AS base
      ON base.lesson_id = lesson.id AND base.revision = lesson.current_revision AND base.status = 'draft'
    CROSS JOIN LATERAL (
      SELECT candidate_revision, base_revision, status, target_status, metadata, decided_by_user_id, decided_at
      FROM platform_content_reviews
      WHERE course_id = course.id AND lesson_id = lesson.id AND quiz_id IS NULL
      ORDER BY submitted_at DESC, candidate_revision DESC, id DESC LIMIT 1
    ) AS review
    JOIN platform_lesson_revisions AS candidate
      ON candidate.lesson_id = lesson.id AND candidate.revision = review.candidate_revision AND candidate.status = 'draft'
    JOIN platform_media_assets AS video ON video.id = candidate.media_id
      AND video.status = 'ready' AND video.mime_type LIKE 'video/%' AND video.access_scope IN ('public', 'entitled')
    WHERE course.id = ANY(locked_courses) AND lesson.status = 'draft'
      AND review.status = 'approved' AND review.target_status = 'published' AND review.decided_at IS NOT NULL
      AND review.base_revision = lesson.current_revision AND review.candidate_revision >= review.base_revision
      AND review.metadata->>'slug' = lesson.slug AND review.metadata->>'accessScope' = lesson.access_scope
      AND (review.metadata->>'lessonType' IS NULL OR review.metadata->>'lessonType' = lesson.lesson_type)
      AND NOT EXISTS (
        SELECT 1 FROM platform_lesson_revisions AS history WHERE history.lesson_id = lesson.id
          AND (history.published_at IS NOT NULL OR history.revision > candidate.revision)
      )
  ), published AS (
    INSERT INTO platform_lesson_revisions (
      lesson_id, revision, title_zh, title_en, body_zh, body_en, media_id, cover_media_id,
      duration_seconds, status, content_hash, created_by_user_id, published_by_user_id, published_at
    )
    SELECT candidate.lesson_id, candidate.revision + 1, candidate.title_zh, candidate.title_en,
      candidate.body_zh, candidate.body_en, candidate.media_id, candidate.cover_media_id,
      candidate.duration_seconds, 'published', candidate.content_hash, candidate.created_by_user_id,
      recoverable.decided_by_user_id, recoverable.decided_at
    FROM recoverable
    JOIN platform_lesson_revisions AS candidate ON candidate.lesson_id = recoverable.id
      AND candidate.revision = recoverable.candidate_revision
    RETURNING lesson_id, revision
  ), restored AS (
    UPDATE platform_lessons AS lesson SET status = 'published', current_revision = published.revision
    FROM published WHERE lesson.id = published.lesson_id
    RETURNING lesson.course_id, lesson.id, lesson.current_revision
  )
  INSERT INTO platform_outbox_events (event_type, aggregate_type, aggregate_id, dedupe_key, payload)
  SELECT 'platform.lesson.updated', 'lesson', id::text,
    'lesson:' || id || ':revision:' || current_revision,
    jsonb_build_object('courseId', course_id, 'lessonId', id, 'revision', current_revision, 'status', 'published')
  FROM restored ON CONFLICT (dedupe_key) DO NOTHING;
END;
$$;
