import { readFile } from 'node:fs/promises';
import { beforeEach, expect, it, vi } from 'vitest';
import type { TeachingActor } from '../src/utils/teaching_platform_assertion.js';
import { dashboardRepository } from '../src/teaching/repository/dashboard.js';
import { organizationsRepository } from '../src/teaching/repository/organizations.js';
import { trainingAssignmentsRepository } from '../src/teaching/repository/training-assignments.js';

const query = vi.hoisted(() => vi.fn());
vi.mock('../src/db/connection.js', () => ({ query, sql: vi.fn() }));

const actor: TeachingActor = { userId: 42, displayName: 'Local teacher', source: 'platform', platformSubject: 'test' };
const school = { id: 'one', slug: 'demo', name: 'Test', timezone: 'America/New_York', status: 'active', version: 1 };
const load = () => dashboardRepository.getOrganizationDashboard(actor, 'demo', 'dashboard-test');

beforeEach(() => { query.mockReset(); });

it('does not return a dashboard after a role or membership changes during the read', async () => {
  query.mockResolvedValueOnce([{ ...school, role: 'owner' }]).mockResolvedValueOnce([]).mockResolvedValueOnce([]);
  await expect(load()).rejects.toMatchObject({ code: 'ORGANIZATION_NOT_FOUND' });
  expect(query.mock.calls[1][0]).toContain("m.user_id = ? AND m.role = ? AND m.status = 'active'");
  expect(query.mock.calls[1][1]).toEqual([school.id, school.slug, actor.userId, 'owner']);
  expect(query.mock.calls[2][0]).toContain('INSERT INTO teaching_audit_events');
  expect(query.mock.calls[2][1]).toContain('organization.dashboard');
});

it.each(['archived', 'suspended'])('stops before loading private data for an %s school', async status => {
  query.mockResolvedValueOnce([{ ...school, status, role: 'owner' }]);
  await expect(load()).rejects.toMatchObject({ code: 'ORGANIZATION_SUSPENDED' });
  expect(query).toHaveBeenCalledTimes(1);
});

it.each(['finance', 'viewer'])('never queries learner, schedule or training records for %s', async role => {
  const access = { ...school, role };
  query.mockResolvedValueOnce([access]).mockResolvedValueOnce([{
    ...access, local_date: '2026-12-20', member_count: 5, student_count: null, group_count: null,
    session_count: null, completed_count: null, sessions: [], pending_leaves: null,
    pending_reviews: null, draft_reports: null,
  }]);
  await expect(load()).resolves.toMatchObject({
    today: '2026-12-20', memberCount: 5, studentCount: null, groupCount: null,
    sessionCount: null, completedCount: null, sessions: [], pendingLeaves: null, pendingReviews: null, draftReports: null,
  });
  expect(query.mock.calls[1][0]).not.toMatch(/student_profiles|teaching_sessions|teaching_groups|leave_requests|training_assignments|teaching_weekly_reports/);
});

it.each(['owner', 'admin', 'teacher', 'assistant'])('uses separate session and student scopes for %s', async role => {
  const access = { ...school, role };
  query.mockResolvedValueOnce([access]).mockResolvedValueOnce([{ ...access, sessions: [] }]);
  await load();
  const [statement] = query.mock.calls[1];
  const scoped = role === 'teacher' || role === 'assistant';
  expect(statement).not.toMatch(/\b(INSERT|UPDATE|DELETE)\b/i);
  expect(statement.includes('st.teacher_user_id = school.user_id')).toBe(scoped);
  expect(statement.includes('t.student_id IN (SELECT id FROM scoped_student_ids)')).toBe(scoped);
  expect(statement.includes('r.student_id IN (SELECT id FROM scoped_student_ids)')).toBe(scoped);
  expect(statement.includes('COUNT(DISTINCT id)::int FROM scoped_group_ids')).toBe(scoped);
  expect(statement).not.toMatch(/encrypted_details|teacher_summary|internal_notes|credit_ledger/);
});

