import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { app, sql, socket, migration, initializeTeachingDatabase, closeTeachingDatabase } from './fixtures/teaching_pg';

const groupId = randomUUID();
const [member, omitted, classmate, visitor, expired, future, inactive] = Array.from({ length: 7 }, () => randomUUID());
const attendee = (studentId: string) => ({ studentId, creditCost: 0, studentPackageId: null });
const direct = {
  title: 'Lesson', startsAt: '2099-01-01T09:00:00+08:00', endsAt: '2099-01-01T10:00:00+08:00',
  attendees: [attendee(member)],
};
const grouped = {
  ...direct, groupId, teacherUserIds: [2], expectedGroupStudentIds: [omitted, member, classmate],
  attendees: [attendee(member), attendee(classmate)],
};

async function api(path: string, status: number, body?: object, actor = 1, key = randomUUID()) {
  const response = await app.request('/teaching/organizations/demo' + path, {
    method: body ? 'POST' : 'GET', body: JSON.stringify(body),
    headers: { 'Content-Type': 'application/json', 'X-Actor': String(actor), 'Idempotency-Key': key },
  });
  const result = await response.json();
  expect(response.status, path + ' ' + JSON.stringify(result)).toBe(status);
  return result;
}

function request(path: string, status: number, body?: object, actor = 1, key = randomUUID()) {
  return api('/sessions' + path, status, body, actor, key);
}

it('requires attendees and validates the roster snapshot only for class sessions', async () => {
  for (const input of [
    { ...direct, attendees: [] }, { ...direct, groupId }, { ...direct, expectedGroupStudentIds: [member] },
    { ...grouped, expectedGroupStudentIds: [] }, { ...grouped, expectedGroupStudentIds: [member, member] },
    { ...grouped, attendees: [] }, { ...grouped, attendees: [attendee(member), attendee(visitor)] },
  ]) await request('', 400, input);
  await request('?groupId=invalid', 400);
  await request(`?groupId=${groupId}&groupId=${groupId}`, 400);
});

it('requires class placement and rejects invalid optional student and staff placements', async () => {
  await api('/groups', 400, { name: 'Invalid campus', teacherUserId: 2, campusId: '' });
  await api('/groups', 400, { name: 'Invalid lead', teacherUserId: 0 });
  await api('/groups', 400, { name: 'Missing campus lead', campusId: randomUUID() });
  const placement = '/groups/' + groupId + '/campus';
  await api(placement, 400, { campusId: randomUUID(), teacherUserId: 2 });
  await api(placement, 400, { campusId: randomUUID(), expectedAssignmentIds: [] });
  await api('/groups?campusId=invalid', 400);
  await api('/groups?campusId=' + groupId + '&campusId=' + groupId, 400);
  await api('/students', 400, { displayName: 'Invalid class', groupId: '' });
  await api('/members', 400, { userId: 4, role: 'teacher', campusIds: ['invalid'] });
  await api('/members', 400, { userId: 4, role: 'viewer', campusIds: [randomUUID()] });
});

