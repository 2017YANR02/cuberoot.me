ALTER TABLE platform_content_reviews
  DROP CONSTRAINT platform_content_reviews_status_check,
  ADD CONSTRAINT platform_content_reviews_status_check CHECK (
    status IN ('pending', 'approved', 'rejected', 'withdrawn')
    OR (status = 'draft' AND lesson_id IS NULL)
  );

UPDATE platform_content_reviews AS review
SET status = 'withdrawn', decided_at = NOW()
FROM platform_courses AS course
WHERE course.id = review.course_id AND course.status = 'archived' AND review.status = 'pending';
