import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import type { PlatformSkillProfile } from '@cuberoot/shared/platform';
import postgres from 'postgres';
import { expect, it, vi } from 'vitest';
import { platformRouter } from '../src/platform/http.js';
import { registerPublicRoutes } from '../src/platform/catalog/public-routes.js';
import { registerQuizRoutes } from '../src/platform/learning/quiz-routes.js';
import { registerProgressRoutes } from '../src/platform/learning/progress-routes.js';
import { registerSkillRoutes } from '../src/platform/learning/skill-routes.js';
import { registerTimerTaskRoutes } from '../src/platform/learning/timer-task-routes.js';
import { registerEntryRoutes } from '../src/platform/learning/entry-routes.js';
import { registerEnrollmentRoutes } from '../src/platform/learning/enrollment-routes.js';

const state = vi.hoisted(() => ({ unsafe: vi.fn() }));
vi.mock('../src/db/connection.js', () => ({ sql: state }));
vi.mock('../src/utils/recon_helpers.js', () => ({
  requireAuth: async (c: { req: { header(key: string): string } }) => {
    const uid = Number(c.req.header('X-Fixture-User'));
    if (!uid) throw new Error('Unauthenticated');
    return { uid, wcaId: 'u' + uid, name: 'Fixture learner' };
  },
}));

const app = platformRouter();
registerSkillRoutes(app);
registerProgressRoutes(app);
registerQuizRoutes(app);
registerTimerTaskRoutes(app);
registerEntryRoutes(app);
registerEnrollmentRoutes(app);
registerPublicRoutes(app);
const course = randomUUID();
const input: PlatformSkillProfile = {
  eventId: '333', method: 'cfop', version: 0,
  skills: { solve: 'mastered', f2l: 'learning', pll: 'unlearned' }, dismissed: [course],
};
function request(user: number, body?: unknown, path = '/me/skills') {
  return app.request(path, {
    method: body ? 'PUT' : 'GET', body: JSON.stringify(body),
    headers: { 'Content-Type': 'application/json', 'X-Fixture-User': String(user) },
  });
}

it('requires an account and rejects foreign identities, invalid skills and oversize payloads before querying', async () => {
  expect((await request(0, input)).status).toBe(401);
  expect((await request(0, undefined, '/me/skills?eventId=333')).status).toBe(401);
  expect((await request(1, undefined, '/me/skills?eventId=invalid')).status).toBe(400);
  for (const fields of [
    { userId: 2 }, { eventId: 'invalid' }, { version: -1 }, { skills: { constructor: 'mastered' } },
    { skills: { f2l: 'unknown' } }, { skills: { '': 'learning' } }, { method: 'x'.repeat(65) },
    { dismissed: [1] }, { dismissed: Array(501).fill(course) }, { evidence: [] },
    { skills: Object.fromEntries(Array.from({ length: 257 }, (_, index) => [index, 'fluent'])) },
  ]) expect((await request(1, { ...input, ...fields })).status).toBe(400);
  expect(state.unsafe).not.toHaveBeenCalled();
});

it('returns a private, read-only summary of learning across puzzles without assignment details', async () => {
  const path = '/me/entry?v=2';
  expect((await request(0, undefined, path)).status).toBe(401);
  expect((await request(1, {}, path)).status).toBe(404);
  expect(state.unsafe).not.toHaveBeenCalled();
  const summary = { hasStage: false, skillEvent: '444', resumeEvent: null, courseEvent: null };
  state.unsafe.mockResolvedValueOnce([summary]).mockResolvedValueOnce([{
    lessonId: randomUUID(), taskVersion: randomUUID(), qualifiedCount: 0, manualAt: null,
    timerTask: { eventId: '333', targetCount: 5, maxMs: null },
  }]);
  const response = await request(2, undefined, path);
  expect(response.headers.get('Cache-Control')).toBe('private, no-store');
  expect(await response.json()).toEqual({ ...summary, homeworkEvent: '333' });
  for (const [statement, params] of state.unsafe.mock.calls) {
    expect(statement).not.toMatch(/\b(UPDATE|DELETE|INSERT)\b/);
    expect(params[0]).toBe(2);
  }
});

