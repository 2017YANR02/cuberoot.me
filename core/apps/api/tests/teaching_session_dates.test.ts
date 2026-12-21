import { readFile } from 'node:fs/promises';
import { beforeEach, expect, it, vi } from 'vitest';
import { createTeachingSaasRoutes } from '../src/routes/teaching_saas.js';
import type { TeachingActor } from '../src/utils/teaching_platform_assertion.js';

const query = vi.hoisted(() => vi.fn());
vi.mock('../src/db/connection.js', () => ({ query, sql: Object.assign(vi.fn(), { json: (v: unknown) => v }) }));

const actor: TeachingActor = { userId: 42, displayName: 'Teacher', source: 'platform', platformSubject: 'test' };
const school = { id: 'one', slug: 'demo', name: 'Test', timezone: 'America/New_York', status: 'active', version: 1 };
const app = createTeachingSaasRoutes({ authenticate: async () => actor });
const request = (params: string) => app.request('/teaching/organizations/demo/sessions?' + params);
beforeEach(() => { query.mockReset(); });

it.each(['', '2027-02-29', '2026-1-1', '0000-01-01', '2026-12-20&date=2026-12-21', '2026-12-20T05:00:00Z'])(
  'rejects an invalid or repeated schedule date before reading tenant data (%s)', async value => {
    const response = await request('date=' + value);
    expect(response.status).toBe(400);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(query).not.toHaveBeenCalled();
  },
);

it.each(['teacher', 'assistant', 'owner', 'admin'])('counts and paginates the same local day for %s', async role => {
  query.mockResolvedValueOnce([{ ...school, role }]).mockResolvedValueOnce([{ count: 90 }]).mockResolvedValueOnce([]);
  const response = await request('date=2028-02-29&page=3&pageSize=20');
  expect(response.status).toBe(200);
  expect(response.headers.get('Cache-Control')).toBe('no-store');
  expect(await response.json()).toMatchObject({ total: 90, page: 3, pageSize: 20 });
  const assigned = role === 'teacher' || role === 'assistant';
  const params = [school.id, ...(assigned ? [actor.userId] : []), '2028-02-29', school.timezone, '2028-02-29', school.timezone];
  for (const [sql] of query.mock.calls.slice(1)) {
    expect(sql).toContain('s.organization_id = ?');
    expect(sql.includes('assigned.teacher_user_id = ?')).toBe(assigned);
    expect(sql).toContain('s.starts_at >= (?::date::timestamp AT TIME ZONE ?)');
    expect(sql).toContain('s.starts_at < ((?::date + 1)::timestamp AT TIME ZONE ?)');
  }
  expect(query.mock.calls[1][1]).toEqual(params);
  expect(query.mock.calls[2][1]).toEqual([...params, 20, 40]);
  expect(query.mock.calls[2][0]).toContain('ORDER BY s.starts_at ASC, s.id');
});

it('preserves the unfiltered reverse chronological list when date is absent', async () => {
  query.mockResolvedValueOnce([{ ...school, role: 'teacher' }]).mockResolvedValueOnce([{ count: 1 }]).mockResolvedValueOnce([]);
  expect((await request('page=2&pageSize=25')).status).toBe(200);
  expect(query.mock.calls[1][1]).toEqual([school.id, actor.userId]);
  expect(query.mock.calls[2][1]).toEqual([school.id, actor.userId, 25, 25]);
  expect(query.mock.calls[2][0]).toContain('ORDER BY s.starts_at DESC, s.id');
});

it.each(['finance', 'viewer'])('still denies and audits a day query for %s', async role => {
  query.mockResolvedValueOnce([{ ...school, role }]).mockResolvedValueOnce([]);
  expect((await request('date=2026-03-08')).status).toBe(403);
  expect(query).toHaveBeenCalledTimes(2);
  expect(query.mock.calls[1][0]).toContain('INSERT INTO teaching_audit_events');
  expect(query.mock.calls[1][1]).toContain('session.list');
});

