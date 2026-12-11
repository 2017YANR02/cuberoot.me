import { randomUUID } from 'node:crypto';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import postgres from 'postgres';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({ db: null as unknown, lookup: vi.fn() }));
vi.mock('../src/db/connection.js', () => ({ get sql() { return state.db; } }));
// Session verification is the boundary fixture; Platform actor mapping and all
// course ownership/entitlement decisions below use the production implementation.
vi.mock('../src/utils/recon_helpers.js', () => ({
  requireAuth: async (c: { req: { header(name: string): string | undefined } }) => {
    const actor = c.req.header('X-Fixture-Actor');
    if (actor === 'suspended') throw new Error('Account suspended');
    if (!actor) throw new Error('Authentication required');
    if (actor === 'legacy') return { wcaId: '2099TEST01', name: 'Legacy', isAdmin: false };
    if (actor === 'unregistered') return { wcaId: 'external-subject', name: 'External', isAdmin: false };
    const uid = Number(actor);
    return { uid, wcaId: `u${uid}`, name: `Fixture ${uid}`, isAdmin: uid === 5 };
  },
  requireAdminOrApiKey: async (c: { req: { header(name: string): string | undefined } }) => {
    if (c.req.header('X-Admin-Key') !== 'fixture-only-valid') throw new Error('Invalid key');
  },
}));
vi.mock('../src/utils/account.js', async importOriginal => ({ ...await importOriginal<typeof import('../src/utils/account.js')>(), findUserByWcaId: state.lookup }));

import { requirePlatformActor, requirePlatformAdmin } from '../src/platform/auth.js';
import { platformRouter } from '../src/platform/http.js';
import { createPlatformMediaToken } from '../src/platform/media_access.js';
import { authorizeCourseWrite } from '../src/platform/catalog/course-access.js';
import { registerCourseRoutes, saveCourseTrialLessonSelection } from '../src/platform/catalog/course-routes.js';
import { registerContentReviewRoutes } from '../src/platform/catalog/content-review-routes.js';
import { contentReviewIntent, requiresContentReview } from '../src/platform/catalog/content-review.js';
import { registerPublicRoutes } from '../src/platform/catalog/public-routes.js';
import { registerQuizRoutes } from '../src/platform/catalog/quiz-routes.js';
import { registerQuizRoutes as registerClassroomQuizRoutes } from '../src/platform/learning/quiz-routes.js';
import { registerProgressRoutes } from '../src/platform/learning/progress-routes.js';
import { registerCertificateRoutes } from '../src/platform/learning/certificate-routes.js';
import { registerReviewRoutes } from '../src/platform/learning/review-routes.js';
import { registerEnrollmentRoutes } from '../src/platform/learning/enrollment-routes.js';
import { registerLessonRoutes } from '../src/platform/catalog/lesson-routes.js';
import { registerLessonMediaRoutes } from '../src/platform/catalog/lesson-media-routes.js';
import { registerMediaRoutes } from '../src/platform/learning/media-routes.js';
import { platformDb, type PlatformDb } from '../src/platform/db.js';

const authApp = platformRouter();
authApp.get('/actor', async c => c.json(await requirePlatformActor(c)));
authApp.get('/admin', async c => c.json(await requirePlatformAdmin(c)));

describe('Platform authentication adapter', () => {
  it('routes upload HEAD requests through authentication before touching storage', async () => {
    const app = platformRouter();
    registerLessonRoutes(app);
    const path = '/platform/instructor/courses/00000000-0000-4000-8000-000000000001/lesson-uploads/00000000-0000-4000-8000-000000000002';
    expect((await app.request(path, { method: 'HEAD' })).status).toBe(401);
  });

  it('keeps guest, suspended, and unregistered identities out of user-backed features', async () => {
    expect((await authApp.request('/actor')).status).toBe(401);
    expect((await authApp.request('/actor', { headers: { 'X-Fixture-Actor': 'suspended' } })).status).toBe(403);
    expect((await authApp.request('/actor', { headers: { 'X-Fixture-Actor': 'unregistered' } })).status).toBe(401);
  });

  it('resolves legacy WCA identity to an existing account without changing its owner key', async () => {
    state.lookup.mockResolvedValueOnce({ id: 17 });
    const response = await authApp.request('/actor', { headers: { 'X-Fixture-Actor': 'legacy' } });
    expect(await response.json()).toMatchObject({ userId: 17, ownerKey: '2099TEST01', wcaId: '2099TEST01', viaApiKey: false });
    expect(state.lookup).toHaveBeenCalledWith('2099TEST01');
    state.lookup.mockResolvedValueOnce(null);
    expect((await authApp.request('/actor', { headers: { 'X-Fixture-Actor': 'legacy' } })).status).toBe(401);
  });

  it('requires administrator role or a verified admin key', async () => {
    expect((await authApp.request('/admin', { headers: { 'X-Fixture-Actor': '1' } })).status).toBe(403);
    expect((await authApp.request('/admin', { headers: { 'X-Fixture-Actor': '5' } })).status).toBe(200);
    const valid = await authApp.request('/admin', { headers: { 'X-Admin-Key': 'fixture-only-valid' } });
    expect(await valid.json()).toMatchObject({ userId: null, viaApiKey: true, isAdmin: true });
    expect((await authApp.request('/admin', { headers: { 'X-Admin-Key': 'invalid', 'X-Fixture-Actor': '5' } })).status).toBe(403);
  });

  it('only gates publication, and denies instructor access to the decision route', async () => {
    expect(['draft', 'published', 'unlisted', 'archived'].map(status => requiresContentReview(false, status))).toEqual([false, true, true, false]);
    expect(requiresContentReview(true, 'published')).toBe(false);
    expect(contentReviewIntent({ status: 'pending_review', targetStatus: 'published' }, false)).toMatchObject({ status: 'published' });
    expect(() => contentReviewIntent({ status: 'pending_review', targetStatus: 'unlisted' }, false, true)).toThrow();
    const app = platformRouter();
    registerContentReviewRoutes(app);
    const response = await app.request(`/platform/admin/courses/${randomUUID()}/content-reviews/${randomUUID()}/decision`, {
      method: 'POST', headers: { 'X-Fixture-Actor': '3', 'Content-Type': 'application/json' }, body: JSON.stringify({ decision: 'approved' }),
    });
    expect(response.status).toBe(403);
  });
});

