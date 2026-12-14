import { createHash } from 'node:crypto';
import { beforeEach, expect, it, vi } from 'vitest';
import { Hono } from 'hono';
import { teacherProfileMcpRoutes } from '../src/routes/teacher_profile_mcp.js';
import { parsePortableProfileInput, TEACHER_EMBED_PHOTO_LIMIT, TEACHER_PROFILE_PORTABLE_SCHEMA, type TeacherProfileLayout } from '@cuberoot/shared/platform';

const state = vi.hoisted(() => ({
  query: vi.fn(), active: true, writes: 0, visible: false, name: '原讲师',
  records: new Map<string, Record<string, unknown>>(),
  profileLayout: null as TeacherProfileLayout | null,
}));

vi.mock('../src/db/connection.js', () => ({ query: state.query, withTransaction: (f: (run: typeof state.query) => unknown) => f(state.query) }));
vi.mock('../src/utils/recon_helpers.js', () => ({
  checkRateLimit: () => {},
  requireAuth: async (c: { req: { header: (name: string) => string } }) => {
    if (c.req.header('Authorization') === 'Bearer instructor-session') return { uid: 7, wcaId: 'u7', name: 'Instructor', isAdmin: false };
    if (c.req.header('Authorization') === 'Bearer other-session') return { uid: 8, wcaId: 'u8', name: 'Other', isAdmin: false };
    throw new Error('Authentication required');
  },
  requireAdminOrApiKey: async () => { throw new Error('Forbidden'); },
}));
vi.mock('../src/utils/analytics_helpers.js', () => ({ getIp: () => 'test' }));

