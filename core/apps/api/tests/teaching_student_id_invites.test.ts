import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { app, sql, socket, migration, initializeTeachingDatabase, closeTeachingDatabase } from './fixtures/teaching_pg';

const orgId = randomUUID();
const studentId = randomUUID();
const base = '/organizations/demo/students/' + studentId + '/account-binding-invite';
const preview = '/me/student-account-binding/preview';
const consume = '/me/student-account-binding/consume';

async function api(path: string, userId: number, status: number, body?: object) {
  const response = await app.request('/teaching' + path, {
    method: body ? 'POST' : 'GET', body: JSON.stringify(body),
    headers: { 'Content-Type': 'application/json', 'X-Actor': String(userId), 'Idempotency-Key': randomUUID() },
  });
  const result = await response.json();
  expect(response.status, path + ' ' + JSON.stringify(result.error)).toBe(status);
  return result;
}

describe.skipIf(!socket)('addressed student invitations on isolated PostgreSQL', () => {
  afterAll(closeTeachingDatabase);
  beforeAll(async () => {
    await initializeTeachingDatabase();
    await migration('0430_student_binding_recipients');
    await sql`UPDATE app_users SET merged_into_user_id = 6 WHERE id = 8`;
    await sql`UPDATE app_users SET wca_id = '2026DEMO01' WHERE id = 6`;
    await sql.begin(async tx => {
      await tx`INSERT INTO organizations (id, slug, name) VALUES (${orgId}, 'demo', 'Demo')`;
      await tx`INSERT INTO organization_members (organization_id, user_id, role, joined_at)
        VALUES (${orgId}, 1, 'owner', NOW()), (${orgId}, 2, 'teacher', NOW())`;
      await tx`INSERT INTO student_profiles (organization_id, id, display_name)
        VALUES (${orgId}, ${studentId}, 'Private name')`;
    });
  });

  it('protects existing links against unauthorized or unavailable recipients', async () => {
    const { token, invite } = await api(base + 's', 1, 201, {});
    await api(preview, 6, 404, { inviteId: invite.id });
    await api(preview, 6, 400, { inviteId: invite.id, token });
    await api('/group-invites/preview', 6, 400, { inviteId: invite.id });
    await api('/group-invites/join', 6, 400, { inviteId: invite.id });
    await api(base + 's', 2, 403, { targetUserId: 6 });
    await sql`INSERT INTO user_blocks VALUES (1, 4), (5, 1)`;
    for (const targetUserId of [0, -1, '6', null, 1.2]) await api(base + 's', 1, 400, { targetUserId });
    for (const targetUserId of [1, 4, 5, 8, 400]) await api(base + 's', 1, 404, { targetUserId });
    expect(await sql`SELECT * FROM notifications`).toHaveLength(0);
    await api(preview, 6, 200, { token });
    const replacement = await api(base + 's', 1, 201, { targetUserId: 7 });
    await api(preview, 6, 404, { token });
    await api(base + 's/' + replacement.invite.id + '/revoke', 1, 200, {});
    await api(consume, 7, 404, { inviteId: replacement.invite.id });
  });

  it('keeps the previous invitation if delivery fails and invalidates it on replacement', async () => {
    const original = await api(base + 's', 1, 201, { targetUserId: 7 });
    const ref = { inviteId: original.invite.id };
    await sql`ALTER TABLE notifications ADD CONSTRAINT test_delivery_failure CHECK (user_key <> 'u9')`;
    try {
      await api(base + 's', 1, 500, { targetUserId: 9 });
      await api(preview, 7, 200, ref);
    } finally {
      await sql`ALTER TABLE notifications DROP CONSTRAINT test_delivery_failure`;
    }
    const replaced = await api(base + 's', 1, 201, {});
    await api(consume, 7, 404, ref);
    await api(preview, 7, 200, { token: replaced.token });
  });

  it('notifies only the recipient and requires that same account to confirm', async () => {
    const sent = await api(base + 's', 1, 201, { targetUserId: 6, expiresInMinutes: 1440 });
    const ref = { inviteId: sent.invite.id };
    expect(sent).not.toHaveProperty('token');
    expect(sent.invite).toMatchObject({ targetUserId: 6, status: 'pending' });
    expect((await api(base, 1, 200)).invite).toEqual(sent.invite);
    const messages = await sql`SELECT * FROM notifications WHERE user_key = '2026DEMO01'`;
    expect(messages).toMatchObject([{ kind: 'teaching_message', title: 'Demo', link: '/account/student-binding#invite=' + ref.inviteId }]);
    expect(JSON.stringify(messages)).not.toContain('Private name');
    for (const userId of [1, 7]) {
      await api(preview, userId, 404, ref);
      await api(consume, userId, 404, ref);
    }
    expect(await api(preview, 6, 200, ref)).toMatchObject({ studentDisplayName: 'Private name' });
    expect((await sql`SELECT account_user_id FROM student_profiles WHERE id = ${studentId}`)[0].account_user_id).toBeNull();
    const bound = await api(consume, 6, 200, ref);
    expect(bound.student.id).toBe(studentId);
    expect(await api(consume, 6, 200, ref)).toEqual(bound);
    expect(Number((await sql`SELECT account_user_id FROM student_profiles WHERE id = ${studentId}`)[0].account_user_id)).toBe(6);
    await api(preview, 6, 404, ref);
    await api(consume, 7, 404, ref);
  });
});