const databaseUrl = process.env.PLATFORM_MEDIA_TEST_DATABASE_URL;
describe.skipIf(!databaseUrl)('course access and signed media with PostgreSQL and actual files', () => {
  const schema = `platform_media_${randomUUID().replaceAll('-', '')}`;
  const courseId = randomUUID();
  const legacyCourseId = randomUUID();
  const lessons = [randomUUID(), randomUUID(), randomUUID()];
  const mediaId = randomUUID();
  const coverId = randomUUID();
  const bytes = Buffer.from('0123456789abcdef');
  let admin: ReturnType<typeof postgres>;
  let db: ReturnType<typeof postgres>;
  let mediaDirectory: string;
  const app = platformRouter();
  registerMediaRoutes(app);
  registerLessonRoutes(app);
  registerLessonMediaRoutes(app);
  registerCourseRoutes(app);
  registerContentReviewRoutes(app);
  registerPublicRoutes(app);
  registerQuizRoutes(app);
  registerClassroomQuizRoutes(app);
  registerProgressRoutes(app);
  registerCertificateRoutes(app);
  registerReviewRoutes(app);
  registerEnrollmentRoutes(app);
  app.get('/course/:id/write-access', async c => c.json({
    id: await authorizeCourseWrite(platformDb(), await requirePlatformActor(c), c.req.param('id')),
  }));
  const headers = (actor?: number) => actor == null ? {} : { 'X-Fixture-Actor': String(actor) };
  const descriptor = (index = 0, actor?: number) => app.request(`/lessons/${lessons[index]}/media`, { headers: headers(actor) });
  const requestUrl = (url: string, init?: RequestInit) => {
    const parsed = new URL(url);
    return app.request(parsed.pathname + parsed.search, init);
  };

  beforeAll(async () => {
    if (!['localhost', '127.0.0.1'].includes(new URL(databaseUrl!).hostname)) throw new Error('Explicit loopback PostgreSQL required');
    admin = postgres(databaseUrl!, { max: 1, onnotice: () => {} });
    await admin.unsafe(`CREATE SCHEMA "${schema}"`);
    db = postgres(databaseUrl!, { max: 3, onnotice: () => {}, connection: { search_path: schema } });
    state.db = db;
    const scratch = fileURLToPath(new URL('../../../../.tmp/scratch/', import.meta.url));
    await mkdir(scratch, { recursive: true });
    mediaDirectory = await mkdtemp(path.join(scratch, 'platform-media-'));
    await writeFile(path.join(mediaDirectory, 'lesson.mp4'), bytes);
    await writeFile(path.join(mediaDirectory, 'cover.png'), bytes);
    vi.stubEnv('PLATFORM_MEDIA_DIR', mediaDirectory);
    vi.stubEnv('PLATFORM_DATA_ENCRYPTION_KEY_V1', Buffer.alloc(32, 47).toString('base64'));
    vi.stubEnv('PLATFORM_MEDIA_SIGNING_SECRET', 'platform-media-integration-fixture-secret');
    await db.unsafe(`CREATE FUNCTION trg_set_updated_at() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN NEW.updated_at=NOW(); RETURN NEW; END $$;
      CREATE TABLE app_users(id BIGINT PRIMARY KEY, wca_id VARCHAR(20), display_name TEXT);
      CREATE TABLE teacher_directory_entries(id BIGINT PRIMARY KEY, kind TEXT, is_visible BOOLEAN, name_zh TEXT, name_en TEXT);`);
    for (const migration of ['0070_notifications.sql', '0167_platform_core.sql', '0184_drive.sql', '0189_drive_shares.sql', '0216_drive_member_folders.sql', '0218_drive_compressions.sql', '0219_platform_lesson_grants.sql', '0220_platform_review_titles.sql', '0244_platform_lesson_covers.sql', '0259_platform_learning_completion.sql', '0349_platform_content_reviews.sql', '0360_platform_lesson_type_and_order.sql']) {
      await db.unsafe(await readFile(new URL(`../migrations/${migration}`, import.meta.url), 'utf8'));
    }
    await db.unsafe(`INSERT INTO platform_courses(id,slug) VALUES($1,'yan-ruimin-3x3-beginner')`, [legacyCourseId]);
    await db.unsafe(`INSERT INTO platform_course_revisions(course_id,revision,title_en,status,content_hash,presentation)
      VALUES($1,1,'Legacy course','draft',decode(repeat('ab',32),'hex'),'{"targetEn":"Custom goal"}'::jsonb)`, [legacyCourseId]);
    await db.unsafe('UPDATE platform_courses SET current_revision=1 WHERE id=$1', [legacyCourseId]);
    await db.unsafe(await readFile(new URL('../migrations/0361_platform_course_presentation_defaults.sql', import.meta.url), 'utf8'));
    await db.unsafe(await readFile(new URL('../migrations/0362_platform_quiz_content_reviews.sql', import.meta.url), 'utf8'));
    await db.unsafe(await readFile(new URL('../migrations/0398_platform_course_working_drafts.sql', import.meta.url), 'utf8'));
    await db.unsafe(await readFile(new URL('../migrations/0399_platform_lesson_working_drafts.sql', import.meta.url), 'utf8'));
    await db.unsafe('ALTER TABLE notifications ADD COLUMN dedupe_key VARCHAR(200)');
    await db.unsafe('CREATE UNIQUE INDEX test_notification_dedupe ON notifications(user_key,kind,dedupe_key)');
    await db.unsafe('INSERT INTO app_users VALUES (1),(2),(3),(4),(5)');
    await db.unsafe(`INSERT INTO platform_courses(id,slug,status)
      VALUES ($1,'media-course','draft')`, [courseId]);
    await db.unsafe(`INSERT INTO platform_course_revisions(course_id,revision,title_en,status,content_hash,published_at)
      VALUES ($1,1,'Media course','published',decode(repeat('ab',32),'hex'),NOW())`, [courseId]);
    await db.unsafe(`UPDATE platform_courses SET status='published',current_revision=1,published_at=NOW() WHERE id=$1`, [courseId]);
    for (const [id, key, mime] of [[mediaId, 'lesson.mp4', 'video/mp4'], [coverId, 'cover.png', 'image/png']]) {
      await db.unsafe(`INSERT INTO platform_media_assets(id,owner_user_id,storage_key,mime_type,size_bytes,sha256,access_scope,status)
        VALUES($1,3,$2,$3,$4,decode(repeat('ab',32),'hex'),'entitled','ready')`, [id, key, mime, bytes.length]);
    }
    for (const [index, lesson] of lessons.entries()) {
      await db.unsafe(`INSERT INTO platform_lessons(id,course_id,slug,ordinal,access_scope)
        VALUES($1,$2,$3,$4,$5)`, [lesson, courseId, `lesson-${index}`, index, index === 2 ? 'public' : 'entitled']);
      await db.unsafe(`INSERT INTO platform_lesson_revisions(lesson_id,revision,title_en,status,content_hash,media_id,cover_media_id,published_at)
        VALUES($1,1,'Lesson','published',decode(repeat('ab',32),'hex'),$2,$3,NOW())`, [lesson, mediaId, coverId]);
      await db.unsafe(`UPDATE platform_lessons SET status='published',current_revision=1 WHERE id=$1`, [lesson]);
    }
    const entitlement = (await db.unsafe(`INSERT INTO platform_course_entitlements(user_id,course_id,valid_from)
      VALUES(1,$1,NOW()) RETURNING id`, [courseId]))[0].id;
    await db.unsafe(`INSERT INTO platform_entitlement_ledger(entitlement_id,entry_type,delta_access,valid_from,lesson_ids,reason,actor_user_id)
      VALUES($1,'grant',1,NOW(),ARRAY[$2::uuid],'Acceptance fixture',5)`, [entitlement, lessons[0]]);
    for (const user of [3, 4]) {
      await db.unsafe(`INSERT INTO teacher_directory_entries(id,kind,is_visible,name_en) VALUES($1,'teacher',TRUE,'Fixture instructor')`, [user]);
      const instructor = (await db.unsafe(`INSERT INTO platform_instructors(user_id,teacher_entry_id,status,display_name_snapshot)
        VALUES($1,$1,'active','Fixture instructor') RETURNING id`, [user]))[0].id;
      if (user === 3) await db.unsafe(`INSERT INTO platform_course_owners(course_id,instructor_id,role) VALUES($1,$2,'owner')`, [courseId, instructor]);
    }
  }, 30_000);

  afterAll(async () => {
    await db?.end();
    if (admin) { await admin.unsafe(`DROP SCHEMA "${schema}" CASCADE`); await admin.end(); }
    if (mediaDirectory) await rm(mediaDirectory, { recursive: true, force: true });
    vi.unstubAllEnvs();
  });

  it('enforces exact lesson grants, instructor ownership, and administrator access', async () => {
    expect((await descriptor()).status).toBe(401);
    expect((await descriptor(0, 2)).status).toBe(403);
    expect((await descriptor(0, 1)).status).toBe(200);
    expect((await descriptor(1, 1)).status).toBe(403);
    expect((await descriptor(1, 3)).status).toBe(200);
    expect((await descriptor(1, 4)).status).toBe(403);
    expect((await descriptor(1, 5)).status).toBe(200);
    expect((await descriptor(2)).status).toBe(200);
    for (const [actor, status] of [[1, 403], [2, 403], [3, 200], [4, 404], [5, 200]]) {
      expect((await app.request(`/course/${courseId}/write-access`, { headers: headers(actor) })).status).toBe(status);
    }
  });

  it('validates optional video chapters and publishes them with the approved lesson revision', async () => {
    const lessonId = lessons[2];
    const publicPath = `/platform/courses/${courseId}/lessons/${lessonId}`;
    const instructorPath = `/platform/instructor/courses/${courseId}/lessons/${lessonId}`;
    const adminPath = `/platform/admin/courses/${courseId}/lessons/${lessonId}`;
    const mutate = (path: string, actor: number, body: unknown, method = 'PATCH') => app.request(path, {
      method, headers: { ...headers(actor), 'Content-Type': 'application/json', 'Idempotency-Key': randomUUID() }, body: JSON.stringify(body),
    });
    const read = async () => (await (await app.request(publicPath)).json()).lesson;
    expect((await read()).videoChapters).toBeNull();
    const chapters = [
      { startSeconds: 0, titleZh: '', titleEn: 'Overview' },
      { startSeconds: 35, titleZh: '动作示范', titleEn: '' },
    ];
    expect((await mutate(instructorPath, 3, { durationSeconds: 30, videoChapters: chapters })).status).toBe(400);
    expect((await mutate(instructorPath, 3, { videoChapters: [chapters[0], chapters[0]] })).status).toBe(400);
    const pending = await mutate(instructorPath, 3, { durationSeconds: 60, videoChapters: chapters });
    expect(pending.status).toBe(200);
    expect((await read()).videoChapters).toBeNull();
    const { lesson: { reviewId } } = await pending.json();
    expect((await mutate(`/platform/admin/courses/${courseId}/content-reviews/${reviewId}/decision`, 5, { decision: 'approved' }, 'POST')).status).toBe(200);
    expect((await read()).videoChapters).toEqual(chapters);
    expect((await mutate(adminPath, 5, { bodyZh: { markdown: 'New notes' } })).status).toBe(200);
    expect((await read()).videoChapters).toEqual(chapters);
    expect((await mutate(adminPath, 5, { videoChapters: [] })).status).toBe(200);
    expect((await read()).videoChapters).toBeNull();
  });

  it('restricts course upload progress to the owner and the course folder', async () => {
    const folder = randomUUID(), node = randomUUID(), upload = randomUUID();
    await db.unsafe(`INSERT INTO drive_nodes(id,owner_user_id,kind,name) VALUES($1,3,'folder',$2)`, [folder, `course-media-${courseId}`]);
    await db.unsafe(`INSERT INTO drive_nodes(id,owner_user_id,parent_id,kind,name,mime_type,status) VALUES($1,3,$2,'file','lesson.mp4','video/mp4','uploading')`, [node, folder]);
    await db.unsafe(`INSERT INTO drive_uploads(id,node_id,owner_user_id,expected_bytes,received_bytes,expires_at) VALUES($1,$2,3,100,50,NOW()+INTERVAL '1 hour')`, [upload, node]);
    try {
      const url = `/platform/instructor/courses/${courseId}/lesson-uploads/${upload}`;
      const response = await app.request(url, { method: 'HEAD', headers: headers(3) });
      expect(response.status).toBe(204);
      expect(response.headers.get('Upload-Offset')).toBe('50');
      const get = await app.request(url, { headers: headers(3) });
      expect(get.status).toBe(405);
      expect(get.headers.get('Allow')).toBe('HEAD');
      expect((await app.request(url, { method: 'HEAD', headers: headers(4) })).status).toBe(404);
      expect((await app.request(url, { method: 'HEAD' })).status).toBe(401);
      await db.unsafe('UPDATE drive_nodes SET parent_id=NULL WHERE id=$1', [node]);
      expect((await app.request(url, { method: 'HEAD', headers: headers(3) })).status).toBe(404);
    } finally {
      await db.unsafe('DELETE FROM drive_nodes WHERE id=$1 OR id=$2', [node, folder]);
    }
  });

  it('updates trial access against actual stored lessons and restores entitlement checks', async () => {
    const select = (ids: string[]) => db.begin(tx => saveCourseTrialLessonSelection(tx as unknown as PlatformDb, courseId, ids));
    try {
      await select([lessons[1]]);
      expect((await descriptor(1)).status).toBe(200);
      expect((await descriptor(2)).status).toBe(401);
    } finally { await select([lessons[2]]); }
  });

  it('serializes simultaneous lesson appends to distinct consecutive positions', async () => {
    const create = (suffix: string) => app.request(`/platform/instructor/courses/${courseId}/lessons`, {
      method: 'POST', headers: { ...headers(3), 'Content-Type': 'application/json', 'Idempotency-Key': `append-lesson-fixture-${suffix}` },
      body: JSON.stringify({ slug: `append-${suffix}`, ordinal: 3, appendToCourse: true, titleEn: `Append ${suffix}`, status: 'draft' }),
    });
    const results = await Promise.all([create('one'), create('two')]);
    expect(results.map(response => response.status)).toEqual([201, 201]);
    const rows = await db.unsafe(`SELECT ordinal FROM platform_lessons WHERE course_id=$1 AND slug LIKE 'append-%' ORDER BY ordinal`, [courseId]);
    expect(rows.map(row => Number(row.ordinal))).toEqual([3, 4]);
    const detail = await app.request(`/platform/instructor/courses/${courseId}`, { headers: headers(3) });
    expect((await detail.json()).course.lessons).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: lessons[0], hasVideo: true }),
      expect.objectContaining({ slug: 'append-one', hasVideo: false }),
    ]));
  });

  it('requires administrator approval for publication and preserves the live revision during review', async () => {
    const mutation = (url: string, method: string, actor: number, body: unknown) => app.request(url, {
      method, headers: { ...headers(actor), 'Content-Type': 'application/json', 'Idempotency-Key': randomUUID() },
      body: JSON.stringify(body),
    });
    const create = await mutation('/platform/instructor/courses', 'POST', 3, { slug: 'review-course-fixture', titleEn: 'Draft course', status: 'draft' });
    expect(create.status).toBe(201);
    const { course: { id } } = await create.json();
    expect((await db.unsafe('SELECT status FROM platform_courses WHERE id=$1', [id]))[0].status).toBe('draft');
    const submit = await mutation(`/platform/instructor/courses/${id}`, 'PATCH', 3, { status: 'pending_review', targetStatus: 'published', titleEn: 'Reviewed course' });
    expect(submit.status).toBe(200);
    const { course: { reviewId } } = await submit.json();
    expect((await db.unsafe('SELECT status FROM platform_courses WHERE id=$1', [id]))[0].status).toBe('draft');
    const decision = `/platform/admin/courses/${id}/content-reviews/${reviewId}/decision`;
    expect((await mutation(decision, 'POST', 3, { decision: 'approved' })).status).toBe(403);
    expect((await mutation(decision, 'POST', 5, { decision: 'approved' })).status).toBe(200);
    expect((await db.unsafe('SELECT status FROM platform_courses WHERE id=$1', [id]))[0].status).toBe('published');
    const [courseNotification] = await db.unsafe('SELECT link FROM notifications WHERE dedupe_key=$1',
      [`content-review:${reviewId}:approved`]);
    expect(courseNotification?.link).toBe(`/platform/instructor/courses/${id}?tab=details`);
    const lessonCreate = await mutation(`/platform/instructor/courses/${id}/lessons`, 'POST', 3, {
      slug: 'text-lesson', ordinal: 1, status: 'published', titleEn: 'Original lesson', bodyEn: { markdown: 'Original text' },
    });
    expect(lessonCreate.status).toBe(201);
    const { lesson: { id: lessonId } } = await lessonCreate.json();
    const query = () => db.unsafe(`SELECT l.status,r.body_en FROM platform_lessons l JOIN platform_lesson_revisions r ON r.lesson_id=l.id AND r.revision=l.current_revision WHERE l.id=$1`, [lessonId]);
    expect((await query())[0].status).toBe('draft');
    const lessonReviews = await db.unsafe('SELECT id FROM platform_content_reviews WHERE lesson_id=$1 AND status=$2', [lessonId, 'pending']);
    expect((await mutation(`/platform/admin/courses/${id}/content-reviews/${lessonReviews[0].id}/decision`, 'POST', 5, { decision: 'approved' })).status).toBe(200);
    expect((await query())[0]).toMatchObject({ status: 'published', body_en: { markdown: 'Original text' } });
    const repeatedLesson = await mutation(`/platform/instructor/courses/${id}/lessons/${lessonId}`, 'PATCH', 3, { status: 'published', bodyEn: { markdown: 'Original text' } });
    expect(await repeatedLesson.json()).toMatchObject({ lesson: { id: lessonId, unchanged: true } });
    const edit = await mutation(`/platform/instructor/courses/${id}/lessons/${lessonId}`, 'PATCH', 3, { status: 'published', bodyEn: { markdown: 'Revision for review' } });
    expect(edit.status).toBe(200);
    expect((await query())[0].body_en).toEqual({ markdown: 'Original text' });
    const { lesson: { reviewId: editReview } } = await edit.json();
    expect((await mutation(`/platform/admin/courses/${id}/content-reviews/${editReview}/decision`, 'POST', 5, { decision: 'rejected', note: 'Please revise' })).status).toBe(200);
    expect((await query())[0].body_en).toEqual({ markdown: 'Original text' });
    const [notification] = await db.unsafe('SELECT title, excerpt, link FROM notifications WHERE dedupe_key=$1',
      [`content-review:${editReview}:rejected`]);
    const instructorCourse = `/platform/instructor/courses/${id}`;
    expect(notification).toMatchObject({
      title: expect.stringContaining('Rejected'), excerpt: 'Original lesson\nPlease revise', link: `${instructorCourse}?lesson=${lessonId}`,
    });
    const courseResponse = await app.request(instructorCourse, { headers: headers(3) });
    expect(courseResponse.status).toBe(200);
    const { course } = await courseResponse.json();
    expect(course.lessons.find((lesson: { id: string }) => lesson.id === lessonId)).toMatchObject({
      status: 'published', reviewStatus: 'rejected', reviewNote: 'Please revise', bodyEn: { markdown: 'Revision for review' },
    });
    expect(course.contentReviewHistory).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: editReview, lessonId, status: 'rejected', note: 'Please revise', link: notification.link }),
      expect.objectContaining({ id: lessonReviews[0].id, lessonId, status: 'approved' }),
    ]));
  });

  it('requires a public instructor profile both at submission and at approval, then exposes the course on that profile', async () => {
    const write = (url: string, method: string, actor: number, body: unknown) => app.request(url, {
      method, headers: { ...headers(actor), 'Content-Type': 'application/json', 'Idempotency-Key': randomUUID() }, body: JSON.stringify(body),
    });
    const instructor = '/platform/instructor/courses';
    const visibility = (visible: boolean) => db.unsafe('UPDATE teacher_directory_entries SET is_visible=$1 WHERE id=4', [visible]);
    try {
      await visibility(false);
      const draft = await write(instructor, 'POST', 4, { slug: 'public-instructor-fixture', titleEn: 'Course with a public instructor' });
      expect(draft.status).toBe(201);
      const { course: { id } } = await draft.json();
      const submit = () => write(`${instructor}/${id}`, 'PATCH', 4, { status: 'pending_review', targetStatus: 'published' });
      expect((await submit()).status).toBe(409);
      const lesson = await write(`${instructor}/${id}/lessons`, 'POST', 4, {
        titleEn: 'First lesson', slug: 'first-lesson', ordinal: 1, appendToCourse: true, status: 'pending_review',
        targetStatus: 'published', publishCourseWithLesson: true,
      });
      expect(lesson.status, await lesson.clone().text()).toBe(201);
      const receipt = (await lesson.json()).lesson;
      expect(receipt).toMatchObject({ reviewStatus: 'pending', courseReviewId: null, courseReviewNeedsPublicProfile: true });
      expect(await db.unsafe("SELECT lesson_id FROM platform_content_reviews WHERE course_id=$1 AND status='pending'", [id]))
        .toEqual([{ lesson_id: receipt.id }]);
      expect((await app.request(`/platform/courses/${id}`)).status).toBe(404);
      await visibility(true);
      const submitted = await submit();
      expect(submitted.status).toBe(200);
      const { course: { reviewId } } = await submitted.json();
      const approve = () => write(`/platform/admin/courses/${id}/content-reviews/${reviewId}/decision`, 'POST', 5, { decision: 'approved' });
      await visibility(false);
      expect((await approve()).status).toBe(409);
      await visibility(true);
      expect((await approve()).status).toBe(200);
      const directory = await app.request('/platform/teachers/4/courses');
      expect(directory.status).toBe(200);
      expect((await directory.json()).items).toContainEqual(expect.objectContaining({ id }));
      const detail = await app.request(`/platform/courses/${id}`);
      expect((await detail.json()).course.instructors).toContainEqual(expect.objectContaining({ teacherEntryId: 4 }));
    } finally { await visibility(true); }
  });

  const writeCourseFlow = (url: string, method: string, actor: number, body?: unknown) => app.request(url, {
    method,
    headers: { ...headers(actor), 'Content-Type': 'application/json', 'Idempotency-Key': randomUUID() },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const submitPublication = { status: 'pending_review', targetStatus: 'published' };
  async function createFlowCourse(slug: string, fields = {}) {
    const response = await writeCourseFlow('/platform/instructor/courses', 'POST', 3, { slug, titleEn: slug, ...fields });
    expect(response.status, await response.clone().text()).toBe(201);
    return (await response.json()).course.id as string;
  }

  it.each(['PATCH', 'DELETE'])('withdraws pending course and lesson reviews when archived through %s', async method => {
    const id = await createFlowCourse(`archive-flow-${method.toLowerCase()}`, submitPublication);
    const instructor = `/platform/instructor/courses/${id}`;
    const admin = `/platform/admin/courses/${id}`;
    const lesson = { ...submitPublication, slug: 'first', titleEn: 'First', ordinal: 1 };
    expect((await writeCourseFlow(`${instructor}/lessons`, 'POST', 3, lesson)).status).toBe(201);
    const reviewIds = await db.unsafe("SELECT id FROM platform_content_reviews WHERE course_id=$1 AND status='pending'", [id]);
    expect(reviewIds).toHaveLength(2);
    expect((await writeCourseFlow(admin, method, 5, method === 'PATCH' ? { status: 'archived' } : undefined)).status).toBe(200);
    expect(await db.unsafe("SELECT status FROM platform_content_reviews WHERE course_id=$1", [id]))
      .toEqual([{ status: 'withdrawn' }, { status: 'withdrawn' }]);
    const queue = await app.request('/platform/admin/courses?pending=1', { headers: headers(5) });
    expect((await queue.json()).courses).not.toContainEqual(expect.objectContaining({ id }));
    expect((await writeCourseFlow(instructor, 'PATCH', 3, submitPublication)).status).toBe(409);
    expect((await writeCourseFlow(`${instructor}/lessons`, 'POST', 3, { ...lesson, slug: 'second', ordinal: 2 })).status).toBe(409);
    expect((await writeCourseFlow(instructor, 'PATCH', 3, { status: 'draft' })).status).toBe(200);
    expect((await writeCourseFlow(instructor, 'PATCH', 3, submitPublication)).status).toBe(200);
    expect((await writeCourseFlow(`${admin}/content-reviews/approve-all`, 'POST', 5, {})).status).toBe(200);
  });

  it('does not queue an approved course again unless the submitted version changes', async () => {
    const id = await createFlowCourse('unchanged-publication', { ...submitPublication, presentation: { tags: ['topic:speed','puzzle:333'] } });
    const owner = `/platform/instructor/courses/${id}`;
    expect((await writeCourseFlow(`/platform/admin/courses/${id}/content-reviews/approve-all`, 'POST', 5, {})).status).toBe(200);
    const counts = () => db.unsafe('SELECT (SELECT count(*) FROM platform_content_reviews WHERE course_id=$1) AS reviews, (SELECT count(*) FROM platform_course_revisions WHERE course_id=$1) AS revisions', [id]);
    const initial = await counts();
    for (const fields of [{}, { presentation: { tags: ['puzzle:333','topic:speed'] } }]) {
      const result = await writeCourseFlow(owner, 'PATCH', 3, { ...submitPublication, ...fields });
      expect(await result.json()).toMatchObject({ course: { id, status: 'published', unchanged: true } });
      expect(await counts()).toEqual(initial);
    }
    await writeCourseFlow(owner, 'PATCH', 3, { status: 'draft', summaryEn: 'Changed summary' });
    const saved = await counts();
    const reset = await writeCourseFlow(owner, 'PATCH', 3, { ...submitPublication, summaryEn: '' });
    expect(await reset.json()).toMatchObject({ course: { unchanged: true } });
    expect(await counts()).toEqual(saved);
    const changed = await writeCourseFlow(owner, 'PATCH', 3, submitPublication);
    expect(await changed.json()).toMatchObject({ course: { reviewStatus: 'pending' } });
  });

  it('reports a linked course review only for the lesson that opened it', async () => {
    const id = await createFlowCourse('lesson-submission-receipt');
    const lessonPath = `/platform/instructor/courses/${id}/lessons`;
    const submitLesson = async (ordinal: number) => {
      const res = await writeCourseFlow(lessonPath, 'POST', 3, {
        ...submitPublication, publishCourseWithLesson: true, ordinal, slug: `lesson-${ordinal}`, titleEn: `Lesson ${ordinal}`,
      });
      expect(res.status).toBe(201);
      return (await res.json()).lesson;
    };
    const first = await submitLesson(1);
    const [courseReview] = await db.unsafe('SELECT id FROM platform_content_reviews WHERE course_id=$1 AND lesson_id IS NULL', [id]);
    expect(first.courseReviewId).toBe(courseReview.id);
    expect((await submitLesson(2)).courseReviewId).toBeNull();
    const rejection = await writeCourseFlow(`/platform/admin/courses/${id}/content-reviews/${courseReview.id}/decision`, 'POST', 5,
      { decision: 'rejected', note: 'Revise the course details.' });
    expect(rejection.status).toBe(200);
    expect((await submitLesson(3)).courseReviewId).toBeNull();
  });

  it('rejects duplicate course URL identifiers at submission and approval', async () => {
    const occupied = await createFlowCourse('taken-flow-slug');
    const id = await createFlowCourse('new-flow-slug');
    const instructor = `/platform/instructor/courses/${id}`;
    const conflict = await writeCourseFlow(instructor, 'PATCH', 3, { ...submitPublication, slug: 'taken-flow-slug' });
    expect(conflict.status).toBe(409);
    expect(await conflict.json()).toMatchObject({ error: { message: 'Course URL identifier is already in use' } });
    const accepted = await writeCourseFlow(instructor, 'PATCH', 3, { ...submitPublication, slug: 'reserved-flow-slug' });
    expect(accepted.status).toBe(200);
    const { course: { reviewId } } = await accepted.json();
    expect((await writeCourseFlow('/platform/instructor/courses', 'POST', 3, { slug: 'reserved-flow-slug', titleEn: 'Reserved' })).status).toBe(409);
    // Simulate a slug claimed by a writer predating the application lock and reservation check.
    await db.unsafe("UPDATE platform_courses SET slug='reserved-flow-slug' WHERE id=$1", [occupied]);
    const result = await writeCourseFlow(`/platform/admin/courses/${id}/content-reviews/${reviewId}/decision`, 'POST', 5, { decision: 'approved' });
    expect(result.status).toBe(409);
    expect(await result.json()).toMatchObject({ error: { message: 'Course URL identifier is already in use' } });
    expect((await db.unsafe('SELECT status FROM platform_content_reviews WHERE id=$1', [reviewId]))[0].status).toBe('pending');
  });

  it('keeps the published course visible while edits are saved, then submits the saved draft', async () => {
    const id = await createFlowCourse('working-draft-flow', submitPublication);
    const instructor = `/platform/instructor/courses/${id}`;
    const admin = `/platform/admin/courses/${id}`;
    const readCourse = async (url: string, actor?: number) => (await (await app.request(url, { headers: headers(actor) })).json()).course;
    const publicPath = '/platform/courses/working-draft-flow';
    expect((await writeCourseFlow(`${admin}/content-reviews/approve-all`, 'POST', 5, {})).status).toBe(200);
    const save = await writeCourseFlow(instructor, 'PATCH', 3, { status: 'draft', titleEn: 'Revised course', slug: 'revised-course-flow' });
    expect(save.status).toBe(200);
    expect(await save.json()).toMatchObject({ course: { status: 'published', reviewStatus: 'draft' } });
    expect(await readCourse(publicPath)).toMatchObject({ titleEn: 'working-draft-flow', status: 'published' });
    expect(await readCourse(admin, 5)).toMatchObject({ titleEn: 'working-draft-flow', reviewStatus: null });
    expect(await readCourse(instructor, 3)).toMatchObject({ titleEn: 'Revised course', reviewStatus: 'draft', reviewMetadata: { slug: 'revised-course-flow' } });
    expect((await writeCourseFlow(instructor, 'PATCH', 3, { summaryEn: 'Second draft edit' })).status).toBe(200);
    expect((await writeCourseFlow(instructor, 'PATCH', 3, submitPublication)).status).toBe(200);
    expect(await readCourse(publicPath)).toMatchObject({ titleEn: 'working-draft-flow' });
    expect((await writeCourseFlow(`${admin}/content-reviews/approve-all`, 'POST', 5, {})).status).toBe(200);
    expect(await readCourse('/platform/courses/revised-course-flow')).toMatchObject({ titleEn: 'Revised course', summaryEn: 'Second draft edit' });
  });

  it('blocks paid course publication until a lesson is published or approved in the same batch', async () => {
    const id = await createFlowCourse('paid-course-flow', { ...submitPublication, enrollmentMode: 'purchase', baseAmountMinor: 1000 });
    const admin = `/platform/admin/courses/${id}`;
    const batch = () => writeCourseFlow(`${admin}/content-reviews/approve-all`, 'POST', 5, {});
    const first = await batch();
    expect(first.status).toBe(409);
    expect(await first.json()).toMatchObject({ error: { message: 'Publish at least one lesson before publishing a paid course' } });
    expect((await app.request(`/platform/courses/${id}`)).status).toBe(404);
    const lesson = await writeCourseFlow(`/platform/instructor/courses/${id}/lessons`, 'POST', 3,
      { ...submitPublication, slug: 'first', titleEn: 'First', ordinal: 1, bodyEn: { markdown: 'Lesson content' } });
    expect(lesson.status).toBe(201);
    expect(await (await batch()).json()).toMatchObject({ approvedCount: 2 });
    expect(await (await app.request(`/platform/courses/${id}`)).json()).toMatchObject({ course: { status: 'published', lessonCount: 1 } });
  });

  it('keeps approved pricing and newer course drafts safe from older editor snapshots', async () => {
    const id = await createFlowCourse('stale-pricing-flow', submitPublication);
    const editor = `/platform/instructor/courses/${id}`;
    const admin = `/platform/admin/courses/${id}`;
    const approve = () => writeCourseFlow(`${admin}/content-reviews/approve-all`, 'POST', 5, {});
    const readEditor = async () => (await (await app.request(editor, { headers: headers(3) })).json()).course;
    const save = (patch: Record<string, unknown>) => writeCourseFlow(editor, 'PATCH', 3, patch);
    const expectStale = async (response: Response) => {
      expect(response.status).toBe(409);
      expect(await response.json()).toMatchObject({ error: { code: 'CONFLICT', details: { reason: 'course_edit_conflict' } } });
    };

    expect((await approve()).status).toBe(200);
    expect((await writeCourseFlow(`${admin}/lessons`, 'POST', 5, {
      slug: 'first', titleEn: 'First lesson', status: 'published', ordinal: 1,
    })).status).toBe(201);
    const oldEditor = await readEditor();
    const staleForm = {
      titleEn: 'New title', titleZh: oldEditor.titleZh, enrollmentMode: oldEditor.enrollmentMode,
      baseAmountMinor: Number(oldEditor.baseAmountMinor), memberAmountMinor: null, currency: oldEditor.currency,
    };
    // Sparse legacy API calls can still submit deliberate pricing changes.
    expect((await save({ ...submitPublication, baseAmountMinor: 1500, memberAmountMinor: 1100 })).status).toBe(200);
    await expectStale(await save({ editVersion: oldEditor.editVersion, ...staleForm, status: 'draft' }));
    expect((await approve()).status).toBe(200);
    await expectStale(await save({ editVersion: oldEditor.editVersion, ...submitPublication, ...staleForm }));
    await expectStale(await save({ ...staleForm, status: 'draft' }));

    const fresh = await readEditor();
    const draft = await save({ editVersion: fresh.editVersion, status: 'draft', titleEn: 'New title', baseAmountMinor: 1800 });
    expect(await draft.json()).toMatchObject({ course: { reviewStatus: 'draft' } });
    await expectStale(await save({ editVersion: fresh.editVersion, status: 'draft', titleEn: 'Overlapping edit' }));
    const workDraft = await readEditor();
    expect(workDraft).toMatchObject({ titleEn: 'New title', reviewMetadata: { baseAmountMinor: 1800 } });
    expect(Number(workDraft.reviewMetadata.memberAmountMinor)).toBe(1100);
    expect((await save({ editVersion: workDraft.editVersion, ...submitPublication })).status).toBe(200);
    expect((await approve()).status).toBe(200);
    const [live] = await db.unsafe('SELECT base_amount_minor,member_amount_minor FROM platform_courses WHERE id=$1', [id]);
    expect(Number(live.base_amount_minor)).toBe(1800);
    expect(Number(live.member_amount_minor)).toBe(1100);
  });

  it('publishes a text preview, reorders lessons atomically and preserves hidden reviews after edits', async () => {
    const write = (url: string, actor: number, body: unknown, method = 'POST', idempotencyKey: string = randomUUID()) => app.request(url, {
      method, headers: { ...headers(actor), 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
      body: JSON.stringify(body),
    });
    const create = await write('/platform/instructor/courses', 3, {
      slug: 'qa-text-course', titleEn: 'Text-only beginner course', status: 'published',
      presentation: { tags: ['puzzle:333', 'topic:beginner'], target: 'Solve independently' },
    });
    expect(create.status, await create.clone().text()).toBe(201);
    const id = (await create.json()).course.id;
    const editor = `/platform/instructor/courses/${id}`;
    const adminCourse = `/platform/admin/courses/${id}`;
    const createLesson = (slug: string, ordinal: number, lessonType: string, accessScope: string) => write(`${editor}/lessons`, 3, {
      slug, ordinal, lessonType, accessScope, status: 'published', titleEn: `QA ${slug}`, bodyEn: { markdown: '**Notes**' },
    });
    const introResult = await createLesson('intro-qa', 4, 'introduction', 'public');
    const trialResult = await createLesson('free-qa', 9, 'core', 'public');
    expect([introResult.status, trialResult.status]).toEqual([201, 201]);
    const { lesson: { id: intro } } = await introResult.json();
    const { lesson: { id: trial } } = await trialResult.json();
    const reviewQueue = await app.request('/platform/admin/courses?pending=1', { headers: headers(5) });
    expect(await reviewQueue.json()).toMatchObject({ courses: expect.arrayContaining([expect.objectContaining({ id, reviewStatus: 'pending' })]) });
    const quiz = { titleEn: 'After reading', status: 'published', passingScoreBps: 6000,
      questions: [{ type: 'boolean', promptEn: 'Read the notes?', answerKey: true, explanation: 'The lesson includes written notes.' }] };
    expect((await write(`${editor}/lessons/${trial}/quizzes`, 3, quiz)).status).toBe(409);
    const approveUrl = `${adminCourse}/content-reviews/approve-all`;
    expect((await write(approveUrl, 3, {})).status).toBe(403);
    const approved = await write(approveUrl, 5, {}, 'POST', 'qa-batch-approve');
    expect(approved.status, await approved.clone().text()).toBe(200);
    expect(await approved.json()).toEqual({ approvedCount: 3 });
    expect(await (await write(approveUrl, 5, {}, 'POST', 'qa-batch-approve')).json()).toEqual({ approvedCount: 3 });
    const batchLinks = [`${editor}?tab=details`, `${editor}?lesson=${intro}`, `${editor}?lesson=${trial}`].sort();
    expect(await db.unsafe(`SELECT link FROM notifications
      WHERE user_key='u3' AND kind='teaching_message' AND dedupe_key LIKE '%:approved' AND link=ANY($1::text[]) ORDER BY link`,
    [batchLinks])).toEqual(batchLinks.map(link => ({ link })));
    expect(await db.unsafe(`SELECT count(*)::int AS count FROM platform_outbox_events
      WHERE event_type='platform.lesson.updated' AND aggregate_id=ANY($1::text[])`, [[intro, trial]])).toEqual([{ count: 2 }]);

    const quizResult = await write(`${editor}/lessons/${trial}/quizzes`, 3, quiz);
    expect(quizResult.status, await quizResult.clone().text()).toBe(201);
    const { id: quizId, reviewId: quizReview, reviewStatus } = (await quizResult.json()).quiz;
    expect(reviewStatus).toBe('pending');
    const quizPath = `${editor}/lessons/${trial}/quizzes/${quizId}`;
    const adminQuizPath = `${adminCourse}/lessons/${trial}/quizzes/${quizId}`;
    const readQuiz = async (url: string, actor: number) => (await app.request(url, { headers: headers(actor) })).json();
    const readLiveQuiz = async () => (await db.unsafe('SELECT slug,status,current_revision FROM platform_quizzes WHERE id=$1', [quizId]))[0];
    const initialQuiz = await readLiveQuiz();
    expect(initialQuiz.slug).toMatch(/^quiz-[0-9a-f-]+$/);
    expect(initialQuiz.status).toBe('draft');
    expect((await write(`/learning/lessons/${trial}/quiz`, 1, { quizId, answers: [false] })).status).toBe(404);
    expect((await readQuiz(adminCourse, 5)).course.pendingQuizzes).toMatchObject([{ id: quizId, lessonId: trial, titleEn: quiz.titleEn }]);
    expect((await readQuiz(adminQuizPath, 5)).quiz).toMatchObject({
      titleZh: quiz.titleEn, titleEn: quiz.titleEn, reviewId: quizReview,
      questions: [expect.objectContaining({ explanation: 'The lesson includes written notes.' })],
    });
    expect((await write(quizPath, 3, { titleEn: 'Pending lock' }, 'PATCH')).status).toBe(409);
    expect((await write(approveUrl, 5, {})).status).toBe(200);
    const liveQuiz = await readLiveQuiz();
    expect(liveQuiz.status).toBe('published');
    expect(liveQuiz.current_revision).toBeGreaterThan(initialQuiz.current_revision);
    const quizCounts = () => db.unsafe(`SELECT
      (SELECT COUNT(*) FROM platform_quiz_revisions WHERE quiz_id=$1) AS revisions,
      (SELECT COUNT(*) FROM platform_content_reviews WHERE quiz_id=$1) AS reviews`, [quizId]);
    const approvedCounts = await quizCounts();
    for (const input of [quiz, { status: 'pending_review', targetStatus: 'published' }]) {
      const duplicate = await write(quizPath, 3, input, 'PATCH');
      expect(await duplicate.json()).toMatchObject({ quiz: { id: quizId, unchanged: true } });
    }
    expect(await quizCounts()).toEqual(approvedCounts);
    const submission = await write(`/learning/lessons/${trial}/quiz`, 1, { quizId, answers: [false] });
    expect(submission.status, await submission.clone().text()).toBe(201);
    expect(await submission.json()).toMatchObject({ passed: false, feedback: [
      expect.objectContaining({ correct: false, explanation: 'The lesson includes written notes.' }),
    ] });

    const draft = await write(quizPath, 3, { status: 'draft', titleZh: '新版测验', titleEn: '', passingScoreBps: 7000,
      questions: [{ type: 'single_choice', promptEn: 'Read the notes?', choices: ['No', 'Yes'], answerKey: 1, explanation: 'New explanation.' }],
    }, 'PATCH');
    expect(draft.status, await draft.clone().text()).toBe(200);
    expect(await readLiveQuiz()).toEqual(liveQuiz);
    expect((await readQuiz(quizPath, 3)).quiz).toMatchObject({ editStatus: 'draft', titleEn: '新版测验', revision: expect.any(Number) });
    const resubmitQuiz = () => write(quizPath, 3, { status: 'pending_review', targetStatus: 'published' }, 'PATCH');
    const pendingQuiz = await resubmitQuiz();
    expect(pendingQuiz.status, await pendingQuiz.clone().text()).toBe(200);
    const pendingId = (await pendingQuiz.json()).quiz.reviewId;
    expect((await readQuiz(adminQuizPath, 5)).quiz).toMatchObject({
      passingScoreBps: 7000, questions: [{ choices: ['No', 'Yes'], explanation: 'New explanation.' }],
      reviewBase: { titleEn: quiz.titleEn, passingScoreBps: 6000, questions: [{ explanation: 'The lesson includes written notes.' }] },
    });
    expect((await write(`${editor}/content-reviews/${pendingId}/withdraw`, 3, {})).status).toBe(200);
    expect((await readQuiz(quizPath, 3)).quiz.reviewStatus).toBe('withdrawn');
    expect(await readLiveQuiz()).toEqual(liveQuiz);
    const rejectedId = (await (await resubmitQuiz()).json()).quiz.reviewId;
    expect((await write(`${adminCourse}/content-reviews/${rejectedId}/decision`, 5, { decision: 'rejected', note: 'Revise options' })).status).toBe(200);
    expect((await readQuiz(quizPath, 3)).quiz).toMatchObject({
      status: 'published', reviewStatus: 'rejected', reviewNote: 'Revise options',
      titleEn: '新版测验', passingScoreBps: 7000, questions: [{ choices: ['No', 'Yes'], explanation: 'New explanation.' }],
    });
    const [quizNotification] = await db.unsafe('SELECT link FROM notifications WHERE dedupe_key=$1',
      [`content-review:${rejectedId}:rejected`]);
    expect(quizNotification?.link).toBe(`${editor}?lesson=${trial}&quiz=${quizId}`);
    expect(await readLiveQuiz()).toEqual(liveQuiz);
    const finalReview = (await (await resubmitQuiz()).json()).quiz.reviewId;
    expect((await write(`${adminCourse}/content-reviews/${finalReview}/decision`, 5, { decision: 'approved' })).status).toBe(200);
    expect((await readLiveQuiz()).current_revision).toBeGreaterThan(liveQuiz.current_revision);
    expect((await db.unsafe('SELECT title, excerpt FROM notifications WHERE dedupe_key=$1', [`content-review:${finalReview}:approved`]))[0])
      .toMatchObject({ title: expect.stringContaining('Quiz'), excerpt: '新版测验' });

    const moved = await write(`${editor}/lessons/${trial}`, 3, { move: 'up' }, 'PATCH', 'qa-move-lesson');
    expect(moved.status, await moved.clone().text()).toBe(200);
    expect((await write(`${editor}/lessons/${trial}`, 3, { move: 'up' }, 'PATCH', 'qa-move-lesson')).status).toBe(200);
    expect(await db.unsafe('SELECT id::text, ordinal FROM platform_lessons WHERE course_id=$1 ORDER BY ordinal', [id]))
      .toEqual([{ id: trial, ordinal: 4 }, { id: intro, ordinal: 9 }]);
    const orderedCourse = await app.request(`/platform/courses/${id}`);
    expect((await orderedCourse.json()).course.lessons.map((lesson: { id: string }) => lesson.id)).toEqual([trial, intro]);
    const classroom = await app.request(`/learning/lessons/${trial}/state`, { headers: headers(1) });
    expect((await classroom.json()).lessons.map((lesson: { id: string }) => lesson.id)).toEqual([trial, intro]);

    const list = '/platform/courses?trial=1&puzzle=333&category=beginner&facets=1&q=Text-only+beginner&pageSize=1';
    const catalog = await app.request(list);
    expect(catalog.status, await catalog.clone().text()).toBe(200);
    const catalogData = await catalog.json();
    expect(catalogData).toMatchObject({ total: 1, courses: [{ id, firstTrialLessonId: trial, presentation: { tags: ['puzzle:333', 'topic:beginner'] } }],
      categories: expect.arrayContaining(['puzzle:333', 'topic:beginner']), catalogTopicPuzzles: { beginner: ['333'] } });
    expect(catalogData.courses[0].presentation).not.toHaveProperty('target');
    expect(await (await app.request(list + '&page=2')).json()).toMatchObject({ total: 1, courses: [] });
    const lessonPage = await app.request(`/platform/courses/${id}/lessons/${trial}`);
    expect(await lessonPage.json()).toMatchObject({ lesson: { mediaId: null, lessonType: 'core', bodyEn: { markdown: '**Notes**' } } });
    expect((await app.request(`/lessons/${trial}/media`)).status).toBe(404);

    const [entitlement] = await db.unsafe('INSERT INTO platform_course_entitlements(user_id,course_id,valid_from) VALUES(1,$1,NOW()) RETURNING id', [id]);
    await db.unsafe(`INSERT INTO platform_entitlement_ledger(entitlement_id,entry_type,delta_access,valid_from,reason,actor_user_id)
      VALUES($1,'grant',1,NOW(),'Course test fixture',5)`, [entitlement.id]);
    for (const lessonId of [trial, intro]) {
      const progress = await write(`/me/progress/${lessonId}`, 1, { positionSeconds: 0, progressBps: 10000, status: 'completed' }, 'PUT');
      expect(progress.status, await progress.clone().text()).toBe(200);
    }
    const courses = await app.request(`/me/courses?courseIds=${id}`, { headers: headers(1) });
    expect(await courses.json()).toMatchObject({ items: [{ id, completedLessons: 2, progressBps: 10000 }] });
    const certificate = await write('/me/certificates', 1, { courseId: id });
    expect(certificate.status, await certificate.clone().text()).toBe(201);

    const review = await write(`/courses/${id}/reviews`, 1, { rating: 2, body: 'Original comment' });
    expect(review.status, await review.clone().text()).toBe(200);
    const { id: reviewId } = await review.json();
    const hideUrl = `/admin/courses/${id}/reviews/${reviewId}`;
    expect((await write(hideUrl, 1, { note: 'Test moderation' }, 'PATCH')).status).toBe(403);
    const hidden = await write(hideUrl, 5, { note: 'Test moderation' }, 'PATCH');
    expect(hidden.status, await hidden.clone().text()).toBe(200);
    expect(await (await write(`/courses/${id}/reviews`, 1, { rating: 3, body: 'Edited comment' })).json())
      .toMatchObject({ status: 'hidden', body: 'Edited comment' });
    const view = await app.request(adminCourse, { headers: headers(5) });
    expect(view.status, await view.clone().text()).toBe(200);
    expect(await view.json()).toMatchObject({ course: { reviewsForModeration: [{ id: reviewId, status: 'hidden', moderationNote: 'Test moderation' }] } });

    const resubmit = await write(editor, 3, { status: 'published', titleEn: 'Updated lesson course', baseAmountMinor: 3500 }, 'PATCH');
    expect(resubmit.status).toBe(200);
    const comparison = await app.request(adminCourse, { headers: headers(5) });
    expect(await comparison.json()).toMatchObject({ course: {
      titleEn: 'Updated lesson course', reviewMetadata: { baseAmountMinor: 3500 },
      reviewBase: { titleEn: 'Text-only beginner course', baseAmountMinor: 0 },
    } });
  });

  it('keeps a published lesson available while the instructor saves, reopens and submits a draft', async () => {
    const id = await createFlowCourse('lesson-working-draft', submitPublication);
    const owner = `/platform/instructor/courses/${id}`;
    const admin = `/platform/admin/courses/${id}`;
    expect((await writeCourseFlow(`${admin}/content-reviews/approve-all`, 'POST', 5, {})).status).toBe(200);
    const createLesson = async (slug: string, ordinal: number) => {
      const response = await writeCourseFlow(`${admin}/lessons`, 'POST', 5, {
        slug, ordinal, status: 'published', accessScope: 'public', titleEn: slug, bodyEn: { markdown: 'Published notes' },
      });
      expect(response.status, await response.clone().text()).toBe(201);
      return (await response.json()).lesson.id as string;
    };
    const lessonId = await createLesson('first', 1);
    await createLesson('second', 2);
    const ownerLesson = `${owner}/lessons/${lessonId}`;
    const readLesson = async (url: string, actor?: number) => {
      const response = await app.request(url, { headers: headers(actor) });
      expect(response.status, await response.clone().text()).toBe(200);
      const { lesson, course } = await response.json();
      return lesson ?? course.lessons.find((row: { id: string }) => row.id === lessonId);
    };
    const publicPath = `/platform/courses/${id}/lessons/${lessonId}`;
    expect((await writeCourseFlow(ownerLesson, 'PATCH', 1, { status: 'working_draft', titleEn: 'Unauthorized' })).status).toBe(403);
    const saved = await writeCourseFlow(ownerLesson, 'PATCH', 3, {
      status: 'working_draft', slug: 'renamed-lesson', titleEn: 'Draft title',
      bodyEn: { markdown: 'Draft notes' }, lessonType: 'core',
    });
    expect(saved.status, await saved.clone().text()).toBe(200);
    expect(await saved.json()).toMatchObject({ lesson: { id: lessonId, status: 'published', reviewStatus: 'draft' } });
    expect(await readLesson(owner, 3)).toMatchObject({
      status: 'published', slug: 'renamed-lesson', titleEn: 'Draft title', bodyEn: { markdown: 'Draft notes' },
      lessonType: 'core', reviewStatus: 'draft', reviewBase: { titleEn: 'first' },
    });
    expect(await readLesson(`${admin}?reviewOnly=1`, 5)).toMatchObject({ titleEn: 'first', reviewStatus: null });
    expect(await readLesson(publicPath)).toMatchObject({ titleEn: 'first', bodyEn: { markdown: 'Published notes' } });

    const moved = await writeCourseFlow(ownerLesson, 'PATCH', 3, { move: 'down' });
    expect(moved.status, await moved.clone().text()).toBe(200);
    const edited = await writeCourseFlow(ownerLesson, 'PATCH', 3, { status: 'draft', titleEn: 'Final title' });
    expect(edited.status, await edited.clone().text()).toBe(200);
    expect(await readLesson(owner, 3)).toMatchObject({
      status: 'published', reviewStatus: 'draft', titleEn: 'Final title', bodyEn: { markdown: 'Draft notes' }, ordinal: 2,
    });

    const submitted = await writeCourseFlow(ownerLesson, 'PATCH', 3, submitPublication);
    expect(submitted.status, await submitted.clone().text()).toBe(200);
    const { lesson: { reviewId, reviewStatus } } = await submitted.json();
    expect(reviewStatus).toBe('pending');
    expect(await readLesson(`${admin}?reviewOnly=1`, 5)).toMatchObject({ titleEn: 'Final title', reviewId, reviewStatus: 'pending' });
    expect(await readLesson(publicPath)).toMatchObject({ titleEn: 'first' });
    expect((await writeCourseFlow(ownerLesson, 'PATCH', 3, { status: 'working_draft', titleEn: 'While pending' })).status).toBe(409);
    const approved = await writeCourseFlow(`${admin}/content-reviews/${reviewId}/decision`, 'POST', 5, { decision: 'approved' });
    expect(approved.status, await approved.clone().text()).toBe(200);
    expect(await readLesson(publicPath)).toMatchObject({
      slug: 'renamed-lesson', titleEn: 'Final title', bodyEn: { markdown: 'Draft notes' }, lessonType: 'core', ordinal: 2,
    });
  });

  it('keeps effective trial permissions through old snapshots and independent course and lesson approvals', async () => {
    const id = randomUUID();
    await db.begin(async tx => {
      await tx.unsafe("INSERT INTO platform_courses(id,slug,status,current_revision,published_at) VALUES($1,'qa-stale-trials','published',1,NOW())", [id]);
      await tx.unsafe(`INSERT INTO platform_course_revisions(course_id,revision,title_en,status,content_hash,presentation,published_at)
        VALUES($1,1,'Independent trials','published',decode(repeat('ab',32),'hex'),'{"trialLessonIds":[]}'::jsonb,NOW())`, [id]);
      await tx.unsafe(`INSERT INTO platform_course_owners(course_id,instructor_id,role)
        SELECT $1,id,'owner' FROM platform_instructors WHERE user_id=3`, [id]);
    });
    const editor = `/platform/instructor/courses/${id}`;
    const adminCourse = `/platform/admin/courses/${id}`;
    const write = (path: string, actor: number, body: unknown, method = 'POST') => app.request(path, {
      method, headers: { ...headers(actor), 'Content-Type': 'application/json', 'Idempotency-Key': randomUUID() }, body: JSON.stringify(body),
    });
    const getCourse = async (path: string, actor: number) => (await (await app.request(path, { headers: headers(actor) })).json()).course;
    const add = async (ordinal: number, lessonType: string, accessScope?: string) => {
      const result = await write(`${adminCourse}/lessons`, 5, { ordinal, lessonType, slug: `trial-test-${ordinal}`, titleZh: `课时 ${ordinal}`, status: 'published', accessScope });
      expect(result.status, await result.clone().text()).toBe(201);
      return (await result.json()).lesson.id;
    };
    const scope = async (lesson: string) => (await db.unsafe('SELECT access_scope FROM platform_lessons WHERE id=$1', [lesson]))[0].access_scope;
    const intro = await add(1, 'introduction', 'public');
    const preview = await add(2, 'core', 'public');
    const paid = await add(3, 'core', 'entitled');
    const other = await add(4, 'core', 'entitled');
    const defaultAccess = await add(5, 'core');
    expect(await scope(defaultAccess)).toBe('entitled');
    const legacyClassification = await write(`${adminCourse}/lessons/${defaultAccess}`, 5, { lessonType: 'introduction' }, 'PATCH');
    expect(legacyClassification.status).toBe(200);
    expect(await scope(defaultAccess)).toBe('entitled');
    expect(await scope(intro)).toBe('public');
    expect((await getCourse(editor, 3)).presentation).not.toHaveProperty('trialLessonIds');
    const stale = await write(adminCourse, 5, { titleEn: 'Title only', presentation: { trialLessonIds: [] } }, 'PATCH');
    expect(stale.status, await stale.clone().text()).toBe(200);
    expect(await scope(preview)).toBe('public');
    const next = await write(editor, 3, { status: 'published', trialSelectionChanged: true, presentation: { trialLessonIds: [preview, paid] } }, 'PATCH');
    expect(next.status, await next.clone().text()).toBe(200);
    expect((await getCourse(editor, 3)).presentation.trialLessonIds).toEqual([paid, preview].sort());
    const lessonChange = await write(`${editor}/lessons/${other}`, 3, { status: 'published', accessScope: 'public' }, 'PATCH');
    expect(lessonChange.status, await lessonChange.clone().text()).toBe(200);
    expect((await getCourse(editor, 3)).lessons.find((lesson: { id: string }) => lesson.id === other)).toMatchObject({
      accessScope: 'public', liveAccessScope: 'entitled', reviewBase: { accessScope: 'entitled' },
    });
    const { reviewId: lessonReview } = (await lessonChange.json()).lesson;
    expect((await write(`${adminCourse}/content-reviews/${lessonReview}/decision`, 5, { decision: 'approved' })).status).toBe(200);
    expect((await write(`${adminCourse}/content-reviews/approve-all`, 5, {})).status).toBe(200);
    expect(await Promise.all([intro, preview, paid, other].map(scope))).toEqual(['public', 'public', 'public', 'public']);
    const published = await getCourse(`/platform/courses/${id}`, 1);
    expect(published.presentation).not.toHaveProperty('trialLessonIds');
    expect(published.lessons[0]).toMatchObject({ lessonType: 'introduction', titleZh: '课时 1', titleEn: '课时 1' });
    expect((await (await app.request('/platform/courses?trial=1&q=Title+only')).json()).courses).toMatchObject([{ id, firstTrialLessonId: intro }]);
  });

  it('exposes legacy presentation defaults without changing the sealed course revision', async () => {
    const response = await app.request(`/platform/admin/courses/${legacyCourseId}`, { headers: headers(5) });
    expect(response.status, await response.clone().text()).toBe(200);
    expect(await response.json()).toMatchObject({ course: { presentation: {
      levelZh: '零基础学员', targetEn: 'Custom goal', tags: ['puzzle:333', 'topic:beginner'],
    } } });
    const [row] = await db.unsafe('SELECT presentation FROM platform_course_revisions WHERE course_id=$1', [legacyCourseId]);
    expect(row.presentation).toEqual({ targetEn: 'Custom goal' });
  });

  it('denies new media access when an entitlement expires or is revoked', async () => {
    try {
      await db.unsafe(`UPDATE platform_course_entitlements SET valid_from=NOW()-INTERVAL '2 days',valid_until=NOW()-INTERVAL '1 day' WHERE user_id=1`);
      expect((await descriptor(0, 1)).status).toBe(403);
      await db.unsafe(`UPDATE platform_course_entitlements SET valid_until=NULL,status='revoked' WHERE user_id=1`);
      expect((await descriptor(0, 1)).status).toBe(403);
    } finally {
      await db.unsafe(`UPDATE platform_course_entitlements SET valid_from=NOW(),valid_until=NULL,status='active' WHERE user_id=1`);
    }
  });

  it('hides new media access for draft or archived courses, including public lessons', async () => {
    try {
      for (const status of ['draft', 'archived']) {
        await db.unsafe('UPDATE platform_courses SET status=$2,archived_at=NOW() WHERE id=$1', [courseId, status]);
        expect((await descriptor(0, 1)).status).toBe(404);
        expect((await descriptor(2)).status).toBe(404);
      }
      await db.unsafe(`UPDATE platform_courses SET status='unlisted',archived_at=NULL WHERE id=$1`, [courseId]);
      expect((await descriptor(0, 1)).status).toBe(200);
    } finally {
      await db.unsafe(`UPDATE platform_courses SET status='published',archived_at=NULL WHERE id=$1`, [courseId]);
    }
  });

  it('projects directory posters only for public or individually authorized lessons', async () => {
    const publicDetail = await app.request(`/platform/courses/${courseId}`);
    expect(publicDetail.status, await publicDetail.clone().text()).toBe(200);
    const { course: publicCourse } = await publicDetail.json();
    const [first, second, publicLesson] = publicCourse.lessons.slice(0, 3);
    expect(first.posterUrl).toBeUndefined();
    expect(second.posterUrl).toBeUndefined();
    expect(publicLesson).toMatchObject({ id: lessons[2], posterUrl: `/v1/platform/lessons/${lessons[2]}/cover`, hasVideo: true });
    expect(publicLesson.coverId).toBeUndefined();
    expect((await app.request(publicLesson.posterUrl.replace(/^\/v1\/platform/, ''))).status).toBe(200);

    const entitledDetail = await app.request(`/platform/courses/${courseId}?includeAccess=1`, { headers: headers(1) });
    expect(entitledDetail.status, await entitledDetail.clone().text()).toBe(200);
    const { course: entitledCourse } = await entitledDetail.json();
    const granted = entitledCourse.lessons.find((lesson: { id: string }) => lesson.id === lessons[0]);
    expect(granted.posterUrl).toMatch(new RegExp(`^/v1/platform/lessons/${lessons[0]}/cover\\?token=`));
    expect((await app.request(granted.posterUrl.replace(/^\/v1\/platform/, ''))).status).toBe(200);
    expect(entitledCourse.lessons.find((lesson: { id: string }) => lesson.id === lessons[1]).posterUrl).toBeUndefined();
    expect((await app.request(`/lessons/${lessons[0]}/cover`)).status).toBe(401);
  });

  it('serves signed video ranges and cover bytes with private headers and HEAD support', async () => {
    const response = await descriptor(0, 1);
    expect(response.headers.get('Cache-Control')).toBe('private, no-store');
    const { accessUrl, posterUrl } = await response.json();
    const ranged = await requestUrl(accessUrl, { headers: { Range: 'bytes=2-5' } });
    expect(ranged.status).toBe(206);
    expect(ranged.headers.get('Content-Range')).toBe('bytes 2-5/16');
    expect(ranged.headers.get('Cache-Control')).toBe('private, no-store');
    expect(ranged.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(await ranged.text()).toBe('2345');
    const head = await requestUrl(accessUrl, { method: 'HEAD' });
    expect(head.status).toBe(200);
    expect(head.headers.get('Content-Length')).toBe('16');
    expect(await head.text()).toBe('');
    const unsatisfiable = await requestUrl(accessUrl, { headers: { Range: 'bytes=16-' } });
    expect(unsatisfiable.status).toBe(416);
    expect(unsatisfiable.headers.get('Content-Range')).toBe('bytes */16');
    const poster = await requestUrl(posterUrl);
    expect(poster.headers.get('Content-Type')).toBe('image/png');
    expect(Buffer.from(await poster.arrayBuffer())).toEqual(bytes);
  });

  it('rejects tampered, expired, cross-lesson and video-as-cover tokens', async () => {
    const { accessUrl } = await (await descriptor(0, 1)).json();
    const signed = new URL(accessUrl);
    const token = signed.searchParams.get('token')!;
    const expired = createPlatformMediaToken({ mediaId, binding: `lesson:${lessons[0]}:1`, nowSeconds: Math.floor(Date.now() / 1000) - 301 });
    const [payload, signature] = token.split('.');
    const tampered = `${payload}.${signature.startsWith('A') ? 'B' : 'A'}${signature.slice(1)}`;
    for (const invalid of [tampered, expired.token]) {
      expect((await app.request(`/lessons/${lessons[0]}/media?token=${invalid}`)).status).toBe(403);
    }
    expect((await app.request(`/lessons/${lessons[1]}/media?token=${token}`)).status).toBe(403);
    expect((await app.request(`/lessons/${lessons[0]}/cover?token=${token}`)).status).toBe(403);
  });

  it('fails closed when the stored media no longer matches its metadata', async () => {
    const { accessUrl } = await (await descriptor(0, 1)).json();
    await writeFile(path.join(mediaDirectory, 'lesson.mp4'), bytes.subarray(1));
    try {
      const response = await requestUrl(accessUrl);
      expect(response.status).toBe(500);
      expect(await response.json()).toMatchObject({ error: { code: 'PRIVATE_DATA_UNREADABLE' } });
    } finally { await writeFile(path.join(mediaDirectory, 'lesson.mp4'), bytes); }
  });

  it('reuses an identical live cover and preserves rejected lesson changes when resubmitting a cover', async () => {
    const id = await createFlowCourse('cover-review-flow', submitPublication);
    const instructor = `/platform/instructor/courses/${id}`;
    const admin = `/platform/admin/courses/${id}`;
    const create = await writeCourseFlow(`${instructor}/lessons`, 'POST', 3, {
      ...submitPublication, slug: 'live', ordinal: 1, titleEn: 'Published lesson', accessScope: 'public',
    });
    expect(create.status, await create.clone().text()).toBe(201);
    const lessonId = (await create.json()).lesson.id;
    const approveAll = () => writeCourseFlow(`${admin}/content-reviews/approve-all`, 'POST', 5, {});
    expect((await approveAll()).status).toBe(200);
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jR2YAAAAASUVORK5CYII=', 'base64');
    const newPng = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNgYAAAAAMAASsJTYQAAAAASUVORK5CYII=', 'base64');
    const upload = async (file: Buffer) => {
      const response = await app.request(`${instructor}/lessons/${lessonId}/cover-review`, {
        method: 'PUT',
        headers: { ...headers(3), 'Content-Type': 'image/png', 'Idempotency-Key': randomUUID() },
        body: new Uint8Array(file),
      });
      expect(response.status, await response.clone().text()).toBe(200);
      return (await response.json()).lesson;
    };
    const first = await upload(png);
    expect(first.reviewStatus).toBe('pending');
    expect((await approveAll()).status).toBe(200);
    const counts = async () => (await db.unsafe(`SELECT
      (SELECT count(*)::int FROM platform_content_reviews WHERE lesson_id=$1) AS reviews,
      (SELECT count(*)::int FROM platform_lesson_revisions WHERE lesson_id=$1) AS revisions,
      (SELECT count(*)::int FROM platform_media_assets) AS assets`, [lessonId]))[0];
    const baseline = await counts();
    expect(await upload(png)).toMatchObject({ id: lessonId, unchanged: true, coverMediaId: first.coverMediaId });
    expect(await counts()).toEqual(baseline);

    const edited = await writeCourseFlow(`${instructor}/lessons/${lessonId}`, 'PATCH', 3, {
      ...submitPublication, slug: 'candidate', ordinal: 2, lessonType: 'core', accessScope: 'entitled',
      bodyEn: { markdown: 'Candidate content' },
    });
    expect(edited.status, await edited.clone().text()).toBe(200);
    const decide = (review: string, decision: 'approved' | 'rejected') =>
      writeCourseFlow(`${admin}/content-reviews/${review}/decision`, 'POST', 5, { decision, note: 'Cover review fixture' });
    const pendingReview = async () => (await db.unsafe("SELECT id,metadata FROM platform_content_reviews WHERE lesson_id=$1 AND status='pending'", [lessonId]))[0];
    const originalReview = await pendingReview();
    expect(originalReview.metadata).toMatchObject({ slug: 'candidate', ordinal: 2, lessonType: 'core', accessScope: 'entitled', accessScopeChanged: true });
    expect((await decide(originalReview.id, 'rejected')).status).toBe(200);
    const beforeResubmitting = await counts();
    expect(await upload(png)).toMatchObject({ reviewStatus: 'pending', coverMediaId: first.coverMediaId });
    expect(await counts()).toEqual({ ...beforeResubmitting, reviews: Number(beforeResubmitting.reviews) + 1, revisions: Number(beforeResubmitting.revisions) + 1 });
    const sameCoverReview = await pendingReview();
    expect(sameCoverReview.metadata).toEqual(originalReview.metadata);
    expect((await decide(sameCoverReview.id, 'rejected')).status).toBe(200);

    const changed = await upload(newPng);
    expect(changed).toMatchObject({ reviewStatus: 'pending' });
    expect(changed.coverMediaId).not.toBe(first.coverMediaId);
    const newCoverReview = await pendingReview();
    expect(newCoverReview.metadata).toEqual(originalReview.metadata);
    expect((await decide(newCoverReview.id, 'approved')).status).toBe(200);
    const [published] = await db.unsafe(`SELECT l.slug,l.ordinal,l.lesson_type,l.access_scope,r.body_en,r.cover_media_id
      FROM platform_lessons l JOIN platform_lesson_revisions r ON r.lesson_id=l.id AND r.revision=l.current_revision
      WHERE l.id=$1`, [lessonId]);
    expect(published).toMatchObject({
      slug: 'candidate', ordinal: 2, lesson_type: 'core', access_scope: 'entitled',
      body_en: { markdown: 'Candidate content' }, cover_media_id: changed.coverMediaId,
    });

    const saveDraft = await writeCourseFlow(`${instructor}/lessons/${lessonId}`, 'PATCH', 3, {
      status: 'working_draft', bodyEn: { markdown: 'Private draft content' },
    });
    expect(saveDraft.status, await saveDraft.clone().text()).toBe(200);
    expect((await saveDraft.json()).lesson.reviewStatus).toBe('draft');
    const draftCover = await upload(png);
    expect(draftCover.reviewStatus).toBe('draft');
    expect(await pendingReview()).toBeUndefined();
    const beforeDuplicateDraft = await counts();
    expect(await upload(png)).toMatchObject({ unchanged: true, revision: draftCover.revision, coverMediaId: draftCover.coverMediaId });
    expect(await counts()).toEqual(beforeDuplicateDraft);
    const [draftRevision] = await db.unsafe(`
      SELECT r.body_en,r.cover_media_id,l.current_revision,review.status,review.metadata
      FROM platform_lesson_revisions r
      JOIN platform_lessons l ON l.id=r.lesson_id
      JOIN platform_content_reviews review ON review.lesson_id=l.id AND review.candidate_revision=r.revision
      WHERE r.lesson_id=$1 AND r.revision=$2`, [lessonId, draftCover.revision]);
    expect(draftRevision).toMatchObject({
      status: 'draft', body_en: { markdown: 'Private draft content' }, cover_media_id: draftCover.coverMediaId,
      metadata: { accessScopeChanged: false },
    });
    expect(draftRevision.current_revision).not.toBe(draftCover.revision);
  });

  it('allows only the active course publisher to replace the live lesson cover from the classroom', async () => {
    const lessonId = lessons[2];
    const coursePath = `/platform/courses/${courseId}`;
    const path = `${coursePath}/lessons/${lessonId}/cover`;
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jR2YAAAAASUVORK5CYII=', 'base64');
    const key = randomUUID();
    const put = (actor?: number, requestKey = key) => app.request(path, {
      method: 'PUT', headers: { ...headers(actor), 'Content-Type': 'image/png', 'Idempotency-Key': requestKey }, body: new Uint8Array(png),
    });
    const editorKey = async (actor?: number) => {
      const response = await app.request(actor ? `${coursePath}?includeAccess=1` : coursePath, { headers: headers(actor) });
      expect(response.status, await response.clone().text()).toBe(200);
      return (await response.json()).course.lessonCoverEditorKey;
    };
    await db.unsafe(`INSERT INTO platform_course_owners(course_id,instructor_id,role)
      SELECT $1,id,'co_instructor' FROM platform_instructors WHERE user_id=4`, [courseId]);
    for (const actor of [undefined, 1, 4, 5]) {
      expect(await editorKey(actor)).toBeUndefined();
      expect((await put(actor)).status).toBe(actor == null ? 401 : 403);
    }
    expect(await editorKey(3)).toBe('u3');

    const original = (await (await app.request(`${coursePath}/lessons/${lessonId}`)).json()).lesson;
    const reviewRequest = (url: string, method: 'PATCH' | 'POST', actor: number, body: unknown) => app.request(url, {
      method, headers: { ...headers(actor), 'Content-Type': 'application/json', 'Idempotency-Key': randomUUID() }, body: JSON.stringify(body),
    });
    const draft = await reviewRequest(`/platform/instructor/courses/${courseId}/lessons/${lessonId}`, 'PATCH', 3, { titleEn: 'Unapproved title' });
    expect(draft.status, await draft.clone().text()).toBe(200);
    const { lesson: { reviewId } } = await draft.json();
    expect((await put(3)).status).toBe(409);
    const rejected = await reviewRequest(`/platform/admin/courses/${courseId}/content-reviews/${reviewId}/decision`, 'POST', 5, { decision: 'rejected', note: 'Revise title' });
    expect(rejected.status, await rejected.clone().text()).toBe(200);

    const update = await put(3);
    expect(update.status, await update.clone().text()).toBe(200);
    const change = (await update.json()).lesson;
    expect(change).toMatchObject({ id: lessonId, reviewStatus: null });
    expect(change.revision).toBeGreaterThan(original.revision);
    const updated = (await (await app.request(`${coursePath}/lessons/${lessonId}`)).json()).lesson;
    expect(updated).toMatchObject({ revision: change.revision, titleEn: original.titleEn, bodyEn: original.bodyEn, mediaId: original.mediaId });
    const cover = await app.request(`/lessons/${lessonId}/cover`);
    expect(Buffer.from(await cover.arrayBuffer())).toEqual(png);
    expect((await put(3)).headers.get('Idempotency-Replayed')).toBe('true');

    await db.unsafe(`UPDATE platform_course_owners SET status='inactive' WHERE course_id=$1 AND role='owner'`, [courseId]);
    expect(await editorKey(3)).toBeUndefined();
    expect((await put(3)).status).toBe(403);
  });
});
