import { readFile } from 'node:fs/promises';
import { vi } from 'vitest';
import { sql as connection } from '../../src/db/connection.js';
import { createTeachingSaasRoutes } from '../../src/routes/teaching_saas.js';

// Opt in with the socket directory of a disposable local PG cluster (postgres/5432).
const { socket, schema } = vi.hoisted(() => ({
  socket: process.env.TEACHING_TEST_PG_SOCKET,
  schema: 'teaching_test_' + crypto.randomUUID().replaceAll('-', ''),
}));
vi.mock('../../src/db/settings.js', () => ({
  databaseSettings: () => ({
    host: socket?.startsWith('/') ? socket : '/disabled', database: 'postgres', user: 'postgres', port: 5432,
    connection: { search_path: schema, client_min_messages: 'warning' },
  }),
}));

export const app = createTeachingSaasRoutes({
  authenticate: async c => ({
    userId: Number(c.req.header('X-Actor')), displayName: 'Staff', source: 'platform', platformSubject: 'fixture',
  }),
});
export const sql = connection;
export { socket };

export const migration = async (name: string) =>
  sql.unsafe(await readFile(new URL('../../migrations/' + name + '.sql', import.meta.url), 'utf8'));

export async function initializeTeachingDatabase() {
  if (!socket?.startsWith('/')) throw new Error('Expected an absolute PostgreSQL socket directory');
  await sql.unsafe(`CREATE SCHEMA "${schema}"`);
  await sql.unsafe(`
    CREATE FUNCTION trg_set_updated_at() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN NEW.updated_at = NOW(); RETURN NEW; END $$;
    CREATE TABLE app_users (id BIGINT PRIMARY KEY, display_name TEXT, avatar_url TEXT, wca_id TEXT, merged_into_user_id bigint);
    CREATE TABLE user_blocks (blocker_user_id bigint, blocked_user_id bigint);
    CREATE TABLE notifications (id bigserial PRIMARY KEY, created_at timestamptz DEFAULT now(), read_at timestamptz,
      user_key text, kind text, actor_key text, actor_name text,
      title text, excerpt text, link text, dedupe_key text);
    CREATE UNIQUE INDEX uq_teaching_test_notifications ON notifications (user_key, kind, dedupe_key)
      WHERE dedupe_key IS NOT NULL;
    INSERT INTO app_users (id, display_name) VALUES
      (1, 'Owner'), (2, 'Teacher'), (3, 'Assistant'), (4, 'New teacher'), (5, 'Old teacher'), (6, 'Learner'),
      (7, 'Source only'), (8, 'Both lessons'), (9, 'Target only');
  `);
  for (const name of [
    '0142_teaching_foundation', '0145_teaching_mutation_rate_limits', '0147_teaching_packages_and_sessions',
    '0148_fix_teaching_owner_guard', '0149_teaching_campuses_groups_assignments', '0150_teaching_training_foundation',
    '0154_teaching_lesson_feedback', '0155_teaching_weekly_reports',
    '0164_teaching_credit_adjustments', '0165_teaching_leave_makeups', '0425_teaching_attendance_only',
  ]) await migration(name);
  await migration('0431_teaching_smart_cube_tasks');
  await migration('0433_teaching_task_groups');
}

export async function closeTeachingDatabase() {
  if (socket?.startsWith('/')) await sql.unsafe(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
  await sql.end();
}
