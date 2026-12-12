import { beforeEach, describe, expect, it, vi } from 'vitest';

const { queryMock, authenticateUserMock } = vi.hoisted(() => ({
  queryMock: vi.fn(),
  authenticateUserMock: vi.fn(),
}));

vi.mock('../src/db/connection.js', () => ({ query: queryMock }));
vi.mock('../src/utils/analytics_helpers.js', () => ({ getIp: vi.fn(() => '127.0.0.1') }));
vi.mock('../src/utils/recon_helpers.js', () => ({
  requireAuth: vi.fn(),
  authenticateUser: authenticateUserMock,
  checkRateLimit: vi.fn(),
  ADMIN_WCA_IDS: ['2017TEST01'],
}));
vi.mock('../src/utils/notify.js', () => ({ notify: vi.fn(), adminRecipients: vi.fn() }));

import { forumRoutes } from '../src/routes/forum.js';

const threadRow = {
  id: '12',
  title: 'Feed test',
  author_id: '2017TEST01',
  author_name: 'Test User',
  created_at: new Date('2026-08-20T00:00:00.000Z'),
  reply_count: 2,
  view_count: 9,
  last_post_at: new Date('2026-08-20T01:00:00.000Z'),
  last_post_author_id: '2018TEST02',
  last_post_author_name: 'Reply User',
  is_pinned: false,
  is_locked: false,
  status: 'approved',
  post_total: 3,
  forum_slug: 'general',
  forum_name_en: 'General',
  forum_name_zh: '综合讨论',
  ai_generated: true,
  first_post_id: '21',
  first_post_content: '# Hello\n\nA **useful** [discussion](https://example.com).\n\n![turn](https://img.example/turn.webp)',
};

