import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { PlatformTimerAssignment } from '@cuberoot/shared/platform';
import { platformDrillComplete, platformDrillStart } from '@cuberoot/shared/platform-drill-state';
import { app, sql, socket, migration, initializeTeachingDatabase, closeTeachingDatabase } from './fixtures/teaching_pg';

const org = randomUUID();
const group = randomUUID();
const student = randomUUID();
const outside = randomUUID();
const assignments = '/training/assignments';
const smartCubeTask = { eventId: '333', targetCount: 2, maxMs: 15000, minTps: 0.1, maxGapMs: 3000 };
const input = {
  presetSource: 'timer', smartCubeTask, expectedCount: 2, title: 'Two solves', instructions: 'Practice',
  scheduleKind: 'daily', startsAt: new Date(Date.now() - 60000).toISOString(), endsAt: null,
  groupIds: [group], studentIds: [student], goals: [],
};

async function api(path: string, user: number, status: number, body?: object) {
  const response = await app.request('/teaching/organizations/school' + path, {
    method: body ? 'POST' : 'GET', body: JSON.stringify(body),
    headers: { 'Content-Type': 'application/json', 'X-Actor': String(user), 'Idempotency-Key': randomUUID() },
  });
  const result = await response.json();
  expect(response.status, path + ' ' + JSON.stringify(result.error)).toBe(status);
  return result;
}

function solve(task: PlatformTimerAssignment, ms: number) {
  const scramble = task.continuityScramble!;
  const moves: string[] = [];
  for (const move of scramble.split(' ').reverse()) {
    moves.push(move.endsWith('2') ? move : move.endsWith("'") ? move.slice(0, -1) : move + "'");
    if (platformDrillComplete('333', task.timerTask.drill, platformDrillStart('333', [scramble, ...moves].join(' ')))) break;
  }
  const moveTimesMs = moves.map((_, i) => Math.round(ms * i / (moves.length - 1)));
  return { ms, solveId: randomUUID(), taskVersion: task.taskVersion, trace: { scramble, moves, moveTimesMs, attemptIndex: task.attemptCount } };
}

