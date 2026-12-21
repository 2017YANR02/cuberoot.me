import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { app, sql, socket, migration, initializeTeachingDatabase, closeTeachingDatabase } from './fixtures/teaching_pg';

import { notificationRoutes } from '../src/routes/notifications';
vi.mock('../src/utils/recon_helpers.js', () => ({
  requireAuth: async (c: { req: { header: (key: string) => string } }) => ({ wcaId: c.req.header('X-Owner') }),
}));
vi.mock('../src/utils/account.js', async original => ({
  ...await original<typeof import('../src/utils/account.js')>(), publicUserIdsForOwnerKeys: async () => new Map(),
}));

const org = randomUUID();
const root = '/organizations/school';
const assignments = root + '/training/assignments';
const consume = '/me/student-account-binding/consume';

async function post(path: string, actor: number, status: number, body: object, key = randomUUID()) {
  const response = await app.request('/teaching' + path, {
    method: 'POST', body: JSON.stringify(body),
    headers: { 'Content-Type': 'application/json', 'X-Actor': String(actor), 'Idempotency-Key': key },
  });
  const result = await response.json();
  expect(response.status, path + ' ' + JSON.stringify(result.error)).toBe(status);
  return result;
}

const draft = {
  presetSource: 'timer', smartCubeTask: { eventId: '333', targetCount: 2, maxMs: 20000 }, expectedCount: 2,
  title: 'Two solves', instructions: 'Private coaching notes', scheduleKind: 'daily',
  startsAt: '2099-01-01T00:00:00Z', endsAt: null, goals: [],
};

describe.skipIf(!socket)('homework notifications on isolated PostgreSQL', () => {
  afterAll(closeTeachingDatabase);
  beforeAll(async () => {
    await initializeTeachingDatabase();
    for (const name of ['0426_teaching_session_groups', '0427_teaching_campus_scope', '0428_teaching_group_invites',
      '0429_teaching_direct_booking', '0430_student_binding_recipients', '0432_teaching_optional_campus']) await migration(name);
    await sql.begin(async tx => {
      await tx`INSERT INTO organizations (id, slug, name) VALUES (${org}, 'school', 'School')`;
      await tx`INSERT INTO organization_members (organization_id, user_id, role, joined_at)
        VALUES (${org}, 1, 'owner', NOW()), (${org}, 2, 'teacher', NOW())`;
      await tx`UPDATE app_users SET wca_id='2026DEMO01' WHERE id=6`;
    });
  });

  it('publishes to the frozen roster once, including late account bindings but excluding closed assignments', async () => {
    const { group } = await post(root + '/groups', 1, 201, { name: 'Class', teacherUserId: 2 });
    const add = async (displayName: string) => {
      const { student } = await post(root + '/students', 1, 201, { displayName, groupId: group.id });
      const { token } = await post(root + '/students/' + student.id + '/account-binding-invites', 1, 201, {});
      return { student, token };
    };
    const first = await add('One');
    const second = await add('Two');
    const late = await add('Three');
    await post(consume, 6, 200, { token: first.token });
    await post(consume, 7, 200, { token: second.token });
    const input = { ...draft, studentIds: [first.student.id], groupIds: [group.id] };
    const { assignment, draftRevision } = await post(assignments, 2, 201, input);
    const path = assignments + '/' + assignment.id + '/publish';
    const key = randomUUID();
    expect(await sql`SELECT * FROM notifications WHERE user_key IN ('u7','2026DEMO01')`).toHaveLength(0);
    await post(path, 2, 200, { expectedRevision: draftRevision }, key);
    await post(path, 2, 200, { expectedRevision: draftRevision }, key);
    const message = { kind: 'teaching_message', actor_key: 'u2', actor_name: 'Teacher',
      title: draft.title, excerpt: 'School', link: '/training/school?start=' + assignment.id };
    expect(await sql`SELECT * FROM notifications WHERE link = ${message.link} ORDER BY user_key`).toMatchObject([
      { ...message, user_key: '2026DEMO01' }, { ...message, user_key: 'u7' },
    ]);
    const other = await post(assignments, 2, 201, { ...input, studentIds: [late.student.id], groupIds: [] });
    await post(assignments + '/' + other.assignment.id + '/publish', 2, 200, { expectedRevision: other.draftRevision });
    await post(assignments + '/' + other.assignment.id + '/close', 2, 200, {});
    await post(consume, 8, 200, { token: late.token });
    await post(consume, 8, 200, { token: late.token });
    const newcomer = await add('Four');
    await post(consume, 9, 200, { token: newcomer.token });
    expect(await sql`SELECT * FROM notifications WHERE user_key IN ('u8','u9')`).toMatchObject([{ ...message, user_key: 'u8' }]);
  });

  it('delivers exactly once when the learner confirms while publication is in flight', async () => {
    const { student } = await post(root + '/students', 1, 201, { displayName: 'Individual' });
    const { token } = await post(root + '/students/' + student.id + '/account-binding-invites', 1, 201, {});
    const { assignment, draftRevision } = await post(assignments, 1, 201, {
      ...draft, groupIds: [], studentIds: [student.id], startsAt: new Date().toISOString(),
    });
    await Promise.all([
      post(assignments + '/' + assignment.id + '/publish', 1, 200, { expectedRevision: draftRevision }),
      post(consume, 5, 200, { token }),
    ]);
    const link = '/training/school?start=' + assignment.id;
    expect(await sql`SELECT user_key FROM notifications WHERE link = ${link}`).toEqual([{ user_key: 'u5' }]);
    const inbox = async (owner: string) => {
      const response = await notificationRoutes.request('/notifications?unread=1&homework=1&limit=1', { headers: { 'X-Owner': owner } });
      expect(response.status).toBe(200);
      return response.json();
    };
    const notices = await inbox('u5');
    expect(notices).toMatchObject([{ link, read: false }]);
    expect(await inbox('u7')).toEqual([]);
    const destination = async (owner: string) => (await notificationRoutes.request(
      '/notifications/' + notices[0].id + '/homework', { headers: { 'X-Owner': owner } })).json();
    expect(await destination('u5')).toEqual({ link });
    expect(await destination('u7')).toEqual({ link: null });
    await post(assignments + '/' + assignment.id + '/close', 1, 200, {});
    expect(await inbox('u5')).toEqual([]);
  });
});
