-- Keep the old column readable during rolling deployment. It no longer controls access.
LOCK TABLE platform_courses IN SHARE ROW EXCLUSIVE MODE;
UPDATE platform_courses SET is_public=TRUE,
  status=CASE WHEN status='unlisted' THEN 'published' ELSE status END
WHERE NOT is_public OR status='unlisted';
ALTER TABLE platform_courses ADD CONSTRAINT platform_courses_listed_only
  CHECK (is_public AND status <> 'unlisted');

-- No pending quiz can be approved after the corresponding video has been deleted.
UPDATE platform_content_reviews r SET status='withdrawn', decided_at=NOW()
FROM platform_lessons l JOIN platform_lesson_revisions lr ON lr.lesson_id=l.id AND lr.revision=l.current_revision
WHERE r.lesson_id=l.id AND r.course_id=l.course_id AND r.status='pending'
  AND l.status='archived' AND lr.media_id IS NOT NULL;

-- An independently reviewed video may have no approved course description.
-- Create a minimal catalog revision; never expose a pending edit, draft cover,
-- rejected copy or draft trial selection. Keep the original for its editor.
CREATE OR REPLACE FUNCTION platform_publish_video_course(p_course UUID, p_actor BIGINT)
RETURNS VOID LANGUAGE plpgsql AS $$
DECLARE
  parent platform_courses%ROWTYPE;
  original platform_course_revisions%ROWTYPE;
  video platform_lesson_revisions%ROWTYPE;
  next_rev INTEGER;
  edited_after_submission BOOLEAN;
  title_from_lesson BOOLEAN;
  policy_pending BOOLEAN;
BEGIN
  SELECT * INTO parent FROM platform_courses WHERE id=p_course FOR UPDATE;
  IF NOT FOUND OR parent.status <> 'draft' THEN RETURN; END IF;
  SELECT lr.* INTO video FROM platform_lessons l
    JOIN platform_lesson_revisions lr ON lr.lesson_id=l.id AND lr.revision=l.current_revision
    JOIN platform_media_assets m ON m.id=lr.media_id AND m.status='ready'
      AND m.mime_type LIKE 'video/%' AND m.access_scope IN ('public','entitled')
    WHERE l.course_id=p_course AND l.status='published' AND lr.status='published'
    ORDER BY l.ordinal,l.id LIMIT 1;
  IF NOT FOUND THEN RETURN; END IF;

  SELECT * INTO STRICT original FROM platform_course_revisions
    WHERE course_id=p_course AND revision=parent.current_revision;
  SELECT MAX(revision)+1 INTO next_rev FROM platform_course_revisions WHERE course_id=p_course;
  -- Keep the course name shown to the reviewer. If that version was never
  -- visible during review, only the approved lesson title is safe to show.
  edited_after_submission := original.created_at > COALESCE((
    SELECT MAX(r.submitted_at) FROM platform_content_reviews r
    WHERE r.lesson_id=video.lesson_id AND r.quiz_id IS NULL AND r.status='approved'
  ), video.published_at);
  title_from_lesson := edited_after_submission OR EXISTS (
    SELECT 1 FROM platform_content_reviews WHERE course_id=p_course AND lesson_id IS NULL
      AND base_revision=parent.current_revision AND status<>'approved'
  );
  -- A draft may still say "free" while a separate price or access change
  -- awaits review. List it now without opening a checkout or new free grants.
  SELECT EXISTS (
    SELECT 1 FROM platform_content_reviews r
    WHERE r.course_id=p_course AND r.lesson_id IS NULL AND r.base_revision=parent.current_revision
      AND r.status IN ('pending','rejected','withdrawn','draft') AND (
        r.metadata->>'enrollmentMode' IS DISTINCT FROM parent.enrollment_mode
        OR (parent.enrollment_mode='purchase' AND (
          r.metadata->>'baseAmountMinor' IS DISTINCT FROM parent.base_amount_minor::text OR
          r.metadata->>'memberAmountMinor' IS DISTINCT FROM parent.member_amount_minor::text OR
          r.metadata->>'currency' IS DISTINCT FROM parent.currency)))
  ) OR edited_after_submission INTO policy_pending;
  IF title_from_lesson THEN
    original.title_zh := video.title_zh;
    original.title_en := video.title_en;
  END IF;

  INSERT INTO platform_course_revisions(course_id,revision,title_zh,title_en,status,content_hash,
    created_by_user_id,published_by_user_id,published_at)
  VALUES (p_course,next_rev,original.title_zh,original.title_en,'published',
    sha256(convert_to(jsonb_build_array(original.title_zh,original.title_en)::text,'UTF8')),
    original.created_by_user_id,p_actor,NOW());

  -- An outstanding course change can still be decided against the new live revision.
  UPDATE platform_content_reviews SET base_revision=next_rev
    WHERE course_id=p_course AND lesson_id IS NULL AND base_revision=parent.current_revision
      AND status IN ('pending','draft','rejected','withdrawn');
  IF NOT FOUND AND (title_from_lesson OR original.summary_zh<>'' OR original.summary_en<>'' OR original.description_zh<>''
      OR original.description_en<>'' OR original.presentation<>'{}'::jsonb OR original.cover_media_id IS NOT NULL) THEN
    INSERT INTO platform_content_reviews(course_id,base_revision,candidate_revision,target_status,
      metadata,status,submitted_by_user_id)
    VALUES(p_course,next_rev,parent.current_revision,'published',jsonb_build_object(
      'slug',parent.slug,'baseAmountMinor',parent.base_amount_minor,'memberAmountMinor',parent.member_amount_minor,
      'currency',parent.currency,'enrollmentMode',parent.enrollment_mode),'draft',original.created_by_user_id);
  END IF;

  UPDATE platform_courses SET current_revision=next_rev,status='published',
    enrollment_mode=CASE WHEN policy_pending THEN 'admin_grant' ELSE enrollment_mode END,
    published_at=COALESCE(published_at,NOW()) WHERE id=p_course;
  INSERT INTO platform_outbox_events(event_type,aggregate_type,aggregate_id,dedupe_key,payload)
    VALUES('platform.course.updated','course',p_course::text,'course:'||p_course||':revision:'||next_rev,
      jsonb_build_object('courseId',p_course,'revision',next_rev,'status','published'));
