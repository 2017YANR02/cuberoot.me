import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { app, sql, socket, migration, initializeTeachingDatabase, closeTeachingDatabase } from './fixtures/teaching_pg';

const org = randomUUID();
const other = randomUUID();
const north = randomUUID();
const south = randomUUID();
const outside = randomUUID();
const legacy = randomUUID();
const base = '/teaching/organizations/demo';
const students = (id: string) => base + '/groups/' + id + '/students';
const invite = (id: string) => base + '/groups/' + id + '/invite';
const preview = '/teaching/group-invites/preview';
const join = '/teaching/group-invites/join';
const first = { expectedInviteId: null };
const start = '2099-01-01T01:00:00.000Z';
const end = '2099-01-01T02:00:00.000Z';

async function api(path: string, status: number, actor: number, body?: object, key: string | null = randomUUID()) {
  const response = await app.request(path, {
    method: body ? 'POST' : 'GET', body: JSON.stringify(body),
    headers: { 'Content-Type': 'application/json', 'X-Actor': String(actor), ...(key && { 'Idempotency-Key': key }) },
  });
  const result = await response.json();
  expect(response.status, path + ' ' + JSON.stringify(result.error)).toBe(status);
  expect(response.headers.get('Cache-Control')).toBe('no-store');
  return result;
}

async function group(name: string, teacherUserId: number, campus = north) {
  const { group } = await api(base + '/groups', 201, 1, { name, campusId: campus, teacherUserId });
  return group.id as string;
}

it('rejects missing concurrency checks, malformed tokens and user-controlled identity', async () => {
  await api(invite(legacy), 400, 1, {});
  await api(join, 400, 6, { token: 'bad' });
  await api(preview, 400, 6, { token: 'a'.repeat(43), studentId: legacy });
  await api(join, 400, 6, { token: 'a'.repeat(43), accountUserId: 7 });
  await api(join, 400, 6, { token: 'a'.repeat(43) }, null);
});

