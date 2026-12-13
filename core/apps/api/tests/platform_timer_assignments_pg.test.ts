import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { platformDrillComplete, platformDrillStart } from '@cuberoot/shared/platform-drill-state';
import type { PlatformTimerAssignment } from '@cuberoot/shared/platform';
import postgres from 'postgres';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({ db: null as unknown }));
vi.mock('../src/db/connection.js', () => ({ get sql() { return state.db; } }));
vi.mock('../src/utils/recon_helpers.js', () => ({
  requireAuth: async (c: { req: { header(key: string): string } }) => {
    const uid = Number(c.req.header('X-Fixture-User'));
    return { uid, wcaId: `u${uid}`, name: 'Fixture user', isAdmin: uid === 7 };
  },
}));
import { platformRouter } from '../src/platform/http.js';
import { registerCourseRoutes } from '../src/platform/catalog/course-routes.js';
import { registerLessonRoutes } from '../src/platform/catalog/lesson-routes.js';
import { registerPublicRoutes } from '../src/platform/catalog/public-routes.js';
import { registerTimerTaskRoutes } from '../src/platform/learning/timer-task-routes.js';
import { withContinuityScramble } from '../src/platform/learning/lesson-continuity.js';
import { registerEnrollmentRoutes } from '../src/platform/learning/enrollment-routes.js';
import { registerStageRoutes } from '../src/platform/learning/stage-routes.js';
import { registerProgressRoutes } from '../src/platform/learning/progress-routes.js';

const app = platformRouter();
registerCourseRoutes(app);
registerLessonRoutes(app);
registerPublicRoutes(app);
registerTimerTaskRoutes(app);
registerEnrollmentRoutes(app);
registerStageRoutes(app);
registerProgressRoutes(app);
const url = process.env.PLATFORM_LEARNING_TEST_DATABASE_URL;
const browserFixture = process.env.PLATFORM_HOMEWORK_BROWSER_FIXTURE === '1';