END;
$$;

-- 0400 only recovered uploads with an already published parent. Recover the
-- same unambiguous first approvals for draft parents, preserving access scope.
WITH eligible AS (
  SELECT l.id, review.candidate_revision, review.decided_by_user_id, review.decided_at
  FROM platform_courses c JOIN platform_lessons l ON l.course_id=c.id
  CROSS JOIN LATERAL (
    SELECT * FROM platform_content_reviews r WHERE r.course_id=c.id AND r.lesson_id=l.id AND r.quiz_id IS NULL
    ORDER BY r.submitted_at DESC,r.candidate_revision DESC,r.id DESC LIMIT 1
  ) review
  JOIN platform_lesson_revisions lr ON lr.lesson_id=l.id AND lr.revision=review.candidate_revision
  JOIN platform_media_assets m ON m.id=lr.media_id AND m.status='ready' AND m.mime_type LIKE 'video/%'
    AND m.access_scope IN ('public','entitled')
  WHERE c.status='draft' AND l.status='draft' AND lr.status='draft'
    AND review.status='approved' AND review.decided_at IS NOT NULL AND review.target_status='published'
    AND review.base_revision=l.current_revision AND review.candidate_revision>=l.current_revision
    AND review.metadata->>'slug'=l.slug AND review.metadata->>'accessScope'=l.access_scope
    AND (review.metadata->>'lessonType' IS NULL OR review.metadata->>'lessonType'=l.lesson_type)
    AND NOT EXISTS (SELECT 1 FROM platform_lesson_revisions h WHERE h.lesson_id=l.id
        AND (h.published_at IS NOT NULL OR h.revision>lr.revision))
), copied AS (
  INSERT INTO platform_lesson_revisions(lesson_id,revision,title_zh,title_en,body_zh,body_en,media_id,cover_media_id,
    duration_seconds,status,content_hash,created_by_user_id,published_by_user_id,published_at)
  SELECT lr.lesson_id,lr.revision+1,lr.title_zh,lr.title_en,lr.body_zh,lr.body_en,lr.media_id,lr.cover_media_id,
    lr.duration_seconds,'published',lr.content_hash,lr.created_by_user_id,e.decided_by_user_id,e.decided_at
  FROM eligible e JOIN platform_lesson_revisions lr ON lr.lesson_id=e.id AND lr.revision=e.candidate_revision
  RETURNING lesson_id, revision
), restored AS (
  UPDATE platform_lessons l SET status='published',current_revision=copied.revision
  FROM copied WHERE l.id=copied.lesson_id RETURNING l.id,l.course_id,l.current_revision
)
INSERT INTO platform_outbox_events(event_type,aggregate_type,aggregate_id,dedupe_key,payload)
  SELECT 'platform.lesson.updated','lesson',id::text,'lesson:'||id||':revision:'||current_revision,
    jsonb_build_object('courseId',course_id,'lessonId',id,'revision',current_revision,'status','published')
  FROM restored ON CONFLICT (dedupe_key) DO NOTHING;

SELECT platform_publish_video_course(c.id,NULL) FROM platform_courses c
WHERE c.status='draft' AND c.current_revision IS NOT NULL AND EXISTS
  (SELECT 1 FROM platform_lessons l WHERE l.course_id=c.id AND l.status='published');
