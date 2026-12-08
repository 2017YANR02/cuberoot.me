import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import postgres from 'postgres';
import jwt from 'jsonwebtoken';
import { Hono } from 'hono';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { isForumReplyProfileComplete } from '@cuberoot/shared/account';

let sql: ReturnType<typeof postgres>;
let app: Hono;
let rootToken: string;
let adminToken: string;
const schema = `role_test_${randomUUID().replaceAll('-', '')}`;
vi.mock('../src/db/connection.js', () => ({
  get sql() { return sql; },
  query: (statement: string, values: never[] = []) => {
    let index = 0;
    return sql.unsafe(statement.replace(/\?/g, () => `$${++index}`), values);
  },
}));

describe.skipIf(process.env.DRIVE_TEST_PG !== '1')('role preview (PostgreSQL)', () => {
  beforeAll(async () => {
    sql = postgres({
      host: process.env.DB_HOST ?? '127.0.0.1', port: Number(process.env.DB_PORT ?? 5433),
      user: process.env.DB_USER ?? 'postgres', password: process.env.DB_PASS ?? 'dev',
      database: process.env.DB_NAME ?? 'cuberoot_db', max: 4, connection: { search_path: schema },
    });
    await sql.unsafe(`CREATE SCHEMA "${schema}"`);
    await sql.unsafe(`CREATE TABLE app_users (
      id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY, display_name TEXT,
      wca_id TEXT, is_admin BOOLEAN DEFAULT FALSE, show_in_member_list BOOLEAN DEFAULT TRUE,
      avatar_url TEXT, avatar_source TEXT DEFAULT 'auto', avatar_preset TEXT, merged_into_user_id BIGINT,
      full_name TEXT, birth_date DATE, gender TEXT, country_iso2 TEXT, region_code TEXT, city_name TEXT,
      forum_banned BOOLEAN DEFAULT FALSE
    ); CREATE TABLE forum_posts (author_id TEXT, created_at TIMESTAMPTZ);
    CREATE TABLE platform_media_assets (storage_key TEXT PRIMARY KEY, size_bytes BIGINT NOT NULL, metadata JSONB NOT NULL);
    CREATE TABLE effective_memberships (wca_id TEXT PRIMARY KEY, expires_at TIMESTAMPTZ);
    CREATE TABLE wca_persons (wca_id TEXT PRIMARY KEY, gender TEXT);
    CREATE FUNCTION trg_set_updated_at() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN NEW.updated_at = NOW(); RETURN NEW; END $$;`);
    for (const migration of ['0184_drive', '0189_drive_shares', '0216_drive_member_folders', '0217_role_preview', '0218_drive_compressions', '0233_role_preview_complete_profile', '0245_role_preview_expiry', '0246_user_impersonation', '0391_drive_membership_sharing']) {
      await sql.unsafe(await readFile(new URL(`../migrations/${migration}.sql`, import.meta.url), 'utf8'));
    }
    await sql`INSERT INTO app_users (display_name, wca_id, is_admin)
      VALUES ('Root', '2017YANR02', FALSE), ('Admin', NULL, TRUE)`;
    const { signSession } = await import('../src/utils/session.js');
    rootToken = signSession({ uid: 1 });
    adminToken = signSession({ uid: 2 });
    const { rolePreviewGuard, authRoutes } = await import('../src/routes/auth.js');
    const { driveRoutes } = await import('../src/routes/drive.js');
    app = new Hono().use('/v1/*', rolePreviewGuard).route('/v1', authRoutes).route('/v1', driveRoutes);
    app.get('/v1/test-cache', c => { c.header('Cache-Control', 'public, max-age=300'); return c.json({ ok: true }); });
    app.onError((error, c) => c.json({ error: error.message }, 403));
  });
  afterAll(async () => {
    if (sql) {
      // Only this uniquely named test schema is removed.
      await sql.unsafe(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
      await sql.end();
    }
  });

  it('isolates real roles, audits writes, blocks credential minting and revokes sessions', async () => {
    const request = (token: string, path: string, method = 'GET', body?: unknown) => app.request(`/v1${path}`, {
      method, headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    expect((await request(adminToken, '/auth/role-preview', 'POST', { role: 'admin' })).status).toBe(403);
    expect((await request(rootToken, '/auth/role-preview', 'POST', { role: 'superadmin' })).status).toBe(400);
    expect((await request(adminToken, '/auth/admin/users/1/impersonation', 'POST', { reason: 'Support investigation' })).status).toBe(403);
    expect((await request(rootToken, '/auth/admin/users/2/impersonation', 'POST', { reason: 'no' })).status).toBe(400);
    expect((await request(rootToken, '/auth/admin/users/1/impersonation', 'POST', { reason: 'Support investigation' })).status).toBe(400);
    const impersonationResponse = await request(rootToken, '/auth/admin/users/2/impersonation', 'POST', { reason: 'Support investigation' });
    expect(impersonationResponse.status).toBe(200);
    const impersonation = await impersonationResponse.json();
    expect(impersonation).toMatchObject({ role: 'impersonation', user: { uid: 2, name: 'Admin', isAdmin: true } });
    const impersonationToken = jwt.decode(impersonation.token) as jwt.JwtPayload;
    expect(impersonationToken.exp! - impersonationToken.iat!).toBe(1800);
    const [impersonationSession] = await sql`SELECT actor_user_id::int, user_id::int, role, reason,
      EXTRACT(EPOCH FROM (expires_at - created_at))::int AS ttl_seconds
      FROM role_preview_sessions WHERE id = ${impersonation.id}`;
    expect(impersonationSession).toEqual({
      actor_user_id: 1, user_id: 2, role: 'impersonation', reason: 'Support investigation', ttl_seconds: 1800,
    });
    expect((await request(impersonation.token, '/auth/me')).status).toBe(200);
    expect((await request(impersonation.token, '/drive')).status).toBe(200);
    const [{ count: foldersBefore }] = await sql`SELECT COUNT(*)::int AS count FROM drive_nodes WHERE kind = 'folder'`;
    expect((await request(impersonation.token, '/drive/folders', 'POST', { name: 'Must not exist' })).status).toBe(403);
    const [{ count: foldersAfter }] = await sql`SELECT COUNT(*)::int AS count FROM drive_nodes WHERE kind = 'folder'`;
    expect(foldersAfter).toBe(foldersBefore);
    const [blockedWrite] = await sql`SELECT method, path FROM role_preview_events WHERE session_id = ${impersonation.id}`;
    expect(blockedWrite).toEqual({ method: 'POST', path: '/v1/drive/folders' });
    expect((await request(rootToken, `/auth/role-preview/${impersonation.id}`, 'DELETE')).status).toBe(200);
    expect((await request(impersonation.token, '/auth/me')).status).toBe(401);
    const ordinaryIds: number[] = [];
    for (const role of ['admin', 'member', 'user', 'user-complete', 'guest']) {
      const response = await request(rootToken, '/auth/role-preview', 'POST', { role });
      expect(response.status).toBe(200);
      const preview = await response.json();
      const [expiry] = await sql`SELECT EXTRACT(EPOCH FROM (expires_at - created_at))::int AS ttl_seconds,
        expires_at < 'infinity'::timestamptz AS finite FROM role_preview_sessions WHERE id = ${preview.id}`;
      expect(expiry).toEqual({ ttl_seconds: 1800, finite: true });
      if (role === 'guest') {
        expect(preview.user).toBeNull(); expect(preview.token).toBe('');
      } else {
        const token = jwt.decode(preview.token) as jwt.JwtPayload;
        expect(token.exp! - token.iat!).toBe(1800);
        expect(preview.user.uid).not.toBe(1);
        expect(preview.user.wcaId).toBeNull();
        expect(preview.user.isAdmin).toBe(role === 'admin');
        const me = await request(preview.token, '/auth/me');
        expect(me.status).toBe(200);
        expect((await request(preview.token, '/test-cache')).headers.get('Cache-Control')).toBe('no-store');
        const drive = await (await request(preview.token, '/drive')).json();
        expect(drive.allowed).toBe(role === 'admin' || role === 'member');
        if (role === 'member') {
          expect(await sql`SELECT 1 FROM drive_members WHERE user_id = ${preview.user.uid}`).toEqual([]);
          expect(await sql`SELECT 1 FROM effective_memberships WHERE wca_id = ${`u${preview.user.uid}`}`).toEqual([]);
        }
        if (role === 'user' || role === 'user-complete') {
          ordinaryIds.push(preview.user.uid);
          const { getAccountBasicProfile } = await import('../src/utils/account.js');
          const saved = await getAccountBasicProfile(preview.user.uid);
          expect(saved?.forumProfileExempt).toBe(false);
          expect(saved?.forumBanned).toBe(false);
          expect(isForumReplyProfileComplete(saved, '2026-09-11')).toBe(role === 'user-complete');
        }
        expect(drive.isSuperAdmin ?? false).toBe(false);
        expect((await request(preview.token, '/drive?all=1')).status).not.toBe(200);
        for (const path of ['/auth/refresh', '/auth/role-preview', '/auth/handoff', '/auth/profile', '/mcp/oauth/consent']) {
          expect((await request(preview.token, path, 'POST', { role: 'admin' })).status).toBe(403);
        }
        expect((await app.request('/v1/drive', { headers: { Authorization: `Bearer ${preview.token}`, 'X-Admin-Key': 'test' } })).status).toBe(403);
        if (role === 'admin' || role === 'member') {
          expect((await request(preview.token, '/drive/folders', 'POST', { name: 'Role test' })).status).toBe(201);
          const [event] = await sql`SELECT method, path FROM role_preview_events WHERE session_id = ${preview.id}`;
          expect(event).toMatchObject({ method: 'POST', path: '/v1/drive/folders' });
        }
      }
      expect((await request(rootToken, `/auth/role-preview/${preview.id}`, 'DELETE')).status).toBe(200);
      if (preview.token) {
        expect((await request(preview.token, '/auth/me')).status).toBe(401);
        const { authenticateUser } = await import('../src/utils/recon_helpers.js');
        expect(await authenticateUser(`Bearer ${preview.token}`)).toBeNull();
      }
    }
    expect(new Set(ordinaryIds).size).toBe(2);
    const completeAgain = await (await request(rootToken, '/auth/role-preview', 'POST', { role: 'user-complete' })).json();
    expect(completeAgain.user.uid).toBe(ordinaryIds[1]);
    expect((await request(rootToken, `/auth/role-preview/${completeAgain.id}`, 'DELETE')).status).toBe(200);
    const preview = await (await request(rootToken, '/auth/role-preview', 'POST', { role: 'member' })).json();
    const [{ count }] = await sql`SELECT COUNT(*)::int AS count FROM role_preview_profiles`;
    expect(count).toBe(4);
    await sql`UPDATE role_preview_sessions SET expires_at = 'infinity'::timestamptz WHERE id = ${preview.id}`;
    await sql.unsafe(await readFile(new URL('../migrations/0245_role_preview_expiry.sql', import.meta.url), 'utf8'));
    const [migratedExpiry] = await sql`SELECT EXTRACT(EPOCH FROM (expires_at - created_at))::int AS ttl_seconds
      FROM role_preview_sessions WHERE id = ${preview.id}`;
    expect(migratedExpiry.ttl_seconds).toBe(1800);
    await sql`UPDATE role_preview_sessions SET expires_at = NOW() - INTERVAL '1 second' WHERE id = ${preview.id}`;
    expect((await request(preview.token, '/drive')).status).toBe(401);
    expect((await request(rootToken, '/drive?all=1')).status).toBe(200);
    const [root] = await sql`SELECT wca_id, is_admin FROM app_users WHERE id = 1`;
    expect(root).toEqual({ wca_id: '2017YANR02', is_admin: false });
  });
});