describe.skipIf(!socket)('shared class invites on isolated PostgreSQL', () => {
  afterAll(closeTeachingDatabase);
  beforeAll(async () => {
    await initializeTeachingDatabase();
    await migration('0426_teaching_session_groups');
    await migration('0427_teaching_campus_scope');
    await sql.begin(async tx => {
      await tx`INSERT INTO organizations (id, slug, name) VALUES (${org}, 'demo', 'School'), (${other}, 'other', 'Other')`;
      await tx`INSERT INTO organization_members (organization_id, user_id, role, joined_at) VALUES
        (${org}, 1, 'owner', NOW()), (${org}, 2, 'teacher', NOW()), (${org}, 3, 'assistant', NOW()),
        (${org}, 4, 'admin', NOW()), (${org}, 5, 'teacher', NOW()), (${other}, 1, 'owner', NOW())`;
    });
    await sql`INSERT INTO teaching_campuses (organization_id, id, name) VALUES
      (${org}, ${north}, 'North'), (${org}, ${south}, 'South'), (${other}, ${outside}, 'Outside')`;
    await sql`INSERT INTO teaching_member_campuses (organization_id, user_id, campus_id)
      VALUES (${org}, 2, ${north}), (${org}, 3, ${north}), (${org}, 5, ${south})`;
    await sql`INSERT INTO student_profiles (id, organization_id, display_name, account_user_id, external_ref, account_linked_at) VALUES
      (${legacy}, ${org}, 'Original', 6, 'old-student', NOW()),
      (gen_random_uuid(), ${org}, 'Source only', NULL, 'unbound', NULL),
      (gen_random_uuid(), ${other}, 'Other account', 7, 'other-account', NOW())`;
    await migration('0428_teaching_group_invites');
    await migration('0429_teaching_direct_booking');
    await migration('0432_teaching_optional_campus');
  });

  it('creates the lead with the class atomically, enforces campus permissions, and replays safely', async () => {
    const path = base + '/groups';
    const key = randomUUID();
    const body = { name: 'First lead', campusId: north, teacherUserId: 2 };
    await api(path, 403, 2, body);
    await api(path, 409, 4, { ...body, teacherUserId: 5 }, key);
    await api(path, 409, 4, { ...body, teacherUserId: 8 });
    expect(await sql`SELECT id FROM teaching_groups WHERE name = ${body.name}`).toHaveLength(0);
    const created = await api(path, 201, 4, body, key);
    expect(await api(path, 201, 4, body, key)).toEqual(created);
    const { id, leads } = created.group;
    expect(leads).toMatchObject([{ assignmentId: expect.any(String), userId: 2, displayName: 'Teacher',
      startsAt: expect.any(String), endsAt: null, current: true }]);
    const detail = path + '/' + id;
    expect((await api(detail, 200, 2)).group.leads).toEqual(leads);
    expect((await api(path, 200, 1)).groups).toContainEqual(expect.objectContaining({ id, leads }));
    await api(students(id), 201, 1, { studentId: legacy, effectiveFrom: '2026-01-01T00:00:00Z' });
    const { session } = await api(base + '/sessions', 201, 1, {
      groupId: id, title: 'Before handover', startsAt: start, endsAt: end, expectedGroupStudentIds: [legacy],
      attendees: [{ studentId: legacy, studentPackageId: null, creditCost: 0 }], teacherUserIds: [2],
    });
    await api(detail + '/archive', 409, 1, {});
    const change = detail + '/lead';
    const expectedAssignmentIds = [leads[0].assignmentId];
    await api(change, 403, 2, { teacherUserId: 3, expectedAssignmentIds });
    await api(change.replace('/demo/', '/other/'), 404, 1, { teacherUserId: 1, expectedAssignmentIds });
    await api(change, 409, 1, { teacherUserId: 2, expectedAssignmentIds });
    await api(change, 409, 1, { teacherUserId: 5, expectedAssignmentIds });
    await sql`UPDATE organization_members SET status = 'suspended' WHERE organization_id = ${org} AND user_id = 3`;
    try {
      await api(change, 409, 1, { teacherUserId: 3, expectedAssignmentIds });
    } finally {
      await sql`UPDATE organization_members SET status = 'active' WHERE organization_id = ${org} AND user_id = 3`;
    }
    expect((await api(detail, 200, 1)).group.leads).toEqual(leads);
    const replace = { teacherUserId: 3, expectedAssignmentIds };
    const changeKey = randomUUID();
    const replaced = await api(change, 200, 4, replace, changeKey);
    expect(replaced.group.leads).toMatchObject([{ userId: 3, endsAt: null }]);
    expect(await api(change, 200, 4, replace, changeKey)).toEqual(replaced);
    await api(change, 409, 4, { ...replace, teacherUserId: 1 }, changeKey);
    await api(detail, 404, 2);
    await api(detail, 200, 3);
    expect((await api(base + '/sessions/' + session.id, 200, 2)).session.teachers).toMatchObject([{ userId: 2 }]);
    await api(base + '/sessions/' + session.id, 404, 3);
    expect((await api(students(id), 200, 3)).memberships).toMatchObject([{ student: { id: legacy } }]);
    await api(students(id), 404, 2);
    const history = await api(base + '/teacher-assignments?groupId=' + id, 200, 1);
    expect(history).toMatchObject({ total: 2, assignments: [
      { teacherUserId: 3, effectiveTo: null },
      { teacherUserId: 2, effectiveTo: replaced.group.leads[0].startsAt },
    ] });
    expect(await sql`SELECT a.effective_to = b.effective_from AS continuous FROM teacher_assignments a
      JOIN teacher_assignments b USING (organization_id, group_id)
      WHERE a.id = ${leads[0].assignmentId} AND b.id = ${replaced.group.leads[0].assignmentId}`)
      .toMatchObject([{ continuous: true }]);
  });

  it('serializes two manager replacements against one lead snapshot', async () => {
    const id = await group('Concurrent lead', 2);
    const path = base + '/groups/' + id;
    const [current] = (await api(path, 200, 1)).group.leads;
    const results = await Promise.all([1, 4].map(actor => app.request(path + '/lead', {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Actor': String(actor), 'Idempotency-Key': randomUUID() },
      body: JSON.stringify({ teacherUserId: actor, expectedAssignmentIds: [current.assignmentId] }),
    })));
    expect(results.map(r => r.status).sort()).toEqual([200, 409]);
    const winner = await results.find(r => r.status === 200)!.json();
    expect((await api(path, 200, 1)).group.leads).toEqual(winner.group.leads);
    const [history] = await sql`SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE effective_to IS NULL)::int AS active
      FROM teacher_assignments WHERE group_id = ${id}`;
    expect(history).toEqual({ total: 2, active: 1 });
  });

  it('requires the entire legacy set, closes future assignments and allows archiving an empty class', async () => {
    const id = await group('Historical leads', 2);
    const path = base + '/groups/' + id;
    const [active] = (await api(path, 200, 1)).group.leads;
    const [future] = await sql`INSERT INTO teacher_assignments (organization_id, group_id, teacher_user_id,
      teacher_user_id_snapshot, teacher_display_name_snapshot, teacher_role_snapshot, effective_from)
      VALUES (${org}, ${id}, 3, 3, 'Assistant', 'assistant', NOW() + INTERVAL '7 days') RETURNING id`;
    expect((await api(path, 200, 1)).group.leads).toMatchObject([
      { userId: 2, current: true }, { userId: 3, current: false, assignmentId: future.id },
    ]);
    expect((await api(path, 200, 2)).group.leads).toEqual([active]);
    await api(path, 404, 3);
    await api(path + '/lead', 409, 1, { teacherUserId: 1, expectedAssignmentIds: [active.assignmentId] });
    const change = { teacherUserId: 1, expectedAssignmentIds: [future.id, active.assignmentId] };
    expect((await api(path + '/lead', 200, 1, change)).group.leads).toMatchObject([{ userId: 1, endsAt: null }]);
    expect(await sql`SELECT effective_to = effective_from AS cancelled FROM teacher_assignments WHERE id = ${future.id}`)
      .toMatchObject([{ cancelled: true }]);
    expect((await api(path + '/archive', 200, 1, {})).group).toMatchObject({ status: 'archived' });
    expect(await sql`SELECT id FROM teacher_assignments WHERE group_id = ${id} AND effective_to IS NULL`).toHaveLength(0);
    await api(path + '/lead', 409, 1, { teacherUserId: 2, expectedAssignmentIds: [] });
  });

  it('limits issuing and managing links to the assigned teacher or management, and rotates them atomically', async () => {
    const home = await group('Home', 2);
    const path = invite(home);
    const away = await group('Away', 5, south);
    const unassigned = await group('Assistant class', 3);
    await api(invite(unassigned), 403, 3, first);
    await api(invite(away), 404, 2, first);
    await api(invite(unassigned), 404, 2, first);
    await api(path.replace('/demo/', '/other/'), 404, 2, first);
    const key = randomUUID();
    const issued = await api(path, 201, 2, first, key);
    expect(typeof issued.token).toBe('string');
    expect(await api(path, 201, 2, first, key)).toEqual({ invite: issued.invite });
    expect(await api(path, 200, 4)).toEqual({ invite: issued.invite });
    await api(path, 409, 1, first);
    await api(path, 404, 5);
    const record = await sql`SELECT to_jsonb(i) AS row FROM teaching_group_invites i WHERE id = ${issued.invite.id}`;
    expect(JSON.stringify(record)).not.toContain(issued.token);
    const logs = await sql`SELECT metadata AS data FROM teaching_audit_events UNION ALL SELECT response_body FROM teaching_idempotency_requests`;
    expect(JSON.stringify(logs)).not.toContain(issued.token);
    const replacements = await Promise.all([4, 2].map(actor => app.request(path, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Actor': String(actor), 'Idempotency-Key': randomUUID() },
      body: JSON.stringify({ expectedInviteId: issued.invite.id }),
    })));
    expect(replacements.map(r => r.status).sort()).toEqual([201, 409]);
    const rotated = await replacements.find(r => r.status === 201)!.json();
    await api(preview, 404, 6, { token: issued.token });
    await api(join, 404, 6, { token: issued.token });
    const revoke = path + '/' + rotated.invite.id + '/revoke';
    await api(revoke, 404, 5, {});
    await api(revoke, 200, 2, {});
    expect(await api(path, 200, 2)).toEqual({ invite: null });
    await api(join, 404, 6, { token: rotated.token });
  });

  it('rechecks expiry, active organization, class and issuer at redemption', async () => {
    const id = await group('Temporary', 2);
    const path = invite(id);
    const expired = await api(path, 201, 2, first);
    await sql`UPDATE teaching_group_invites SET created_at = NOW() - INTERVAL '8 days',
      expires_at = NOW() - INTERVAL '1 day' WHERE id = ${expired.invite.id}`;
    await api(join, 404, 7, { token: expired.token });
    const { token } = await api(path, 201, 2, first);
    await sql`UPDATE organizations SET status = 'suspended' WHERE id = ${org}`;
    try { await api(join, 404, 7, { token }); }
    finally { await sql`UPDATE organizations SET status = 'active' WHERE id = ${org}`; }
    await sql`UPDATE organization_members SET status = 'suspended' WHERE organization_id = ${org} AND user_id = 2`;
    try {
      await api(preview, 404, 7, { token });
      await api(join, 404, 7, { token });
      expect(await api(path, 200, 1)).toEqual({ invite: null });
    } finally {
      await sql`UPDATE organization_members SET status = 'active' WHERE organization_id = ${org} AND user_id = 2`;
    }
    const current = await api(path, 201, 1, { expectedInviteId: (await api(path, 200, 1)).invite?.id ?? null });
    await api(base + '/groups/' + id + '/archive', 200, 1, {});
    await api(join, 404, 7, { token: current.token });
  });

  it('previews without writes, joins concurrently once per account, and preserves profiles and existing attendance', async () => {
    const home = await group('Shared', 2);
    const second = await group('Second', 5, south);
    const { token } = await api(invite(home), 201, 2, first);
    const next = await api(invite(second), 201, 5, first);
    const info = await api(preview, 200, 6, { token }, null);
    expect(info).toMatchObject({ organizationName: 'School', orgSlug: 'demo', campusName: 'North',
      groupName: 'Shared', studentDisplayName: 'Original', newProfile: false, alreadyJoined: false });
    expect(await api(preview, 200, 7, { token }, null)).toMatchObject({
      studentDisplayName: 'Source only', newProfile: true, alreadyJoined: false,
    });
    expect(await sql`SELECT id FROM student_profiles WHERE organization_id = ${org} AND account_user_id = 7`).toHaveLength(0);
    expect(await sql`SELECT 1 FROM student_group_memberships WHERE group_id = ${home}`).toHaveLength(0);
    const key = randomUUID();
    const joined = await api(join, 200, 6, { token }, key);
    expect(await api(join, 200, 6, { token }, key)).toEqual(joined);
    expect(await api(join, 200, 6, { token })).toMatchObject({ alreadyJoined: true });
    const { session } = await api(base + '/sessions', 201, 1, {
      groupId: home, title: 'Saved', startsAt: start, endsAt: end, expectedGroupStudentIds: [legacy],
      attendees: [{ studentId: legacy, studentPackageId: null, creditCost: 0 }],
    });
    const parallel = await Promise.all([
      api(join, 200, 7, { token }), api(join, 200, 7, { token }), api(join, 200, 8, { token }),
      api(join, 200, 7, { token: next.token }), api(join, 200, 6, { token: next.token }),
    ]);
    expect(parallel.filter(result => result.newProfile)).toHaveLength(2);
    const rows = await sql`SELECT s.account_user_id::int AS account, s.id, count(*)::int AS classes
      FROM student_profiles s JOIN student_group_memberships m ON m.organization_id = s.organization_id AND m.student_id = s.id
      WHERE s.organization_id = ${org} AND m.group_id IN (${home}, ${second}) GROUP BY s.id ORDER BY s.account_user_id`;
    expect(rows).toMatchObject([{ account: 6, id: legacy, classes: 2 }, { account: 7, classes: 2 }, { account: 8, classes: 1 }]);
    expect((await api(base + '/sessions/' + session.id, 200, 1)).session.attendance).toMatchObject([{ studentId: legacy }]);
    expect((await api(base + '/students/' + legacy, 200, 1)).student).toMatchObject({ displayName: 'Original', externalRef: 'old-student' });
    expect(await sql`SELECT 1 FROM student_profiles WHERE external_ref = 'unbound' AND account_user_id IS NULL`).toHaveLength(1);
    const [joinedRow] = await sql`SELECT id FROM student_group_memberships WHERE group_id = ${home} AND student_id = ${legacy}`;
    await api(base + '/student-group-memberships/' + joinedRow.id + '/revoke', 200, 1, {});
    await api(join, 409, 6, { token });
  });

  it('does not revive an old link after the same teacher is reassigned to the same class', async () => {
    const groupId = await group('Reassignment', 2);
    const { token } = await api(invite(groupId), 201, 2, first);
    const path = base + '/groups/' + groupId;
    const [assignment] = (await api(path, 200, 1)).group.leads;
    await api(base + '/teacher-assignments/' + assignment.assignmentId + '/revoke', 409, 1, {});
    const change = await api(path + '/lead', 200, 1, { teacherUserId: 4, expectedAssignmentIds: [assignment.assignmentId] });
    await api(preview, 404, 6, { token });
    await api(path + '/lead', 200, 1, {
      teacherUserId: 2, expectedAssignmentIds: [change.group.leads[0].assignmentId],
    });
    expect(await api(invite(groupId), 200, 2)).toEqual({ invite: null });
    await api(join, 404, 6, { token });
    const fresh = await api(invite(groupId), 201, 2, first);
    await api(preview, 200, 6, { token: fresh.token });
  });

  it('requires a new invitation after a future placement is manually withdrawn', async () => {
    const id = await group('Withdrawn', 2);
    const issued = await api(invite(id), 201, 2, first);
    const { membership } = await api(students(id), 201, 1, { studentId: legacy, effectiveFrom: start });
    await api(base + '/student-group-memberships/' + membership.id + '/revoke', 200, 1, {});
    await api(join, 409, 6, { token: issued.token });
    const fresh = await api(invite(id), 201, 2, { expectedInviteId: issued.invite.id });
    await api(join, 200, 6, { token: fresh.token });
    expect(await api(students(id) + '?current=1', 200, 2)).toMatchObject({ total: 1, memberships: [{ student: { id: legacy } }] });
  });

  it('keeps inactive profiles and future memberships out of a current class', async () => {
    const id = await group('Later', 2);
    const { token } = await api(invite(id), 201, 2, first);
    const [profile] = await sql`INSERT INTO student_profiles (organization_id, display_name, account_user_id, status, account_linked_at)
      VALUES (${org}, 'Waiting', 9, 'inactive', NOW()) RETURNING id`;
    await api(join, 409, 9, { token });
    await sql`UPDATE student_profiles SET status = 'active' WHERE id = ${profile.id}`;
    await api(students(id), 201, 1, { studentId: profile.id, effectiveFrom: start });
    await api(join, 409, 9, { token });
    expect((await api(students(id) + '?current=1', 200, 1)).total).toBe(0);
    expect((await api(students(id) + '?at=' + start, 200, 1)).total).toBe(1);
    await api(students(id) + '?at=' + start, 403, 2);
    await api(students(id) + '?at=' + start + '&current=1', 400, 1);
  });

  it('prevents a link issued while removal was waiting from immediately undoing the removal', async () => {
    const id = await group('Concurrent removal', 2);
    const issued = await api(invite(id), 201, 2, first);
    const { membership } = await api(students(id), 201, 1, { studentId: legacy, effectiveFrom: '2026-01-01T00:00:00Z' });
    const waiter = (pid: number) => vi.waitFor(async () => {
      const [row] = await sql`SELECT pid FROM pg_stat_activity WHERE ${pid} = ANY(pg_blocking_pids(pid))`;
      if (!row) throw new Error('Waiting for the expected transaction lock');
      return Number(row.pid);
    }, { timeout: 2000, interval: 10 });
    // Delay rotation after it locks the school, then queue withdrawal before the new link exists.
    const pending = await sql.begin(async tx => {
      const [lock] = await tx`SELECT pg_backend_pid() AS pid FROM teaching_group_invites WHERE id = ${issued.invite.id} FOR UPDATE`;
      const rotate = api(invite(id), 201, 2, { expectedInviteId: issued.invite.id });
      const issuer = await waiter(Number(lock.pid));
      const remove = api(base + '/student-group-memberships/' + membership.id + '/revoke', 200, 1, {});
      await waiter(issuer);
      return { rotate, remove };
    });
    const [rotated] = await Promise.all([pending.rotate, pending.remove]);
    await api(join, 409, 6, { token: rotated.token });
  });

  it('paginates, finds, schedules and checks in a thousand students without losing a page', async () => {
    const id = await group('Large class', 2);
    await sql`WITH added AS (
      INSERT INTO student_profiles (organization_id, display_name, external_ref)
      SELECT ${org}, 'Student ' || lpad(i::text, 4, '0'), 'bulk_' || i FROM generate_series(1, 1000) AS i
      RETURNING organization_id, id
    ) INSERT INTO student_group_memberships (organization_id, group_id, student_id, effective_from)
      SELECT organization_id, ${id}, id, NOW() FROM added`;
    const seen = new Set<string>();
    for (let page = 1; page <= 10; page++) {
      const result = await api(students(id) + '?pageSize=100&page=' + page, 200, 2);
      expect(result.total).toBe(1000);
      expect(result.memberships).toHaveLength(100);
      for (const row of result.memberships) seen.add(row.student.id);
    }
    expect(seen.size).toBe(1000);
    expect(await api(students(id) + '?q=bulk_1000', 200, 2)).toMatchObject({
      total: 1, memberships: [{ student: { displayName: 'Student 1000' } }],
    });
    expect((await api(students(id) + '?q=student+099&pageSize=3&page=4', 200, 1)).memberships).toHaveLength(1);
    const path = base + '/groups/' + id + '/session-roster?startsAt=' + start;
    await api(path, 403, 2);
    const roster = await api(path, 200, 1);
    const expectedGroupStudentIds = roster.students.map((s: { id: string }) => s.id);
    expect(new Set(expectedGroupStudentIds)).toEqual(seen);
    const attendees = expectedGroupStudentIds.map((studentId: string) => ({ studentId, studentPackageId: null, creditCost: 0 }));
    const { session } = await api(base + '/sessions', 201, 1, {
      groupId: id, title: 'Assembly', startsAt: start, endsAt: end, teacherUserIds: [2], expectedGroupStudentIds, attendees,
    });
    expect(session.attendanceCount).toBe(1000);
    const records = session.attendance.map((a: { id: string }) => ({ attendanceId: a.id, expectedStatus: 'expected', status: 'present' }));
    const detail = base + '/sessions/' + session.id;
    await api(detail + '/attendance/batch', 200, 2, { records });
    const saved = (await api(detail, 200, 2)).session.attendance;
    expect(saved).toHaveLength(1000);
    expect(new Set(saved.filter((a: { status: string }) => a.status === 'present')
      .map((a: { studentId: string }) => a.studentId))).toEqual(seen);
    expect((await api(detail + '/complete', 200, 2, {})).consumption).toEqual({ attendanceCount: 0, totalCredits: 0 });
  }, 20_000);

  it('teaches a class before the school has campuses, then applies campus restrictions on placement', async () => {
    const school = randomUUID();
    const root = '/teaching/organizations/remote';
    await sql.begin(async tx => {
      await tx`INSERT INTO organizations (id, slug, name) VALUES (${school}, 'remote', 'Remote')`;
      await tx`INSERT INTO organization_members (organization_id, user_id, role, joined_at) VALUES
        (${school}, 1, 'owner', NOW()), (${school}, 2, 'teacher', NOW()), (${school}, 5, 'teacher', NOW())`;
    });
    const { group } = await api(root + '/groups', 201, 1, { name: 'Morning' });
    expect(group).toMatchObject({ campusId: null, campusOptional: true, leads: [{ userId: 1 }] });
    await api(root + '/groups', 409, 1, { name: 'Invalid', campusId: null, teacherUserId: 8 });
    const path = root + '/groups/' + group.id;
    const changed = await api(path + '/lead', 200, 1, {
      teacherUserId: 2, expectedAssignmentIds: [group.leads[0].assignmentId],
    });
    await api(path, 404, 5);
    const { token } = await api(path + '/invite', 201, 2, first);
    expect(await api(preview, 200, 6, { token })).toMatchObject({ campusName: null, groupName: 'Morning' });
    await api(join, 200, 6, { token });
    const { student } = await api(root + '/students', 201, 1, { displayName: 'Early', groupId: group.id });
    const membership = { groupId: group.id, campusId: null, campusName: null, campusOptional: true };
    expect(student.groups).toEqual([expect.objectContaining(membership)]);
    expect((await api(root + '/students/' + student.id, 200, 2)).student.groups).toEqual([expect.objectContaining(membership)]);
    const { students: roster } = await api(path + '/session-roster?startsAt=' + start, 200, 1);
    expect(roster).toHaveLength(2);
    const { session } = await api(root + '/sessions', 201, 1, {
      groupId: group.id, title: 'Morning', startsAt: start, endsAt: end, teacherUserIds: [2],
      expectedGroupStudentIds: roster.map((s: { id: string }) => s.id),
      attendees: [{ studentId: student.id, studentPackageId: null, creditCost: 0 }],
    });
    const lesson = root + '/sessions/' + session.id;
    await api(lesson, 404, 5);
    await api(lesson + '/attendance/batch', 200, 2, { records: [{ attendanceId: session.attendance[0].id, status: 'present' }] });
    await api(lesson + '/complete', 200, 2, {});
    const tasks = root + '/training/assignments';
    const draft = await api(tasks, 201, 2, {
      presetSource: 'timer', smartCubeTask: { eventId: '333', targetCount: 2, maxMs: null }, expectedCount: 2,
      title: 'Morning solves', instructions: '', scheduleKind: 'daily', startsAt: start, endsAt: null,
      groupIds: [group.id], studentIds: [], goals: [],
    });
    await api(tasks + '/' + draft.assignment.id + '/publish', 200, 2, { expectedRevision: draft.draftRevision });
    expect((await api(tasks + '/' + draft.assignment.id + '/targets?targetKind=student', 200, 2)).total).toBe(2);
    const { campus } = await api(root + '/campuses', 201, 1, { name: 'Later' });
    const placement = { campusId: campus.id, expectedAssignmentIds: [changed.group.leads[0].assignmentId] };
    await api(path + '/campus', 409, 1, { ...placement, teacherUserId: 2 });
    expect((await api(path + '/campus', 200, 1, { ...placement, teacherUserId: 1 })).group)
      .toMatchObject({ campusId: campus.id, campusOptional: false });
    await api(path, 404, 2);
    await api(preview, 404, 6, { token });
  });
});
