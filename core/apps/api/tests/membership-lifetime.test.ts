import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { QueryRunner } from '../src/db/connection.js';

const mockState = vi.hoisted(() => ({
  queries: [] as Array<{ sql: string; params: unknown[] }>,
  handler: null as null | ((sql: string, params: unknown[]) => unknown[]),
  notify: vi.fn(async () => {}),
}));

vi.mock('../src/db/connection.js', () => ({
  query: async <T>(sql: string, params: unknown[] = []) => {
    mockState.queries.push({ sql, params });
    return (mockState.handler?.(sql, params) ?? []) as T[];
  },
  withTransaction: async <T>(run: (q: QueryRunner) => Promise<T>) =>
    run(async <R>(sql: string, params: unknown[] = []) => {
      mockState.queries.push({ sql, params });
      return (mockState.handler?.(sql, params) ?? []) as R[];
    }),
}));

vi.mock('../src/utils/recon_helpers.js', () => ({
  requireAuth: async () => ({ uid: 214, wcaId: '2023GENG02', name: 'Xuanyi Geng', isAdmin: false }),
  requireAdmin: async () => ({ uid: 1, wcaId: '2017YANR02', name: 'Admin', isAdmin: true }),
  checkRateLimit: () => {},
}));

vi.mock('../src/utils/analytics_helpers.js', () => ({ getIp: () => '127.0.0.1' }));
vi.mock('../src/utils/membership.js', () => ({ hasActiveMembership: async () => false }));
vi.mock('../src/utils/notify.js', () => ({ notify: mockState.notify }));
vi.mock('../src/utils/enterprise_membership.js', () => ({ canPurchaseEnterpriseMembership: async () => false }));
vi.mock('../src/payment/alipay.js', () => ({ alipayConfigured: () => false }));
vi.mock('../src/payment/wechat.js', () => ({ wechatConfigured: () => false, wechatH5Configured: () => false }));
vi.mock('../src/payment/airwallex.js', () => ({ airwallexChannelEnabled: () => false, airwallexAccountId: () => '' }));

import { membershipRoutes } from '../src/routes/membership.js';

beforeEach(() => {
  mockState.queries.length = 0;
  mockState.handler = null;
  mockState.notify.mockClear();
});

