import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { app, sql, socket, migration, initializeTeachingDatabase, closeTeachingDatabase } from './fixtures/teaching_pg';

async function api(path: string, status: number, body?: object, actor = 1, key = randomUUID()) {
  const response = await app.request('/teaching/organizations/direct' + path, {
    method: body ? 'POST' : 'GET', body: JSON.stringify(body),
    headers: { 'Content-Type': 'application/json', 'X-Actor': String(actor), 'Idempotency-Key': key },
  });
  const result = await response.json();
  expect(response.status, path + ' ' + JSON.stringify(result)).toBe(status);
  return result;
}

describe.skipIf(!socket)('direct teaching on isolated PostgreSQL', () => {
  const org = randomUUID();
  beforeAll(async () => {
    await initializeTeachingDatabase();
    await migration('0426_teaching_session_groups');
    await migration('0427_teaching_campus_scope');
    await migration('0428_teaching_group_invites');
    await migration('0429_teaching_direct_booking');
    await migration('0432_teaching_optional_campus');
    await sql.begin(async tx => {
      await tx`INSERT INTO organizations (id, slug, name) VALUES (${org}, 'direct', 'Direct')`;
      await tx`INSERT INTO organization_members (organization_id, user_id, role, joined_at)
        VALUES (${org}, 1, 'owner', NOW())`;
    });
  });
  afterAll(closeTeachingDatabase);

  it('books, teaches and completes a lesson before any campus or class exists, then allows placement', async () => {
    const { student } = await api('/students', 201, { displayName: 'Learner' });
    expect(student.groups).toEqual([]);
    await api('/members', 201, { userId: 2, role: 'teacher' });
    await api('/members', 201, { userId: 3, role: 'assistant', campusIds: [] });
    await sql`UPDATE student_profiles SET account_user_id = 6, account_linked_at = NOW() WHERE id = ${student.id}`;
    const startsAt = '2099-01-01T09:00:00+08:00';
    const roster = '/session-roster?startsAt=' + encodeURIComponent(startsAt);
    expect(await api(roster, 200)).toMatchObject({ groupId: null, students: [{ id: student.id, packages: [] }] });
    expect(await api(roster + '&after=' + student.id, 200)).toMatchObject({ students: [], next: null });
    await api(roster, 403, undefined, 2);
    const attendee = { studentId: student.id, studentPackageId: null, creditCost: 0 };
    const input = { title: 'Direct', startsAt, endsAt: '2099-01-01T10:00:00+08:00', attendees: [attendee], teacherUserIds: [2] };
    await api('/sessions', 404, { ...input, teacherUserIds: [4] });
    const { session } = await api('/sessions', 201, input);
    expect(session).toMatchObject({ groupId: null, groupName: null, attendance: [attendee] });
    const path = '/sessions/' + session.id;
    await api(path, 404, undefined, 3);
    await api(path, 200, undefined, 2);
    const learner = '/me/students/' + student.id + '/sessions';
    expect(await api(learner, 200, undefined, 6)).toMatchObject({ sessions: [{ id: session.id, status: 'scheduled' }] });
    const mark = { attendanceId: session.attendance[0].id, status: 'present' };
    await api(path + '/attendance/batch', 200, { records: [mark] }, 2);
    const body = { expectedAttendance: [{ ...attendee, ...mark }] };
    expect(await api(path + '/complete', 200, body, 2)).toMatchObject({ consumption: { totalCredits: 0 } });
    expect(await api(learner, 200, undefined, 6)).toMatchObject({
      sessions: [{ id: session.id, status: 'completed', attendance: { status: 'present' } }],
    });
    const { packageProduct } = await api('/package-products', 201, {
      code: 'single', name: 'One lesson', creditUnit: 'lesson', creditType: 'standard', totalCredits: 1,
      validityDays: 2, priceAmountMinor: 0, currency: 'CNY',
    });
    const { studentPackage } = await api('/students/' + student.id + '/packages', 201, {
      productId: packageProduct.id, acquisitionType: 'grant', validFrom: startsAt,
    });
    expect(await api(roster, 200)).toMatchObject({ students: [{ id: student.id, packages: [{ id: studentPackage.id }] }] });
    const paid = { studentId: student.id, studentPackageId: studentPackage.id, creditCost: 1 };
    const lesson = (await api('/sessions', 201, {
      ...input, groupId: null, attendees: [paid], startsAt: input.endsAt, endsAt: '2099-01-01T11:00:00+08:00',
    })).session;
    const paidMark = { ...mark, attendanceId: lesson.attendance[0].id };
    await api('/sessions/' + lesson.id + '/attendance/batch', 200, { records: [paidMark] }, 2);
    const complete = '/sessions/' + lesson.id + '/complete';
    const expected = { expectedAttendance: [{ ...paid, ...paidMark }] };
    const key = randomUUID();
    const result = await api(complete, 200, expected, 2, key);
    expect(result.consumption.totalCredits).toBe(1);
    expect(await api(complete, 200, expected, 2, key)).toEqual(result);
    expect(await sql`SELECT delta FROM lesson_credit_ledger WHERE session_id = ${lesson.id}`).toMatchObject([{ delta: -1 }]);

    const { campus } = await api('/campuses', 201, { name: 'North' });
    const { group } = await api('/groups', 201, { campusId: campus.id, name: 'Later', teacherUserId: 1 });
    await api('/groups/' + group.id + '/students', 201, { studentId: student.id, effectiveFrom: new Date().toISOString() });
    expect(await api('/students/' + student.id, 200)).toMatchObject({ student: { groups: [{ groupId: group.id, campusId: campus.id }] } });
    expect((await api(path, 200, undefined, 2)).session.groupId).toBeNull();
  });
});
