-- The first post is the single source for the thread declaration.
ALTER TABLE forum_posts ADD COLUMN ai_generated BOOLEAN NOT NULL DEFAULT FALSE;