describe.skipIf(!socket)('class scheduling on isolated PostgreSQL', () => {
  const org = randomUUID();
  const other = randomUUID();
  const empty = randomUUID();
  const archived = randomUUID();
  const foreign = randomUUID();
  const legacy = randomUUID();
  const oldGroup = randomUUID();
  const unplaced = randomUUID();
  const scheduled = randomUUID();
  const contested = randomUUID();
  const oldAssignment = randomUUID();
  const north = randomUUID();
  const south = randomUUID();
  const outside = randomUUID();
  const southGroup = randomUUID();
  afterAll(closeTeachingDatabase);
  beforeAll(async () => {
    await initializeTeachingDatabase();
    await sql`INSERT INTO app_users (id, display_name) VALUES (10, 'Southern instructor')`;
    await sql.begin(async tx => {
      await tx`INSERT INTO organizations (id, slug, name) VALUES (${org}, 'demo', 'School'), (${other}, 'other', 'Other')`;
      await tx`INSERT INTO organization_members (organization_id, user_id, role, joined_at) VALUES
        (${org}, 1, 'owner', NOW()), (${org}, 2, 'teacher', NOW()), (${org}, 3, 'assistant', NOW()),
        (${org}, 5, 'teacher', NOW()), (${org}, 10, 'teacher', NOW()), (${other}, 1, 'owner', NOW())`;
    });
    await sql`INSERT INTO teaching_sessions (organization_id, id, title, starts_at, ends_at, timezone)
      VALUES (${org}, ${legacy}, 'Legacy', ${direct.startsAt}, ${direct.endsAt}, 'Asia/Shanghai')`;
    await sql`INSERT INTO session_teachers (organization_id, session_id, teacher_user_id, teacher_user_id_snapshot,
      teacher_display_name_snapshot, role) VALUES (${org}, ${legacy}, 2, 2, 'Teacher', 'lead')`;
    await migration('0426_teaching_session_groups');
    await sql`INSERT INTO teaching_groups (organization_id, id, name) VALUES
      (${org}, ${oldGroup}, 'Legacy class'), (${org}, ${unplaced}, 'Outside lead'),
      (${org}, ${scheduled}, 'Pending lessons'), (${org}, ${contested}, 'Contested')`;
    await sql`INSERT INTO teacher_assignments (organization_id, teacher_user_id, teacher_user_id_snapshot,
      teacher_display_name_snapshot, teacher_role_snapshot, group_id, effective_from)
      SELECT organization_id, 2, 2, 'Teacher', 'teacher', id, NOW() - INTERVAL '1 day'
      FROM teaching_groups WHERE id IN (${unplaced}, ${scheduled}, ${contested})`;
    await sql`INSERT INTO teacher_assignments (organization_id, teacher_user_id, teacher_user_id_snapshot,
      teacher_display_name_snapshot, teacher_role_snapshot, group_id, effective_from)
      VALUES (${org}, 10, 10, 'Southern instructor', 'teacher', ${unplaced}, NOW() + INTERVAL '1 day')`;
    await sql`WITH lesson AS (
      INSERT INTO teaching_sessions (organization_id, group_id, group_name_snapshot, title, starts_at, ends_at, timezone)
      VALUES (${org}, ${scheduled}, 'Pending lessons', 'Legacy lesson', ${direct.startsAt}, ${direct.endsAt}, 'Asia/Shanghai')
      RETURNING id
    )
    INSERT INTO session_teachers (organization_id, session_id, teacher_user_id, teacher_user_id_snapshot,
      teacher_display_name_snapshot, role) SELECT ${org}, id, 2, 2, 'Teacher', 'lead' FROM lesson`;
    await sql`WITH old_student AS (
      INSERT INTO student_profiles (organization_id, display_name) VALUES (${org}, 'Legacy') RETURNING id
    )
    INSERT INTO teacher_assignments (id, organization_id, teacher_user_id, teacher_user_id_snapshot,
      teacher_display_name_snapshot, teacher_role_snapshot, student_id, effective_from)
    SELECT ${oldAssignment}, ${org}, 2, 2, 'Teacher', 'teacher', id, NOW() - interval '1 day' FROM old_student`;
    await migration('0427_teaching_campus_scope');
    await migration('0428_teaching_group_invites');
    await migration('0429_teaching_direct_booking');
    await migration('0432_teaching_optional_campus');
    await sql`INSERT INTO teaching_campuses (organization_id, id, name) VALUES
      (${org}, ${north}, 'North'), (${org}, ${south}, 'South'), (${other}, ${outside}, 'Other')`;
    await sql`INSERT INTO teaching_member_campuses (organization_id, user_id, campus_id)
      VALUES (${org}, 2, ${north}), (${org}, 10, ${south})`;
    await sql`INSERT INTO teaching_groups (organization_id, id, campus_id, name) VALUES
      (${org}, ${groupId}, ${north}, 'Class A'), (${org}, ${empty}, ${north}, 'Class B'),
      (${org}, ${southGroup}, ${south}, 'Class C'), (${org}, ${archived}, ${north}, 'Archived'),
      (${other}, ${foreign}, ${outside}, 'Class A')`;
    await sql`UPDATE teaching_groups SET status = 'archived', archived_at = NOW() WHERE id = ${archived}`;
    await sql`INSERT INTO student_profiles (organization_id, id, display_name) VALUES
      (${org}, ${member}, 'A'), (${org}, ${omitted}, 'B'), (${org}, ${classmate}, 'C'), (${org}, ${visitor}, 'South'),
      (${org}, ${expired}, 'D'), (${org}, ${future}, 'E'), (${org}, ${inactive}, 'F')`;
    await sql`INSERT INTO student_group_memberships (organization_id, group_id, student_id, effective_from, effective_to)
      VALUES (${org}, ${groupId}, ${member}, ${direct.startsAt}, NULL),
             (${org}, ${groupId}, ${omitted}, NOW(), NULL),
             (${org}, ${groupId}, ${classmate}, NOW(), NULL),
             (${org}, ${southGroup}, ${visitor}, NOW(), NULL),
             (${org}, ${groupId}, ${expired}, NOW(), ${direct.startsAt}),
             (${org}, ${groupId}, ${future}, ${direct.endsAt}, NULL),
             (${org}, ${groupId}, ${inactive}, NOW(), NULL)`;
    await sql`UPDATE student_profiles SET status = 'inactive' WHERE id = ${inactive}`;
  });

  it('rejects inactive and foreign students in direct sessions', async () => {
    const [foreignStudent] = await sql`INSERT INTO student_profiles (organization_id, display_name)
      VALUES (${other}, 'Other school') RETURNING id`;
    for (const studentId of [inactive, foreignStudent.id]) {
      await request('', 404, { ...direct, attendees: [attendee(member), attendee(studentId)] });
    }
    expect((await request('', 200)).sessions.some((item: { title: string }) => item.title === direct.title)).toBe(false);
  });

  it('filters the count and page by campus without exposing another organization', async () => {
    const page = await api('/groups?campusId=' + north + '&pageSize=1&page=2', 200);
    expect(page).toMatchObject({ total: 3, page: 2, groups: [{ id: empty, campusId: north }] });
    expect(await api('/groups?campusId=' + outside, 200)).toMatchObject({ total: 0, groups: [] });
  });

  it('still lets managers end an old personal assignment without deleting its history', async () => {
    const path = '/teacher-assignments/' + oldAssignment + '/revoke';
    await api(path, 403, {}, 2);
    await api(path, 200, {});
    expect(await sql`SELECT teacher_user_id_snapshot::int AS teacher, effective_to <= NOW() AS ended
      FROM teacher_assignments WHERE id = ${oldAssignment}`).toMatchObject([{ teacher: 2, ended: true }]);
  });

  it('requires an active campus before adding students to an old class, and creates enrollment atomically', async () => {
    const path = '/groups/' + oldGroup + '/campus';
    const student = { displayName: 'New student', groupId: oldGroup };
    await api('/students', 409, student);
    await api('/students', 409, { ...student, groupId: foreign });
    expect(await sql`SELECT id FROM student_profiles WHERE display_name = 'New student'`).toHaveLength(0);
    const lead = { teacherUserId: 2, expectedAssignmentIds: [] };
    await api(path, 403, { ...lead, campusId: north }, 2);
    await api(path, 409, { ...lead, campusId: outside });
    await api('/groups/' + oldGroup + '/lead', 409, lead);
    expect((await api(path, 200, { ...lead, campusId: north })).group).toMatchObject({
      id: oldGroup, campusId: north, leads: [{ userId: 2, current: true }],
    });
    await api(path, 409, { ...lead, campusId: south });
    const key = randomUUID();
    const created = (await api('/students', 201, student, 1, key)).student;
    const initial = { groupId: oldGroup, groupName: 'Legacy class', campusId: north, campusName: 'North' };
    expect(created.groups).toEqual([initial]);
    expect((await api('/students', 201, student, 1, key)).student).toEqual(created);
    expect((await api('/groups/' + oldGroup + '/students', 200)).memberships)
      .toMatchObject([{ student: { id: created.id } }]);
    const second = (await api('/groups', 201, { name: 'Extra class', campusId: south, teacherUserId: 1 })).group;
    const membership = { studentId: created.id, effectiveFrom: '2026-01-01T00:00:00Z' };
    await api('/groups/' + second.id + '/students', 201, membership);
    await api('/groups/' + second.id + '/students', 409, membership);
    const groups = [initial, { groupId: second.id, groupName: second.name, campusId: south, campusName: 'South' }];
    const detail = (await api('/students/' + created.id, 200)).student;
    expect(detail.groups).toHaveLength(2);
    expect(detail.groups).toEqual(expect.arrayContaining(groups));
    expect((await api('/students?q=New', 200)).students).toMatchObject([{ id: created.id, groups: detail.groups }]);
    expect((await api('/students/' + created.id, 200, undefined, 2)).student.groups).toEqual([initial]);
  });

  it('places an old class with a new lead without granting the previous instructor another campus', async () => {
    const path = '/groups/' + unplaced;
    const before = (await api(path, 200)).group;
    expect(before).toMatchObject({ campusId: null, leads: [{ userId: 2, current: true }, { userId: 10, current: false }] });
    const [active, futureLead] = before.leads;
    const placement = { campusId: south, teacherUserId: 10, expectedAssignmentIds: [active.assignmentId, futureLead.assignmentId] };
    await api(path + '/campus', 409, { ...placement, expectedAssignmentIds: [active.assignmentId] });
    await api(path + '/campus', 409, { ...placement, teacherUserId: 2 });
    expect((await api(path, 200)).group).toEqual(before);
    const key = randomUUID();
    const after = await api(path + '/campus', 200, placement, 1, key);
    expect(after.group).toMatchObject({ campusId: south, leads: [{ userId: 10, current: true, endsAt: null }] });
    expect(await sql`SELECT effective_to = effective_from AS cancelled FROM teacher_assignments
      WHERE id = ${futureLead.assignmentId}`).toMatchObject([{ cancelled: true }]);
    expect(await api(path + '/campus', 200, placement, 1, key)).toEqual(after);
    await api(path, 404, undefined, 2);
    await api(path, 200, undefined, 10);
    expect((await api('/campuses', 200, undefined, 2)).campuses).toMatchObject([{ id: north }]);
  });

  it('rejects a campus incompatible with a scheduled teacher but permits renewal of the current lead', async () => {
    const path = '/groups/' + scheduled;
    const [lead] = (await api(path, 200)).group.leads;
    const expectedAssignmentIds = [lead.assignmentId];
    await api(path + '/campus', 409, { campusId: south, teacherUserId: 10, expectedAssignmentIds });
    expect((await api(path, 200)).group).toMatchObject({ campusId: null, leads: [lead] });
    const placed = (await api(path + '/campus', 200, { campusId: north, teacherUserId: 2, expectedAssignmentIds })).group;
    expect(placed).toMatchObject({ campusId: north, leads: [{ userId: 2, current: true, endsAt: null }] });
    expect(placed.leads[0].assignmentId).not.toBe(lead.assignmentId);
    expect(await request('?groupId=' + scheduled, 200, undefined, 2)).toMatchObject({ total: 1 });
  });

  it('commits only one of two concurrent campus and lead choices', async () => {
    const path = '/groups/' + contested;
    const [old] = (await api(path, 200)).group.leads;
    const choices = [{ campusId: north, teacherUserId: 2 }, { campusId: south, teacherUserId: 10 }];
    const results = await Promise.all(choices.map(choice => app.request('/teaching/organizations/demo' + path + '/campus', {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Actor': '1', 'Idempotency-Key': randomUUID() },
      body: JSON.stringify({ ...choice, expectedAssignmentIds: [old.assignmentId] }),
    })));
    expect(results.map(response => response.status).sort()).toEqual([200, 409]);
    const winner = choices[results.findIndex(response => response.status === 200)];
    expect((await api(path, 200)).group).toMatchObject({
      campusId: winner.campusId, leads: [{ userId: winner.teacherUserId, current: true }],
    });
  });

  it('allows multiple campuses but blocks out-of-scope teaching and removal during an assignment', async () => {
    const assignment = { teacherUserId: 5, expectedAssignmentIds: [] };
    const setLead = '/groups/' + southGroup + '/lead';
    await api(setLead, 409, assignment);
    const path = '/members/5/campuses';
    const bindNorth = { campusIds: [north], expectedCampusIds: [] };
    await api(path, 400, { campusIds: [north] });
    await api(path, 403, bindNorth, 2);
    await api(path, 409, { campusIds: [outside], expectedCampusIds: [] });
    expect((await api(path, 200, bindNorth)).member.campusIds).toEqual([north]);
    await api(path, 409, { campusIds: [south], expectedCampusIds: [] });
    expect((await api('/campuses', 200, undefined, 5)).campuses).toMatchObject([{ id: north }]);
    await api('/campuses/' + south, 404, undefined, 5);
    await api('/groups/' + groupId, 404, undefined, 5);
    await api(setLead, 409, assignment);
    const campusIds = [north, south].sort();
    expect((await api(path, 200, { campusIds, expectedCampusIds: [north] })).member.campusIds.sort()).toEqual(campusIds);
    await api(setLead, 200, assignment);
    await api(path, 409, { campusIds: [north], expectedCampusIds: campusIds });
    expect((await api('/groups', 200, undefined, 5)).groups).toMatchObject([{ id: southGroup }]);
    expect(await api('/groups?campusId=' + north, 200, undefined, 5)).toMatchObject({ total: 0, groups: [] });
    expect(await api('/groups?campusId=' + south, 200, undefined, 5)).toMatchObject({ total: 1, groups: [{ id: southGroup }] });
    expect((await api('/students', 200, undefined, 5)).students).toMatchObject([{ id: visitor }]);
    const staff = (await api('/members', 201, { userId: 4, role: 'assistant', campusIds })).member;
    expect(staff.campusIds.sort()).toEqual(campusIds);
    expect((await api('/members', 200)).members).toContainEqual(
      expect.objectContaining({ userId: 4, campusIds: expect.arrayContaining(campusIds) }),
    );
    const lesson = {
      ...grouped, groupId: southGroup, expectedGroupStudentIds: [visitor], attendees: [attendee(visitor)], teacherUserIds: [4],
    };
    const { session } = await request('', 201, lesson);
    await api('/members/4/campuses', 409, { campusIds: [north], expectedCampusIds: campusIds });
    await request('/' + session.id, 200, undefined, 4);
    await request('/' + session.id + '/cancel', 200, { reason: 'Class cancelled' });
    expect((await api('/members/4/campuses', 200, { campusIds: [], expectedCampusIds: campusIds })).member.campusIds).toEqual([]);
    await request('/' + session.id, 404, undefined, 4);
    expect((await request('?groupId=' + southGroup, 200, undefined, 4)).total).toBe(0);
    expect((await request('/' + session.id, 200)).session.teachers).toMatchObject([{ userId: 4 }]);
  });

  it('keeps legacy sessions restricted and supports one student within a class', async () => {
    const ungrouped = { groupId: null, groupName: null };
    expect(await request('?groupId=' + empty, 200)).toMatchObject({ supportsGroupScheduling: true, total: 0 });
    expect((await request('/' + legacy, 200)).session).toMatchObject(ungrouped);
    await request('/' + legacy, 404, undefined, 2);
    await request('/' + legacy + '/cancel', 404, { reason: 'No access' }, 2);
    const { session } = await request('', 201, { ...grouped, teacherUserIds: [1], attendees: [attendee(member)] });
    expect(session).toMatchObject({ groupId, groupName: 'Class A', attendance: [{ studentId: member }] });
    expect((await request('/' + session.id, 200)).session).toMatchObject({ groupId, groupName: 'Class A' });
    await expect(sql`UPDATE teaching_sessions SET group_id = ${foreign}, group_name_snapshot = 'Class A'
      WHERE id = ${legacy}`).rejects.toMatchObject({ code: '23503' });
  });

  it('keeps class training scoped by source class when a student also attends another campus', async () => {
    const home = (await api('/groups', 201, { name: 'Home', campusId: north, teacherUserId: 2 })).group.id;
    const away = (await api('/groups', 201, { name: 'Away', campusId: south, teacherUserId: 1 })).group.id;
    const student = (await api('/students', 201, { displayName: 'Shared', groupId: home })).student.id;
    const startsAt = new Date(Date.now() - 60_000).toISOString();
    await api('/groups/' + away + '/students', 201, { studentId: student, effectiveFrom: startsAt });
    const reportAllowed = async (week: string) => (await sql`
      SELECT teaching_can_read_report_week(${org}, 2, ${student}, ${week}, 'Asia/Shanghai') AS allowed`)[0].allowed;
    const single = { ...direct, attendees: [attendee(student)], expectedGroupStudentIds: [student] };
    await request('', 201, { ...single, groupId: home });
    expect(await reportAllowed('2098-12-29')).toBe(true);
    const reportInput = { studentId: student, weekStart: '2098-12-29' };
    const { weeklyReport } = await api('/weekly-reports/generate', 201, reportInput, 2);
    const reportPath = '/weekly-reports/' + weeklyReport.id;
    await api(reportPath, 200, undefined, 2);
    expect((await api('/weekly-reports?studentId=' + student, 200, undefined, 2)).total).toBe(1);
    await request('', 201, { ...single, groupId: away });
    expect(await reportAllowed('2098-12-29')).toBe(false);
    expect((await api('/weekly-reports?studentId=' + student, 200, undefined, 2)).total).toBe(0);
    await api(reportPath, 404, undefined, 2);
    await api(reportPath, 200);
    await api('/weekly-reports/generate', 404, reportInput, 2);
    await api(reportPath + '/publish', 404, { teacherSummary: 'Summary', nextWeekPlan: 'Plan', visibility: 'student' }, 2);
    await sql`UPDATE student_profiles SET account_user_id = 6, account_linked_at = NOW() WHERE id = ${student}`;
    const template = (await api('/training/templates', 201, { name: 'Practice', description: '' })).template;
    const { templateVersion } = await api('/training/templates/' + template.id + '/versions', 201, {
      title: 'Timer', instructions: '', source: 'timer', activity: 'solve', toolConfig: { schemaVersion: 1 },
    });
    const assignments = '/training/assignments';
    async function publish(groupIds: string[], studentIds: string[]) {
      const { assignment } = await api(assignments, 201, {
        templateVersionId: templateVersion.id, title: 'Daily', instructions: '', scheduleKind: 'daily',
        expectedCount: 1, startsAt, endsAt: null, groupIds, studentIds, goals: [],
      });
      await api(assignments + '/' + assignment.id + '/publish', 200, {});
      return assignment.id;
    }
    const own = await publish([home], []);
    expect(await reportAllowed('2099-01-05')).toBe(true);
    const other = await publish([away], []);
    expect(await reportAllowed('2099-01-05')).toBe(false);
    const personal = await publish([], [student]);
    await api('/me/training/evidence', 201, {
      schemaVersion: 1, source: 'timer', sourceEventId: randomUUID(), activity: 'solve', durationMs: 12345,
      occurredAt: new Date().toISOString(), metrics: { success: true, resultMs: 12345 },
      payloadVersion: 1, assignmentIds: [own, other, personal],
    }, 6);
    expect((await api(assignments, 200, undefined, 2)).assignments.map((a: { id: string }) => a.id).sort())
      .toEqual([own, personal].sort());
    for (const id of [own, other, personal]) {
      const status = id === other ? 404 : 200;
      const path = assignments + '/' + id;
      const target = path + '/targets/' + student;
      for (const route of [path, path + '/daily', path + '/targets', target + '/evidence', target + '/reviews']) {
        await api(route, status, undefined, 2);
      }
      await api(target + '/reviews', id === other ? 404 : 201, {
        status: 'accepted', rating: 5, feedback: 'Good',
      }, 2);
    }
    expect((await api(assignments + '/' + other + '/targets/' + student + '/reviews', 200)).total).toBe(0);

    // A visible direct selector must not disclose other campuses' targets on the same assignment.
    const local = (await api('/students', 201, { displayName: 'Local', groupId: home })).student.id;
    const mixed = assignments + '/' + await publish([away], [local]);
    expect(await api(mixed + '/targets?targetKind=student', 200, undefined, 2))
      .toMatchObject({ total: 1, targets: [{ studentId: local }] });
    expect(await api(mixed + '/daily', 200, undefined, 2)).toMatchObject({ total: 1, rows: [{ studentId: local }] });
  });

  it('rejects unauthorized, foreign, archived, empty and stale class requests without creating a session', async () => {
    const sessions = () => sql`SELECT id FROM teaching_sessions ORDER BY id`;
    const before = await sessions();
    await request('', 403, grouped, 2);
    await request('', 409, { ...grouped, teacherUserIds: [3] });
    await request('', 409, {
      ...grouped, groupId: southGroup, expectedGroupStudentIds: [visitor], attendees: [attendee(visitor)],
    });
    for (const id of [foreign, archived]) await request('', 404, { ...grouped, groupId: id });
    await request('', 409, { ...grouped, groupId: empty });
    await request('', 409, { ...grouped, expectedGroupStudentIds: [member, classmate, expired] });
    expect(await sessions()).toEqual(before);
  });

  it('projects available credits at lesson start and rolls back the full roster on a mismatched package', async () => {
    const { packageProduct } = await api('/package-products', 201, {
      code: 'trial', name: 'Trial', creditUnit: 'lesson', creditType: 'standard', totalCredits: 3,
      validityDays: 1, priceAmountMinor: 0, currency: 'CNY',
    });
    const issue = (id: string, validFrom: string) => api('/students/' + id + '/packages', 201, {
      productId: packageProduct.id, acquisitionType: 'grant', validFrom,
    });
    const { studentPackage } = await issue(member, direct.startsAt);
    await issue(omitted, '2098-12-31T09:00:00+08:00');
    const path = '/groups/' + groupId + '/session-roster?startsAt=' + encodeURIComponent(direct.startsAt);
    expect((await api(path, 200)).students).toMatchObject([
      { id: member, hasPackages: true, packages: [{ id: studentPackage.id, creditUnit: 'lesson', remainingCredits: 3 }] },
      { id: omitted, hasPackages: true, packages: [] },
      { id: classmate, hasPackages: false, packages: [] },
    ]);
    const billing = { studentPackageId: studentPackage.id, creditCost: 1 };
    const draft = { ...grouped, teacherUserIds: [], title: 'Package check' };
    await request('', 404, { ...draft, attendees: [attendee(member), { studentId: classmate, ...billing }] });
    expect(await sql`SELECT id FROM teaching_sessions WHERE title = 'Package check'`).toHaveLength(0);
    const { session } = await request('', 201, { ...draft, attendees: [attendee(classmate), { studentId: member, ...billing }] });
    expect(session.attendance).toMatchObject([attendee(classmate), { studentId: member, ...billing }]);
  });

  it('settles mixed attendance once and rolls back the entire completion if one package runs out', async () => {
    const { packageProduct } = await api('/package-products', 201, {
      code: 'settlement', name: 'Two credits', creditUnit: 'lesson', creditType: 'standard', totalCredits: 2,
      validityDays: 1, priceAmountMinor: 0, currency: 'CNY',
    });
    const bill = async (studentId: string, creditCost: number) => {
      const { studentPackage } = await api('/students/' + studentId + '/packages', 201, {
        // Valid until half a second after the start. Keep millisecond precision in the billing check.
        productId: packageProduct.id, acquisitionType: 'grant', validFrom: '2098-12-31T09:00:00.500+08:00',
      });
      return { studentId, studentPackageId: studentPackage.id, creditCost };
    };
    const attendees = [await bill(member, 1), await bill(omitted, 2), attendee(classmate)];
    const prepare = async () => {
      const { session } = await request('', 201, { ...grouped, teacherUserIds: [], attendees });
      const expectedAttendance = attendees.map((entry, index) => ({
        ...entry, attendanceId: session.attendance[index].id, status: index === 1 ? 'late' : 'present',
      }));
      await request('/' + session.id + '/attendance/batch', 200, {
        records: expectedAttendance.map(({ attendanceId, status }) => ({ attendanceId, status })),
      });
      return { id: session.id, body: { expectedAttendance } };
    };
    const first = await prepare();
    const second = await prepare();
    const complete = '/' + first.id + '/complete';
    const key = randomUUID();
    const settled = await request(complete, 200, first.body, 1, key);
    expect(settled.consumption).toEqual({ attendanceCount: 2, totalCredits: 3 });
    expect(await request(complete, 200, first.body, 1, key)).toEqual(settled);
    expect(await request(complete, 200, first.body)).toEqual(settled);
    expect(await sql`SELECT delta FROM lesson_credit_ledger WHERE session_id = ${first.id} ORDER BY delta`)
      .toMatchObject([{ delta: -2 }, { delta: -1 }]);
    await request('/' + second.id + '/complete', 409, second.body);
    expect((await request('/' + second.id, 200)).session.status).toBe('scheduled');
    expect(await sql`SELECT id FROM lesson_credit_ledger WHERE session_id = ${second.id}`).toHaveLength(0);
  });

  it('only adds a makeup attendee to a class they belong to at the target start', async () => {
    for (const userId of [7, 8, 9]) await api('/members', 201, { userId, role: 'teacher', campusIds: [north] });
    const source = (await request('', 201, { ...grouped, teacherUserIds: [7, 8], attendees: [attendee(omitted)] })).session;
    const path = '/' + source.id + '/attendance/' + source.attendance[0].id;
    const { leaveRequest } = await request(path + '/leave-requests', 201, { reason: 'Travel' });
    await request(path + '/leave-requests/' + leaveRequest.id + '/decision', 200, { decision: 'approved', reason: 'OK' });
    const later = { startsAt: '2099-01-02T01:00:00Z', endsAt: '2099-01-02T02:00:00Z', teacherUserIds: [] };
    const wrong = (await request('', 201, {
      ...grouped, ...later, groupId: southGroup, expectedGroupStudentIds: [visitor], attendees: [attendee(visitor)],
    })).session;
    const target = (await request('', 201, {
      ...grouped, ...later, teacherUserIds: [8, 9], expectedGroupStudentIds: [...grouped.expectedGroupStudentIds, future],
    })).session;
    expect((await request(path + '/makeups/candidates', 200)).candidates).toMatchObject([{ sessionId: target.id }]);
    await request(path + '/makeups', 409, { targetSessionId: wrong.id, reason: 'Missed lesson' });
    await request(path + '/makeups', 201, { targetSessionId: target.id, reason: 'Missed lesson' });
    expect(await request(path + '/makeups', 200, undefined, 7)).toMatchObject({ total: 0, makeupAttempts: [] });
    await request(path + '/makeups', 404, undefined, 9);
    for (const actor of [1, 8]) {
      expect(await request(path + '/makeups', 200, undefined, actor))
        .toMatchObject({ total: 1, makeupAttempts: [{ sourceSessionId: source.id, targetSessionId: target.id }] });
    }
    expect((await request('/' + target.id, 200)).session.attendance).toContainEqual(expect.objectContaining({ studentId: omitted }));
  });

  it('freezes one adjusted attendance roster at lesson start without changing memberships or widening access', async () => {
    const memberships = () => sql`SELECT * FROM student_group_memberships ORDER BY id`;
    const before = await memberships();
    const key = randomUUID();
    const { session } = await request('', 201, grouped, 1, key);
    const summary = { id: session.id, groupId, groupName: 'Class A' };
    const detail = { ...summary, attendance: [{ studentId: member }, { studentId: classmate }] };
    expect(session).toMatchObject(detail);
    await request('/' + session.id + '/attendance/batch', 200, {
      records: [{ attendanceId: session.attendance[1].id, expectedStatus: 'expected', status: 'present' }],
    }, 2);
    expect(await memberships()).toEqual(before);
    await sql`UPDATE teaching_groups SET name = 'Renamed' WHERE id = ${groupId}`;
    await sql`UPDATE student_group_memberships SET effective_to = effective_from WHERE student_id = ${member}`;
    await request('', 409, grouped);
    expect((await request('', 201, grouped, 1, key)).session).toEqual(session);
    const query = '?date=2099-01-01&groupId=' + groupId;
    expect((await request('?groupId=' + groupId, 200)).sessions).toContainEqual(expect.objectContaining(summary));
    expect(await request(query, 200, undefined, 2)).toMatchObject({ total: 1, sessions: [summary] });
    expect(await request(query, 200, undefined, 3)).toMatchObject({ total: 0, sessions: [] });
    await request('/' + session.id, 404, undefined, 3);
    const viewed = (await request('/' + session.id, 200, undefined, 2)).session;
    expect(viewed).toMatchObject(detail);
    expect(viewed.attendance[1].status).toBe('present');
    expect((await request('/' + session.id + '/cancel', 200, { reason: 'Unavailable' })).session)
      .toMatchObject({ ...summary, status: 'cancelled' });
  });
});
