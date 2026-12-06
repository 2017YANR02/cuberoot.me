ALTER TABLE teacher_directory_entries
  ADD COLUMN profile_layout JSONB,
  ADD CONSTRAINT teacher_directory_profile_layout_check
    CHECK (profile_layout IS NULL OR (kind = 'teacher' AND jsonb_typeof(profile_layout) = 'object'));
