-- NULL denotes uploads made before the server inspected the original file.
ALTER TABLE article_image ADD COLUMN ai_check TEXT CHECK (ai_check IN ('marked', 'none', 'unreadable'));
ALTER TABLE forum_videos ADD COLUMN ai_check TEXT CHECK (ai_check IN ('marked', 'none', 'unreadable'));
-- Independent of the author's ai_generated declaration. Derived on post writes.
ALTER TABLE forum_posts ADD COLUMN ai_detected BOOLEAN NOT NULL DEFAULT FALSE;
