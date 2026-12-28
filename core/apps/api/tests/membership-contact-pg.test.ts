import { readFileSync } from 'node:fs';
import postgres from 'postgres';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { membershipRoutes } from '../src/routes/membership';

const fixture = vi.hoisted(() => ({ owner: 'u1', query: vi.fn() }));
vi.mock('../src/db/connection.js', () => ({ query: fixture.query }));
vi.mock('../src/utils/recon_helpers.js', () => ({
  requireAuth: () => ({ wcaId: fixture.owner }), requireAdmin: vi.fn(), checkRateLimit: vi.fn(),
}));
vi.mock('../src/utils/enterprise_membership.js', () => ({ canPurchaseEnterpriseMembership: async () => false }));

const host = process.env.MEMBERSHIP_CONTACT_PG_HOST;
describe.skipIf(!host)('membership contacts on a dedicated local PostgreSQL instance', () => {
  let sql: ReturnType<typeof postgres>;
  beforeAll(async () => {
    if (host !== '127.0.0.1' && !host?.startsWith('/')) throw new Error('Local PostgreSQL required');
    sql = postgres({ host, database: 'membership_contact_test', max: 1 });
    fixture.query.mockImplementation((text: string, params: never[]) => {
      let i = 0;
      return sql.unsafe(text.replace(/\?/g, () => '$' + ++i), params);
    });
    await sql.unsafe(`
      CREATE TEMP TABLE app_users (id bigint PRIMARY KEY, wca_id text, public_intro text, public_intro_image_ids jsonb,
        show_in_member_list boolean, display_name text, avatar_url text, is_admin boolean, created_at timestamptz);
      CREATE TEMP TABLE memberships (wca_id text PRIMARY KEY, source text, expires_at timestamptz, contact text,
        contact_kind text, note text, vip_number bigint, name text, avatar_url text, plan_slug text, started_at timestamptz);
      INSERT INTO app_users (id, wca_id) VALUES (1,NULL),(2,'2017TEST01'),(3,NULL),(4,NULL),(5,NULL);
      INSERT INTO memberships (wca_id, source, expires_at) VALUES
        ('u1','wechat',NOW() + interval '1 day'),('2017TEST01','manual',NULL),('u4','manual',NOW() - interval '1 day');
      CREATE TEMP VIEW effective_memberships AS SELECT * FROM memberships UNION ALL
        SELECT owner, provider, NOW() + interval '2 days', NULL,NULL,NULL,NULL::bigint,NULL,NULL,NULL,NOW()
        FROM (VALUES ('u3','apple'),('u5','google')) grants(owner,provider);
    `);
    await sql.unsafe(readFileSync(new URL('../migrations/0442_store_membership_contact.sql', import.meta.url), 'utf8'));
  });
  afterAll(async () => { await sql?.end(); });

  function save(contact: string | null) {
    return membershipRoutes.request('/membership/me/contact', {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ wcaId: 'u4', contact, contactKind: contact ? 'email' : null }),
    });
  }
  it.each(['u1', '2017TEST01', 'u3', 'u5'])('saves, reads and clears only the authenticated member %s', async owner => {
    fixture.owner = owner;
    const contact = owner + '@example.test';
    const saved = await save(contact);
    expect(saved.status).toBe(200);
    expect(await saved.json()).toMatchObject({ membership: { wcaId: owner, contact, contactKind: 'email' } });
    const me = () => membershipRoutes.request('/membership/me').then(response => response.json());
    expect(await me()).toMatchObject({ membership: { wcaId: owner, contact, contactKind: 'email' } });
    expect(await (await membershipRoutes.request('/membership/members')).text()).not.toContain(contact);
    expect((await save(null)).status).toBe(200);
    expect(await me()).not.toHaveProperty('membership.contact');
  });
  it.each(['u4', 'u6'])('rejects expired or missing membership %s', async owner => {
    fixture.owner = owner;
    expect((await save('member@example.test')).status).toBe(404);
  });
});