const app = new Hono().route('/v1', teacherProfileMcpRoutes);
app.onError((error, c) => c.json({ error: error.message }, 401));
const tokenPath = '/v1/teachers/42/mcp-tokens';
const course = { id: '99f8dc82-5bfa-4f87-94e5-a16c7475338e', slug: 'first-solve', titleZh: '入门课', titleEn: 'First solve', enrollmentMode: 'free' };
const script = { id: 17, titleZh: '开场介绍', titleEn: 'Introduction' };
const library = [72, 75, 76, 77, 78];
const req = (url: string, method: string, bearer = 'instructor-session', body?: unknown) => app.request(url, {
  method, headers: { Authorization: 'Bearer '+bearer, 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream' },
  ...(body !== undefined && { body: JSON.stringify(body) }),
});
const rpc = (token: string, method: string, params: unknown = {}) => req('/v1/mcp/teacher-profile', 'POST', token, { jsonrpc: '2.0', id: 1, method, params });
const tool = async (token: string, name: string, args: unknown = {}) => {
  const response = await rpc(token, 'tools/call', { name, arguments: args });
  expect(response.status).toBe(200);
  const result = (await response.json()).result;
  return { error: result.isError, body: JSON.parse(result.content[0].text) };
};
async function key(scope: 'read' | 'write') {
  const response = await req(tokenPath, 'POST', 'instructor-session', { label: scope, scope, expiresInDays: 7 });
  expect(response.status).toBe(201);
  return await response.json() as { token: string; record: { id: string; tokenPrefix: string } };
}

function entry() {
  return {
    id: 42, kind: 'teacher', owner_key: 'u7', owner_name: 'Instructor', instructor_status: 'active',
    name_zh: state.name, name_en: '', location_zh: '', location_en: '', description_zh: '教学履历', description_en: '',
    specialties_zh: [], specialties_en: [], teaching_mode: 'both', contacts: {}, images: library.map(id => ({ id, kind: 'teaching' })), contact: '',
    website: '', wca_id: null, is_curated: false, is_visible: state.visible, profile_layout: state.profileLayout,
  };
}

beforeEach(() => {
  state.active = true; state.writes = 0; state.visible = false; state.name = '原讲师'; state.records.clear();
  state.profileLayout = { template: 'bento', blocks: [
    { kind: 'identity', avatarId: 71, stylePhotos: { byline: 71 } },
  ], photoMeta: { 71: { w: 500, h: 500 } } };
  state.query.mockReset().mockImplementation(async (sql: string, args: unknown[] = []) => {
    const live = (record: Record<string, unknown>) => !record.revoked_at && new Date(String(record.expires_at)).getTime() > Date.now();
    if (sql.includes('SELECT t.owner_key, t.owner_name')) return state.active && args[0] === 7 && args[1] === 42 ? [entry()] : [];
    if (sql.includes('FROM teacher_directory_entries t WHERE id')) return [entry()];
    if (sql.includes('FROM platform_courses c')) {
      expect(sql).toMatch(/c\.status\s*=\s*'published'/);
      expect(sql).toContain("uploader.status<>'active'");
      expect(sql).toContain("o.status='active'");
      expect(sql).toContain("o.role IN ('owner', 'co_instructor')");
      expect(sql).toContain("i.status='active'");
      expect(sql).toContain('r.revision=c.current_revision');
      expect(args).toEqual([42]);
      return [course];
    }
    if (sql.includes('FROM teacher_live_scripts')) {
      expect(sql).toContain('teacher_entry_id=? AND is_visible=TRUE ORDER BY updated_at DESC, id DESC LIMIT 20');
      expect(args).toEqual([42]);
      return [{ ...script, id: String(script.id) }];
    }
    if (sql.includes('FROM article_image')) {
      const values = Array.isArray(args[1]) ? args[1] : args;
      return values.filter(id => [71, 73, 74, ...library].includes(id)).map(id => ({ id, owner_wca_id: id === 74 ? 'u8' : 'u7' }));
    }
    if (sql.includes('SELECT count(*) AS active')) return [{ active: [...state.records.values()].filter(live).length }];
    if (sql.includes('INSERT INTO teacher_profile_mcp_tokens')) {
      const [id, user_id, teacher_entry_id, label, token_prefix, token_hash, scopes] = args;
      const row = { id, user_id, teacher_entry_id, label, token_prefix, token_hash, scopes,
        expires_at: new Date(Date.now() + 60000), created_at: new Date(), last_used_at: null, revoked_at: null };
      state.records.set(String(id), row);
      return [row];
    }
    if (sql.includes('FROM teacher_profile_mcp_tokens WHERE token_hash')) {
      return [...state.records.values()].filter(row => row.token_hash === args[0] && live(row));
    }
    if (sql.includes('SELECT id FROM teacher_profile_mcp_tokens')) {
      const row = state.records.get(String(args[0]));
      return row && live(row) && (row.scopes as string[]).includes('profile:write') ? [row] : [];
    }
    if (sql.includes('SELECT id,label,token_prefix')) return [...state.records.values()];
    if (sql.includes('SET revoked_at')) {
      const row = state.records.get(String(args[0]));
      if (!row) return [];
      row.revoked_at = new Date();
      return [row];
    }
    if (sql.includes('SET last_used_at')) return [];
    if (sql.includes('UPDATE teacher_directory_entries t SET')) {
      state.writes++;
      state.name = String(args[1]);
      state.visible = Boolean(args[16]);
      if (args[17]) state.profileLayout = args[18] as TeacherProfileLayout;
      return [entry()];
    }
    throw new Error('Unhandled fixture query: ' + sql);
  });
});

it('scopes key management to the canonical active instructor and stores only a digest', async () => {
  expect((await req('/v1/teachers/43/mcp-tokens', 'GET')).status).toBe(403);
  expect((await req(tokenPath, 'GET', 'other-session')).status).toBe(403);
  const created = await key('read');
  expect(created.token).toMatch(/^cr_tp_[A-Za-z0-9_-]{43}$/);
  expect(state.records.get(created.record.id)?.token_hash).toBe(createHash('sha256').update(created.token).digest('hex'));
  const list = await (await req(tokenPath, 'GET')).text();
  expect(list).toContain(created.record.tokenPrefix);
  expect(list).not.toContain(created.token);
  expect(list).not.toContain('token_hash');
  for (let i = 0; i < 4; i++) await key('read');
  expect((await req(tokenPath, 'POST', 'instructor-session', { label: 'extra', scope: 'read', expiresInDays: 7 })).status).toBe(409);
  expect((await req(`${tokenPath}/${created.record.id}`, 'DELETE')).status).toBe(200);
  expect((await rpc(created.token, 'tools/list')).status).toBe(401);
  const next = await key('write');
  state.records.get(next.record.id)!.expires_at = new Date(0);
  expect((await rpc(next.token, 'tools/list')).status).toBe(401);
  state.active = false;
  expect((await req(tokenPath, 'GET')).status).toBe(403);
});

it('lists tools, enforces read-only scope and applies documents without changing visibility or losing photos', async () => {
  const read = await key('read');
  expect((await tool(read.token, 'get_profile')).body.images).toHaveLength(library.length + 1);
  expect((await tool(read.token, 'list_missing_photos')).error).toBeUndefined();
  expect((await tool(read.token, 'update_profile_info', { profile: { nameZh: 'blocked' } })).body.error).toContain('profile:write');
  expect((await req(tokenPath, 'GET', read.token)).status).toBe(401);
  const { verifyMcpAccess } = await import('../src/routes/mcp_oauth.js');
  expect(await verifyMcpAccess('Bearer ' + read.token)).toBeNull();

  const write = await key('write');
  const list = (await (await rpc(write.token, 'tools/list')).json()).result.tools;
  expect(list.map((item: { name: string }) => item.name)).toEqual(expect.arrayContaining(['apply_profile_document', 'upsert_block', 'remove_block']));
  const spec = (await tool(write.token, 'get_design_spec', { lang: 'zh' })).body;
  expect(spec.format).toContain('1 × 1');
  expect(parsePortableProfileInput(spec.example).ok).toBe(true);
  const document = { schema: TEACHER_PROFILE_PORTABLE_SCHEMA, profile: { nameZh: '模板姓名' }, layout: { template: 'bento', blocks: [{ kind: 'identity' }] } };
  expect((await tool(write.token, 'apply_profile_document', { document, dryRun: true })).body.dryRun).toBe(true);
  expect(state.writes).toBe(0);
  expect((await tool(write.token, 'apply_profile_document', { document })).error).toBeUndefined();
  expect(state.writes).toBe(1);
  expect(state.visible).toBe(false);
  expect(state.profileLayout?.blocks[0]).toMatchObject({ avatarId: 71, stylePhotos: { byline: 71 } });
  expect(state.profileLayout?.photoMeta).toEqual({ 71: { w: 500, h: 500 } });
  expect((await tool(write.token, 'upsert_block', { block: { kind: 'card', id: 'extra', titleZh: '新卡片' }, bindImageId: 7000 })).error).toBe(true);
  expect((await tool(write.token, 'upsert_block', { block: { kind: 'card', id: 'extra', titleZh: '新卡片' }, bindImageId: 72 })).error).toBeUndefined();
  expect(state.profileLayout?.blocks[1]).toMatchObject({ id: 'extra', imageIds: [72] });
  expect((await tool(write.token, 'remove_block', { id: 'extra' })).error).toBeUndefined();
  expect((await tool(write.token, 'get_profile')).body.nameZh).toBe('模板姓名');
  state.active = false;
  expect((await rpc(write.token, 'tools/list')).status).toBe(401);
});

it('returns published resources, photo bindings, and a portable snapshot', async () => {
  state.profileLayout!.blocks.push({
    kind: 'card', id: 'lesson', titleZh: '', titleEn: '', bodyZh: '', bodyEn: '', imageIds: [72], coverImageId: 75,
  });
  const { token } = await key('read');
  const result = await tool(token, 'get_profile');
  expect(result.error).toBeUndefined();
  expect(result.body).toMatchObject({
    courses: [course], courseCount: 1, scripts: [script], scriptCount: 1,
    images: expect.arrayContaining([
      expect.objectContaining({ id: 71, inLibrary: false, usedBy: expect.arrayContaining(['identity:byline']) }),
      expect.objectContaining({ id: 72, inLibrary: true, usedBy: ['profile-block-lesson'] }),
      expect.objectContaining({ id: 75, inLibrary: true, usedBy: ['profile-block-lesson'] }),
      expect.objectContaining({ id: 76, inLibrary: true, usedBy: [] }),
    ]),
  });
  expect(parsePortableProfileInput(result.body.portableDocument).ok).toBe(true);
  expect(result.body.portableDocument.layout.blocks[1]).not.toHaveProperty('imageIds');
});

it('previews, binds and clears card photos and optional fields', async () => {
  const { token } = await key('write');
  const block = { kind: 'card', id: 'lesson', variant: 'cover', illustration: 'studio',
    href: 'https://example.com/classes', mediaPosition: 'right', mediaRatio: .5, verticalAlign: 'center' };
  const upsert = (args: unknown) => tool(token, 'upsert_block', args);
  expect((await upsert({ block: { kind: 'card' } })).body.error).toContain('require an id');
  expect((await upsert({ block, imageIds: [71] })).error).toBe(true);
  expect((await upsert({ block, coverImageId: 71 })).error).toBe(true);
  expect((await upsert({ block, coverImageId: 72, imageIds: [75, 72], dryRun: true })).body.dryRun).toBe(true);
  expect(state.writes).toBe(0);
  expect((await upsert({ block, coverImageId: 72, imageIds: [75, 72] })).error).toBeUndefined();
  expect(state.profileLayout?.blocks[1]).toMatchObject({ ...block, coverImageId: 72, imageIds: [75, 72] });
  expect((await upsert({ block: { id: 'lesson' }, imageIds: [72, 75] })).error).toBeUndefined();
  expect(state.profileLayout?.blocks[1]).toMatchObject({ imageIds: [72, 75] });
  const cleared = await upsert({ block: { id: 'lesson', illustration: null, href: null, verticalAlign: null, mediaRatio: null },
    coverImageId: null, imageIds: [] });
  expect(cleared.error).toBeUndefined();
  expect(cleared.body.missingPhotos).toEqual(expect.arrayContaining([expect.objectContaining({ blockId: 'profile-block-lesson' })]));
  expect(state.profileLayout?.blocks[1]).toMatchObject({ coverImageId: null, imageIds: [] });
  for (const field of ['illustration', 'href', 'mediaRatio', 'verticalAlign']) {
    expect(state.profileLayout?.blocks[1]).not.toHaveProperty(field);
  }
  expect((await upsert({ block: { id: 'lesson', titleZh: null } })).error).toBe(true);
});

it('retains legacy embed binding calls while replacing the cover within the limit', async () => {
  const { token } = await key('write');
  const block = { kind: 'embed', id: 'course-list', source: 'cuberoot:courses' };
  const upsert = (args: unknown) => tool(token, 'upsert_block', args);
  expect((await upsert({ block, imageIds: library })).error).toBe(true);
  expect((await upsert({ block, imageIds: library.slice(0, TEACHER_EMBED_PHOTO_LIMIT) })).error).toBeUndefined();
  expect((await upsert({ block: { id: block.id, source: null }, bindImageId: library.at(-1) })).error).toBeUndefined();
  expect(state.profileLayout?.blocks[1]).toMatchObject({ id: block.id, imageIds: [78] });
  expect(state.profileLayout?.blocks[1]).not.toHaveProperty('source');
});

it('clears legacy local image URLs that the portable document omits', async () => {
  const { token } = await key('write');
  state.profileLayout!.blocks.push({
    kind: 'embed', id: 'legacy', titleZh: '', titleEn: '', bodyZh: '', bodyEn: '',
    source: 'https://api.cuberoot.me/v1/article/img/72/crop',
  });
  const result = await tool(token, 'upsert_block', { block: { id: 'legacy', source: null } });
  expect(result.error).toBeUndefined();
  expect(state.profileLayout?.blocks[1]).not.toHaveProperty('source');
});

it('previews hiding and restores identity with owned slot photos', async () => {
  const { token } = await key('write');
  const remove = (dryRun: boolean) => tool(token, 'remove_block', { kind: 'identity', dryRun });
  const upsert = (imageId: number | null, dryRun = false) => tool(token, 'upsert_block', {
    block: { kind: 'identity', photoPosition: 'end' }, identityPhoto: { slot: 'byline', imageId }, dryRun,
  });
  const preview = await remove(true);
  expect(preview.body).toMatchObject({ dryRun: true, blocks: [], missingPhotos: [] });
  expect(state.writes).toBe(0);
  expect((await remove(false)).error).toBeUndefined();
  expect(state.profileLayout).toMatchObject({ identityHidden: true, blocks: [] });
  expect((await upsert(74)).body.error).toBe('image_not_owned');
  expect((await upsert(73, true)).body.dryRun).toBe(true);
  expect(state.writes).toBe(1);
  expect((await upsert(73)).error).toBeUndefined();
  expect(state.profileLayout).not.toHaveProperty('identityHidden');
  expect(state.profileLayout?.blocks[0]).toMatchObject({ kind: 'identity', photoPosition: 'end', stylePhotos: { byline: 73 } });
  expect((await upsert(null)).error).toBeUndefined();
  expect(state.profileLayout?.blocks[0]).toMatchObject({ stylePhotos: { byline: null } });
});

it('previews page style with compatibility warnings and serves both design resources', async () => {
  const { token } = await key('write');
  const preview = await tool(token, 'set_page_style', { template: 'editorial', pageStyle: { density: 'airy', surface: 'seamless' }, dryRun: true });
  expect(preview.body).toMatchObject({ dryRun: true, warnings: [expect.stringMatching(/template.*pageStyle.density/)] });
  expect(state.writes).toBe(0);
  expect((await tool(token, 'set_page_style', { displayMode: 'canvas', pageStyle: { surface: 'seamless' } })).body.warnings).toEqual([]);
  expect(state.profileLayout).toMatchObject({ template: 'bento', displayMode: 'canvas', pageStyle: { surface: 'seamless' } });
  const base = 'cuberoot://teacher-profile/design-spec';
  const initialize = await rpc(token, 'initialize', { protocolVersion: '2025-03-26', capabilities: {}, clientInfo: { name: 'test', version: '1' } });
  expect((await initialize.json()).result.serverInfo.version).toBe('1.1.0');
  const list = (await (await rpc(token, 'resources/list')).json()).result.resources;
  expect(list.map((resource: { uri: string }) => resource.uri)).toEqual(expect.arrayContaining([base, base + '/zh']));
  for (const [uri, startsWith] of [[base, 'Return JSON'], [base + '/zh', '返回符合']]) {
    const response = await rpc(token, 'resources/read', { uri });
    const { contents } = (await response.json()).result;
    const spec = JSON.parse(contents[0].text);
    expect(spec.format.startsWith(startsWith)).toBe(true);
    expect(parsePortableProfileInput(spec.example).ok).toBe(true);
  }
});