// Optional in-memory PostgreSQL, with the same JSON parameter encoding as postgres.js.
const embeddedModule = process.env.PLATFORM_SKILLS_PGLITE_MODULE;
it.skipIf(!embeddedModule)('keeps versions and learning evidence private to the account and puzzle', async () => {
  const { PGlite } = await import(/* @vite-ignore */ embeddedModule!);
  const driver = postgres();
  const db = new PGlite({ serializers: { 3802: driver.options.serializers[3802] } });
  state.unsafe.mockImplementation(async (statement, params) => (await db.query(statement, params)).rows);
  const read = async (uid: number, event = '333') => {
    const response = await request(uid, undefined, '/me/skills?eventId=' + event);
    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('private, no-store');
    return await response.json() as PlatformSkillProfile;
  };
  try {
    await db.exec(`
      CREATE FUNCTION trg_set_updated_at() RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN NEW.updated_at = NOW(); RETURN NEW; END $$;
      CREATE TABLE app_users(id BIGINT PRIMARY KEY, wca_id TEXT, display_name TEXT);
      CREATE TABLE teacher_directory_entries(id BIGINT PRIMARY KEY, kind TEXT, is_visible BOOLEAN, name_zh TEXT, name_en TEXT);
    `);
    for (const file of [
      '0070_notifications', '0167_platform_core', '0168_platform_account_deletion',
      '0219_platform_lesson_grants', '0220_platform_review_titles', '0244_platform_lesson_covers',
      '0259_platform_learning_completion', '0349_platform_content_reviews', '0350_platform_learning_stage_preferences',
      '0360_platform_lesson_type_and_order', '0361_platform_course_presentation_defaults', '0362_platform_quiz_content_reviews',
      '0397_platform_stage_assessment', '0398_platform_course_working_drafts',
      '0399_platform_lesson_working_drafts', '0401_platform_course_visibility', '0412_platform_timer_assignments',
      '0413_platform_continuity_metrics', '0415_platform_video_publication', '0416_platform_timer_manual_completions',
      '0417_platform_course_distribution', '0419_platform_learning_skills',
    ]) await db.exec(readFileSync(new URL(`../migrations/${file}.sql`, import.meta.url), 'utf8'));
    await db.exec('INSERT INTO app_users(id) VALUES(1),(2),(3)');
    const entry = async (user: number) => (await request(user, undefined, '/me/entry?v=2')).json();
    const catalog = async (query: string) => {
      const response = await app.request('/platform/courses?' + query);
      expect(response.status).toBe(200);
      return response.json();
    };
    expect(await catalog('facets=1')).toMatchObject({ total: 0, courses: [], categories: [], catalogTopicPuzzles: {} });
    const empty = { homeworkEvent: null, resumeEvent: null, courseEvent: null, skillEvent: null, hasStage: false };
    expect(await entry(1)).toEqual(empty);
    await db.exec("INSERT INTO platform_learning_stage_preferences (user_id, stage) VALUES (2,'first-solve')");
    expect(await entry(2)).toEqual({ ...empty, hasStage: true });
    expect(await entry(1)).toEqual(empty);
    expect((await request(1, { eventId: '333fm' }, '/me/practice-event')).status).toBe(200);
    expect(await read(1)).toEqual({ eventId: '333', method: null, version: 0, skills: {}, dismissed: [], evidence: [] });
    expect((await request(1, { ...input, version: 1 })).status).toBe(409);
    expect((await request(1, input)).status).toBe(200);
    expect(await entry(1)).toMatchObject({ skillEvent: '333', hasStage: false });
    expect((await read(2)).dismissed).toEqual([]);
    expect((await request(1, input)).status).toBe(409);
    expect(await read(1)).toEqual({ ...input, version: 1, evidence: [] });
    const edited = { ...input, skills: { f2l: 'fluent' }, version: 1, dismissed: [] };
    expect((await request(1, edited)).status).toBe(200);
    expect((await request(1, edited)).status).toBe(409);
    expect((await request(1, { ...input, eventId: 'ivy', method: null })).status).toBe(200);
    expect(await read(1, 'ivy')).toMatchObject({ version: 1, dismissed: [course] });
    expect((await request(1, { ...edited, eventId: 'ivy', method: null })).status).toBe(200);
    expect((await read(1, 'ivy')).dismissed).toEqual([]);
    const lesson = randomUUID(), task = randomUUID(), quiz = randomUUID();
    await db.exec(`
      BEGIN;
      INSERT INTO platform_courses(id,slug,status,current_revision,published_at) VALUES ('${course}','test','published',1,NOW());
      INSERT INTO platform_course_revisions(course_id,revision,title_en,presentation,status,content_hash,published_at)
        VALUES ('${course}',1,'CFOP','{"tags":["puzzle:333","skill:f2l"]}','published',decode(repeat('ab',32),'hex'),NOW());
      INSERT INTO platform_instructors(user_id,display_name_snapshot) VALUES (3,'Teacher');
      INSERT INTO platform_course_owners(course_id,instructor_id,role) SELECT '${course}',id,'owner' FROM platform_instructors;
      INSERT INTO platform_lessons(id,course_id,slug,ordinal,status,current_revision,access_scope)
        VALUES ('${lesson}','${course}','f2l',0,'published',1,'public');
      INSERT INTO platform_lesson_revisions(lesson_id,revision,title_en,body_zh,status,content_hash,published_at)
        VALUES ('${lesson}',1,'F2L','{"timerTaskVersion":"${task}","timerTask":{"eventId":"333","targetCount":1,"maxMs":null}}',
          'published',decode(repeat('ab',32),'hex'),NOW());
      INSERT INTO platform_lesson_progress(user_id,lesson_id,lesson_revision,progress_bps) VALUES (1,'${lesson}',1,7800);
      INSERT INTO platform_timer_manual_completions(user_id,lesson_id,lesson_revision,task_version) VALUES (1,'${lesson}',1,'${task}');
      INSERT INTO platform_quizzes(id,lesson_id,slug,status,current_revision) VALUES ('${quiz}','${lesson}','q','published',1);
      INSERT INTO platform_quiz_revisions(quiz_id,revision,title_en,passing_score_bps,status,content_hash,published_at)
        VALUES ('${quiz}',1,'Quiz',8000,'published',decode(repeat('ab',32),'hex'),NOW());
      INSERT INTO platform_quiz_attempts(user_id,quiz_id,quiz_revision,attempt_number,status,answers_snapshot_encrypted,
        answers_key_version,score_points,max_points,score_bps,passed,submitted_at,graded_at)
        VALUES (1,'${quiz}',1,1,'graded',decode('ab','hex'),1,1,1,10000,TRUE,NOW(),NOW());
      COMMIT;
    `);
    expect(await read(1)).toEqual({ ...edited, version: 2, evidence: [{
      courseId: course, tags: ['puzzle:333', 'skill:f2l'], progressBps: 7800, quizPassed: true, homeworkCompleted: true,
    }] });
    expect((await read(1, 'ivy')).evidence).toEqual([]);
    expect(await read(2)).toMatchObject({ version: 0, skills: {}, evidence: [] });

    // A failed attempt alone is a review signal. A later pass of this revision
    // resolves it; attempts by other users and retired revisions do not count.
    const attempt = (uid: number, number: number, passed: boolean, quizId = quiz, revision = 1) => db.query(`
      INSERT INTO platform_quiz_attempts(user_id,quiz_id,quiz_revision,attempt_number,status,answers_snapshot_encrypted,
        answers_key_version,score_points,max_points,score_bps,passed,submitted_at,graded_at)
        VALUES ($1,$2,$7,$3,'graded',decode('ab','hex'),1,$4,1,$5,$6,NOW(),NOW())
    `, [uid, quizId, number, Number(passed), Number(passed) * 10000, passed, revision]);
    await attempt(2, 1, false);
    expect((await read(2)).evidence).toEqual([{
      courseId: course, tags: ['puzzle:333', 'skill:f2l'], progressBps: 0, quizPassed: false,
      quizNeedsReview: true, homeworkCompleted: false,
    }]);
    expect((await read(1)).evidence?.[0]).not.toHaveProperty('quizNeedsReview');
    await attempt(2, 2, true);
    expect((await read(2)).evidence?.[0]).not.toHaveProperty('quizNeedsReview');
    await db.exec(`
      INSERT INTO platform_quiz_revisions(quiz_id,revision,title_en,passing_score_bps,status,content_hash,published_at)
        VALUES ('${quiz}',2,'New quiz',8000,'published',decode(repeat('cd',32),'hex'),NOW());
      UPDATE platform_quizzes SET current_revision=2;
      UPDATE platform_lesson_progress SET progress_bps=10000, status='in_progress';
    `);
    expect((await read(2)).evidence).toEqual([]);
    expect((await read(1)).evidence).toMatchObject([{ quizPassed: false, progressBps: 9999 }]);

    // The same fallback must be used by the catalog, its filters and the learner's
    // evidence. It must not write inferred tags into the published course.
    const checkPuzzle = async (eventId: string, visible: boolean) => {
      const response = await app.request('/platform/courses?facets=1&puzzle=' + eventId);
      expect(response.status).toBe(200);
      const catalog = await response.json() as { courses: { id: string }[]; categories: string[] };
      expect(catalog.courses.some(item => item.id === course)).toBe(visible);
      expect(catalog.categories.includes('puzzle:' + eventId)).toBe(visible);
      const evidence = (await read(1, eventId)).evidence;
      expect(evidence?.length).toBe(visible ? 1 : 0);
      if (visible) expect(evidence?.[0]?.tags).toContain('puzzle:' + eventId);
    };
    const publish = async (revision: number, title: string, summaryZh: string, summaryEn: string, tags?: string[]) => {
      await db.query(`
        INSERT INTO platform_course_revisions(course_id,revision,title_en,summary_zh,summary_en,presentation,status,content_hash,published_at)
        VALUES ($1,$2,$3,$4,$5,$6::jsonb,'published',decode(repeat('fa',32),'hex'),NOW())
      `, [course, revision, title, summaryZh, summaryEn, tags ? { tags } : {}]);
      await db.query('UPDATE platform_courses SET current_revision=$1 WHERE id=$2', [revision, course]);
    };
    await publish(2, '4x4', '五阶', '', ['puzzle:333', 'topic:beginner']);
    const accessDetail = async (uid: number) => (await (await request(uid, undefined, '/platform/courses/test?includeAccess=1')).json()).course;
    expect(await accessDetail(3)).toMatchObject({ courseManagerKey: 'u3', lessonCoverEditorKey: 'u3' });
    expect(await accessDetail(2)).not.toHaveProperty('courseManagerKey');
    expect((await (await app.request('/platform/courses/test')).json()).course).not.toHaveProperty('courseManagerKey');
    await db.exec(`
      INSERT INTO platform_instructors(user_id,display_name_snapshot) VALUES (2,'Collaborator');
      INSERT INTO platform_course_owners(course_id,instructor_id,role)
        SELECT '${course}',id,'co_instructor' FROM platform_instructors WHERE user_id=2;
    `);
    expect((await accessDetail(2)).courseManagerKey).toBe('u2');
    expect(await accessDetail(2)).not.toHaveProperty('lessonCoverEditorKey');
    await db.exec("UPDATE platform_course_owners SET role='editor' WHERE role='co_instructor'");
    expect((await accessDetail(2)).courseManagerKey).toBe('u2');
    await db.exec("UPDATE platform_course_owners SET status='inactive' WHERE role='editor'");
    expect(await accessDetail(2)).not.toHaveProperty('courseManagerKey');
    await db.exec("DELETE FROM platform_course_owners WHERE role='editor'; DELETE FROM platform_instructors WHERE user_id=2");
    const filtered = 'facets=1&trial=1&q=4x4+Teacher&category=beginner&puzzle=333&sort=title&pageSize=1';
    const first = await catalog(filtered);
    expect(first).toMatchObject({
      total: 1, courses: [{ id: course, firstTrialLessonId: lesson }],
      categories: ['puzzle:333', 'topic:beginner'], catalogTopicPuzzles: { beginner: ['333'] },
    });
    expect(first.courses[0]).not.toHaveProperty('facets');
    expect(first.courses[0]).not.toHaveProperty('resultTotal');
    expect(await catalog(filtered + '&page=2')).toMatchObject({ total: 1, courses: [], categories: first.categories });
    expect(await catalog('puzzle=444&facets=1')).toMatchObject({ total: 0, courses: [], categories: first.categories });
    expect(await catalog('')).not.toHaveProperty('categories');
    // Classify the full catalog before pagination. A free preview does not
    // make a purchase course free, and a zero-price invite is not open access.
    expect(await catalog(filtered + '&price=free&level=unknown')).toMatchObject({ total: 1 });
    expect(await catalog('level=beginner')).toMatchObject({ total: 0 });
    const paid = randomUUID(), legacy = randomUUID(), invite = randomUUID();
    await db.exec(`
      BEGIN;
      INSERT INTO platform_courses(id,slug,status,current_revision,published_at,enrollment_mode,base_amount_minor) VALUES
        ('${paid}','paid','published',1,NOW(),'purchase',500),
        ('${legacy}','legacy','published',1,NOW(),'purchase',1200),
        ('${invite}','invite','published',1,NOW(),'invite',0);
      INSERT INTO platform_course_owners(course_id,instructor_id,role)
        SELECT c.id,i.id,'owner' FROM platform_courses c CROSS JOIN platform_instructors i WHERE c.id<>'${course}';
      INSERT INTO platform_course_revisions(course_id,revision,title_en,presentation,status,content_hash,published_at) VALUES
        ('${paid}',1,'A','{"level":"beginner","tags":["level:advanced"]}','published',decode(repeat('aa',32),'hex'),NOW()),
        ('${legacy}',1,'B','{"levelEn":"Advanced"}','published',decode(repeat('bb',32),'hex'),NOW()),
        ('${invite}',1,'C','{"level":"intermediate"}','published',decode(repeat('cc',32),'hex'),NOW());
      UPDATE platform_courses SET enrollment_mode='purchase', base_amount_minor=900 WHERE id='${course}';
    `);
    expect(await catalog('price=paid&level=advanced&pageSize=1&page=2&sort=title')).toMatchObject({ total: 2, courses: [{ id: legacy }] });
    expect(await catalog('level=beginner')).toMatchObject({ total: 0 });
    expect(await catalog('level=intermediate')).toMatchObject({ total: 1, courses: [{ id: invite }] });
    expect(await catalog('price=free')).toMatchObject({ total: 0 });
    expect(await catalog(filtered + '&price=paid&level=unknown')).toMatchObject({ total: 1, courses: [{ id: course }] });
    expect(await catalog('price=paid&level=intermediate&facets=1')).toMatchObject({ total: 0, categories: first.categories });
    await db.exec('ROLLBACK');
    await checkPuzzle('333', true);
    await checkPuzzle('444', false);
    await publish(3, '4x4', '五阶', '');
    await checkPuzzle('444', true);
    expect(await entry(1)).toMatchObject({ resumeEvent: '444', homeworkEvent: null });
    await db.query('INSERT INTO platform_course_entitlements (user_id, course_id, valid_from) VALUES (2,$1,NOW())', [course]);
    expect(await entry(2)).toMatchObject({ courseEvent: '444', homeworkEvent: '333', resumeEvent: null });
    const owned = '/platform/courses?owned=1&pageSize=1&sort=title';
    expect((await request(0, undefined, owned)).status).toBe(401);
    const list = await request(2, undefined, owned);
    expect(list.headers.get('Cache-Control')).toBe('private, no-store');
    expect(await list.json()).toMatchObject({ total: 1, courses: [{ id: course }] });
    expect(await (await request(2, undefined, owned + '&page=2')).json()).toMatchObject({ total: 1, courses: [] });
    expect(await (await request(1, undefined, owned)).json()).toMatchObject({ total: 0, courses: [] });
    await db.exec("UPDATE platform_course_entitlements SET valid_from=NOW()+interval '1 day'");
    expect(await entry(2)).toMatchObject({ courseEvent: null, homeworkEvent: null });
    expect(await (await request(2, undefined, owned)).json()).toMatchObject({ total: 0, courses: [] });
    const history = async (uid: number) => (await (await request(uid, undefined, '/me/progress?context=lesson')).json()).items;
    expect(await history(1)).toMatchObject([{ lessonId: lesson, courseId: course, titleEn: 'F2L', canResume: true }]);
    expect((await history(1))[0].courseTitleEn).toBeTruthy();
    expect(await history(2)).toEqual([]);
    expect((await (await request(1, undefined, '/me/progress')).json()).items[0]).not.toHaveProperty('canResume');
    // Past progress alone cannot grant access to a paid lesson.
    await db.exec("UPDATE platform_lessons SET access_scope='entitled'");
    expect(await history(1)).toMatchObject([{ canResume: false }]);
    expect(await entry(1)).toMatchObject({ resumeEvent: null, homeworkEvent: null });
    await db.exec("UPDATE platform_lessons SET access_scope='public'");
    // The course now belongs to 4×4, but this lesson still has its 3×3 task.
    expect((await read(1, '444')).evidence).toMatchObject([{ progressBps: 9999, homeworkCompleted: false }]);
    const homework = await request(1, undefined, '/me/lesson-tasks');
    expect(await homework.json()).toMatchObject({ items: [{
      lessonId: lesson, timerTask: { eventId: '333' }, completed: true, completionMethod: 'manual',
    }] });
    await checkPuzzle('555', false);
    await publish(4, 'First steps', '五阶', '');
    await checkPuzzle('555', true);
    await publish(5, 'First steps', '五阶', '4x4');
    await checkPuzzle('444', false);
    await checkPuzzle('555', false);
    await publish(6, 'First steps', '', 'F2L');
    await checkPuzzle('333', false);
    await db.exec(`UPDATE platform_courses SET presentation_defaults='{"summaryZh":"三阶"}'`);
    await checkPuzzle('333', true);
    expect((await db.query('SELECT presentation FROM platform_course_revisions WHERE revision=6')).rows).toEqual([{ presentation: {} }]);
    await db.exec("UPDATE platform_courses SET presentation_defaults='{}'");
    await publish(7, '7-Simul Flip', '', '');
    await checkPuzzle('clock', true);
    await checkPuzzle('333', false);
    await publish(8, 'First steps', '', '7-Simul Flip');
    await checkPuzzle('clock', false);
    await publish(9, 'F2L', '单手', '');
    await checkPuzzle('333oh', true);
    await checkPuzzle('333', false);
    await publish(10, 'OLL parity', '四阶翻棱特', '');
    await checkPuzzle('444', true);
    await checkPuzzle('333', false);
    await publish(11, 'F2L', '单手与四阶', '');
    await checkPuzzle('333oh', false);
    await checkPuzzle('444', false);
    await checkPuzzle('333', false);
    await publish(12, 'PLL Parity', '', '');
    await checkPuzzle('333', false);
    await publish(13, 'F2L', '', '');
    await checkPuzzle('333', true);

    // Multiple quizzes on one lesson cannot duplicate its weight in progress.
    const second = randomUUID(), anotherQuiz = randomUUID();
    await db.exec(`
      BEGIN;
      UPDATE platform_lesson_progress SET status='completed', completed_at=NOW();
      INSERT INTO platform_lessons(id,course_id,slug,ordinal,status,current_revision,access_scope)
        VALUES ('${second}','${course}','second',1,'published',1,'public');
      INSERT INTO platform_lesson_revisions(lesson_id,revision,title_en,status,content_hash,published_at)
        VALUES ('${second}',1,'Lesson two','published',decode(repeat('cf',32),'hex'),NOW()),
               ('${second}',2,'Updated lesson two','published',decode(repeat('af',32),'hex'),NOW());
      INSERT INTO platform_lesson_progress(user_id,lesson_id,lesson_revision,progress_bps)
        VALUES (1,'${second}',1,5000);
      INSERT INTO platform_quizzes(id,lesson_id,slug,status,current_revision)
        VALUES ('${anotherQuiz}','${lesson}','q2','published',1);
      INSERT INTO platform_quiz_revisions(quiz_id,revision,title_en,passing_score_bps,status,content_hash,published_at)
        VALUES ('${anotherQuiz}',1,'Second quiz',8000,'published',decode(repeat('cd',32),'hex'),NOW());
      COMMIT;
    `);
    await attempt(1, 2, false, quiz, 2);
    await db.query('INSERT INTO platform_course_entitlements (user_id, course_id, valid_from) VALUES (1,$1,NOW())', [course]);
    expect(await entry(1)).toMatchObject({ courseEvent: '333', resumeEvent: '333' });
    const library = async () => (await (await request(1, undefined, '/me/courses?page=1&v=5')).json()).items[0];
    expect((await library()).lastInProgressAt).toBeNull();
    await db.query("UPDATE platform_lesson_progress SET status='in_progress',progress_bps=0 WHERE lesson_id=$1", [second]);
    expect(await library()).toMatchObject({ lastInProgressAt: expect.any(String), continueLessonId: second });
    await db.query("UPDATE platform_lesson_progress SET status='completed',progress_bps=10000,completed_at=NOW() WHERE lesson_id=$1", [second]);
    expect(await entry(1)).toMatchObject({ courseEvent: null, resumeEvent: null });
    expect((await library()).lastInProgressAt).toBeNull();
    await db.query("UPDATE platform_lesson_progress SET status='not_started',progress_bps=5000,completed_at=NULL WHERE lesson_id=$1", [second]);
    await attempt(1, 1, true, anotherQuiz);
    expect((await read(1)).evidence).toMatchObject([{ progressBps: 7500, quizPassed: true, quizNeedsReview: true }]);
    const secondState = async () => (await (await request(1, undefined, '/learning/lessons/' + second + '/state')).json()).progress;
    await db.query('UPDATE platform_lesson_progress SET position_seconds=3 WHERE lesson_id=$1', [second]);
    expect(await secondState()).toMatchObject({ positionSeconds: 3 });
    await db.query('UPDATE platform_lessons SET current_revision=2 WHERE id=$1', [second]);
    expect(await secondState()).toMatchObject({ positionSeconds: 0, progressBps: 5000 });
    expect(await history(1)).toContainEqual(expect.objectContaining({ lessonId: second, canResume: false, positionSeconds: 3 }));
    expect((await read(1)).evidence).toMatchObject([{ progressBps: 5000 }]);
    // An old manual completion and an invalid current task must not hide the
    // first valid pending task. Only qualified attempts count for this revision.
    const version = randomUUID();
    const assignment = (eventId: string, taskVersion: string) => ({
      taskVersion, timerTask: { eventId, targetCount: 1, maxMs: null },
    });
    await db.query(`
      INSERT INTO platform_lesson_revisions(lesson_id,revision,title_en,body_zh,status,content_hash,published_at)
      VALUES ($1,2,'Practice',$2::jsonb,'published',decode(repeat('ab',32),'hex'),NOW())
    `, [lesson, { timerTasks: [
      assignment('222', 'invalid'), assignment('333', version), assignment('444', randomUUID()),
    ] }]);
    await db.query('UPDATE platform_lessons SET current_revision=2 WHERE id=$1', [lesson]);
    const insertSolve = (qualified: boolean) => db.query(`
      INSERT INTO platform_timer_assignment_attempts(user_id,solve_id,lesson_id,lesson_revision,task_version,ms,penalty,qualified)
      VALUES (1,gen_random_uuid(),$1,2,$2,5000,'ok',$3)
    `, [lesson, version, qualified]);
    await insertSolve(false);
    expect(await entry(1)).toMatchObject({ homeworkEvent: '333' });
    expect((await read(1)).evidence).toMatchObject([{ homeworkCompleted: false }]);
    await insertSolve(true);
    expect(await entry(1)).toMatchObject({ homeworkEvent: '444' });
    expect((await read(1)).evidence).toMatchObject([{ homeworkCompleted: true }]);
    const detail = await request(1, undefined, `/learning/lessons/${lesson}/timer-task?taskVersion=${version}`);
    expect(await detail.json()).toMatchObject({ taskVersion: version, attemptCount: 2, qualifiedCount: 1, completed: true });
    await db.exec('UPDATE platform_courses SET is_public=false');
    expect(await entry(1)).toMatchObject({ homeworkEvent: null });
    expect((await library()).isPublic).toBe(false);
    const unpaged = await (await request(1, undefined, '/me/courses')).json();
    expect(unpaged.items[0]).not.toHaveProperty('lastInProgressAt');
    expect((await read(1)).evidence).toEqual([]);
    await db.exec('DELETE FROM app_users WHERE id=1');
    expect((await db.query('SELECT * FROM platform_learning_skills')).rows).toEqual([]);
  } finally {
    await db.close();
    await driver.end();
  }
}, 30000);