describe('forum activity feed', () => {
  beforeEach(() => {
    queryMock.mockReset();
    authenticateUserMock.mockReset();
    authenticateUserMock.mockResolvedValue(null);
  });

  it('returns first-post excerpts, reactions, and canonical author profiles', async () => {
    queryMock
      .mockResolvedValueOnce([{ n: 1 }])
      .mockResolvedValueOnce([threadRow])
      .mockResolvedValueOnce([
        { post_id: '21', kind: 'like', author_name: 'A' },
        { post_id: '21', kind: 'like', author_name: 'B' },
      ])
      .mockResolvedValueOnce([{
        id: '31', post_id: '21', public_token: '11111111-1111-4111-8111-111111111111',
        storage_key: 'clip.mp4', mime: 'video/mp4', size_bytes: '1234', duration_ms: '19000',
      }])
      .mockResolvedValueOnce([{ author_id: '2017TEST01', n: 7 }])
      .mockResolvedValueOnce([{
        id: '66',
        wca_id: '2017TEST01',
        avatar_url: 'https://example.com/avatar.png',
        created_at: new Date('2020-01-02T00:00:00.000Z'),
        display_name: 'Canonical User',
      }])
      .mockResolvedValueOnce([
        { id: '66', wca_id: '2017TEST01' },
        { id: '77', wca_id: '2018TEST02' },
      ]);

    const response = await forumRoutes.request('/forum/feed?sort=active&page=2&size=10');
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-cache, no-store, must-revalidate');
    expect(queryMock.mock.calls[0][0]).toContain('AND EXISTS');
    expect(queryMock.mock.calls[1][0]).toContain('ORDER BY t.last_post_at DESC, t.id DESC');
    expect(queryMock.mock.calls[1][1]).toEqual([10, 10]);
    expect(body).toMatchObject({
      total: 1,
      page: 2,
      size: 10,
      sort: 'active',
      threads: [{
        id: 12,
        authorUserId: 66,
        lastPostAuthorUserId: 77,
        firstPostId: 21,
        aiGenerated: true, aiDetected: false,
        forumSlug: 'general',
        excerpt: 'Hello A useful discussion.',
        imageUrls: ['https://img.example/turn.webp'],
        videos: [{
          id: 31,
          token: '11111111-1111-4111-8111-111111111111',
          mime: 'video/mp4',
          sizeBytes: 1234,
          durationMs: 19000,
        }],
        reactions: [{ kind: 'like', count: 2, names: ['A', 'B'] }],
        myReaction: null,
        author: {
          name: 'Canonical User',
          avatarUrl: 'https://example.com/avatar.png',
          postCount: 7,
          wcaId: '2017TEST01',
          userId: 66,
          isAdmin: true,
        },
      }],
    });
  });

  it('returns the signed-in viewer reaction for direct feed toggles', async () => {
    authenticateUserMock.mockResolvedValueOnce({ wcaId: '2020VIEW01', name: 'Viewer' });
    queryMock
      .mockResolvedValueOnce([{ n: 1 }])
      .mockResolvedValueOnce([threadRow])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([{ author_id: '2017TEST01', n: 1 }])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([{ post_id: '21', kind: 'love' }]);

    const response = await forumRoutes.request('/forum/feed', {
      headers: { Authorization: 'Bearer test' },
    });
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(queryMock.mock.calls.at(-1)?.[1]).toEqual(['2020VIEW01', 21]);
    expect(body.threads[0].myReaction).toBe('love');
  });

  it('orders the latest view by thread creation time', async () => {
    queryMock.mockResolvedValueOnce([{ n: 0 }]).mockResolvedValueOnce([]);

    const response = await forumRoutes.request('/forum/feed?sort=latest');

    expect(response.status).toBe(200);
    expect(queryMock.mock.calls[1][0]).toContain('ORDER BY t.created_at DESC, t.id DESC');
    expect(await response.json()).toMatchObject({ threads: [], total: 0, sort: 'latest' });
  });

  it('rejects unsupported sort modes before querying', async () => {
    const response = await forumRoutes.request('/forum/feed?sort=popular');

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: 'sort must be active or latest' });
    expect(queryMock).not.toHaveBeenCalled();
  });

  it.each(['active', 'latest'])('filters both totals and paginated rows by board with %s ordering', async (sort) => {
    queryMock.mockResolvedValueOnce([{ n: 14 }]).mockResolvedValueOnce([]);
    const response = await forumRoutes.request(`/forum/feed?forum=general&sort=${sort}&page=2&size=10`);
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ total: 14, page: 2, size: 10, sort });
    for (const [sql] of queryMock.mock.calls.slice(0, 2)) {
      expect(sql).toContain('t.forum_id = (SELECT id FROM forum_forums WHERE slug = ?)');
      expect(sql).toContain("NOT t.is_deleted AND t.status = 'approved'");
    }
    expect(queryMock.mock.calls[0][1]).toEqual(['general']);
    expect(queryMock.mock.calls[1][1]).toEqual(['general', 10, 10]);
    expect(queryMock.mock.calls[1][0]).toContain(`ORDER BY t.${sort === 'latest' ? 'created_at' : 'last_post_at'} DESC`);
  });

  it('keeps an unknown board as a bound filter instead of falling back to all boards', async () => {
    queryMock.mockResolvedValueOnce([{ n: 0 }]).mockResolvedValueOnce([]);
    const slug = "missing' OR 1=1 --";
    const response = await forumRoutes.request(`/forum/feed?forum=${encodeURIComponent(slug)}`);
    expect(await response.json()).toMatchObject({ threads: [], total: 0 });
    expect(queryMock.mock.calls[0][1]).toEqual([slug]);
    expect(queryMock.mock.calls[1][1]).toEqual([slug, 20, 0]);
    expect(queryMock.mock.calls[0][0]).not.toContain(slug);
    expect(queryMock.mock.calls[1][0]).not.toContain(slug);
  });

  it('distinguishes an AI reply excerpt from an unmarked thread title', async () => {
    queryMock.mockResolvedValueOnce([{ ...threadRow, ai_generated: false, snippet_content: 'answer', snippet_ai_generated: true, snippet_ai_detected: true }])
      .mockResolvedValueOnce([{ n: 1 }]).mockResolvedValue([]);
    const body = await (await forumRoutes.request('/forum/search?q=answer')).json();
    expect(body.threads[0]).toMatchObject({ aiGenerated: false, snippet: 'answer', snippetAiGenerated: true, snippetAiDetected: true });
    expect(queryMock.mock.calls[0][0]).toContain('sp.ai_generated AS snippet_ai_generated');
  });

  it('never marks hidden or deleted placeholders even when the database row is marked', async () => {
    const post = { author_id: 'u7', content: 'Private', ai_generated: true, ai_detected: true, status: 'approved', is_deleted: false };
    queryMock.mockResolvedValueOnce([threadRow]).mockResolvedValueOnce([{ n: 4 }])
      .mockResolvedValueOnce([{ ...post, id: '1' }, { ...post, id: '2', status: 'pending' },
        { ...post, id: '3', status: 'rejected' }, { ...post, id: '4', is_deleted: true }])
      .mockResolvedValue([]);
    const body = await (await forumRoutes.request('/forum/t/12')).json();
    expect(body.thread.aiGenerated).toBe(true);
    expect(body.posts[0]).toMatchObject({ aiGenerated: true, aiDetected: true, content: 'Private' });
    for (const row of body.posts.slice(1)) expect(row).toMatchObject({ aiGenerated: false, aiDetected: false, content: '' });
  });
});
