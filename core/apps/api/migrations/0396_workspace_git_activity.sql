-- Personal Git author binding and sanitized Dev App repository activity snapshots.
ALTER TABLE workspace_members
  ADD COLUMN git_author TEXT NOT NULL DEFAULT '' CHECK (char_length(git_author) <= 80);

CREATE TABLE workspace_git_activity (
  author TEXT PRIMARY KEY CHECK (char_length(author) BETWEEN 1 AND 80),
  daily_counts JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(daily_counts) = 'object'),
  type_counts JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(type_counts) = 'object'),
  today_date DATE,
  today_commits JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(today_commits) = 'array'),
  total_90d INTEGER NOT NULL DEFAULT 0 CHECK (total_90d >= 0),
  last_commit_at BIGINT,
  synced_by_user_id BIGINT REFERENCES app_users(id) ON DELETE SET NULL,
  synced_at BIGINT NOT NULL DEFAULT 0
);

CREATE OR REPLACE FUNCTION workspace_prepare_account_delete() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE member_key INTEGER;
BEGIN
  PERFORM pg_advisory_xact_lock(2812026);
  SELECT id INTO member_key FROM workspace_members WHERE user_id = OLD.id FOR UPDATE;
  IF member_key IS NOT NULL THEN
    -- Revision history can contain private drafts even after submission.
    DELETE FROM workspace_revisions WHERE report_id IN
      (SELECT id FROM workspace_reports WHERE member_id = member_key);
    DELETE FROM workspace_comments WHERE report_id IN
      (SELECT id FROM workspace_reports WHERE member_id = member_key AND status = 'draft');
    DELETE FROM workspace_reports WHERE member_id = member_key AND status = 'draft';
    UPDATE workspace_members SET active = FALSE, name = '—', git_author = '' WHERE id = member_key;
    UPDATE workspace_comments SET name = '—' WHERE actor = 'staff:' || member_key::text;
  END IF;
  UPDATE workspace_comments SET actor = 'deleted-admin:' || OLD.id::text, name = '—'
    WHERE actor = 'admin:' || OLD.id::text;
  UPDATE workspace_audit SET actor = 'deleted-admin:' || OLD.id::text
    WHERE actor = 'admin:' || OLD.id::text;
  RETURN OLD;
END;
$$;
