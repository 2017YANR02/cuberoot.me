import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  query: vi.fn(),
  requireAuth: vi.fn(),
  requireAdmin: vi.fn(),
  optionalAuth: vi.fn(),
  sendBark: vi.fn(() => Promise.resolve()),
  publicUserIdsForOwnerKeys: vi.fn(),
}));

vi.mock('../src/db/connection.js', () => ({ query: mocks.query }));
vi.mock('../src/utils/analytics_helpers.js', () => ({ getIp: vi.fn(() => '127.0.0.1') }));
vi.mock('../src/utils/recon_helpers.js', () => ({
  requireAuth: mocks.requireAuth,
  requireAdmin: mocks.requireAdmin,
  optionalAuth: mocks.optionalAuth,
  checkRateLimit: vi.fn(),
  ADMIN_WCA_IDS: ['2017ADMIN01'],
}));
vi.mock('../src/utils/monitor_alerts.js', () => ({ notifyMonitorOwner: vi.fn(async () => {}) }));
vi.mock('../src/monitors/bark.js', () => ({ sendBark: mocks.sendBark }));
vi.mock('../src/utils/account.js', () => ({ publicUserIdsForOwnerKeys: mocks.publicUserIdsForOwnerKeys }));

import { feedbackRoutes } from '../src/routes/feedback.js';

const publicRow = {
  id: '42',
  kind: 'bug',
  body: 'Public feedback body',
  wca_id: '2017OWNER01',
  wca_name: 'Owner Name',
  contact: 'private@example.com',
  page_url: 'https://private.example/path',
  lang: 'zh',
  theme: 'dark',
  viewport: '390x844',
  user_agent: 'private browser details',
  status: 'new',
  created_at: new Date('2026-08-20T00:00:00.000Z'),
  updated_at: new Date('2026-08-20T01:00:00.000Z'),
  last_reply_at: new Date('2026-08-20T01:00:00.000Z'),
  last_reply_role: 'user',
};