// Optional isolated PostgreSQL run. No external DB connection or persistent fixture.
const embeddedModule = process.env.TEACHING_TEST_PGLITE_MODULE;
it.skipIf(!embeddedModule)('counts the entire local day and actionable items using the live teaching scopes', async () => {
  const { PGlite } = await import(/* @vite-ignore */ embeddedModule!);
  const db = new PGlite();
  try {
    const migration = await readFile(new URL('../migrations/0427_teaching_campus_scope.sql', import.meta.url), 'utf8');
    const optional = await readFile(new URL('../migrations/0432_teaching_optional_campus.sql', import.meta.url), 'utf8');
    const views = optional.match(/CREATE OR REPLACE VIEW teaching_campus_(?:assignments|session_teachers) AS[^;]+;/g);
    if (views?.length !== 2) throw new Error('Missing teaching campus views');
    const reportScope = migration.match(/CREATE FUNCTION teaching_can_read_report_week\([\s\S]+?\$\$;/)?.[0];
    if (!reportScope) throw new Error('Missing weekly report scope');
    await db.exec(`
      CREATE TABLE organizations (id text, slug text, name text, timezone text, status text, version int);
      CREATE TABLE organization_members (organization_id text, user_id bigint, role text, status text);
      CREATE TABLE teaching_member_campuses (organization_id text, user_id bigint, campus_id text);
      CREATE TABLE student_profiles (organization_id text, id text, status text);
      CREATE TABLE teaching_campuses (organization_id text, id text, status text, name text);
      CREATE TABLE teaching_groups (organization_id text, id text, campus_id text, status text, name text, campus_optional boolean DEFAULT FALSE);
      CREATE TABLE teacher_assignments (organization_id text, teacher_user_id bigint, group_id text, student_id text, effective_from timestamptz, effective_to timestamptz);
      CREATE TABLE student_group_memberships (organization_id text, group_id text, student_id text, effective_from timestamptz, effective_to timestamptz);
      CREATE TABLE teaching_sessions (organization_id text, id text, group_id text DEFAULT 'g1', direct_booking boolean DEFAULT FALSE, title text, starts_at timestamptz,
        ends_at timestamptz DEFAULT now(), timezone text DEFAULT 'UTC', status text, version int DEFAULT 1,
        started_at timestamptz, completed_at timestamptz, cancelled_at timestamptz, created_at timestamptz DEFAULT now(), updated_at timestamptz DEFAULT now());
      CREATE TABLE session_teachers (organization_id text, id text, session_id text, teacher_user_id bigint, teacher_user_id_snapshot bigint, teacher_display_name_snapshot text, role text);
      ${views.join('\n')}
      CREATE TABLE attendance_records (organization_id text, session_id text, student_id text);
      CREATE TABLE leave_requests (organization_id text, id text, session_id text, status text, created_at timestamptz DEFAULT now());
      CREATE TABLE training_assignments (organization_id text,id text,title text,status text,starts_at timestamptz DEFAULT now(),ends_at timestamptz,created_at timestamptz DEFAULT now(),updated_at timestamptz DEFAULT now());
      CREATE TABLE teaching_task_groups (organization_id text,assignment_id text,student_id text,group_id text);
      CREATE TABLE training_assignment_targets (organization_id text,id text,assignment_id text, student_id text, group_id text, source_group_id text, target_kind text, evidence_count int, latest_review_revision int, last_evidence_at timestamptz DEFAULT now());
      CREATE TABLE training_submission_reviews (organization_id text, assignment_id text, student_id text, revision int, created_at timestamptz);
      CREATE TABLE training_evidence_assignments (organization_id text, assignment_id text, student_id text, created_at timestamptz);
      CREATE TABLE teaching_weekly_reports (organization_id text, id text, student_id text, status text, week_start date,
        timezone_snapshot text DEFAULT 'America/New_York');
      ${reportScope.replaceAll('UUID', 'text')}

      INSERT INTO organizations VALUES ('one','demo','Demo','America/New_York','active',1), ('two','other','Other','UTC','active',1);
      INSERT INTO organization_members VALUES ('one',42,'owner','active'),('one',43,'teacher','active'),('two',42,'owner','active');
      INSERT INTO teaching_member_campuses VALUES ('one',42,'c1'),('one',43,'c1');
      INSERT INTO student_profiles VALUES ('one','s1','active'),('one','s2','active'),('one','s3','active'),('two','s4','active');
      ALTER TABLE student_profiles ADD COLUMN display_name text DEFAULT 'Terry',
        ADD COLUMN account_user_id bigint, ADD COLUMN external_ref text, ADD COLUMN created_at timestamptz DEFAULT now(),
        ADD COLUMN updated_at timestamptz DEFAULT now();
      UPDATE student_profiles SET external_ref = 'L-%_7' WHERE id = 's2';
      UPDATE student_profiles SET external_ref = 'Private' WHERE id IN ('s3','s4');
      INSERT INTO teaching_campuses VALUES ('one','c1','active','Main'),('two','c2','active','Other');
      INSERT INTO teaching_groups VALUES ('one','g1','c1','active','A'),('one','g2','c1','active','B'),('two','g3','c2','active','C');
      INSERT INTO teacher_assignments VALUES
        ('one',42,'g1',NULL,now()-interval '1 day',NULL),
        ('one',42,NULL,'s1',now()-interval '1 day',NULL),
        ('one',42,NULL,'s2',now()-interval '1 day',NULL),
        ('one',43,'g2',NULL,now()-interval '1 day',NULL),
        ('one',42,'g2',NULL,now()+interval '1 day',NULL),
        ('one',42,NULL,'s3',now()-interval '1 day',now()-interval '1 hour');
      INSERT INTO student_group_memberships VALUES
        ('one','g1','s1',now()-interval '1 day',NULL),
        ('one','g1','s2',now()-interval '1 day',NULL),
        ('one','g2','s2',now()-interval '1 day',NULL),
        ('one','g1','s3',now()-interval '1 day',now()-interval '1 hour'),
        ('one','g2','s3',now()-interval '1 day',NULL);
      INSERT INTO teaching_sessions(organization_id,id,title,starts_at,status) VALUES
        ('one','start','Start','2026-03-08 05:00+00','scheduled'),
        ('one','running','Live','2026-03-09 03:30+00','in_progress'),
        ('one','end','Next day','2026-03-09 04:00+00','scheduled'),
        ('one','past','Yesterday','2026-03-08 04:59+00','scheduled'),
        ('one','done','Done','2026-03-08 10:00+00','completed'),
        ('one','cancelled','Cancelled','2026-03-08 12:00+00','cancelled'),
        ('two','other','Other','2026-03-08 12:00+00','scheduled');
      INSERT INTO teaching_sessions(organization_id,id,title,starts_at,status)
        SELECT 'one','extra'||i,'More',timestamptz '2026-03-08 11:00+00'+interval '1 min'*i,'scheduled' FROM generate_series(1,7) i;
      INSERT INTO session_teachers VALUES
        ('one','t1','running',42,42,'Teacher','lead'), ('one','t2','done',42,42,'Teacher','lead'),
        ('one','t3','start',43,43,'Other','lead'), ('two','t4','other',42,42,'Teacher','lead');
      INSERT INTO attendance_records VALUES ('one','running','s1'),('one','running','s2'),('two','other','s4');
      INSERT INTO leave_requests(organization_id,id,session_id,status) VALUES
        ('one','l1','running','pending'),('one','l2','start','pending'),('one','l3','done','pending'),('two','l4','other','pending');
      INSERT INTO training_assignments(organization_id,id,title,status) VALUES
        ('one','a1','Practice','published'),('one','a2','Group','closed'),('one','a3','Other','published'),('two','a4','Other school','published');
      INSERT INTO training_assignment_targets(organization_id,id,assignment_id,student_id,target_kind,evidence_count,latest_review_revision) VALUES
        ('one','t1','a1','s1','student',2,1),('one','t2','a2','s2','student',5,0),
        ('one','t3','a3','s3','student',1,0),('two','t4','a4','s4','student',1,0);
      UPDATE training_assignment_targets SET source_group_id='g1' WHERE id='t2';
      INSERT INTO training_assignment_targets (organization_id,id,assignment_id,group_id,target_kind)
        VALUES ('one','g-target-1','a2','g1','group'),('one','g-target-2','a3','g2','group');
      INSERT INTO training_assignment_targets (organization_id,id,assignment_id,student_id,source_group_id,target_kind,evidence_count,latest_review_revision)
        VALUES ('one','t5','a3','s2','g2','student',1,0);
      INSERT INTO training_submission_reviews VALUES ('one','a1','s1',1,now()-interval '1 hour');
      INSERT INTO teaching_weekly_reports (organization_id,id,student_id,status,week_start) VALUES
        ('one','r1','s1','draft','2026-03-02'),('one','r2','s2','published','2026-03-02'),
        ('one','r3','s3','draft','2026-03-02'),('two','r4','s4','draft','2026-03-02');
    `);
    query.mockImplementation(async (sql: string, params: unknown[]) => {
      let i = 0;
      // A 23-hour spring-forward day in New York, already tomorrow in UTC.
      const prepared = sql.replace(/\bCURRENT_TIMESTAMP\b/g, "TIMESTAMPTZ '2026-03-09 02:00+00'")
        .replace(/\?/g, () => '$' + ++i);
      return (await db.query(prepared, params)).rows;
    });
    const owner = await load();
    expect(owner).toMatchObject({
      today: '2026-03-08', groupCount: 2, studentCount: 3, memberCount: 2, sessionCount: 10,
      completedCount: 1, pendingLeaves: { count: 2 }, pendingReviews: { count: 3 }, draftReports: { count: 2 },
    });
    expect(owner.sessions).toHaveLength(5);
    expect(owner.sessions).toMatchObject([
      { id: 'running', attendanceCount: 2, attendeeNames: ['Terry', 'Terry'], teachers: [{ displayName: 'Teacher' }] },
      { id: 'start', attendeeNames: [] }, { id: 'extra1' }, { id: 'extra2' }, { id: 'extra3' },
    ]);
    const search = (q: string, page = 1) => organizationsRepository.listStudents(
      actor, 'demo', { q, page, pageSize: 1, offset: page - 1 }, 'search',
    );
    await expect(search('terr', 2)).resolves.toMatchObject({ total: 3, items: [{ id: 's2' }] });
    await expect(search('PRIVATE')).resolves.toMatchObject({ total: 1, items: [{ id: 's3' }] });
    await db.exec("UPDATE organization_members SET role='assistant' WHERE organization_id='one' AND user_id=42");
    await expect(search('private')).resolves.toMatchObject({ total: 0, items: [] });
    await expect(search('terr', 2)).resolves.toMatchObject({ total: 2, items: [{ id: 's2' }] });
    await expect(search('terr', 3)).resolves.toMatchObject({ total: 2, items: [] });
    await expect(search('%_')).resolves.toMatchObject({ total: 1, items: [{ id: 's2' }] });
    await expect(load()).resolves.toMatchObject({
      studentCount: 2, groupCount: 1, sessionCount: 2, completedCount: 1,
      sessions: [{ id: 'running', attendeeNames: ['Terry', 'Terry'] }], pendingLeaves: { count: 1, sessionId: 'running' },
      pendingReviews: { count: 1, studentId: 's2', assignmentId: 'a2' }, draftReports: { count: 1, reportId: 'r1' },
    });
    await expect(trainingAssignmentsRepository.listTrainingAssignments(
      actor, 'demo', { status: null }, { page: 1, pageSize: 1, offset: 0 }, 'list',
    )).resolves.toMatchObject({ total: 2 });
    await db.exec("INSERT INTO training_evidence_assignments VALUES ('one','a1','s1',now())");
    await expect(load()).resolves.toMatchObject({ pendingReviews: { count: 2 } });
    // Legacy personal assignments cannot keep students visible after leaving class.
    await db.exec("UPDATE student_group_memberships SET effective_to=now() WHERE organization_id='one' AND student_id='s2' AND group_id='g1'");
    await expect(load()).resolves.toMatchObject({
      studentCount: 1, groupCount: 1, pendingReviews: { count: 1, studentId: 's1' },
    });
    await db.exec("UPDATE teaching_groups SET status='archived' WHERE organization_id='one' AND id='g1'");
    await expect(load()).resolves.toMatchObject({
      studentCount: 0, groupCount: 0, pendingReviews: null, draftReports: null,
      sessionCount: 2, pendingLeaves: { count: 1, sessionId: 'running' },
    });
    await db.exec("DELETE FROM teaching_member_campuses WHERE organization_id='one' AND user_id=42");
    await expect(load()).resolves.toMatchObject({ sessionCount: 0, sessions: [], pendingLeaves: null });
    await db.exec("UPDATE organization_members SET role='finance' WHERE organization_id='one' AND user_id=42");
    await expect(load()).resolves.toMatchObject({
      memberCount: 2, studentCount: null, groupCount: null, sessions: [], pendingReviews: null, draftReports: null,
    });
  } finally {
    await db.close();
  }
}, 30_000);