describe.skipIf(!url)('timer homework with isolated PostgreSQL', () => {
  const schema = `timer_homework_${randomUUID().replaceAll('-', '')}`;
  let admin: ReturnType<typeof postgres>;
  let db: ReturnType<typeof postgres>;
  const course = randomUUID();
  const lesson = randomUUID();
  const other = randomUUID();
  const original = randomUUID();
  const unlimited = randomUUID();
  const task = { eventId: '333', targetCount: 2, maxMs: 20000 };
  const path = (id: string) => `/learning/lessons/${id}/timer-task`;
  const solve = (ms: number, penalty = 'ok', taskVersion = original) =>
    ({ eventId: '333', ms, penalty, taskVersion, solveId: randomUUID() });
  const dashboard = '/me/lesson-tasks';
  const preference = '/me/practice-event';

  function replay(assignment: PlatformTimerAssignment, ms: number, penalty = 'ok') {
    const { eventId, drill } = assignment.timerTask;
    const scramble = assignment.continuityScramble!;
    const moves: string[] = [];
    for (const move of scramble.split(' ').reverse()) {
      moves.push(move.endsWith('2') ? move : move.endsWith("'") ? move.slice(0, -1) : move + "'");
      const state = platformDrillStart(eventId, [scramble, ...moves].join(' '));
      if (platformDrillComplete(eventId, drill, state)) break;
    }
    const moveTimesMs = moves.map((_, i) => Math.round(ms * i / (moves.length - 1)));
    return { ...solve(ms, penalty, assignment.taskVersion), eventId, drill, trace: { scramble, moves, moveTimesMs, attemptIndex: assignment.attemptCount } };
  }

  async function request(user: number, path: string, body?: object, status = 200, method?: string) {
    const key = body && 'solveId' in body ? String(body.solveId) : randomUUID();
    const response = await app.request(path, {
      method: method ?? (!body ? 'GET' : path === preference ? 'PUT' : 'POST'),
      headers: { 'Content-Type': 'application/json', 'X-Fixture-User': String(user), 'Idempotency-Key': key },
      body: JSON.stringify(body),
    });
    const result = await response.json();
    expect(response.status, JSON.stringify(result)).toBe(status);
    if (status < 400) expect(response.headers.get('Cache-Control')).toBe('private, no-store');
    return result;
  }

  beforeAll(async () => {
    if (!['127.0.0.1', 'localhost'].includes(new URL(url!).hostname)) throw new Error('Explicit loopback PostgreSQL required');
    admin = postgres(url!, { max: 1, onnotice: () => {} });
    await admin.unsafe(`CREATE SCHEMA "${schema}"`);
    db = postgres(url!, { max: 6, onnotice: () => {}, connection: { search_path: schema } });
    state.db = db;
    await db.unsafe(`
      CREATE FUNCTION trg_set_updated_at() RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN NEW.updated_at = NOW(); RETURN NEW; END $$;
      CREATE TABLE app_users (id BIGINT PRIMARY KEY, wca_id TEXT, display_name TEXT);
      CREATE TABLE teacher_directory_entries (id BIGINT PRIMARY KEY, kind TEXT, is_visible BOOLEAN, name_zh TEXT, name_en TEXT);
    `);
    for (const file of [
      '0070_notifications.sql', '0167_platform_core.sql', '0168_platform_account_deletion.sql',
      '0219_platform_lesson_grants.sql', '0220_platform_review_titles.sql', '0244_platform_lesson_covers.sql', '0259_platform_learning_completion.sql',
      '0349_platform_content_reviews.sql', '0350_platform_learning_stage_preferences.sql',
      '0360_platform_lesson_type_and_order.sql', '0361_platform_course_presentation_defaults.sql', '0362_platform_quiz_content_reviews.sql',
      '0397_platform_stage_assessment.sql', '0398_platform_course_working_drafts.sql', '0399_platform_lesson_working_drafts.sql',
      '0401_platform_course_visibility.sql', '0412_platform_timer_assignments.sql', '0413_platform_continuity_metrics.sql',
      '0415_platform_video_publication.sql', '0416_platform_timer_manual_completions.sql', '0417_platform_course_distribution.sql',
    ]) await db.unsafe(readFileSync(new URL(`../migrations/${file}`, import.meta.url), 'utf8'));

    await db.begin(async tx => {
      await tx`ALTER TABLE notifications ADD COLUMN dedupe_key VARCHAR(200)`;
      await tx`INSERT INTO app_users SELECT generate_series(1, 11)`;
      await tx`INSERT INTO platform_courses(id, slug, status, current_revision, published_at, enrollment_mode)
        VALUES (${course}, 'timed-course', 'published', 1, NOW(), 'free')`;
      await tx`INSERT INTO platform_course_revisions(course_id, revision, title_zh, status, content_hash, published_at)
        VALUES (${course}, 1, '测试课程', 'published', decode(repeat('ab',32), 'hex'), NOW())`;
      await tx`INSERT INTO platform_instructors(user_id,display_name_snapshot)
        VALUES (8,'Fixture instructor'),(9,'Fixture author')`;
      await tx`INSERT INTO platform_course_owners(course_id,instructor_id,role)
        SELECT ${course},id,CASE WHEN user_id=9 THEN 'owner' ELSE 'co_instructor' END FROM platform_instructors`;
      for (const [index, id] of [lesson, other].entries()) {
        await tx`INSERT INTO platform_lessons(id, course_id, slug, ordinal, status, current_revision)
          VALUES (${id}, ${course}, ${'lesson-' + index}, ${index}, 'published', 1)`;
        const body = id === lesson
          ? { timerTask: task, timerTaskVersion: original }
          : { timerTask: { ...task, maxMs: null }, timerTaskVersion: unlimited };
        await tx`INSERT INTO platform_lesson_revisions(lesson_id, revision, title_zh, body_zh, status, content_hash, published_at)
          VALUES (${id}, 1, '测试课时', ${tx.json(body)}, 'published', decode(repeat('ab',32), 'hex'), NOW())`;
      }
      await tx`INSERT INTO platform_course_entitlements(user_id, course_id, valid_from)
        SELECT id, ${course}, NOW() FROM app_users WHERE id <> 3 AND id <= 6`;
      await tx`INSERT INTO platform_entitlement_ledger(entitlement_id, entry_type, delta_access, valid_from, lesson_ids, reason, actor_user_id)
        SELECT id, 'grant', 1, NOW(), ARRAY[${lesson}::uuid], 'Single lesson', 1 FROM platform_course_entitlements WHERE user_id = 2`;
    });
  }, 30000);

  afterAll(async () => {
    await db?.end();
    if (admin) {
      await admin.unsafe(`DROP SCHEMA "${schema}" CASCADE`);
      await admin.end();
    }
  });

  // Playwright starts this fixture alone on an ephemeral loopback port. Only the disposable
  // schema above is reachable, and HTTP requests always act as the same learner.
  if (browserFixture) it('browser fixture', async () => {
    const { serve } = await import('@hono/node-server');
    const { registerQuizRoutes } = await import('../src/platform/learning/quiz-routes.js');
    registerQuizRoutes(app);
    await db`UPDATE platform_lessons SET status='archived' WHERE course_id=${course}`;
    const base = { eventId: '333', targetCount: 1, maxMs: null };
    const timerTasks = [
      { ...base, maxMs: 10000, targetCount: 5 },
      { ...base, drill: 'slow', minTps: 3 },
      { ...base, maxMs: 10000, minTps: 5 },
      { ...base, drill: 'cross' }, { ...base, drill: 'f2l' }, { ...base, drill: 'fb' },
      { ...base, eventId: '222', drill: 'face' }, base, { ...base, drill: 'slow', maxGapMs: 500 },
      { ...base, eventId: 'pyram', drill: 'v' }, { ...base, eventId: '444', drill: 'centers' },
      { ...base, drill: 'cross' }, { ...base, drill: 'cross' }, { ...base, drill: 'cross' },
      { ...base, drill: 'eoline' }, { ...base, drill: 'cross', maxMs: 10000 },
      { ...base, drill: 'f2l', maxMs: 10000 }, { ...base, eventId: '444', drill: 'edges' },
      { ...base, eventId: 'pyram', drill: 'v' },
      { ...base, drill: 'f2l', minTps: 3, maxMs: 10000, maxGapMs: 500 },
    ];
    const { lesson: created } = await request(9, `/platform/instructor/courses/${course}/lessons`, {
      status: 'published', titleZh: '专项练习', titleEn: 'Practice',
      slug: 'practice', ordinal: 2, timerTasks,
    }, 201);
    const { lesson: later } = await request(9, `/platform/instructor/courses/${course}/lessons`, {
      status: 'published', titleZh: '后续课时', titleEn: 'Later lesson',
      slug: 'later', ordinal: 3, timerTasks: [base],
    }, 201);
    const { items } = await request(1, path(created.id) + '?all=1');
    const tasks = items.map((item: PlatformTimerAssignment) => withContinuityScramble(item, 3));
    expect(tasks).toHaveLength(timerTasks.length);
    expect((await request(3, dashboard)).items).toEqual([]);
    const router = platformRouter();
    const { promise, resolve, reject } = Promise.withResolvers<void>();
    router.get('/fixture', c => c.json({ courseId: course, lessonId: created.id, laterId: later.id, tasks }));
    router.post('/fixture/close', c => {
      resolve();
      return c.json({ ok: true });
    });
    router.all('*', c => {
      c.req.raw.headers.set('X-Fixture-User', '3');
      return app.fetch(c.req.raw);
    });
    const server = serve({ fetch: router.fetch, hostname: '127.0.0.1', port: 0 }, address => {
      console.log(`HOMEWORK_FIXTURE_READY=${address.port}`);
    });
    server.once('error', reject);
    const timeout = setTimeout(() => reject(new Error('Browser fixture not closed')), 30 * 60_000);
    try {
      await promise;
    } finally {
      clearTimeout(timeout);
      server.close();
    }
  }, 31 * 60_000);
  if (browserFixture) return;

  it('shows untouched lessons immediately on enrollment and completes manually without inventing results', async () => {
    const manual = { taskVersion: original, completionMethod: 'manual' };
    expect((await request(10, dashboard)).items).toEqual([]);
    await request(10, path(lesson), manual, 403);
    await request(10, `/courses/${course}/enrollment`, {}, 201);
    expect((await request(10, dashboard)).items).toMatchObject([
      { lessonId: lesson, qualifiedCount: 0, completionMethod: null }, { lessonId: other, qualifiedCount: 0 },
    ]);
    expect(await db`SELECT 1 FROM platform_lesson_progress WHERE user_id=10`).toHaveLength(0);
    await request(10, path(lesson), { ...manual, userId: 1, qualifiedCount: 2 }, 400);
    await request(10, path(lesson), { ...manual, completionMethod: 'automatic' }, 400);
    await request(10, path(lesson), { ...manual, taskVersion: unlimited }, 409);
    await request(10, path(lesson), solve(10000));
    const [first, second] = await Promise.all([request(10, path(lesson), manual), request(10, path(lesson), manual)]);
    expect(second).toEqual(first);
    const outcome = { completed: true, completionMethod: 'manual', completedAt: expect.any(String), qualifiedCount: 1, attemptCount: 1 };
    expect(first).toMatchObject(outcome);
    expect(first.continuityScramble).toBeUndefined();
    await request(10, path(lesson), solve(10001), 409);
    expect((await request(10, path(lesson) + '?all=1')).items).toEqual([first]);
    expect((await request(10, dashboard)).items).toMatchObject([{ lessonId: other, completed: false }, outcome]);
    expect((await request(1, path(lesson))).completed).toBe(false);
  });

  it('isolates and clears event preferences without altering assessments', async () => {
    await db`INSERT INTO platform_learning_stage_preferences(user_id,stage) VALUES(1,'sub30')`;
    expect(await request(1, preference)).toEqual({ eventId: null });
    await request(1, preference, { eventId: 'invalid' }, 400);
    await request(1, preference, { eventId: '222', userId: 2 });
    expect(await request(2, preference)).toEqual({ eventId: null });
    expect(await request(1, preference)).toEqual({ eventId: '222' });
    await request(1, preference, { eventId: null });
    expect(await request(1, preference)).toEqual({ eventId: null });
    expect((await db`SELECT stage FROM platform_learning_stage_preferences WHERE user_id=1`)[0].stage).toBe('sub30');
  });

  it('keeps manual stage choices and measured scores independent until a newer assessment arrives', async () => {
    const endpoint = '/me/learning-stage';
    const put = (body: object, status = 200) => request(5, endpoint, body, status, 'PUT');
    const assessment = (ms: number, measuredAt: string) => ({
      ao5Ms: ms, measuredAt, solves: Array.from({ length: 5 }, () => ({ ms, penalty: 'ok' })),
    });
    expect(await put({ stage: 'sub20', manual: true })).toEqual({ stage: 'sub20', assessment: null });
    const first = { stage: 'sub60', assessment: assessment(34280, '2026-01-01T00:00:00.000Z') };
    expect(await put(first)).toEqual(first);
    const selected = { stage: 'sub15', assessment: first.assessment };
    expect(await put({ stage: 'sub15', manual: true, userId: 4 })).toEqual(selected);
    expect(await request(4, endpoint)).toEqual({ stage: null, assessment: null });
    await put({ ...first, manual: true }, 400);
    await put({ stage: 'sub30', manual: true, initializeOnly: true }, 400);
    expect(await request(5, endpoint)).toEqual(selected);
    expect(await put({ stage: 'sub30' })).toEqual(selected);
    expect(await put(first)).toEqual(selected);
    const retest = { stage: 'sub30', assessment: assessment(24500, '2026-01-02T00:00:00.000Z') };
    expect(await put(retest)).toEqual(retest);
    expect(await request(5, endpoint)).toEqual(retest);
  });

  it('keeps delisted homework within the current lesson grant, even after a previous trial', async () => {
    const learner = 12;
    await db`INSERT INTO app_users(id) VALUES(${learner})`;
    await db`UPDATE platform_lessons SET access_scope='public' WHERE id=${other}`;
    try {
      await request(learner, path(other), solve(12000, 'ok', unlimited));
      expect((await request(learner, dashboard)).items).toMatchObject([{ lessonId: other, isPublic: true }]);
      await db`UPDATE platform_courses SET is_public=false WHERE id=${course}`;
      expect((await request(learner, dashboard)).items).toEqual([]);
      await request(learner, path(other), undefined, 403);

      const [grant] = await db`INSERT INTO platform_course_entitlements(user_id, course_id, valid_from)
        VALUES(${learner}, ${course}, NOW() - INTERVAL '1 day') RETURNING id`;
      await db`INSERT INTO platform_entitlement_ledger(entitlement_id, entry_type, delta_access, valid_from, lesson_ids, reason, actor_user_id)
        VALUES(${grant.id}, 'grant', 1, NOW(), ARRAY[${lesson}::uuid], 'First lesson only', 1)`;
      const visible = { lessonId: lesson, courseId: course, isPublic: false };
      expect((await request(learner, dashboard)).items).toMatchObject([{ ...visible, qualifiedCount: 0 }]);
      await request(learner, path(other), solve(9000, 'ok', unlimited), 403);
      const result = await request(learner, path(lesson), solve(11000));
      const progress = { ...visible, taskVersion: original, qualifiedCount: 1, attemptCount: 1, completed: false };
      expect(result).toMatchObject(progress);
      expect((await request(learner, dashboard)).items).toMatchObject([progress]);

      await db`UPDATE platform_course_entitlements SET valid_until=NOW() WHERE id=${grant.id}`;
      expect((await request(learner, dashboard)).items).toEqual([]);
      await request(learner, path(lesson), undefined, 403);
    } finally {
      await db`UPDATE platform_courses SET is_public=true WHERE id=${course}`;
      await db`UPDATE platform_lessons SET access_scope='entitled' WHERE id=${other}`;
    }
  });

  it('discovers only covered lessons without activity and rechecks access on replay', async () => {
    expect((await request(2, dashboard)).items).toMatchObject([{ lessonId: lesson, qualifiedCount: 0 }]);
    await db`INSERT INTO platform_lesson_progress(user_id,lesson_id,lesson_revision,status)
      SELECT 2,id,1,'in_progress' FROM platform_lessons`;
    expect((await request(2, dashboard)).items).toMatchObject([{ lessonId: lesson, qualifiedCount: 0 }]);
    await request(2, path(other), undefined, 403);
    await request(2, path(other), solve(18000, 'ok', unlimited), 403);
    await request(3, path(lesson), solve(18000), 403);
    const attempt = solve(18000);
    await request(2, path(lesson), attempt);
    await db`UPDATE platform_course_entitlements SET status='revoked' WHERE user_id=2`;
    await request(2, path(lesson), attempt, 403);
    expect(await request(2, dashboard)).toEqual({ items: [] });
  });

  it('respects lesson previews, active instructors and administrators without a learner grant', async () => {
    await db`UPDATE platform_lessons SET access_scope='public' WHERE id=${lesson}`;
    try {
      for (const user of [3, 7, 8]) await request(user, path(lesson), solve(15000));
    } finally {
      await db`UPDATE platform_lessons SET access_scope='entitled' WHERE id=${lesson}`;
    }
    expect(await request(3, dashboard)).toEqual({ items: [] });
    for (const user of [7, 8]) {
      expect((await request(user, dashboard)).items).toMatchObject([{ lessonId: lesson, qualifiedCount: 1 }]);
      expect(await request(user, path(lesson), solve(13500))).toMatchObject({ completed: true });
    }
    await db`UPDATE platform_course_owners SET status='inactive' WHERE course_id=${course} AND role='co_instructor'`;
    await request(8, path(lesson), undefined, 403);
  });

  it('counts qualifying solves cumulatively and never credits a repeated solve twice', async () => {
    const submit = (body: object, status = 200) => request(1, path(lesson), body, status);
    await submit({ ...solve(10000), eventId: '222' }, 400);
    await submit(solve(0), 400);
    await submit(solve(123, 'dns'), 400);
    await submit(solve(10000, 'ok', randomUUID()), 409);
    const first = solve(18000, '+2');
    const replies = await Promise.all([submit(first), submit(first)]);
    for (const reply of replies) expect(reply).toMatchObject({ attemptCount: 1, qualifiedCount: 1, completed: false });
    await submit({ ...first, ms: 11000 }, 409);
    await db`DELETE FROM platform_idempotency_requests WHERE actor_user_id=1`;
    expect(await submit(first)).toMatchObject({ attemptCount: 1, qualifiedCount: 1 });
    await request(1, path(other), { ...first, taskVersion: unlimited }, 409);
    await submit(solve(12000, 'dnf'));
    expect(await submit({ ...solve(18001, '+2'), qualified: true, qualifiedCount: 2, completed: true }))
      .toMatchObject({ attemptCount: 3, qualifiedCount: 1, completed: false });
    expect(await submit(solve(20000))).toMatchObject({ attemptCount: 4, qualifiedCount: 2, completed: true });
    expect(await submit({ taskVersion: original, completionMethod: 'manual' }))
      .toMatchObject({ attemptCount: 4, qualifiedCount: 2, completionMethod: 'automatic' });
    await submit(solve(10000), 409);
    expect((await request(1, dashboard)).items).toMatchObject([
      { lessonId: other, completed: false }, { lessonId: lesson, completed: true, completionMethod: 'automatic' },
    ]);
    expect(await request(4, path(lesson))).toMatchObject({ attemptCount: 0, qualifiedCount: 0 });
  });

  it('returns current progress when another device has completed the task since a lost response', async () => {
    const first = solve(15000, 'ok', unlimited);
    const endpoint = path(other);
    expect(await request(1, endpoint, first)).toMatchObject({ qualifiedCount: 1, completed: false });
    await request(1, endpoint, solve(16000, 'ok', unlimited));
    const replay = await app.request(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Fixture-User': '1', 'Idempotency-Key': first.solveId },
      body: JSON.stringify(first),
    });
    expect(replay.status).toBe(200);
    expect(replay.headers.get('Idempotency-Replayed')).toBe('true');
    expect(await replay.json()).toMatchObject({ attemptCount: 2, qualifiedCount: 2, completed: true });
  });

  it('serializes the last two qualifying attempts and prioritizes unfinished tasks', async () => {
    const submit = (ms: number) => request(4, path(lesson), solve(ms));
    await request(4, path(other), solve(78000, 'ok', unlimited));
    const counts = await Promise.all([submit(13000), submit(11000)]);
    expect(counts.map(row => row.qualifiedCount).sort()).toEqual([1, 2]);
    expect((await request(4, dashboard)).items).toMatchObject([
      { lessonId: other, qualifiedCount: 1, completed: false },
      { lessonId: lesson, qualifiedCount: 2, completed: true },
    ]);
  });

  it('serializes manual completion against the last solve and preserves the same winner on retries', async () => {
    const endpoint = path(other);
    await request(11, `/courses/${course}/enrollment`, {}, 201);
    await request(11, endpoint, solve(14000, 'ok', unlimited));
    const manual = { taskVersion: unlimited, completionMethod: 'manual' };
    const timed = solve(12000, 'ok', unlimited);
    const race = await Promise.all([manual, timed].map(body => app.request(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Fixture-User': '11', 'Idempotency-Key': 'solveId' in body ? body.solveId : randomUUID() },
      body: JSON.stringify(body),
    })));
    const result = await request(11, endpoint);
    const automatic = result.completionMethod === 'automatic';
    expect(race.map(row => row.status)).toEqual([200, automatic ? 200 : 409]);
    expect(await race[0].json()).toEqual(result);
    expect(result).toMatchObject({ completed: true, completionMethod: automatic ? 'automatic' : 'manual',
      attemptCount: automatic ? 2 : 1, qualifiedCount: automatic ? 2 : 1 });
    expect(await request(11, endpoint, manual)).toEqual(result);
  });

  it('cascades private homework records on account deletion', async () => {
    await request(6, path(lesson), solve(12000));
    await request(6, path(lesson), { taskVersion: original, completionMethod: 'manual' });
    await request(6, preference, { eventId: '333' });
    await db`DELETE FROM app_users WHERE id=6`;
    expect(await db`SELECT 1 FROM platform_timer_assignment_attempts WHERE user_id=6`).toHaveLength(0);
    expect(await db`SELECT 1 FROM platform_timer_manual_completions WHERE user_id=6`).toHaveLength(0);
    expect(await db`SELECT 1 FROM platform_learning_practice_preferences WHERE user_id=6`).toHaveLength(0);
  });

  it('publishes tasks directly, retaining counts through editorial changes but not new rules', async () => {
    const owner = `/platform/instructor/courses/${course}`;
    const submit = { status: 'published' };
    const create = { ...submit, titleZh: '练习', slug: 'practice', ordinal: 2 };
    await request(9, `${owner}/lessons`, { ...create, timerTask: { ...task, targetCount: 0 } }, 400);
    const { lesson: created } = await request(9, `${owner}/lessons`, { ...create, timerTask: task }, 201);
    const endpoint = path(created.id);
    const edit = async (changes: object) => (await request(9, `${owner}/lessons/${created.id}`,
      { ...submit, ...changes }, 200, 'PATCH')).lesson;
    expect(created.status).toBe('published');
    const initial = await request(5, endpoint);
    expect(initial).toMatchObject({ timerTask: task, qualifiedCount: 0 });
    const { lesson: classroom } = await request(5, `/platform/courses/${course}/lessons/${created.id}`);
    expect(classroom.timerTask).toEqual(task);
    expect(classroom.timerTasks).toEqual([task]);
    expect(classroom.bodyZh).toEqual({});
    const first = solve(13000, 'ok', initial.taskVersion);
    await request(5, endpoint, first);
    await edit({ titleZh: '新版', bodyZh: { markdown: '新内容' } });
    const unchanged = { titleZh: '新版', taskVersion: initial.taskVersion, qualifiedCount: 1 };
    expect(await request(5, endpoint)).toMatchObject(unchanged);
    const replacement = { ...task, targetCount: 5 };
    await edit({ status: 'working_draft', timerTask: replacement });
    await edit({ timerTask: task, bodyZh: { markdown: '修订正文，目标不变' } });
    expect(await request(5, endpoint)).toMatchObject(unchanged);
    await edit({ status: 'working_draft', timerTask: replacement });
    expect(await request(5, endpoint)).toMatchObject(unchanged);
    await edit({ timerTask: replacement });
    await request(5, endpoint, first, 409);
    const updated = (await request(5, dashboard)).items.filter((item: { lessonId: string }) => item.lessonId === created.id);
    expect(updated).toMatchObject([{ lessonId: created.id, timerTask: replacement, qualifiedCount: 0 }]);
    expect(updated[0].taskVersion).not.toBe(initial.taskVersion);
    const recordSolve = (ms: number, penalty = 'ok') => request(5, endpoint, solve(ms, penalty, updated[0].taskVersion));
    await recordSolve(19400);
    await recordSolve(18000, '+2');
    expect(await recordSolve(20001)).toMatchObject({ qualifiedCount: 2, completed: false });
    await recordSolve(16000, 'dnf');
    await recordSolve(20000);
    await recordSolve(19000);
    expect(await recordSolve(18001, '+2')).toMatchObject({ qualifiedCount: 4, completed: false });
    await recordSolve(19500);
    expect((await request(5, dashboard)).items).toMatchObject([
      { lessonId: lesson }, { lessonId: other }, { lessonId: created.id, attemptCount: 8, qualifiedCount: 5, completed: true },
    ]);
    await edit({ timerTask: null });
    await request(5, endpoint, undefined, 404);
    expect((await request(5, dashboard)).items).toMatchObject([{ lessonId: lesson }, { lessonId: other }]);
  });

  it('checks the assigned drill and replays actual slow solves with independent gap and rate limits', async () => {
    const owner = `/platform/instructor/courses/${course}/lessons`;
    const draft = { status: 'published' };
    const slow = { ...task, maxMs: null, drill: 'slow', maxTps: 2, maxGapMs: 1000 };
    const create = { ...draft, titleZh: '连贯练习', slug: 'slow-turns', ordinal: 3 };
    await request(9, owner, { ...create, timerTask: { ...slow, maxGapMs: 490 } }, 400);
    await request(9, owner, { ...create, timerTask: { ...task, drill: 'edges' } }, 400);
    const { lesson: created } = await request(9, owner, { ...create, timerTask: slow }, 201);
    const endpoint = path(created.id);
    const first = await request(5, endpoint);
    expect(first.timerTask).toEqual(slow);
    const run = (scramble: string, gap: number, lastGap = gap) => {
      const moves = scramble.split(' ').reverse().map(move => move.endsWith('2') ? move : move.endsWith("'") ? move.slice(0, -1) : move + "'");
      const moveTimesMs = moves.map((_, i) => i * gap);
      moveTimesMs[moves.length - 1] += lastGap - gap;
      return { ...solve(moveTimesMs.at(-1)!, 'ok', first.taskVersion), drill: 'slow', trace: { scramble, moves, moveTimesMs } };
    };
    await request(5, endpoint, solve(12000, 'ok', first.taskVersion), 400);
    const recovered = run(first.continuityScramble, 600);
    await request(5, endpoint, { ...recovered, trace: { ...recovered.trace, estimatedTime: true } }, 400);
    const malformed = run(first.continuityScramble, 600);
    malformed.trace.moves[0] = 'X';
    await request(5, endpoint, malformed, 400);
    const unfinished = run(first.continuityScramble, 600);
    unfinished.trace.moves[0] = unfinished.trace.moves[0] === 'D' ? 'U' : 'D';
    await request(5, endpoint, unfinished, 400);
    const fast = run(first.continuityScramble, 499);
    const second = await request(5, endpoint, fast);
    expect(second).toMatchObject({ qualifiedCount: 0, attemptCount: 1 });
    expect(second.continuityScramble).not.toBe(first.continuityScramble);
    await request(5, endpoint, run(first.continuityScramble, 600), 409);
    const third = await request(5, endpoint, run(second.continuityScramble, 600, 1001));
    expect(third).toMatchObject({ qualifiedCount: 0, attemptCount: 2 });
    const next = run(third.continuityScramble, 500);
    const fourth = await request(5, endpoint, next);
    expect(fourth).toMatchObject({ qualifiedCount: 1, attemptCount: 3 });
    expect(await request(5, endpoint, next)).toMatchObject({ qualifiedCount: 1, attemptCount: 3 });
    const final = await request(5, endpoint, run(fourth.continuityScramble, 1000));
    expect(final).toMatchObject({ completed: true, qualifiedCount: 2, attemptCount: 4 });
    expect(final.continuityScramble).toBeUndefined();
    await db`DELETE FROM platform_idempotency_requests WHERE actor_user_id=5`;
    expect(await request(5, endpoint, next)).toMatchObject({ qualifiedCount: 2, attemptCount: 4, completed: true });
    const change = async (timerTask: object) => {
      const result = await request(9, owner + '/' + created.id, { ...draft, timerTask }, 200, 'PATCH');
      expect(result.lesson.status).toBe('published');
      return request(5, endpoint);
    };
    const changed = await change({ ...slow, maxTps: 2.1 });
    expect(changed.qualifiedCount).toBe(0);
    const oll = await change({ ...task, drill: 'oll' });
    const attempt = solve(15700, 'ok', oll.taskVersion);
    await request(5, endpoint, { ...attempt, drill: 'pll' }, 400);
    const ordinary = await request(5, endpoint, { ...attempt, drill: 'oll' });
    expect(ordinary).toMatchObject({ qualifiedCount: 1, attemptCount: 1 });
    expect(await request(5, endpoint, replay(ordinary, 1200))).toMatchObject({ qualifiedCount: 2, completed: true });
    const pll = await change({ ...task, drill: 'pll' });
    expect(pll.taskVersion).not.toBe(oll.taskVersion);
    expect(pll.qualifiedCount).toBe(0);
  });

  it('replays full, TPS-only and time + TPS solves and stops at the first selected step', async () => {
    const owner = `/platform/instructor/courses/${course}/lessons`;
    const draft = { status: 'published' };
    const rule = { eventId: '333', targetCount: 1, maxMs: null };
    const rules = [
      { ...rule, maxMs: 10000, targetCount: 5 }, { ...rule, drill: 'slow', minTps: 1 },
      { ...rule, maxMs: 7800, minTps: 3 }, { ...rule, drill: 'slow', maxMs: 7800, minTps: 3 },
      ...['cross', 'f2l', 'fb', 'eoline'].map(drill => ({ ...rule, drill, minTps: 1, maxGapMs: 500, maxMs: 5000 })),
      { ...rule, eventId: '222', drill: 'face' }, { ...rule, eventId: '444', drill: 'centers' },
      { ...rule, eventId: 'pyram', drill: 'v' },
    ];
    const { lesson: created } = await request(9, owner, { ...draft, titleZh: '转动练习', slug: 'replays', ordinal: 7, timerTasks: rules }, 201);
    const endpoint = path(created.id);
    const all = async (): Promise<PlatformTimerAssignment[]> => (await request(5, endpoint + '?all=1')).items;
    const submit = (task: PlatformTimerAssignment, ms: number, penalty?: string) => request(5, endpoint, replay(task, ms, penalty));
    const rows = await all();
    expect(rows.map(row => row.timerTask)).toEqual(rules);
    let full = rows[0];
    const wrongRound = replay(full, 7000);
    wrongRound.trace.attemptIndex++;
    await request(5, endpoint, wrongRound, 409);
    for (const [ms, penalty, expected] of [
      [8000, '+2', 1], [10001, 'ok', 1], [8001, '+2', 1], [5000, 'dnf', 1], [10000, 'ok', 2],
      [9000, 'ok', 3], [9000, 'ok', 4], [9000, 'ok', 5],
    ] as const) {
      full = await submit(full, ms, penalty);
      expect(full).toMatchObject({ qualifiedCount: expected, completed: expected === 5 });
    }
    const slow = await submit(rows[1], 19001);
    expect(slow.qualifiedCount).toBe(0);
    expect(await submit(slow, 19000)).toMatchObject({ completed: true, attemptCount: 2 });
    for (const combined of rows.slice(2, 4)) {
      await request(5, endpoint, { ...replay(combined, 7600), selfQualified: true }, 400);
      const lowRate = await submit(combined, 7600);
      expect(lowRate.qualifiedCount).toBe(0);
      const overtime = await submit(lowRate, 5801, '+2');
      expect(overtime.qualifiedCount).toBe(0);
      expect(await submit(overtime, 5800, '+2')).toMatchObject({ completed: true, attemptCount: 3 });
    }
    for (const step of rows.slice(4)) {
      const late = replay(step, 400);
      late.trace.moves.push('U', "U'");
      late.trace.moveTimesMs.push(450, 500);
      await request(5, endpoint, { ...late, ms: 500 }, 400);
      expect(await submit(step, 400)).toMatchObject({ completed: true, attemptCount: 1, completionMethod: 'automatic' });
    }
    const replacement = rules.map((row, i) => i === 2 ? { ...row, minTps: 4 } : row);
    await request(9, owner + '/' + created.id, { ...draft, timerTasks: replacement }, 200, 'PATCH');
    const changed = await all();
    expect(changed[2].taskVersion).not.toBe(rows[2].taskVersion);
    expect(changed[2]).toMatchObject({ attemptCount: 0, completed: false, completionMethod: null });
    expect(changed[3]).toMatchObject({ taskVersion: rows[3].taskVersion, completed: true });
  });

  it('accepts untethered step times with penalties, but still verifies supplied telemetry', async () => {
    const timerTasks = [
      ['333', 'cross'], ['333', 'f2l'], ['444', 'edges'], ['pyram', 'v'], ['666', 'oll-parity'], ['222', 'face'],
    ].map(([eventId, drill]) => ({ eventId, drill, targetCount: 1, maxMs: 10000 }));
    const { lesson: created } = await request(9, `/platform/instructor/courses/${course}/lessons`, {
      status: 'published', titleZh: '手动计时', slug: 'manual-timing', ordinal: 14,
      timerTasks: [...timerTasks, { ...task, minTps: 2, targetCount: 1 }],
    }, 201);
    const endpoint = path(created.id);
    const { items } = await request(5, endpoint + '?all=1');
    for (const { timerTask: rule, taskVersion } of items.slice(0, -1)) {
      const result = (ms: number, penalty: string) => ({ ...solve(ms, penalty, taskVersion), eventId: rule.eventId, drill: rule.drill });
      await request(5, endpoint, { ...result(100, 'ok'), trace: {} }, 400);
      expect(await request(5, endpoint, result(500, 'dnf'))).toMatchObject({ qualifiedCount: 0 });
      expect(await request(5, endpoint, result(8001, '+2'))).toMatchObject({ qualifiedCount: 0 });
      expect(await request(5, endpoint, result(8000, '+2'))).toMatchObject({ qualifiedCount: 1, completed: true });
    }
    const tps = items.at(-1);
    const timed = await request(5, endpoint, solve(2000, 'ok', tps.taskVersion));
    expect(timed).toMatchObject({ attemptCount: 1, qualifiedCount: 0, completed: false });
    const packet = replay(timed, 4000);
    packet.trace.moveTimesMs[2] = packet.trace.moveTimesMs[1];
    expect(await request(5, endpoint, { ...packet, trace: { ...packet.trace, estimatedTime: true } }))
      .toMatchObject({ completed: true, qualifiedCount: 1 });
  });

  it('accepts ordinary self-assessment without synthesizing telemetry and enforces penalties on both modes', async () => {
    const rules = [
      { ...task, maxMs: null, drill: 'slow', maxTps: 3, maxGapMs: 500 },
      { ...task, drill: 'f2l', minTps: 3 },
      { ...task, eventId: '444', drill: 'centers', maxGapMs: 500 },
    ];
    const { lesson: created } = await request(9, `/platform/instructor/courses/${course}/lessons`, {
      status: 'published', titleZh: '自行判断', slug: 'self-report', ordinal: 18, timerTasks: rules,
    }, 201);
    const endpoint = path(created.id);
    const { items } = await request(5, endpoint + '?all=1');
    for (const { timerTask: rule, taskVersion } of items) {
      const attempt = (selfQualified: boolean, ms = 5000, penalty = 'ok') =>
        ({ ...solve(ms, penalty, taskVersion), eventId: rule.eventId, drill: rule.drill, selfQualified });
      await request(5, endpoint, { ...attempt(true), selfQualified: 'true' }, 400);
      await request(5, endpoint, { ...attempt(true), trace: {} }, 400);
      const first = attempt(true);
      const started = await request(5, endpoint, first);
      expect(started).toMatchObject({ attemptCount: 1, qualifiedCount: 1, selfReportedCount: 1, completed: false });
      expect(await request(5, endpoint, first)).toEqual(started);
      expect(await request(5, endpoint, attempt(false))).toMatchObject({ attemptCount: 2, qualifiedCount: 1 });
      expect(await request(5, endpoint, attempt(true, 5000, 'dnf'))).toMatchObject({ qualifiedCount: 1 });
      if (rule.maxMs) expect(await request(5, endpoint, attempt(true, 18001, '+2'))).toMatchObject({ qualifiedCount: 1 });
      const finished = { completed: true, qualifiedCount: 2, selfReportedCount: 2 };
      expect(await request(5, endpoint, attempt(true, 18000, '+2'))).toMatchObject(finished);
      expect(await request(5, endpoint + '?taskVersion=' + taskVersion)).toMatchObject(finished);
      expect(await db`SELECT move_count, longest_gap_ms, trace_digest FROM platform_timer_assignment_attempts
        WHERE solve_id=${first.solveId}`).toMatchObject([{ move_count: null, longest_gap_ms: null, trace_digest: null }]);
    }
  });

  it('tracks duplicate goals independently through drafts, reorder, replacement and removal', async () => {
    const owner = `/platform/instructor/courses/${course}`;
    const submit = { status: 'published' };
    const create = { ...submit, titleZh: '组合练习', slug: 'combined', ordinal: 4 };
    const slow = { ...task, drill: 'slow', maxMs: null, maxGapMs: 1000, maxTps: 2 };
    for (const timerTasks of [task, [task, null], Array(21).fill(task)]) {
      await request(9, owner + '/lessons', { ...create, timerTasks }, 400);
    }
    const rules = [task, task, slow, slow];
    const { lesson: created } = await request(9, owner + '/lessons', {
      ...create, timerTasks: [{ ...task, taskVersion: original }, ...rules.slice(1)],
      bodyZh: { markdown: '正文', timerTask: task, timerTaskVersion: original, timerTasks: [] },
    }, 201);
    const endpoint = path(created.id);
    const all = () => request(5, endpoint + '?all=1').then(row => row.items);
    const edit = async (changes: object) => (await request(9, `${owner}/lessons/${created.id}`,
      { ...submit, ...changes }, 200, 'PATCH')).lesson;
    await request(3, endpoint + '?all=1', undefined, 403);
    await request(5, endpoint + '?taskVersion=invalid', undefined, 400);
    const { lesson: classroom } = await request(5, `/platform/courses/${course}/lessons/${created.id}`);
    expect(classroom.timerTasks).toEqual(rules);
    expect(classroom.timerTask).toEqual(task);
    expect(classroom.bodyZh).toEqual({ markdown: '正文' });
    const initial = await all();
    expect(initial).toMatchObject(rules.map((timerTask, taskIndex) => ({
      timerTask, taskIndex, taskCount: 4, qualifiedCount: 0, completedAt: null, courseTitleZh: '测试课程', courseTitleEn: '',
    })));
    const versions = initial.map((item: { taskVersion: string }) => item.taskVersion);
    expect(new Set(versions).size).toBe(4);
    expect(versions).not.toContain(original);
    expect(await request(5, endpoint)).toEqual(initial[0]);
    expect(await request(5, endpoint + '?taskVersion=' + versions[1])).toEqual(initial[1]);
    expect(initial[2].continuityScramble).toBeTruthy();
    expect(initial[2].continuityScramble).not.toBe(initial[3].continuityScramble);
    const first = solve(13000, 'ok', versions[0]);
    const second = solve(13000, 'ok', versions[1]);
    await Promise.all([request(5, endpoint, first), request(5, endpoint, second)]);
    await request(5, endpoint, { ...first, taskVersion: versions[1] }, 409);
    const { completedAt } = await request(5, endpoint, solve(14000, 'ok', versions[0]));
    expect(completedAt).toEqual(expect.any(String));
    const fromDashboard = (await request(5, dashboard)).items.filter((row: { lessonId: string }) => row.lessonId === created.id);
    expect(fromDashboard).toMatchObject([
      { taskIndex: 1, qualifiedCount: 1, completedAt: null }, { taskIndex: 2 }, { taskIndex: 3 },
      { taskIndex: 0, qualifiedCount: 2, completed: true, completedAt },
    ]);

    const expanded = [slow, task, task, slow, task];
    await edit({ status: 'working_draft', timerTasks: expanded });
    const review = (await request(9, owner)).course.lessons.find((row: { id: string }) => row.id === created.id);
    expect(review.timerTasks).toMatchObject(expanded);
    expect(review.editStatus).toBe('draft');
    expect(review.bodyZh).toEqual({ markdown: '正文' });
    expect((await all()).map((item: PlatformTimerAssignment) => item.timerTask)).toEqual(rules);
    expect(await all()).toHaveLength(4);
    await edit({});
    await edit({ titleZh: '改名' });
    const reordered = await all();
    expect(reordered).toMatchObject([
      { taskVersion: versions[2], continuityScramble: initial[2].continuityScramble },
      { taskVersion: versions[0], qualifiedCount: 2, completedAt },
      { taskVersion: versions[1], qualifiedCount: 1 },
      { taskVersion: versions[3], continuityScramble: initial[3].continuityScramble },
      { qualifiedCount: 0, completedAt: null },
    ]);
    expect(versions).not.toContain(reordered[4].taskVersion);
    const changed = { ...task, targetCount: 3 };
    await edit({ timerTasks: [slow, task, changed] });
    expect(await all()).toMatchObject([
      { taskVersion: versions[2] }, { taskVersion: versions[0], completedAt },
      { timerTask: changed, qualifiedCount: 0, completedAt: null },
    ]);
    await request(5, endpoint + '?taskVersion=' + versions[1], undefined, 409);
    await request(5, endpoint, second, 409);
    await edit({ timerTask: null });
    expect(await all()).toMatchObject([{ taskVersion: versions[0], completedAt }, { timerTask: changed }]);
    await edit({ timerTasks: [] });
    expect(await all()).toEqual([]);
    await request(5, endpoint, undefined, 404);
  });

  it('keeps the chosen duplicate when an earlier task is edited, restored, inserted or removed', async () => {
    const owner = `/platform/instructor/courses/${course}`;
    const submit = { status: 'published' };
    const { lesson: created } = await request(9, owner + '/lessons', {
      ...submit, titleZh: '同目标作业', slug: 'duplicates', ordinal: 5, timerTasks: [task, task],
    }, 201);
    const edit = async (changes: object, status = 200) => (await request(9, `${owner}/lessons/${created.id}`,
      { ...submit, ...changes }, status, 'PATCH')).lesson;
    const publish = (changes: object) => edit(changes);
    const managed = async (id = created.id) =>
      (await request(9, owner)).course.lessons.find((row: { id: string }) => row.id === id);
    const endpoint = path(created.id);
    const all = () => request(5, endpoint + '?all=1').then(row => row.items);
    const initial = await managed();
    expect(initial.timerTasksRevision).toMatch(/^[0-9a-f]{64}$/);
    const [first, second] = initial.timerTasks;
    const [a, b] = await all();
    expect(initial.timerTask).toEqual(task);
    expect(first.taskKey).toMatch(/^[0-9a-f]{64}$/);
    expect(first.taskKey).not.toBe(second.taskKey);
    expect(first).not.toHaveProperty('taskVersion');
    expect(a.timerTask).toEqual(task);
    await request(5, endpoint, solve(14000, 'ok', b.taskVersion));
    await edit({ timerTasks: [first, first] }, 400);
    await edit({ timerTasks: [(await managed(lesson)).timerTasks[0]] }, 409);
    const changed = { ...first, targetCount: 8 };
    await edit({ status: 'working_draft', timerTasks: [changed, second] });
    const draft = await managed();
    expect(draft.timerTasks).toEqual([changed, second]);
    expect(draft.editStatus).toBe('draft');
    expect(await all()).toMatchObject([{ taskVersion: a.taskVersion }, { taskVersion: b.taskVersion }]);
    expect(draft.timerTasksRevision).not.toBe(initial.timerTasksRevision);
    await publish({ titleZh: '恢复后的作业', timerTasks: [{ ...draft.timerTasks[0], ...task }, second] });
    const retained = { taskVersion: b.taskVersion, qualifiedCount: 1 };
    expect(await all()).toMatchObject([{ taskVersion: a.taskVersion }, retained]);

    await publish({ timerTasks: [changed, second] });
    expect((await all())[0].taskVersion).not.toBe(a.taskVersion);
    expect((await all())[1]).toMatchObject(retained);
    await publish({ timerTasks: [second] });
    expect(await all()).toMatchObject([retained]);
    expect((await managed()).timerTasks).toEqual([second]);
    await publish({ timerTasks: [task, second] });
    const added = await all();
    expect(added).toMatchObject([{ qualifiedCount: 0 }, retained]);
    expect(added[0].taskVersion).not.toBe(b.taskVersion);
    const [inserted] = (await managed()).timerTasks;
    await publish({ timerTasks: [second, inserted] });
    expect(await all()).toMatchObject([retained, { taskVersion: added[0].taskVersion }]);
    await publish({ timerTasks: [inserted, second] });
    await publish({ timerTask: null });
    expect(await all()).toMatchObject([retained]);
    const { lesson: classroom } = await request(5, `/platform/courses/${course}/lessons/${created.id}`);
    expect(classroom.timerTasks).toEqual([task]);
    expect(classroom).not.toHaveProperty('timerTasksRevision');
    expect(classroom.bodyZh).toEqual({});
  });

  it('checks the editable task revision under lock without blocking unrelated title edits', async () => {
    const owner = `/platform/instructor/courses/${course}`;
    const { lesson: created } = await request(9, owner + '/lessons', {
      status: 'published', titleZh: '保存测试', slug: 'task-revision', ordinal: 6,
    }, 201);
    const managed = async () => (await request(9, owner)).course.lessons.find((row: { id: string }) => row.id === created.id);
    const { timerTasksRevision } = await managed();
    expect(timerTasksRevision).toMatch(/^[0-9a-f]{64}$/);
    const route = `${owner}/lessons/${created.id}`;
    const draft = { status: 'working_draft', timerTasksRevision };
    const edits = [1, 2].map(targetCount => app.request(route, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'X-Fixture-User': '9', 'Idempotency-Key': randomUUID() },
      body: JSON.stringify({ ...draft, timerTasks: [{ ...task, targetCount }] }),
    }));
    const replies = await Promise.all(edits);
    expect(replies.map(reply => reply.status).sort()).toEqual([200, 409]);
    const failed = replies.find(reply => reply.status === 409)!;
    expect(await failed.json()).toMatchObject({ error: { details: { reason: 'lesson_tasks_conflict' } } });
    const winner = await managed();
    expect(winner.timerTasks[0].targetCount).toBe(replies.findIndex(reply => reply.status === 200) + 1);
    expect(winner.timerTasksRevision).not.toBe(timerTasksRevision);
    await request(9, route, { ...draft, timerTasks: [] }, 409, 'PATCH');
    await request(9, route, { ...draft, titleZh: '只改标题' }, 200, 'PATCH');
    const updated = await managed();
    expect(updated.timerTasksRevision).toBe(winner.timerTasksRevision);
    expect(updated.timerTasks).toEqual(winner.timerTasks);
    await request(9, route, { ...draft, timerTasks: [], timerTasksRevision: updated.timerTasksRevision }, 200, 'PATCH');
    expect((await managed()).timerTasks).toEqual([]);
  });

  it('rejects new attempts even for administrators if the course is archived', async () => {
    await db`UPDATE platform_courses SET status='archived', archived_at=NOW() WHERE id=${course}`;
    try {
      await request(7, path(lesson), solve(10000), 404);
      expect(await request(7, dashboard)).toEqual({ items: [] });
    } finally {
      await db`UPDATE platform_courses SET status='published', archived_at=NULL WHERE id=${course}`;
    }
  });
});