describe('public feedback', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.optionalAuth.mockResolvedValue(null);
    mocks.publicUserIdsForOwnerKeys.mockImplementation(async (ownerKeys: string[]) => new Map(
      ownerKeys.map((ownerKey) => [ownerKey, ownerKey === '2017OWNER01' ? 66 : 77]),
    ));
  });

  it('lists every feedback item without exposing private diagnostics', async () => {
    mocks.query
      .mockResolvedValueOnce([{ n: '1' }])
      .mockResolvedValueOnce([publicRow])
      .mockResolvedValueOnce([{
        id: '7', feedback_id: '42', kind: 'image', mime: 'image/webp', size_bytes: 123,
        width: 390, height: 844, duration_ms: null,
      }])
      .mockResolvedValueOnce([{ feedback_id: '42', n: '2' }]);

    const response = await feedbackRoutes.request('/feedback/public?page=2&size=10');
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(mocks.query.mock.calls[1][0]).not.toContain('contact');
    expect(mocks.query.mock.calls[1][1]).toEqual([10, 10]);
    expect(body).toMatchObject({
      total: 1,
      page: 2,
      size: 10,
      items: [{
        id: 42,
        body: 'Public feedback body',
        wcaId: '2017OWNER01',
        userId: 66,
        replyCount: 2,
        media: [{ id: 7, kind: 'image' }],
      }],
    });
    expect(body.items[0]).not.toHaveProperty('contact');
    expect(body.items[0]).not.toHaveProperty('pageUrl');
    expect(body.items[0]).not.toHaveProperty('userAgent');
  });

  it('bounds public pagination before building the query', async () => {
    mocks.query
      .mockResolvedValueOnce([{ n: '0' }])
      .mockResolvedValueOnce([]);

    const response = await feedbackRoutes.request('/feedback/public?page=-9&size=999');
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toMatchObject({ items: [], total: 0, page: 1, size: 100 });
    expect(mocks.query.mock.calls[1][1]).toEqual([100, 0]);
    expect(mocks.query).toHaveBeenCalledTimes(2);
  });

  it.each(['new', 'triaged', 'done'])('filters both rows and pagination totals by %s', async (status) => {
    mocks.query.mockResolvedValueOnce([{ n: '12' }]).mockResolvedValueOnce([]);
    const response = await feedbackRoutes.request(`/feedback/public?status=${status}&page=2&size=10`);
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ total: 12, page: 2, size: 10 });
    expect(mocks.query.mock.calls[0]).toEqual(['SELECT COUNT(*) AS n FROM feedback WHERE status = ?', [status]]);
    expect(mocks.query.mock.calls[1][0]).toContain('FROM feedback WHERE status = ?');
    expect(mocks.query.mock.calls[1][1]).toEqual([status, 10, 10]);
  });

  it('ignores unrecognized status values without interpolating them into SQL', async () => {
    mocks.query.mockResolvedValueOnce([{ n: '0' }]).mockResolvedValueOnce([]);
    const response = await feedbackRoutes.request('/feedback/public?status=invalid');
    expect(response.status).toBe(200);
    expect(mocks.query.mock.calls[0][1]).toEqual([]);
    expect(mocks.query.mock.calls[1][0]).not.toContain('WHERE');
    expect(mocks.query.mock.calls[1][1]).toEqual([20, 0]);
  });

  it('lets an anonymous reader open the full public conversation safely', async () => {
    mocks.query
      .mockResolvedValueOnce([{ wca_id: '2017OWNER01', status: 'new' }])
      .mockResolvedValueOnce([publicRow])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([{
        id: '99', role: 'user', wca_id: '2018REPLY01', wca_name: 'Reply User',
        body: 'I can reproduce this.', created_at: new Date('2026-08-20T01:00:00.000Z'),
      }]);

    const response = await feedbackRoutes.request('/feedback/42/thread');
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(mocks.optionalAuth).toHaveBeenCalledOnce();
    expect(body.feedback).toMatchObject({ id: 42, wcaId: '2017OWNER01', userId: 66, replyCount: 1 });
    expect(body.messages).toMatchObject([{ userId: 77 }]);
    expect(body.feedback).not.toHaveProperty('contact');
    expect(body.feedback).not.toHaveProperty('pageUrl');
    expect(body.feedback).not.toHaveProperty('userAgent');
    expect(mocks.query).toHaveBeenCalledTimes(4);
  });

  it('lets a signed-in non-owner reply', async () => {
    mocks.requireAuth.mockResolvedValue({ wcaId: '2018REPLY01', name: 'Reply User' });
    mocks.query
      .mockResolvedValueOnce([{ wca_id: '2017OWNER01', status: 'new' }])
      .mockResolvedValueOnce([{ id: '100' }])
      .mockResolvedValueOnce([]);

    const response = await feedbackRoutes.request('/feedback/42/reply', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer test' },
      body: JSON.stringify({ body: 'Community reply' }),
    });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ id: 100 });
    expect(mocks.query.mock.calls[1][1]).toEqual([
      42, 'user', '2018REPLY01', 'Reply User', 'Community reply',
    ]);
    expect(mocks.sendBark).toHaveBeenCalledOnce();
  });
});


describe('feedback page source', () => {
  function submit(pageUrl: unknown) {
    mocks.requireAuth.mockResolvedValue({ wcaId: 'u20', name: 'Owner' });
    return feedbackRoutes.request('/feedback', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ body: 'Issue', pageUrl }),
    });
  }
  beforeEach(() => { vi.clearAllMocks(); });

  it.each([
    'javascript:alert(1)', 'data:text/plain,hello', '//other.example', '/\\other.example',
    '/a/..//other.example', 'https:///other.example', 'https://user@other.example',
    'http://', 'https://a..b', '/path%zz', 'not a URL', 'https://a.test/\nb', '/'+ 'x'.repeat(500), 5,
  ])('rejects malformed or misleading URL %s before writing', async value => {
    const response = await submit(value);
    expect(response.status).toBe(400);
    expect(mocks.query).not.toHaveBeenCalled();
    expect(mocks.sendBark).not.toHaveBeenCalled();
  });

  it.each([
    ['/zh/feedback?id=1#thread', '/zh/feedback?id=1#thread'],
    ['HTTP://Example.com/path', 'http://example.com/path'],
    ['https://例子.test/path', 'https://xn--fsqu00a.test/path'],
    ['', null], [null, null],
  ])('stores the canonical source for %s', async (source, expected) => {
    mocks.query.mockResolvedValueOnce([{ n: 0 }]).mockResolvedValueOnce([{ id: 42 }]);
    expect((await submit(source)).status).toBe(200);
    expect(mocks.query.mock.calls[1][1][5]).toBe(expected);
  });
});
