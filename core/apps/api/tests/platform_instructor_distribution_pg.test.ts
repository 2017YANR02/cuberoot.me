import { randomUUID } from 'node:crypto';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import postgres from 'postgres';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { PLATFORM_INSTRUCTOR_PLEDGE_VERSION } from '@cuberoot/shared/platform';
import { platformCatalogRoutes } from '../src/routes/platform_catalog.js';
import { platformContentRoutes } from '../src/routes/platform_content.js';
import { platformRouter } from '../src/platform/http.js';
import { registerMediaRoutes } from '../src/platform/learning/media-routes.js';
import { registerEnrollmentRoutes } from '../src/platform/learning/enrollment-routes.js';

const fixture = vi.hoisted(() => ({ db: null as unknown }));
vi.mock('../src/db/connection.js', () => ({ get sql() { return fixture.db; } }));
vi.mock('../src/utils/recon_helpers.js', async original => ({
  ...await original<object>(),
  requireAuth: async (c: { req: { header(key: string): string | undefined } }) => {
    const uid = Number(c.req.header('X-Test-User'));
    if (!uid) throw new Error('Sign in');
    return { uid, wcaId: `u${uid}`, name: 'Instructor', isAdmin: uid === 1 };
  },
}));

const url = process.env.PLATFORM_LEARNING_TEST_DATABASE_URL;
describe.skipIf(!url)('instructor admission, publication and revocation in an isolated schema', () => {
  const schema = 'distribution_' + randomUUID().replaceAll('-', '');
  const app = platformRouter();
  app.route('/', platformCatalogRoutes);
  app.route('/', platformContentRoutes);
  registerMediaRoutes(app);
  registerEnrollmentRoutes(app);
  let db: ReturnType<typeof postgres>;
  let admin: ReturnType<typeof postgres>;
  let directory: string;
  const bytes = Buffer.from('course video');
  beforeAll(async () => {
    if (!['localhost', '127.0.0.1'].includes(new URL(url!).hostname)) throw new Error('Loopback database required');
    const scratch = fileURLToPath(new URL('../../../../.tmp/scratch/', import.meta.url));
    await mkdir(scratch, { recursive: true });
    directory = await mkdtemp(scratch + 'distribution-');
    await mkdir(directory + '/lesson-videos');
    vi.stubEnv('PLATFORM_MEDIA_DIR', directory);
    vi.stubEnv('PLATFORM_MEDIA_SIGNING_SECRET', 'local-platform-instructor-signing-secret');
    vi.stubEnv('PLATFORM_DATA_ENCRYPTION_KEY_V1', Buffer.alloc(32, 42).toString('base64'));
    admin = postgres(url!, { max: 1, onnotice: () => {} });
    await admin.unsafe(`CREATE SCHEMA "${schema}"`);
    db = postgres(url!, { max: 4, connection: { search_path: schema }, onnotice: () => {} });
    fixture.db = db;
    await db.unsafe(`
      CREATE FUNCTION trg_set_updated_at() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN NEW.updated_at=NOW(); RETURN NEW; END $$;
      CREATE TABLE app_users(id BIGINT PRIMARY KEY, wca_id TEXT, display_name TEXT);
      CREATE TABLE teacher_directory_entries(
        id BIGSERIAL PRIMARY KEY, name_zh TEXT, name_en TEXT, owner_key TEXT, owner_name TEXT, wca_id TEXT,
        kind TEXT, location_zh TEXT, description_zh TEXT, description_en TEXT, teaching_mode TEXT,
        specialties_zh JSONB, is_visible BOOLEAN, is_curated BOOLEAN DEFAULT false, images JSONB DEFAULT '[]',
        created_at TIMESTAMPTZ DEFAULT now(), updated_at TIMESTAMPTZ DEFAULT now()
      );
      CREATE TABLE platform_competitions(event_id UUID, is_test BOOLEAN);
      INSERT INTO app_users(id) SELECT generate_series(1,8);
    `);
    for (const file of [
      '0070_notifications', '0167_platform_core', '0168_platform_account_deletion', '0219_platform_lesson_grants',
      '0220_platform_review_titles', '0244_platform_lesson_covers', '0259_platform_learning_completion', '0260_platform_commerce_completion',
      '0343_platform_homepage_recommendations', '0349_platform_content_reviews', '0360_platform_lesson_type_and_order',
      '0361_platform_course_presentation_defaults', '0362_platform_quiz_content_reviews',
      '0398_platform_course_working_drafts', '0399_platform_lesson_working_drafts', '0401_platform_course_visibility',
      '0415_platform_video_publication', '0417_platform_course_distribution',
    ]) await db.unsafe(await readFile(new URL(`../migrations/${file}.sql`, import.meta.url), 'utf8'));
    await db.unsafe('ALTER TABLE notifications ADD COLUMN dedupe_key VARCHAR(200)');
  }, 30000);
  afterAll(async () => {
    vi.unstubAllEnvs();
    if (directory) await rm(directory, { recursive: true });
    await db?.end();
    if (admin) {
      await admin.unsafe(`DROP SCHEMA "${schema}" CASCADE`);
      await admin.end();
    }
  });

  async function request(path: string, uid = 0, body?: object, status = 200, method = body ? 'POST' : 'GET') {
    const response = await app.request(path, {
      method, headers: { 'X-Test-User': String(uid), 'Content-Type': 'application/json', 'Idempotency-Key': randomUUID() },
      body: body ? JSON.stringify(body) : undefined,
    });
    const raw = await response.text();
    expect(response.status, path + ' ' + raw).toBe(status);
    return response.headers.get('Content-Type')?.includes('application/json') ? JSON.parse(raw) : raw;
  }
  const signedPath = (url: string) => {
    const { pathname, search } = new URL(url);
    return pathname.replace(/^\/v1\/platform/, '') + search;
  };

  it.each(['archived', 'suspended'])('hides all public surfaces when %s without erasing purchased access', async status => {
    const instructor = status === 'archived' ? 2 : 3;
    const form = { experience: 'Teaching', contact: 'demo@example.test', specialties: ['333'],
      publicName: 'Teacher', publicBio: 'Instructor', profileVisible: true };
    const apply = '/platform/instructor/applications';
    await request(apply, instructor, form, 400);
    await request(apply, instructor, { ...form, pledgeAccepted: true, pledgeVersion: 'old' }, 400);
    const { application } = await request(apply, instructor, { ...form, pledgeAccepted: true,
      pledgeVersion: PLATFORM_INSTRUCTOR_PLEDGE_VERSION, pledgeAcceptedAt: '2000-01-01' }, 201);
    expect(application.status).toBe('pending');
    const { application: detail } = await request('/platform/admin/instructor-applications/' + application.id, 1);
    expect(detail.application).toMatchObject({ pledgeAccepted: true, pledgeVersion: PLATFORM_INSTRUCTOR_PLEDGE_VERSION });
    expect(Math.abs(Date.parse(detail.application.pledgeAcceptedAt) - Date.now())).toBeLessThan(60_000);
    const courses = '/platform/instructor/courses';
    const draft = { titleZh: '三阶课程' + instructor, slug: 'test-' + instructor, enrollmentMode: 'free', status: 'published',
      presentation: { tags: ['puzzle:333', 'topic:training'] } };
    await request(courses, instructor, draft, 403);
    const approve = '/platform/admin/instructor-applications/' + application.id + '/decision';
    await request(approve, instructor, { decision: 'approved' }, 403);
    const { application: approved } = await request(approve, 1, { decision: 'approved' });
    const id = approved.instructorId;
    const [profile] = await db`SELECT teacher_entry_id FROM platform_instructors WHERE id=${id}`;
    const teacher = profile.teacher_entry_id;
    const { course } = await request(courses, instructor, draft, 201);
    const courseId = course.id;
    const manage = courses + '/' + courseId;
    const detailPath = '/platform/courses/' + courseId;
    const node = randomUUID();
    const key = 'lesson-videos/' + node;
    await writeFile(directory + '/' + key, bytes);
    await db`INSERT INTO platform_media_assets(owner_user_id,storage_key,mime_type,size_bytes,sha256,access_scope,status)
      VALUES(${instructor},${key},'video/mp4',${bytes.length},decode(repeat('ab',32),'hex'),'entitled','ready')`;
    const { lesson } = await request(manage + '/lessons', instructor, { slug: 'lesson', ordinal: 1,
      titleZh: '第一课', status: 'published', driveVideo: node, accessScope: 'public' }, 201);
    const lessonPath = '/lessons/' + lesson.id;
    await request(manage + lessonPath + '/quizzes', instructor, { titleZh: '测验', status: 'published',
      passingScoreBps: 5000, questions: [{ type: 'boolean', promptZh: '练习', answerKey: true }] }, 201);
    expect((await request(detailPath + lessonPath)).lesson.quizId).toBeTruthy();
    await request(manage, instructor, { status: 'published', enrollmentMode: 'purchase', baseAmountMinor: 500 }, 200, 'PATCH');
    await db`INSERT INTO platform_course_entitlements(user_id,course_id,valid_from) VALUES(4,${courseId},NOW())`;
    const directoryPath = '/platform/teachers/' + teacher + '/courses';
    const catalog = '/platform/courses?facets=1&q=' + encodeURIComponent(draft.titleZh);
    const search = '/platform/search?q=' + encodeURIComponent(draft.titleZh);
    expect((await request(directoryPath)).items).toHaveLength(1);
    expect((await request(catalog)).courses).toHaveLength(1);
    expect((await request(search)).total).toBe(1);
    for (const section of ['popular', 'weekly', 'latest']) {
      await db`UPDATE platform_homepage_settings SET featured_items='[]', sections=${db.json([section])}`;
      expect((await request('/platform/homepage')).items).toMatchObject([{ id: courseId, section }]);
    }
    const featured = [{ type: 'course', id: courseId }, { type: 'teacher', id: String(teacher) }];
    await db`UPDATE platform_homepage_settings SET sections=DEFAULT, featured_items=${db.json(featured)}`;
    expect((await request('/platform/homepage')).items).toHaveLength(2);
    const media = lessonPath + '/media';
    const stream = signedPath((await request(media)).accessUrl);
    const preview = signedPath((await request(manage + media, instructor)).accessUrl);
    expect(await request(stream)).toBe(bytes.toString());
    expect(await request(preview)).toBe(bytes.toString());

    await db`UPDATE platform_lessons SET access_scope='entitled' WHERE id=${lesson.id}`;
    await request(stream, 0, undefined, 403);
    await db`UPDATE platform_lessons SET access_scope='public' WHERE id=${lesson.id}`;

    // A second active instructor must not keep the revoked instructor's footage on sale.
    const [co] = await db`INSERT INTO platform_instructors(user_id,display_name_snapshot) VALUES(${instructor+4},'Co') RETURNING id`;
    await db`INSERT INTO platform_course_owners(course_id,instructor_id,role) VALUES(${courseId},${co.id},'co_instructor')`;
    const revoke = '/platform/admin/instructors/' + id;
    await request(revoke, instructor, undefined, 403, 'DELETE');
    if (status === 'archived') await request(revoke, 1, undefined, 200, 'DELETE');
    else await request(revoke, 1, { status }, 200, 'PATCH');
    await request(courses, instructor, draft, 403);
    await request(manage, instructor, { titleZh: '修改' }, 403, 'PATCH');
    await request(manage + lessonPath, instructor, { titleZh: '修改' }, 403, 'PATCH');
    expect((await request('/platform/homepage')).items).toEqual([]);
    expect(await request(catalog)).toMatchObject({ total: 0, courses: [], categories: [] });
    expect((await request(search)).total).toBe(0);
    expect((await request(directoryPath)).items).toEqual([]);
    await request(detailPath, 0, undefined, 404);
    await request(detailPath + lessonPath, 0, undefined, 404);
    await request(media, 0, undefined, 404);
    await request(stream, 0, undefined, 403);
    await request(preview, 0, undefined, 404);
    await request('/platform/admin/courses/' + courseId, 1, { isPublic: true }, 409, 'PATCH');
    expect((await request('/me/courses', 4)).items).toContainEqual(expect.objectContaining({ id: courseId, isPublic: false, continueLessonId: lesson.id }));
    expect((await request(detailPath + '?includeAccess=1', 4)).course.isPublic).toBe(false);
    expect((await request(detailPath + lessonPath, 4)).lesson.accessScope).toBe('entitled');
    expect(await request(signedPath((await request(media, 4)).accessUrl))).toBe(bytes.toString());
    expect((await db`SELECT is_visible FROM teacher_directory_entries WHERE id=${teacher}`)[0].is_visible).toBe(false);
    expect((await db`SELECT status FROM platform_course_owners WHERE instructor_id=${id}`)[0].status).toBe('inactive');
    expect((await db`SELECT status FROM platform_media_assets WHERE storage_key=${key}`)[0].status).toBe('ready');
    expect(await db`SELECT id FROM platform_content_reviews WHERE course_id=${courseId} AND status='pending'`).toHaveLength(0);
    await db`UPDATE platform_course_entitlements SET valid_until=NOW() WHERE course_id=${courseId}`;
    await request(media, 4, undefined, 404);
  });

  it('delists a co-taught course even if another transaction is relisting it during revocation', async () => {
    await request('/platform/admin/instructors', 1, { userId: 5 }, 404);
    const [owner] = await db`INSERT INTO platform_instructors(user_id,display_name_snapshot) VALUES(5,'Owner') RETURNING id`;
    const [co] = await db`INSERT INTO platform_instructors(user_id,display_name_snapshot) VALUES(8,'Co') RETURNING id`;
    const { course } = await request('/platform/instructor/courses', 5,
      { titleZh: '合教课程', slug: 'group', enrollmentMode: 'free', status: 'published' }, 201);
    await db`INSERT INTO platform_course_owners(course_id,instructor_id,role) VALUES(${course.id},${co.id},'co_instructor')`;
    await db`UPDATE platform_courses SET is_public=false WHERE id=${course.id}`;
    let revoke!: Promise<unknown>;
    await db.begin(async tx => {
      await tx`UPDATE platform_courses SET is_public=true WHERE id=${course.id}`;
      revoke = request('/platform/admin/instructors/' + owner.id, 1, undefined, 200, 'DELETE');
      // Commit the relist only once the revoke operation is waiting for our row lock.
      await vi.waitFor(async () => {
        const [row] = await tx`SELECT EXISTS (SELECT 1 FROM pg_locks
          WHERE NOT granted AND pg_backend_pid()=ANY(pg_blocking_pids(pid))) AS waiting`;
        expect(row.waiting).toBe(true);
      }, { timeout: 3000, interval: 15 });
    });
    await revoke;
    expect((await db`SELECT is_public FROM platform_courses WHERE id=${course.id}`)[0].is_public).toBe(false);
    await request('/platform/courses/' + course.id, 0, undefined, 404);
  });

  it('migrates legacy pending submissions and stale grants without publishing the candidate', async () => {
    const [legacy] = await db`INSERT INTO platform_instructors(user_id,display_name_snapshot) VALUES(1,'Legacy') RETURNING id`;
    const { course } = await request('/platform/instructor/courses', 1,
      { titleZh: '旧课程', slug: 'legacy-teaching', enrollmentMode: 'free', status: 'published' }, 201);
    await db`UPDATE platform_instructors SET status='suspended' WHERE id=${legacy.id}`;
    // A stale public flag must never expose an inactive teacher's content, even before migration.
    await request('/platform/courses/' + course.id, 0, undefined, 404);
    expect((await request('/platform/homepage')).items).toEqual([]);
    await db`INSERT INTO platform_content_reviews(course_id,base_revision,candidate_revision,target_status,metadata)
             VALUES(${course.id},1,1,'published','{"titleZh":"旧版未发布修改"}')`;
    await db.unsafe(await readFile(new URL('../migrations/0417_platform_course_distribution.sql', import.meta.url), 'utf8'));
    const [result] = await db`SELECT c.is_public, co.status AS grant_status, r.status, r.metadata FROM platform_courses c
      JOIN platform_course_owners co ON co.course_id=c.id JOIN platform_content_reviews r ON r.course_id=c.id
      WHERE c.id=${course.id}`;
    expect(result).toMatchObject({ is_public: false, grant_status: 'inactive', status: 'withdrawn', metadata: { titleZh: '旧版未发布修改' } });
  });

  it('stops listing a co-taught course whose video was archived on account deletion', async () => {
    await db`INSERT INTO app_users(id) VALUES(20),(21)`;
    await db`INSERT INTO platform_instructors(user_id,display_name_snapshot) VALUES(20,'Owner'),(21,'Co')`;
    const { course } = await request('/platform/instructor/courses', 20,
      { titleZh: '含视频的合教课程', slug: 'co-taught-video', enrollmentMode: 'free', status: 'published' }, 201);
    await db`INSERT INTO platform_course_owners(course_id,instructor_id,role)
      SELECT ${course.id},id,'co_instructor' FROM platform_instructors WHERE user_id=21`;
    const node = randomUUID();
    const key = 'lesson-videos/' + node;
    await writeFile(directory + '/' + key, bytes);
    await db`INSERT INTO platform_media_assets(owner_user_id,storage_key,mime_type,size_bytes,sha256,access_scope,status)
      VALUES(20,${key},'video/mp4',${bytes.length},decode(repeat('ab',32),'hex'),'entitled','ready')`;
    await request(`/platform/instructor/courses/${course.id}/lessons`, 20, { slug: 'video', ordinal: 1,
      titleZh: '第一课', status: 'published', driveVideo: node, accessScope: 'public' }, 201);
    await request(`/platform/courses/${course.id}`);

    await db`DELETE FROM app_users WHERE id=20`;
    const [media] = await db`SELECT owner_user_id,status FROM platform_media_assets WHERE storage_key=${key}`;
    expect(media).toMatchObject({ owner_user_id: null, status: 'archived' });
    await request(`/platform/courses/${course.id}`, 0, undefined, 404);
    await request(`/platform/admin/courses/${course.id}`, 1, { isPublic: true }, 409, 'PATCH');
  });
});