// Optional isolated PostgreSQL. A local day can be 23 or 25 hours.
const embeddedModule = process.env.TEACHING_TEST_PGLITE_MODULE;
it.skipIf(!embeddedModule)('includes local midnight and excludes the next midnight across both clock changes', async () => {
  const { PGlite } = await import(/* @vite-ignore */ embeddedModule!);
  const db = new PGlite();
  try {
    const migration = await readFile(new URL('../migrations/0427_teaching_campus_scope.sql', import.meta.url), 'utf8');
    const view = migration.match(/CREATE VIEW teaching_campus_session_teachers AS[^;]+;/)?.[0];
    if (!view) throw new Error('Missing teaching campus session view');
    await db.exec(`
      CREATE TABLE teaching_groups (organization_id text, id text, campus_id text);
      CREATE TABLE teaching_campuses (organization_id text, id text, status text);
      CREATE TABLE teaching_member_campuses (organization_id text, user_id bigint, campus_id text);
      INSERT INTO teaching_groups VALUES ('one','g1','c1');
      INSERT INTO teaching_campuses VALUES ('one','c1','active');
      INSERT INTO teaching_member_campuses VALUES ('one',42,'c1');
      CREATE TABLE teaching_sessions (organization_id text, id text, group_id text DEFAULT 'g1', title text DEFAULT 'Session', starts_at timestamptz,
        ends_at timestamptz DEFAULT now(), timezone text DEFAULT 'UTC', status text DEFAULT 'scheduled', version int DEFAULT 1,
        created_at timestamptz DEFAULT now(), updated_at timestamptz DEFAULT now());
      CREATE TABLE session_teachers (organization_id text, id text, session_id text, teacher_user_id bigint,
        teacher_user_id_snapshot bigint, teacher_display_name_snapshot text, role text);
      ${view}
      CREATE TABLE attendance_records (organization_id text, session_id text, student_id text);
      CREATE TABLE student_profiles (organization_id text, id text, display_name text);
      INSERT INTO teaching_sessions (organization_id, id, starts_at) VALUES
        ('one','a','2026-03-08 04:59+00'), ('one','b','2026-03-08 05:00+00'),
        ('one','c','2026-03-09 03:59+00'), ('one','d','2026-03-09 04:00+00'),
        ('one','e','2026-11-01 03:59+00'), ('one','f','2026-11-01 04:00+00'),
        ('one','g','2026-11-02 04:59+00'), ('one','h','2026-11-02 05:00+00'),
        ('two','foreign','2026-03-08 10:00+00'), ('one','not-assigned','2026-03-08 10:01+00');
      INSERT INTO session_teachers
        SELECT organization_id, id, id, 42, 42, 'Teacher', 'lead' FROM teaching_sessions WHERE id <> 'not-assigned';
      INSERT INTO student_profiles VALUES ('one','1','A'),('one','2','B'),('two','1','Private');
      INSERT INTO attendance_records VALUES ('one','c','1'),('one','c','2'),('two','c','1');
    `);
    query.mockImplementation(async (sql: string, params: unknown[]) => {
      if (sql.includes('FROM organizations o')) return [{ ...school, role: 'assistant' }];
      let i = 0;
      return (await db.query(sql.replace(/\?/g, () => '$' + ++i), params)).rows;
    });
    const day = async (date: string) => {
      const response = await request('date=' + date);
      expect(response.status).toBe(200);
      return response.json();
    };
    expect(await day('2026-03-08')).toMatchObject({ total: 2, sessions: [
      { id: 'b' }, { id: 'c', attendanceCount: 2, attendeeNames: ['A', 'B'], teachers: [{ displayName: 'Teacher' }] },
    ] });
    expect(await day('2026-11-01')).toMatchObject({ total: 2, sessions: [{ id: 'f' }, { id: 'g' }] });
  } finally {
    await db.close();
  }
}, 20_000);