describe('complimentary personal lifetime membership', () => {
  it('excludes lifetime and zero-price plans from public plans and checkout orders', async () => {
    mockState.handler = (sql) => {
      if (sql.includes('FROM membership_plans WHERE active = TRUE')) {
        return [
          { slug: 'monthly', name_zh: 'Pro 月付', name_en: 'Pro Monthly', period: 'month', period_count: 1, price_cents: 3999, currency: 'CNY', perks: [], active: true, sort: 10 },
          { slug: 'lifetime', name_zh: 'Pro 个人永久免费', name_en: 'Pro Personal Lifetime (Free)', period: 'lifetime', period_count: 1, price_cents: 0, currency: 'CNY', perks: [], active: true, sort: 30 },
        ];
      }
      return [];
    };

    const plansRes = await membershipRoutes.request('/membership/plans');
    expect(plansRes.status).toBe(200);
    const plansBody = await plansRes.json() as { plans: Array<{ slug: string }> };
    expect(plansBody.plans.map(plan => plan.slug)).toEqual(['monthly']);

    const orderRes = await membershipRoutes.request('/membership/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ plan: 'lifetime', channel: 'wechat' }),
    });
    expect(orderRes.status).toBe(400);
  });

  it('prevents activating or pricing the complimentary lifetime plan', async () => {
    const activateRes = await membershipRoutes.request('/membership/admin/plans/lifetime', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active: true }),
    });
    expect(activateRes.status).toBe(400);

    const priceRes = await membershipRoutes.request('/membership/admin/plans/lifetime', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ priceCents: 19900 }),
    });
    expect(priceRes.status).toBe(400);
  });

  it('grants complimentary lifetime personal Pro by CubeRoot ID using canonical WCA key', async () => {
    mockState.handler = (sql, params) => {
      if (sql.includes('FROM app_users WHERE id = ?')) {
        expect(params).toEqual([214]);
        return [{ id: 214, wca_id: '2023GENG02', display_name: 'Xuanyi Geng (耿暄一)', avatar_url: 'https://example.test/geng.jpg' }];
      }
      if (sql.includes('FROM membership_plans WHERE slug = ?')) {
        return [{ slug: 'lifetime', name_zh: 'Pro 个人永久免费', name_en: 'Pro Personal Lifetime (Free)', period: 'lifetime', period_count: 1, price_cents: 0, currency: 'CNY', perks: [], active: false, sort: 30 }];
      }
      if (sql.includes('INSERT INTO memberships')) {
        return [{
          wca_id: '2023GENG02',
          vip_number: 7,
          name: 'Xuanyi Geng (耿暄一)',
          avatar_url: 'https://example.test/geng.jpg',
          plan_slug: 'lifetime',
          started_at: new Date('2026-12-18T00:00:00Z'),
          expires_at: null,
          source: 'manual',
          last_order_no: 'Mtest',
          contact: null,
          contact_kind: null,
          note: null,
        }];
      }
      return [];
    };

    const res = await membershipRoutes.request('/membership/admin/grant', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: 214, plan: 'lifetime' }),
    });
    expect(res.status).toBe(200);
    const body = await res.json() as { membership: { wcaId: string; planSlug: string; lifetime: boolean; active: boolean; source: string; expiresAt: null } };
    expect(body.membership).toMatchObject({
      wcaId: '2023GENG02',
      planSlug: 'lifetime',
      lifetime: true,
      active: true,
      source: 'manual',
      expiresAt: null,
    });
    const orderInsert = mockState.queries.find(entry => entry.sql.includes('INSERT INTO membership_orders'));
    expect(orderInsert?.params.slice(1)).toEqual(['2023GENG02', 'Xuanyi Geng (耿暄一)', 'lifetime']);
    expect(mockState.notify).toHaveBeenCalledWith(expect.objectContaining({
      recipients: ['2023GENG02'],
      kind: 'membership_granted',
      link: '/membership',
    }));
  });

  it('grants by CubeRoot ID for non-WCA accounts and preserves u-key case on revoke', async () => {
    mockState.handler = (sql) => {
      if (sql.includes('FROM app_users WHERE id = ?')) {
        return [{ id: 397, wca_id: null, display_name: '魔方教父', avatar_url: null }];
      }
      if (sql.includes('FROM membership_plans WHERE slug = ?')) {
        return [{ slug: 'lifetime', name_zh: 'Pro 个人永久免费', name_en: 'Pro Personal Lifetime (Free)', period: 'lifetime', period_count: 1, price_cents: 0, currency: 'CNY', perks: [], active: false, sort: 30 }];
      }
      if (sql.includes('INSERT INTO memberships')) {
        return [{
          wca_id: 'u397',
          vip_number: 4,
          name: '魔方教父',
          avatar_url: null,
          plan_slug: 'lifetime',
          started_at: new Date('2026-12-18T00:00:00Z'),
          expires_at: null,
          source: 'manual',
          last_order_no: 'Mtest',
          contact: null,
          contact_kind: null,
          note: null,
        }];
      }
      if (sql.includes('UPDATE memberships SET expires_at = NOW()')) {
        return [{ wca_id: 'u397' }];
      }
      return [];
    };

    const grantRes = await membershipRoutes.request('/membership/admin/grant', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: 397, plan: 'lifetime' }),
    });
    expect(grantRes.status).toBe(200);
    const grantBody = await grantRes.json() as { membership: { wcaId: string; lifetime: boolean } };
    expect(grantBody.membership.wcaId).toBe('u397');
    expect(grantBody.membership.lifetime).toBe(true);

    const revokeRes = await membershipRoutes.request('/membership/admin/member/u397', { method: 'DELETE' });
    expect(revokeRes.status).toBe(200);
    const revokeQuery = mockState.queries.find(entry => entry.sql.includes('UPDATE memberships SET expires_at = NOW()'));
    expect(revokeQuery?.params).toEqual(['u397']);
  });
});
