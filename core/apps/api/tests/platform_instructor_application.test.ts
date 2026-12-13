import { PLATFORM_INSTRUCTOR_PLEDGE_VERSION } from '@cuberoot/shared/platform';
import { beforeEach, expect, it, vi } from 'vitest';
import type { Context } from 'hono';
import { platformRouter } from '../src/platform/http.js';
import { validDirectoryProfileLayout } from '../src/utils/teacher-directory-draft.js';

const state = vi.hoisted(() => ({ user: 7, displayName: 'Demo teacher', admin: false, status: '', instructor: '', profile: 0, extraProfile: 0, linkedProfile: 0, snapshot: {} as Record<string, unknown>, note: '', imageOwner:'u7', query: vi.fn() }));
const id = '00000000-0000-4000-8000-000000000001';
const instructorId = '00000000-0000-4000-8000-000000000002';
vi.mock('../src/utils/account.js', () => ({ ownerKey: (uid: number, wcaId: string | null) => wcaId || `u${uid}` }));
vi.mock('../src/platform/auth.js', async () => {
  const { forbidden } = await import('../src/platform/errors.js');
  const actor = () => ({ userId: state.user, ownerKey: `u${state.user}`, isAdmin: state.admin, displayName: state.displayName, viaApiKey: false, wcaId: null });
  return { requirePlatformActor: async () => actor(), requirePlatformAdmin: async () => { if (!state.admin) forbidden(); return actor(); } };
});
vi.mock('../src/platform/db.js', async () => {
  const { forbidden } = await import('../src/platform/errors.js');
  return { platformDb: () => ({}), platformQuery: (_db: unknown, sql: string, args: unknown[] = []) => state.query(sql, args),
    withIdempotency: async (_c: Context, _actor: unknown, _scope: string, _body: unknown, run: (db: object) => Promise<unknown>) => run({}),
    enqueuePlatformEvent: vi.fn(), isPostgresConflict: () => false, requireCourseOwner: vi.fn(),
    requireInstructor: async () => { if (state.user !== 7 || state.instructor !== 'active') forbidden(); return '00000000-0000-4000-8000-000000000002'; },
    sendMutation: (c: Context, result: { status: 200 | 201; body: object }) => c.json(result.body, result.status),
  };
});
import { registerInstructorRoutes } from '../src/platform/catalog/instructor-routes.js';
const app = platformRouter();
registerInstructorRoutes(app);
const post = (path: string, body: object = {}) => app.request(`/platform/${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': 'fixture' }, body: JSON.stringify(body) });
const consent = { pledgeAccepted: true, pledgeVersion: PLATFORM_INSTRUCTOR_PLEDGE_VERSION };
const form = { ...consent, experience: 'Three years', specialties: ['333'], contact: 'demo@example.test', city: 'Shanghai', teachingMode: 'both' };

it('allows legacy embeds to keep their photos while limiting new associations', () => {
  const layout = (imageIds: number[]) => ({ template: 'bento', blocks: [{
    kind: 'embed', id: 'map', titleZh: '', titleEn: '', bodyZh: '', bodyEn: '', source: '31.23, 121.47', imageIds,
  }] });
  const old = layout([1, 2, 3, 4, 5, 6]);
  expect(validDirectoryProfileLayout(layout([1, 2, 3, 4]))).toBe(true);
  expect(validDirectoryProfileLayout(old)).toBe(false);
  expect(validDirectoryProfileLayout(old, old)).toBe(true);
  expect(validDirectoryProfileLayout(layout([2, 3, 4, 5, 6]), old)).toBe(true);
  expect(validDirectoryProfileLayout(layout([1, 2, 3, 4, 8]), old)).toBe(false);
});

beforeEach(() => {
  Object.assign(state, { user: 7, displayName: 'Demo teacher', admin: false, status: '', instructor: '', profile: 0, extraProfile: 0, linkedProfile: 0, snapshot: {}, note: '',imageOwner:'u7' });
  state.query.mockReset().mockImplementation(async (sql: string, args: unknown[]) => {
    if (sql.includes('SELECT wca_id FROM app_users')) return [{ wca_id: null }];
    if (sql.includes('SELECT id FROM app_users')) return [{ id: 7 }];
    if(sql.includes('FROM article_image'))return [{id:91,owner_wca_id:state.imageOwner}];
    if (sql.includes('SELECT id, status') && sql.includes('FROM platform_instructors WHERE user_id')) return args[0] === 7 && state.instructor ? [{ id: instructorId, status: state.instructor, teacher_entry_id: state.linkedProfile || null }] : [];
    if (sql.includes('SELECT id,teacher_entry_id FROM platform_instructors WHERE id::text')) return state.instructor === 'active' ? [{ id: instructorId, teacher_entry_id: state.linkedProfile || null }] : [];
    if (sql.includes("status = 'pending'")) return state.status === 'pending' ? [{ id }] : [];
    if (sql.includes('INSERT INTO platform_instructor_applications')) { state.status = 'pending'; state.snapshot = args[2] as Record<string, unknown>; return [{ id, status: 'pending' }]; }
    if (sql.includes('SELECT status FROM platform_instructor_applications')) return args[1] === 7 && state.status ? [{ status: state.status }] : [];
    if (sql.includes('SELECT applicant_user_id, applicant_display_name_snapshot')) return state.status ? [{ applicant_user_id: 7, applicant_display_name: 'Demo teacher', status: state.status, application_snapshot: state.snapshot }] : [];
    if (sql.includes('FROM teacher_directory_entries t WHERE t.kind=')) return [state.profile, state.extraProfile].filter(profile => profile && (args[1] == null || args[1] === profile)).map(profile => ({ id: profile }));
    if (sql.includes('FROM teacher_directory_entries t WHERE t.owner_key')) return [state.profile,state.extraProfile].filter(Boolean).map(profile => ({ id: profile, nameZh: 'Demo', isVisible: false }));
    if (sql.includes('SELECT id FROM teacher_directory_entries')) return [state.profile, state.extraProfile].includes(Number(args[0])) && args[1] === 'u7' ? [{ id: args[0] }] : [];
    if (sql.includes('INSERT INTO teacher_directory_entries')) { state.profile = 42; return [{ id: 42 }]; }
    if (sql.includes('INSERT INTO platform_instructors')) { if (!state.instructor || sql.includes("status = 'active'")) state.instructor = 'active'; state.linkedProfile = Number(args[1]); return [{ id: instructorId }]; }
    if (sql.includes("SET status='withdrawn'")) { state.status = 'withdrawn'; return []; }
    if (sql.includes('UPDATE platform_instructor_applications SET status=$2')) { state.status = String(args[1]); state.note = String(args[2]); return []; }
    if (sql.includes('UPDATE platform_instructors SET teacher_entry_id')) { state.linkedProfile = Number(args[0]); return [{ id: instructorId }]; }
    if (sql.includes("UPDATE platform_instructors SET status='archived'")) { if (args[0] !== instructorId || !state.instructor) return []; state.instructor = 'archived'; return [{ id: instructorId }]; }
    if (sql.includes('FROM platform_instructor_applications WHERE applicant_user_id')) return state.status ? [{ id, status: state.status, application: form }] : [];
    if (sql.includes('FROM platform_instructors i LEFT JOIN teacher_directory_entries')) return state.instructor ? [{ id: instructorId, status: state.instructor, teacherEntryId: state.profile || null, profileVisible: false }] : [];
    return [];
  });
});

it.each<[string, string | undefined, string]>([
  ['  Account name  ', 'Teaching name', 'Account name'],
  ['   ', 'Teaching name', 'Teaching name'],
  ['', undefined, 'u7'],
])('stores a nonempty, trimmed applicant snapshot for account name %j', async (displayName, publicName, expected) => {
  state.displayName = displayName;
  const profile = publicName ? { publicName, profileDeferred: true } : {};
  expect((await post('instructor/applications', { ...form, ...profile })).status).toBe(201);
  const insert = state.query.mock.calls.find(([sql]) => sql.includes('INSERT INTO platform_instructor_applications'));
  expect(insert?.[1][1]).toBe(expected);
});

it('initializes exactly one hidden profile for an approved instructor without historical data', async () => {
  expect((await post('instructor/profile')).status).toBe(403);
  state.instructor = 'active'; state.status = 'approved';
  state.user = 8;
  expect((await post('instructor/profile')).status).toBe(403);
  state.user = 7;
  const created = await post('instructor/profile');
  expect(created.status).toBe(200);
  expect(await created.json()).toEqual({ teacherEntryId: 42 });
  expect(state.linkedProfile).toBe(42);
  expect(state.query.mock.calls.find(([sql]) => sql.includes('INSERT INTO teacher_directory_entries'))?.[1][6]).toBe(false);
  expect((await post('instructor/profile')).status).toBe(200);
  expect(state.query.mock.calls.filter(([sql]) => sql.includes('INSERT INTO teacher_directory_entries'))).toHaveLength(1);
});

it('does not create a second instructor profile when historical records exist', async () => {
  state.instructor = 'active'; state.profile = 42;
  expect((await post('instructor/profile')).status).toBe(409);
  expect(state.linkedProfile).toBe(0);
  expect(state.query.mock.calls.some(([sql]) => sql.includes('INSERT INTO teacher_directory_entries'))).toBe(false);
});

it('creates and links one profile at approval without copying private review information', async () => {
  const draft = {...form, publicName:'Teaching name', publicBio:'Public teaching introduction', profileVisible:true};
  expect((await post('instructor/applications', draft)).status).toBe(201);
  state.admin = true;
  expect((await post(`admin/instructor-applications/${id}/decision`, { decision:'approved' })).status).toBe(200);
  const insert = state.query.mock.calls.find(([sql]) => sql.includes('INSERT INTO teacher_directory_entries'))!;
  expect(insert[1]).toContain(draft.publicName);
  expect(insert[1]).toContain(draft.publicBio);
  expect(insert[1]).not.toContain(form.contact);
  expect(insert[1]).not.toContain(form.experience);
  expect(insert[1][6]).toBe(true);
  expect(state.linkedProfile).toBe(42);
});

it('creates a hidden profile with the selected author name when homepage setup is deferred',async()=>{
  expect((await post('instructor/applications',{...form,publicName:'Deferred teacher',profileDeferred:true,profileVisible:true})).status).toBe(201);
  expect(state.snapshot).toMatchObject({publicName:'Deferred teacher',publicBio:'',profileDeferred:true,profileVisible:false});
  expect(state.query.mock.calls.some(([sql])=>sql.includes('INSERT INTO teacher_directory_entries'))).toBe(false);
  state.admin=true;
  expect((await post(`admin/instructor-applications/${id}/decision`,{decision:'approved'})).status).toBe(200);
  const insert=state.query.mock.calls.find(([sql])=>sql.includes('INSERT INTO teacher_directory_entries'))!;
  expect(insert[1][0]).toBe('Deferred teacher');expect(insert[1][2]).toBe('');expect(insert[1][6]).toBe(false);
});

it('validates homepage assets, stores a private snapshot and applies it only on approval',async()=>{
  const homepage={kind:'teacher',nameZh:'讲师名',nameEn:'Teacher',locationZh:'上海',descriptionZh:'公开介绍',descriptionEn:'Public introduction',specialtiesZh:['三阶：入门复原'],teachingMode:'both',contacts:{email:'public@example.test'},website:'https://example.test',images:[{id:91,kind:'portrait',captionZh:'照片',url:'https://untrusted.test/photo'}],isVisible:true,isCurated:true,wcaId:'2017YANR02'};
  state.imageOwner='u8';
  expect((await post('instructor/applications',{...form,homepage})).status).toBe(400);
  state.imageOwner='u7';
  expect((await post('instructor/applications',{...form,homepage})).status).toBe(201);
  expect(state.snapshot).toMatchObject({homepage:{nameZh:'讲师名',descriptionEn:'Public introduction',contacts:{email:'public@example.test'},isCurated:false,wcaId:'',images:[{id:91,kind:'portrait',captionZh:'照片',captionEn:''}]}});
  expect(JSON.stringify(state.snapshot.homepage)).not.toContain('untrusted.test');
  expect(state.query.mock.calls.some(([sql])=>sql.includes('INSERT INTO teacher_directory_entries'))).toBe(false);
  state.admin=true;
  state.imageOwner='u8';
  expect((await post(`admin/instructor-applications/${id}/decision`,{decision:'approved'})).status).toBe(400);
  expect(state.status).toBe('pending');
  state.imageOwner='u7';
  expect((await post(`admin/instructor-applications/${id}/decision`,{decision:'approved'})).status).toBe(200);
  const insert=state.query.mock.calls.find(([sql])=>sql.includes('INSERT INTO teacher_directory_entries'))!;
  expect(insert[1][5]).toBe('Public introduction');expect(insert[1][9]).toEqual({email:'public@example.test'});expect(insert[1][10]).toEqual([{id:91,kind:'portrait',captionZh:'照片',captionEn:''}]);
  expect(JSON.stringify(insert[1])).not.toContain(form.contact);expect(JSON.stringify(insert[1])).not.toContain(form.experience);
});

it('keeps the homepage template and block order through approval and rejects unsafe blocks', async () => {
  const apply = 'instructor/applications';
  const action = { kind: 'action', id: 'book', titleZh: '报名', titleEn: 'Enroll', bodyZh: '', bodyEn: '',
    labelZh: '查看课程', labelEn: 'View course', href: '/platform/courses', tone: 'tinted' };
  const layout = { template: 'magazine', pageStyle: { preset: 'glass', density: 'airy' }, blocks: [{ kind: 'teaching' }, action, { kind: 'about' }] };
  const normalizedLayout = { ...layout, blocks: [layout.blocks[0], { ...action, kind: 'card' }, layout.blocks[2]] };
  const homepage = { nameZh: '样例讲师', descriptionZh: '公开简介', isVisible: true, profileLayout: layout };
  expect((await post(apply, { ...form, homepage: { ...homepage,
    profileLayout: { ...layout, blocks: [{ ...layout.blocks[1], href: 'javascript:alert(1)' }] } } })).status).toBe(400);
  expect((await post(apply, { ...form, homepage: { ...homepage,
    profileLayout: { ...layout, blocks: [{ ...action, kind: 'card', imageIds: [91] }] } } })).status).toBe(400);
  expect((await post(apply, { ...form, homepage })).status).toBe(201);
  expect(state.snapshot).toMatchObject({ homepage: { profileLayout: normalizedLayout } });
  state.admin = true;
  expect((await post(`admin/instructor-applications/${id}/decision`, { decision: 'approved' })).status).toBe(200);
  const insert = state.query.mock.calls.find(([sql]) => sql.includes('INSERT INTO teacher_directory_entries'))!;
  expect(insert[0]).toContain('profile_layout');
  expect(insert[1].at(-1)).toEqual(normalizedLayout);
});

it('does not guess among multiple legacy profiles and never switches a canonical link', async () => {
  state.snapshot = { ...consent, pledgeAcceptedAt: new Date().toISOString() };
  state.status = 'pending'; state.profile = 42; state.extraProfile = 43; state.admin = true;
  const path = `admin/instructor-applications/${id}/decision`;
  expect((await post(path, { decision:'approved' })).status).toBe(409);
  expect((await post(path, { decision:'approved', teacherEntryId:42 })).status).toBe(200);
  state.admin = false;
  expect((await post('instructor/profile-link', { teacherEntryId:43 })).status).toBe(409);
  expect(state.linkedProfile).toBe(42);
});

it('requires administrator resolution of ambiguous legacy profiles for an active instructor', async () => {
  state.instructor = 'active';state.profile = 42;state.extraProfile = 43;
  expect((await post('instructor/profile-link',{teacherEntryId:42})).status).toBe(409);
  expect(state.linkedProfile).toBe(0);
});

it('submits a snapshot once and prevents active instructors or duplicate pending applications', async () => {
  expect((await post('instructor/applications', { ...form, specialties: [] })).status).toBe(400);
  expect((await post('instructor/applications', form)).status).toBe(201);
  expect(state.query.mock.calls.find(([sql]) => sql.includes('INSERT INTO platform_instructor_applications'))?.[1][2]).toMatchObject(form);
  expect((await post('instructor/applications', form)).status).toBe(409);
  state.status = ''; state.instructor = 'active';
  expect((await post('instructor/applications', form)).status).toBe(409);
  state.instructor = 'suspended';
  expect((await post('instructor/applications', form)).status).toBe(409);
});

it('only withdraws an owned pending application and permits reapplication afterwards', async () => {
  state.status = 'pending'; state.user = 8;
  expect((await post(`instructor/applications/${id}/withdraw`)).status).toBe(404);
  state.user = 7;
  expect((await post(`instructor/applications/${id}/withdraw`)).status).toBe(200);
  expect(state.status).toBe('withdrawn');
  expect((await post(`instructor/applications/${id}/withdraw`)).status).toBe(409);
  expect((await post('instructor/applications', form)).status).toBe(201);
});

it('requires an administrator and a rejection reason, then approves once and links an owned profile', async () => {
  state.status = 'pending';
  const path = `admin/instructor-applications/${id}/decision`;
  expect((await post(path, { decision: 'approved' })).status).toBe(403);
  state.admin = true;
  expect((await post(path, { decision: 'rejected', note: ' ' })).status).toBe(400);
  expect((await post(path, { decision: 'rejected', note: 'Add examples' })).status).toBe(200);
  expect(state.note).toBe('Add examples');
  state.status = 'pending'; state.profile = 42;
  expect((await post(path, { decision: 'approved' })).status).toBe(409);
  state.snapshot = { ...consent, pledgeAcceptedAt: new Date().toISOString() };
  expect((await post(path, { decision: 'approved', note: 'Complete' })).status).toBe(200);
  expect(state.instructor).toBe('active'); expect(state.status).toBe('approved');
  expect(state.query.mock.calls.find(([sql]) => sql.includes('INSERT INTO platform_instructors'))?.[1][1]).toBe(42);
  expect(state.query.mock.calls.filter(([sql]) => sql.includes('INSERT INTO notifications'))).toHaveLength(2);
  expect((await post(path, { decision: 'approved' })).status).toBe(409);
});

it('returns direct instructor access and only links profiles owned by the active instructor', async () => {
  state.instructor = 'active'; state.profile = 42;
  const response = await app.request('/platform/instructor/applications/current');
  expect(await response.json()).toMatchObject({ application: null, instructor: { status: 'active' } });
  expect((await post('instructor/profile-link', { teacherEntryId: 73 })).status).toBe(404);
  expect((await post('instructor/profile-link', { teacherEntryId: 42 })).status).toBe(200);
  state.instructor = 'suspended';
  expect((await post('instructor/profile-link', { teacherEntryId: 42 })).status).toBe(403);
});

it('archives only the caller’s active instructor identity, revokes ownership and preserves the application', async () => {
  state.instructor = 'active'; state.status = 'approved'; state.profile = 42;
  state.user = 8;
  expect((await post('instructor/archive', { instructorId })).status).toBe(404);
  expect(state.instructor).toBe('active');
  state.user = 7; state.instructor = 'suspended';
  expect((await post('instructor/archive')).status).toBe(409);
  expect(state.instructor).toBe('suspended');
  expect(state.query.mock.calls.some(([sql]) => sql.includes('UPDATE platform_course_owners'))).toBe(false);
  state.instructor = 'active';
  const result = await post('instructor/archive');
  expect(result.status).toBe(200);
  expect(await result.json()).toMatchObject({ instructor: { id: instructorId, status: 'archived' } });
  expect(state.query.mock.calls.find(([sql]) => sql.includes("UPDATE platform_course_owners SET status='inactive'"))?.[1]).toEqual([instructorId]);
  expect(state.status).toBe('approved');
  expect(state.profile).toBe(42);
  expect((await post('instructor/archive')).status).toBe(409);
});

it('lets an archived instructor reapply, then reactivates the same instructor without restoring past course permissions', async () => {
  state.instructor = 'archived'; state.status = 'approved'; state.profile = 42;
  expect((await post('instructor/applications', form)).status).toBe(201);
  expect(state.instructor).toBe('archived');
  expect(await (await app.request('/platform/instructor/applications/current')).json()).toMatchObject({ application: { status: 'pending' }, instructor: { id: instructorId, status: 'archived' } });
  expect((await post('instructor/applications', form)).status).toBe(409);
  state.admin = true;
  const path = `admin/instructor-applications/${id}/decision`;
  const approval = await post(path, { decision: 'approved' });
  expect(approval.status).toBe(200);
  expect(await approval.json()).toMatchObject({ application: { instructorId, status: 'approved' } });
  expect(state.instructor).toBe('active');
  expect(state.query.mock.calls.some(([sql]) => sql.includes('UPDATE platform_course_owners'))).toBe(false);
});

it('does not use a pending application to restore a suspended instructor', async () => {
  state.instructor = 'suspended'; state.status = 'pending'; state.admin = true;
  state.snapshot = { ...consent, pledgeAcceptedAt: new Date().toISOString() };
  expect((await post(`admin/instructor-applications/${id}/decision`, { decision: 'approved' })).status).toBe(409);
  expect(state.instructor).toBe('suspended');
  expect(state.status).toBe('pending');
});

it('validates the independent avatar even when the album is empty', async () => {
  const homepage = { nameZh: '讲师', descriptionZh: '简介', images: [], profileLayout: {
    template: 'bento', blocks: [{ kind: 'identity', avatarId: 91, grid: { x: 1, y: 1, w: 2, h: 1 } }],
  } };
  state.imageOwner = 'u8';
  expect((await post('instructor/applications', { ...form, homepage })).status).toBe(400);
  state.imageOwner = 'u7';
  expect((await post('instructor/applications', { ...form, homepage })).status).toBe(201);
  expect(state.snapshot).toMatchObject({ homepage });
});

it('accepts only the current pledge and records its server timestamp without trusting submitted dates', async () => {
  for (const invalid of [{ pledgeAccepted: undefined }, { pledgeAccepted: false }, { pledgeAccepted: 'true' },
    { pledgeVersion: undefined }, { pledgeVersion: 'old' }]) {
    expect((await post('instructor/applications', { ...form, ...invalid })).status).toBe(400);
  }
  expect(state.status).toBe('');
  const start = Date.now();
  expect((await post('instructor/applications', { ...form, pledgeAcceptedAt: '2000-01-01' })).status).toBe(201);
  expect(state.snapshot).toMatchObject(consent);
  const signedAt = Date.parse(String(state.snapshot.pledgeAcceptedAt));
  expect(signedAt).toBeGreaterThanOrEqual(start);
  expect(signedAt).toBeLessThanOrEqual(Date.now());
  expect(state.status).toBe('pending');
});
