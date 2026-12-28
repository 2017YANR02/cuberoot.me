import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  query: vi.fn(),
  detail: vi.fn(),
  requireAuth: vi.fn(),
}));

vi.mock('../src/db/connection.js', () => ({ query: mocks.query }));
vi.mock('../src/utils/recon_helpers.js', () => ({ requireAuth: mocks.requireAuth }));
vi.mock('../src/utils/account.js', () => ({
  publicUserIdsForOwnerKeys: async () => new Map([['2022BOB01', 9]]),
}));
vi.mock('../src/utils/notify.js', () => ({
  adminRecipients: () => ['2026TEST01'],
  rememberLang: vi.fn(),
  verifyUnsubToken: vi.fn(),
}));

vi.mock('../src/utils/traffic_alert_detail.js', () => ({ readTrafficDetail: mocks.detail }));

import { notificationRoutes } from '../src/routes/notifications.js';

describe('notification inbox filtering and unread toggle', () => {
  beforeEach(() => {
    mocks.query.mockReset();
    mocks.requireAuth.mockReset().mockResolvedValue({ uid: 7, wcaId: 'u7', name: 'Test User', isAdmin: false });
  });

  it('rejects malformed page sizes before SQL and caps large pages', async () => {
    for (const limit of ['', 'NaN', 'Infinity', '0', '-1', '1.5', '2e2', '9007199254740993']) {
      expect((await notificationRoutes.request('/notifications?limit=' + limit)).status).toBe(400);
    }
    expect(mocks.query).not.toHaveBeenCalled();
    mocks.query.mockResolvedValueOnce([]);
    expect((await notificationRoutes.request('/notifications?limit=500')).status).toBe(200);
    expect(mocks.query.mock.calls[0][1]).toEqual(['u7', 100]);
  });

  it('filters unread notifications and category kinds on GET /notifications', async () => {
    mocks.query.mockResolvedValueOnce([{
      id: '101',
      kind: 'forum_mention',
      actor_key: '2022BOB01',
      actor_name: 'Bob',
      title: 'Thread Title',
      excerpt: 'Hey @Test User',
      link: '/forum/t/43#post-44',
      created_at: '2026-12-13T10:00:00Z',
      read_at: null,
    }]);

    const res = await notificationRoutes.request('/notifications?limit=20&unread=1&categoryKinds=forum_reply,forum_mention,bad-kind!');
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data).toEqual([{
      id: 101,
      kind: 'forum_mention',
      actorKey: '2022BOB01',
      actorName: 'Bob',
      actorUserId: 9,
      title: 'Thread Title',
      excerpt: 'Hey @Test User',
      link: '/forum/t/43#post-44',
      createdAt: '2026-12-13T10:00:00Z',
      read: false,
    }]);
    const [sql, params] = mocks.query.mock.calls[0];
    expect(sql).toContain('AND read_at IS NULL');
    expect(sql).toContain('AND kind = ANY(?::text[])');
    expect(params).toEqual(['u7', ['forum_reply', 'forum_mention'], 20]);
  });

  it('filters the learning prompt to available assignments for the linked recipient', async () => {
    mocks.query.mockResolvedValueOnce([]);
    expect((await notificationRoutes.request('/notifications?unread=1&homework=1&limit=1')).status).toBe(200);
    const [sql, params] = mocks.query.mock.calls[0];
    expect(sql).toContain("a.status = 'published'");
    expect(sql).toContain("a.starts_at <= NOW()");
    expect(sql).toContain('s.account_user_id');
    expect(sql).toContain('= notifications.user_key');
    expect(params).toEqual(['u7', '?start=', 1]);
  });

  it('looks up a push by id only inside the signed-in inbox and rejects malformed IDs', async () => {
    mocks.query.mockResolvedValueOnce([]);
    const response = await notificationRoutes.request('/notifications?id=42');
    expect(await response.json()).toEqual([]);
    const [sql, params] = mocks.query.mock.calls[0];
    expect(sql).toContain('WHERE user_key = ? AND id = ?');
    expect(params).toEqual(['u7', '42', 30]);
    for (const id of ['', '0', '1e2', '9007199254740993']) {
      expect((await notificationRoutes.request('/notifications?id=' + id)).status).toBe(400);
    }
    expect(mocks.query).toHaveBeenCalledOnce();
  });

  it('only enriches the addressed traffic alert for its current admin recipient', async () => {
    const row = { id: 42, kind: 'monitor_alert', title: 'CubeRoot 流量巡检异常', excerpt: 'alert', created_at: 'time' };
    mocks.detail.mockResolvedValueOnce({ incident: { end: 42 } });
    for (const [key, path] of [['u7', '?id=42'], ['2026TEST01', ''], ['2026TEST01', '?id=42']]) {
      mocks.query.mockResolvedValueOnce([row]);
      mocks.requireAuth.mockResolvedValueOnce({ wcaId: key });
      const response = await notificationRoutes.request('/notifications' + path);
      const [message] = await response.json();
      expect(!!message.traffic).toBe(key === '2026TEST01' && !!path);
      expect(response.headers.get('Cache-Control')).toBe('no-store');
    }
    expect(mocks.detail).toHaveBeenCalledExactlyOnceWith('alert', 'time');
  });

  it('marks specific notifications back to unread on POST /notifications/unread', async () => {
    mocks.query.mockResolvedValueOnce([]);
    const res = await notificationRoutes.request('/notifications/unread', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ids: [101, 102] }),
    });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    const [sql, params] = mocks.query.mock.calls[0];
    expect(sql).toContain('SET read_at = NULL');
    expect(sql).toContain('AND read_at IS NOT NULL');
    expect(params).toEqual(['u7', 101, 102]);
  });

  it('rejects empty or invalid id lists on POST /notifications/unread', async () => {
    for (const body of [{}, { ids: [] }, { ids: [0] }, { ids: ['1'] }]) {
      const res = await notificationRoutes.request('/notifications/unread', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      expect(res.status).toBe(400);
    }
    expect(mocks.query).not.toHaveBeenCalled();
  });
});

it('resolves only a signed-in learner’s own strict homework notification destination', async () => {
  mocks.requireAuth.mockResolvedValue({ uid: 7, wcaId: 'u7' });
  mocks.query.mockReset();
  const link = '/training/school?start=aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  const request = (id = '42') => notificationRoutes.request('/notifications/' + id + '/homework');
  mocks.query.mockResolvedValueOnce([{ link }]).mockResolvedValueOnce([]).mockResolvedValueOnce([{ link: link + '&other=1' }]);
  const res = await request();
  expect(res.headers.get('cache-control')).toBe('no-store');
  expect(await res.json()).toEqual({ link });
  const [sql, params] = mocks.query.mock.calls[0];
  expect(params).toEqual(['u7', '42']);
  expect(sql).toContain("WHERE user_key = ? AND id = ? AND kind = 'teaching_message'");
  expect(sql).toContain("dedupe_key LIKE 'teaching-homework:%'");
  expect(await (await request()).json()).toEqual({ link: null });
  expect(await (await request()).json()).toEqual({ link: null });
  expect(await (await request('9999999999999999999')).json()).toEqual({ link: null });
  expect(mocks.query).toHaveBeenCalledTimes(3);
});