describe.skipIf(!socket)('smart cube training on isolated PostgreSQL', () => {
  afterAll(closeTeachingDatabase);
  beforeAll(async () => {
    await initializeTeachingDatabase();
    await migration('0426_teaching_session_groups');
    await migration('0427_teaching_campus_scope');
    await migration('0428_teaching_group_invites');
    await migration('0429_teaching_direct_booking');
    await migration('0432_teaching_optional_campus');
    const campus = randomUUID();
    await sql.begin(async tx => {
      await tx`INSERT INTO organizations (id,slug,name) VALUES (${org},'school','School')`;
      await tx`INSERT INTO organization_members (organization_id,user_id,role,joined_at) VALUES
        (${org},1,'owner',NOW()),(${org},2,'teacher',NOW()),(${org},3,'assistant',NOW()),(${org},4,'teacher',NOW())`;
      await tx`INSERT INTO teaching_campuses (id,organization_id,name) VALUES (${campus},${org},'North')`;
      await tx`INSERT INTO teaching_member_campuses (organization_id,user_id,campus_id) VALUES (${org},2,${campus})`;
      await tx`INSERT INTO teaching_groups (id,organization_id,campus_id,name) VALUES (${group},${org},${campus},'A')`;
      await tx`INSERT INTO teacher_assignments (organization_id,teacher_user_id,teacher_user_id_snapshot,
        teacher_display_name_snapshot,teacher_role_snapshot,group_id,effective_from)
        VALUES (${org},2,2,'Teacher','teacher',${group},NOW())`;
      await tx`INSERT INTO student_profiles (id,organization_id,display_name) VALUES
        (${student},${org},'Learner'),(${outside},${org},'Individual')`;
      await tx`UPDATE student_profiles SET account_user_id=6, account_linked_at=NOW() WHERE id=${student}`;
      await tx`UPDATE student_profiles SET account_user_id=7, account_linked_at=NOW() WHERE id=${outside}`;
      await tx`INSERT INTO student_group_memberships (organization_id,group_id,student_id,effective_from)
        VALUES (${org},${group},${student},NOW())`;
    });
  });

  it('allows built-in exercises within scope, never arbitrary template writes or inconsistent counts', async () => {
    await api(assignments, 3, 403, input);
    await api(assignments, 4, 404, input);
    await api(assignments, 2, 404, { ...input, studentIds: [outside] });
    await api('/training/templates', 2, 403, { name: 'Custom', description: '' });
    await api(assignments, 2, 400, { ...input, expectedCount: 3 });
    await api(assignments, 2, 400, { ...input, smartCubeTask: { ...smartCubeTask, eventId: '444' } });
    await api(assignments, 2, 400, { ...input, smartCubeTask: { ...smartCubeTask, minTps: 5, maxTps: 3 } });
    await api(assignments, 2, 400, { ...input, templateVersionId: randomUUID() });
    for (const presetSource of ['predict', 'alg-trainer', 'timer']) {
      await api(assignments, 2, 201, { ...input, groupIds: [], presetSource, smartCubeTask: undefined });
    }
    expect((await api('/training/templates', 2, 200)).total).toBe(0);
    const draft = await api(assignments, 1, 201, { ...input, groupIds: [], studentIds: [outside] });
    await api(assignments + '/' + draft.assignment.id + '/publish', 1, 200, { expectedRevision: draft.draftRevision });
    await api('/me' + assignments + '/' + draft.assignment.id + '/smart-cube', 7, 200);
  });

  it('publishes individual step practice with a deadline and credits the first matching position', async () => {
    const rule = { eventId: '333', drill: 'cross', targetCount: 1, maxMs: null };
    const draft = await api(assignments, 2, 201, {
      ...input, scheduleKind: 'once', expectedCount: 1, groupIds: [], smartCubeTask: rule,
      endsAt: new Date(Date.now() + 3600000).toISOString(),
    });
    const path = assignments + '/' + draft.assignment.id;
    await api(path + '/publish', 2, 200, { expectedRevision: draft.draftRevision });
    const practice = '/me' + path + '/smart-cube';
    const { task } = await api(practice, 6, 200);
    expect(task.timerTask).toEqual(rule);
    const attempt = solve(task, 5000);
    await api(practice, 6, 409, { ...attempt, taskVersion: 'previous' });
    expect((await api(practice, 6, 200, attempt)).task).toMatchObject({ qualifiedCount: 1, completed: true });
    expect((await api('/me' + assignments, 6, 200)).assignments).toContainEqual(expect.objectContaining({
      assignment: expect.objectContaining({ id: draft.assignment.id }), target: expect.objectContaining({ evidenceCount: '1' }),
    }));
  });

  it('freezes overlapping recipients, replays traces, counts only passing solves once and reports progress', async () => {
    const draft = await api(assignments, 2, 201, input);
    const path = assignments + '/' + draft.assignment.id;
    const practice = '/me' + path + '/smart-cube';
    await api(practice, 6, 404);
    await api(path + '/publish', 2, 200, { expectedRevision: draft.draftRevision });
    expect((await api(path + '/targets?targetKind=student', 2, 200)).total).toBe(1);
    await api(practice, 7, 404);
    const { task } = await api(practice, 6, 200);
    expect(task).toMatchObject({ timerTask: smartCubeTask, attemptCount: 0, qualifiedCount: 0 });
    const missed = solve(task, 16000);
    await api(practice, 6, 400, { ...missed, trace: undefined });
    await api(practice, 6, 409, { ...missed, trace: { ...missed.trace, scramble: 'R U' } });
    await api(practice, 6, 400, { ...missed, trace: { ...missed.trace, estimatedTime: true } });
    await api('/me/training/evidence', 6, 404, {
      schemaVersion: 1, source: 'timer', sourceEventId: randomUUID(), activity: 'solve', durationMs: 12345,
      occurredAt: new Date().toISOString(), metrics: { success: true, resultMs: 12345 },
      payloadVersion: 1, assignmentIds: [draft.assignment.id],
    });
    const second = (await api(practice, 6, 200, missed)).task;
    expect(second).toMatchObject({ attemptCount: 1, qualifiedCount: 0 });
    await api(practice, 6, 409, { ...missed, solveId: randomUUID() });
    const pass = solve(second, 10000);
    const results = await Promise.all([api(practice, 6, 200, pass), api(practice, 6, 200, pass)]);
    expect(results[0].task).toMatchObject({ qualifiedCount: 1, attemptCount: 2, completed: false });
    expect(results[1].task).toEqual(results[0].task);
    const final = solve(results[0].task, 11000);
    expect((await api(practice, 6, 200, final)).task).toMatchObject({ qualifiedCount: 2, completed: true });
    expect((await api(practice, 6, 200)).task).toMatchObject({ qualifiedCount: 2, completed: true });
    expect((await api(path + '/daily', 2, 200)).rows).toMatchObject([{ count: 2, completed: true }]);
    const records = await api(path + '/targets/' + student + '/evidence', 2, 200);
    expect(records.total).toBe(2);
    expect(records.evidence[0]).toMatchObject({
      trustLevel: 'server_challenge_recomputed', smartCubeAttempt: { moveCount: final.trace.moves.length },
    });
    await sql`UPDATE student_profiles SET account_user_id = NULL WHERE id = ${student}`;
    await sql`UPDATE student_profiles SET account_user_id = 8, account_linked_at = NOW() WHERE id = ${student}`;
    await api(practice, 6, 404);
    expect((await api(practice, 8, 200)).task).toMatchObject({ qualifiedCount: 2, completed: true });
    await api(path + '/close', 2, 200, {});
    await api(practice, 8, 404);
  });
});
