ALTER TABLE platform_content_reviews
  DROP CONSTRAINT platform_content_reviews_status_check,
  ADD CONSTRAINT platform_content_reviews_status_check CHECK (
    status IN ('pending', 'approved', 'rejected', 'withdrawn')
    OR (status = 'draft' AND quiz_id IS NULL)
  );
