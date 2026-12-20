import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  query: vi.fn(),
  requireAuth: vi.fn(),
}));

vi.mock('../src/db/connection.js', () => ({ query: mocks.query }));
vi.mock('../src/utils/recon_helpers.js', () => ({ requireAuth: mocks.requireAuth }));
vi.mock('../src/utils/account.js', () => ({
  publicUserIdsForOwnerKeys: async () => new Map([['2022BOB01', 9]]),
}));
vi.mock('../src/utils/notify.js', () => ({
  rememberLang: vi.fn(),
  verifyUnsubToken: vi.fn(),
}));

import { notificationRoutes } from '../src/routes/notifications.js';

describe('notification inbox filtering and unread toggle', () => {
  beforeEach(() => {
    mocks.query.mockReset();
    mocks.requireAuth.mockReset().mockResolvedValue({ uid: 7, wcaId: 'u7', name: 'Test User', isAdmin: false });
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
