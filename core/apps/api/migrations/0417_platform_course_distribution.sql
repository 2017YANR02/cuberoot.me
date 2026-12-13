-- Listing can be turned off without archiving the course or changing learner grants.
ALTER TABLE platform_courses DROP CONSTRAINT platform_courses_listed_only,
  ADD CONSTRAINT platform_courses_listed_only CHECK (status <> 'unlisted');

-- A submission was not a publication. Keep the candidate available to its author.
UPDATE platform_content_reviews SET status='withdrawn', decided_at=NOW()
WHERE status='pending';

-- Older administrative status changes did not detach the teaching team.
-- Keep deactivated instructors from regaining those permissions on reapplication.
UPDATE platform_courses c SET is_public=false
WHERE c.is_public AND (EXISTS (
  SELECT 1 FROM platform_course_owners co JOIN platform_instructors i ON i.id=co.instructor_id
  WHERE co.course_id=c.id AND co.status='active' AND co.role IN ('owner','co_instructor')
    AND i.status IN ('suspended','archived')
) OR EXISTS (
  SELECT 1 FROM platform_lessons l
  JOIN platform_lesson_revisions lr ON lr.lesson_id=l.id AND lr.revision=l.current_revision
  JOIN platform_media_assets m ON m.id=lr.media_id
  JOIN platform_instructors i ON i.id=m.owner_instructor_id OR i.user_id=m.owner_user_id
  WHERE l.course_id=c.id AND l.status='published' AND i.status IN ('suspended','archived')
));
UPDATE teacher_directory_entries t SET is_visible=false
FROM platform_instructors i
WHERE t.id=i.teacher_entry_id AND t.kind='teacher' AND t.is_visible
  AND i.status IN ('suspended','archived');
UPDATE platform_course_owners co SET status='inactive'
FROM platform_instructors i
WHERE i.id=co.instructor_id AND co.status='active' AND i.status IN ('suspended','archived');
