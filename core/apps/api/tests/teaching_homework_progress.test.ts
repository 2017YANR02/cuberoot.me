import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { app, sql, socket, migration, initializeTeachingDatabase, closeTeachingDatabase } from './fixtures/teaching_pg';

const org = randomUUID();
async function request(path: string, actor: number, body?: object) {
  const response = await app.request('/teaching/organizations/school' + path, {
    method: body ? 'POST' : 'GET', body: JSON.stringify(body),
    headers: { 'Content-Type': 'application/json', 'X-Actor': String(actor), 'Idempotency-Key': randomUUID() },
  });
  const result = await response.json();
  expect(response.ok, path + ' ' + JSON.stringify(result.error)).toBe(true);
  return result;
}

describe.skipIf(!socket)('teacher progress on isolated PostgreSQL', () => {
  afterAll(closeTeachingDatabase);
  beforeAll(async () => {
    await initializeTeachingDatabase();
    for (const name of ['0426_teaching_session_groups', '0427_teaching_campus_scope', '0428_teaching_group_invites',
      '0429_teaching_direct_booking', '0430_student_binding_recipients', '0432_teaching_optional_campus',
      '0434_teaching_report_task_groups']) await migration(name);
    await sql.begin(async tx => {
      await tx`INSERT INTO organizations (id, slug, name) VALUES (${org}, 'school', 'School')`;
      await tx`INSERT INTO organization_members (organization_id, user_id, role, joined_at)
        VALUES (${org}, 1, 'owner', NOW()), (${org}, 2, 'teacher', NOW())`;
    });
  });

  it('credits one student once while preserving every selected class at publication', async () => {
    await sql`INSERT INTO organization_members (organization_id,user_id,role,joined_at)
      VALUES (${org},3,'teacher',NOW()),(${org},4,'teacher',NOW())`;
    const classes = [];
    for (const teacherUserId of [2, 3, 4]) {
      const { group } = await request('/groups', 1, { name: 'Class ' + teacherUserId, teacherUserId });
      classes.push(group.id);
    }
    const { student } = await request('/students', 1, { displayName: 'Overlap', groupId: classes[0] });
    const { student: late } = await request('/students', 1, { displayName: 'Only A', groupId: classes[0] });
    await sql`UPDATE student_profiles SET account_user_id=8, account_linked_at=NOW() WHERE id=${student.id}`;
    for (const id of classes.slice(1)) await request('/groups/' + id + '/students', 1, { studentId: student.id });
    const draft = await request('/training/assignments', 1, {
      presetSource: 'timer', title: 'Both classes', instructions: '', scheduleKind: 'daily',
      startsAt: new Date(Date.now() - 60000).toISOString(), endsAt: null,
      expectedCount: 1, groupIds: classes.slice(0, 2), studentIds: [], goals: [],
    });
    const path = '/training/assignments/' + draft.assignment.id;
    await request(path + '/publish', 1, { expectedRevision: draft.draftRevision });
    await request('/groups/' + classes[1] + '/students', 1, { studentId: late.id });
    await request('/me/training/evidence', 8, {
      schemaVersion: 1, source: 'timer', sourceEventId: randomUUID(), activity: 'solve',
      occurredAt: new Date().toISOString(), metrics: { success: true, resultMs: 12345 },
      payloadVersion: 1, assignmentIds: [draft.assignment.id],
    });
    const target = path + '/targets/' + student.id;
    for (const teacher of [2, 3]) {
      const page = await request(path + '/targets?targetKind=student', teacher);
      expect(page.total).toBe(teacher === 2 ? 2 : 1);
      expect(page.targets).toContainEqual(expect.objectContaining({
        studentId: student.id, sourceGroupId: classes[teacher - 2], progress: expect.objectContaining({ count: 1, completed: true }),
      }));
      expect((await request(path + '/daily', teacher)).total).toBe(page.total);
      expect((await request(target + '/evidence', teacher)).total).toBe(1);
      await request(target + '/reviews', teacher, { status: 'accepted', rating: 5, feedback: 'Good' });
    }
    expect((await request(target + '/reviews', 2)).total).toBe(2);
    for (const [user, suffix] of [[4, path + '/targets'], [4, target + '/reviews'], [3, path + '/targets/' + late.id + '/evidence']]) {
      const forbidden = await app.request('/teaching/organizations/school' + suffix, { headers: { 'X-Actor': String(user) } });
      expect(forbidden.status).toBe(404);
    }
    expect(await sql`SELECT * FROM teaching_task_groups WHERE assignment_id = ${draft.assignment.id}`).toHaveLength(1);

    // A shared assignment has one progress record, but the weekly report
    // includes both classes. Joining another class after publication has no effect.
    const canReadWeek = async (teacher: number, id: string) =>
      (await sql`SELECT teaching_can_read_report_week(${org}, ${teacher}, ${id}, CURRENT_DATE, 'UTC') AS allowed`)[0].allowed;
    expect(await canReadWeek(2, student.id)).toBe(false);
    expect(await canReadWeek(3, student.id)).toBe(false);
    expect(await canReadWeek(2, late.id)).toBe(true);
    expect(await canReadWeek(3, late.id)).toBe(false);
    await sql`INSERT INTO teacher_assignments (organization_id, teacher_user_id, teacher_user_id_snapshot,
      teacher_display_name_snapshot, teacher_role_snapshot, group_id, effective_from)
      VALUES (${org}, 2, 2, 'Teacher', 'teacher', ${classes[1]}, NOW())`;
    expect(await canReadWeek(2, student.id)).toBe(true);

    // Naming a student explicitly must not discard selected class memberships.
    const direct = await request('/training/assignments', 1, {
      presetSource: 'timer', title: 'Also named', instructions: '', scheduleKind: 'daily',
      startsAt: new Date(Date.now() - 60000).toISOString(), endsAt: null, expectedCount: 1,
      groupIds: [classes[2]], studentIds: [student.id], goals: [],
    });
    await request('/training/assignments/' + direct.assignment.id + '/publish', 1, { expectedRevision: direct.draftRevision });
    expect(await canReadWeek(2, student.id)).toBe(false);
  });

  it.each(['once', 'daily'])('reports linked status and applies count and time goals for %s work', async scheduleKind => {
    const { group } = await request('/groups', 1, { name: scheduleKind, teacherUserId: 2 });
    const { student } = await request('/students', 1, { displayName: 'A', groupId: group.id });
    await request('/students', 1, { displayName: 'B', groupId: group.id });
    const user = scheduleKind === 'once' ? 6 : 7;
    await sql`UPDATE student_profiles SET account_user_id=${user}, account_linked_at=NOW() WHERE id=${student.id}`;
    const draft = await request('/training/assignments', 2, {
      presetSource: 'timer', title: 'Solve', instructions: '', scheduleKind,
      startsAt: new Date(Date.now() - 60000).toISOString(), endsAt: new Date(Date.now() + 3600000).toISOString(),
      expectedCount: 1, groupIds: [group.id], studentIds: [],
      goals: [{ metricKey: 'best_result_ms', operator: 'lte', targetValue: 15000 }],
    });
    const path = '/training/assignments/' + draft.assignment.id;
    await request(path + '/publish', 2, { expectedRevision: draft.draftRevision });
    const progress = async () => (await request(path + '/targets?targetKind=student', 2)).targets;
    const date = scheduleKind === 'once' ? null : (await request(path + '/daily', 2)).today;
    expect(await progress()).toMatchObject([
      { progress: { date, count: 0, linked: true, completed: false } },
      { progress: { date, count: 0, linked: false, completed: false } },
    ]);
    for (const resultMs of [16000, 15000]) {
      await request('/me/training/evidence', user, {
        schemaVersion: 1, source: 'timer', sourceEventId: randomUUID(), activity: 'solve',
        occurredAt: new Date().toISOString(), metrics: { success: true, resultMs },
        payloadVersion: 1, assignmentIds: [draft.assignment.id],
      });
      const count = resultMs === 15000 ? 2 : 1;
      const mine = await request('/me/training/assignments?assignmentId=' + draft.assignment.id, user);
      expect(mine).toMatchObject({ total: 1, assignments: [{ assignment: { id: draft.assignment.id },
        target: { progress: { count, date, linked: true, completed: resultMs === 15000 } } }] });
      expect((await request('/me/training/assignments?assignmentId=' + randomUUID(), user)).total).toBe(0);
      expect(await progress()).toMatchObject([
        { progress: { count, attempts: count, completed: resultMs === 15000 } },
        { progress: { count: 0, completed: false } },
      ]);
    }
  });
});
