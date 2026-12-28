import { beforeEach, describe, expect, it, vi } from 'vitest';

const { queryMock, requireAdminOrApiKeyMock, notifyMock, requireAuthMock, profileMock, findUserMock } = vi.hoisted(() => ({
  queryMock: vi.fn(),
  requireAuthMock: vi.fn(),
  profileMock: vi.fn(),
  findUserMock: vi.fn(),
  requireAdminOrApiKeyMock: vi.fn(),
  notifyMock: vi.fn(),
}));

vi.mock('../src/db/connection.js', () => ({
  query: queryMock,
  withTransaction: async (run: (query: typeof queryMock) => Promise<unknown>) => run(queryMock),
}));
vi.mock('../src/utils/analytics_helpers.js', () => ({ getIp: vi.fn(() => '127.0.0.1') }));
vi.mock('../src/utils/recon_helpers.js', () => ({
  requireAuth: requireAuthMock,
  requireAdminOrApiKey: requireAdminOrApiKeyMock,
  authenticateUser: vi.fn(),
  checkRateLimit: vi.fn(),
  ADMIN_WCA_IDS: ['2017TEST01'],
}));
vi.mock('../src/utils/notify.js', () => ({
  notify: notifyMock,
  adminRecipients: vi.fn(() => []),
}));

vi.mock('../src/utils/account.js', () => ({
  publicUserIdsForOwnerKeys: async () => new Map(),
  getAccountBasicProfile: profileMock,
  findUserByWcaId: findUserMock,
}));

const completeProfile = { fullName: 'Test User', birthDate: '2000-01-01', gender: 'male', countryIso2: 'CN', regionCode: 'GD', cityName: 'Shenzhen', countrySource: 'self' };

import { forumRoutes } from '../src/routes/forum.js';
forumRoutes.onError((error, c) => c.json({ error: error.message }, error.message === 'Admin access required' ? 403 : 500));

describe('forum API reply', () => {
  beforeEach(() => {
    queryMock.mockReset();
    requireAdminOrApiKeyMock.mockReset();
    notifyMock.mockReset();
    requireAuthMock.mockReset().mockResolvedValue({ uid: 7, wcaId: 'u7', name: 'Test User', isAdmin: false });
    profileMock.mockReset().mockResolvedValue(completeProfile);
    findUserMock.mockReset().mockResolvedValue({ id: 7 });
  });

  it.each(['fullName', 'birthDate', 'gender', 'countryIso2', 'regionCode', 'cityName'])('rejects a reply missing %s before any forum write', async (field) => {
    profileMock.mockResolvedValue({ ...completeProfile, [field]: null });
    const response = await forumRoutes.request('/forum/posts', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ threadId: 43, content: 'Reply', profile: completeProfile, forumProfileExempt: true }),
    });
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: 'FORUM_PROFILE_INCOMPLETE', code: 'FORUM_PROFILE_INCOMPLETE' });
    expect(queryMock).not.toHaveBeenCalled();
    expect(notifyMock).not.toHaveBeenCalled();
    expect(profileMock).toHaveBeenCalledWith(7);
  });

  it('does not exempt administrators or trust a stale session profile', async () => {
    requireAuthMock.mockResolvedValue({ uid: 7, wcaId: 'u7', name: 'Admin', isAdmin: true, profile: completeProfile });
    profileMock.mockResolvedValue(null);
    const response = await forumRoutes.request('/forum/posts', { method: 'POST' });
    expect(response.status).toBe(403);
    expect(queryMock).not.toHaveBeenCalled();
  });

  it('blocks incomplete API-key authors', async () => {
    requireAdminOrApiKeyMock.mockResolvedValue({ wcaId: '__api_key__' });
    queryMock.mockResolvedValueOnce([{ display_name: 'Admin' }]);
    profileMock.mockResolvedValue({ ...completeProfile, fullName: null });
    const response = await forumRoutes.request('/forum/posts', { method: 'POST', headers: { 'X-Admin-Key': 'secret' } });
    expect(response.status).toBe(403);
    expect(findUserMock).toHaveBeenCalledWith('2017TEST01');
    expect(queryMock).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['POST', '/forum/threads'], ['POST', '/forum/posts'], ['PATCH', '/forum/posts/44'],
    ['PATCH', '/forum/threads/43'], ['POST', '/forum/video'], ['POST', '/forum/posts/44/react'],
  ])('blocks banned accounts through %s %s, including earlier contributors', async (method, path) => {
    profileMock.mockResolvedValue({ ...completeProfile, forumBanned: true, forumProfileExempt: true });
    const response = await forumRoutes.request(path, { method });
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: 'FORUM_BANNED' });
    expect(queryMock).not.toHaveBeenCalled();
  });

  it('requires administrator authorization before changing bans', async () => {
    requireAdminOrApiKeyMock.mockRejectedValue(new Error('Admin access required'));
    const response = await forumRoutes.request('/forum/users/7/ban', {
      method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ banned: true }),
    });
    expect(response.status).toBe(403);
    expect(queryMock).not.toHaveBeenCalled();
  });

  it.each([true, false])('sets the ban to %s without deleting forum content', async (banned) => {
    queryMock.mockResolvedValue([{ id: '7', forum_banned: banned }]);
    const response = await forumRoutes.request('/forum/users/7/ban', {
      method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ banned }),
    });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true, banned });
    expect(queryMock).toHaveBeenCalledOnce();
    expect(queryMock.mock.calls[0][1]).toEqual([banned, 7, '2017TEST01']);
    expect(queryMock.mock.calls[0][0]).toContain('AND NOT is_admin');
    expect(queryMock.mock.calls[0][0]).toContain('merged_into_user_id IS NULL');
  });

  it('does not report success when the account is protected or missing', async () => {
    queryMock.mockResolvedValue([]);
    const response = await forumRoutes.request('/forum/users/7/ban', {
      method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ banned: true }),
    });
    expect(response.status).toBe(404);
  });

  it('allows an earlier contributor with an incomplete profile', async () => {
    profileMock.mockResolvedValue({ ...completeProfile, fullName: null, birthDate: null, forumProfileExempt: true });
    queryMock.mockResolvedValueOnce([{ id: '43' }])
      .mockResolvedValueOnce([{ is_locked: false, is_deleted: false, title: 'Thread', author_id: 'u8', status: 'approved' }])
      .mockResolvedValueOnce([{ id: '44' }]).mockResolvedValueOnce([{ n: 2 }]);
    const response = await forumRoutes.request('/forum/posts', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ threadId: 43, content: 'Reply' }),
    });
    expect(response.status).toBe(200);
  });

  it('allows a complete ordinary account and rechecks the next request', async () => {
    queryMock.mockResolvedValueOnce([{ id: '43' }])
      .mockResolvedValueOnce([{ is_locked: false, is_deleted: false, title: 'Thread', author_id: 'u8', status: 'approved' }])
      .mockResolvedValueOnce([{ id: '44' }]).mockResolvedValueOnce([{ n: 2 }]);
    const request = () => forumRoutes.request('/forum/posts', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ threadId: 43, content: 'Reply' }),
    });
    expect((await request()).status).toBe(200);
    profileMock.mockResolvedValue({ ...completeProfile, fullName: null });
    expect((await request()).status).toBe(403);
    expect(profileMock).toHaveBeenCalledTimes(2);
  });

  it('publishes an API-key reply as the real administrator account', async () => {
    requireAdminOrApiKeyMock.mockResolvedValue({ wcaId: '__api_key__', name: 'API Key' });
    queryMock
      .mockResolvedValueOnce([{ display_name: 'Test Admin' }])
      .mockResolvedValueOnce([{ id: '43' }])
      .mockResolvedValueOnce([{
        is_locked: false,
        is_deleted: false,
        title: 'Bug report',
        author_id: '2020USER01',
        status: 'approved',
      }])
      .mockResolvedValueOnce([{ id: '44' }])
      .mockResolvedValueOnce([{ n: 2 }]);

    const response = await forumRoutes.request('/forum/posts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Admin-Key': 'secret' },
      body: JSON.stringify({ threadId: 43, content: 'Fixed and deployed.' }),
    });

    expect(response.status).toBe(200);
    expect(requireAdminOrApiKeyMock).toHaveBeenCalledOnce();
    expect(queryMock.mock.calls[3][1]).toEqual([
      43, '2017TEST01', 'Test Admin', 'Fixed and deployed.', false, '',
      '2017TEST01', 'Test Admin', 43,
    ]);
    expect(notifyMock).toHaveBeenCalledWith(expect.objectContaining({
      kind: 'forum_reply',
      actorKey: '2017TEST01',
      recipients: ['2020USER01'],
    }));
    expect(await response.json()).toEqual({ ok: true, id: 44, postNo: 2, status: 'approved', aiGenerated: false, aiDetected: false });
  });

  const write = (path: string, body: object, method = 'POST') => forumRoutes.request(path, {
    method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });

  it.each([
    ['POST', '/forum/threads', 'false'], ['POST', '/forum/posts', 1],
    ['PATCH', '/forum/posts/44', null], ['PATCH', '/forum/threads/43', []],
  ])('rejects non-boolean declarations on %s %s', async (method, path, aiGenerated) => {
    const res = await write(path, { forumSlug: 'help', title: 'Test', threadId: 43, content: 'Test', aiGenerated }, method);
    expect(res.status).toBe(400);
    expect(queryMock).not.toHaveBeenCalled();
  });

  it.each([undefined, 33])('declares the first post atomically with video %s', async videoId => {
    queryMock.mockResolvedValueOnce([{ id: '1', admin_only: false }]).mockResolvedValueOnce([{ thread_id: '43' }]);
    const res = await write('/forum/threads', { forumSlug: 'help', title: 'Topic', content: videoId ? '' : 'Text', videoId, aiGenerated: true });
    expect(await res.json()).toMatchObject({ aiGenerated: true });
    const [sql, values] = queryMock.mock.calls[1];
    expect(sql).toContain('content, status, ai_generated');
    expect(values.at(videoId ? -3 : -2)).toBe(true);
    expect(sql.match(/\?/g)).toHaveLength(values.length);
    expect(notifyMock).toHaveBeenCalledWith(expect.objectContaining({ excerpt: expect.stringContaining('AI-generated') }));
  });

  it('stores and labels the reply separately from the topic', async () => {
    queryMock.mockResolvedValueOnce([{ id: '43' }])
      .mockResolvedValueOnce([{ is_locked: false, is_deleted: false, title: 'Thread', author_id: 'u8', status: 'approved' }])
      .mockResolvedValueOnce([{ id: '44' }]).mockResolvedValueOnce([{ n: 2 }]);
    const response = await write('/forum/posts', { threadId: 43, content: 'Reply', aiGenerated: true });
    expect(await response.json()).toMatchObject({ aiGenerated: true });
    expect(queryMock.mock.calls[2][1][4]).toBe(true);
    expect(notifyMock).toHaveBeenCalledWith(expect.objectContaining({ excerpt: expect.stringContaining('AI-generated') }));
  });

  it.each([undefined, false])('preserves omitted declarations and allows explicit false (%s)', async aiGenerated => {
    queryMock.mockResolvedValueOnce([{ thread_id: '43' }]).mockResolvedValueOnce([{ id: '43' }])
      .mockResolvedValueOnce([{ author_id: 'u7', is_locked: false }]).mockResolvedValueOnce([{ ai_generated: aiGenerated ?? true }]);
    const res = await write('/forum/posts/44', { content: 'Revised', aiGenerated }, 'PATCH');
    expect(await res.json()).toEqual({ ok: true, aiGenerated: aiGenerated ?? true, aiDetected: false });
    expect(queryMock.mock.calls[3][0]).toContain('COALESCE(?, ai_generated)');
    expect(queryMock.mock.calls[3][1]).toEqual(['Revised', aiGenerated ?? null, '', 44]);
  });

  it('allows declaration-only edits on a video thread without changing text or moderation', async () => {
    queryMock.mockResolvedValueOnce([{ id: '43' }]).mockResolvedValueOnce([{ author_id: 'u7' }]).mockResolvedValueOnce([{ id: '44' }]);
    expect((await write('/forum/threads/43', { aiGenerated: true }, 'PATCH')).status).toBe(200);
    expect(queryMock.mock.calls[2][0]).toContain('SELECT MIN(id) FROM forum_posts');
    expect(queryMock.mock.calls[2][0]).toContain('AND author_id = ?');
    expect(queryMock.mock.calls[2][1]).toEqual([true, 43, 'u7']);
    expect(queryMock).toHaveBeenCalledTimes(3);
  });

  it.each([{ author_id: 'u8' }, { author_id: 'u7', is_locked: true }])('forbids declaration edits on protected threads %j', async row => {
    queryMock.mockResolvedValueOnce([{ id: '43' }]).mockResolvedValueOnce([row]);
    expect((await write('/forum/threads/43', { aiGenerated: true }, 'PATCH')).status).toBe(403);
    expect(queryMock).toHaveBeenCalledTimes(2);
  });

  it.each([{ title: 'Revised' }, { isPinned: true, isLocked: true }])('leaves the first post untouched for %j', async fields => {
    requireAuthMock.mockResolvedValue({ uid: 7, wcaId: 'u7', name: 'Moderator', isAdmin: true });
    queryMock.mockResolvedValueOnce([{ id: '43' }]).mockResolvedValueOnce([{ author_id: 'u7' }]).mockResolvedValueOnce([]);
    expect((await write('/forum/threads/43', fields, 'PATCH')).status).toBe(200);
    expect(queryMock.mock.calls[2][0]).toContain('UPDATE forum_threads');
    expect(queryMock).toHaveBeenCalledTimes(3);
  });

  it('exposes declarations to reviewers for the specific posts under review and report', async () => {
    requireAuthMock.mockResolvedValue({ uid: 7, wcaId: 'u7', name: 'Moderator', isAdmin: true });
    const row = { author_id: 'u8', created_at: new Date(), content: 'Test' };
    queryMock.mockResolvedValueOnce([{ ...row, id: '43', post_id: '40', ai_generated: true }])
      .mockResolvedValueOnce([{ ...row, id: '44', thread_id: '42', ai_generated: false }])
      .mockResolvedValueOnce([{ post_id: '40', id: '9', public_token: 'preview' }])
      .mockResolvedValueOnce([{ ...row, post_id: '45', post_no: 21, ai_generated: true }]);
    const review = await (await forumRoutes.request('/forum/review')).json();
    expect(review.items).toMatchObject([{ type: 'thread', aiGenerated: true, videos: [{ token: 'preview' }] }, { type: 'post', aiGenerated: false, videos: [] }]);
    const reports = await (await forumRoutes.request('/forum/reports')).json();
    expect(reports.reports).toMatchObject([{ postId: 45, postNo: 21, aiGenerated: true }]);
  });

  it('sends report recipients to the correct floor', async () => {
    queryMock.mockResolvedValueOnce([{ thread_id: '43' }]).mockResolvedValueOnce([{ id: '43' }])
      .mockResolvedValueOnce([{ title: 'Topic', post_no: 41, author_id: 'u8' }])
      .mockResolvedValueOnce([]);
    expect((await write('/forum/posts/44/report', { reason: 'report' })).status).toBe(200);
    expect(notifyMock).toHaveBeenCalledWith(expect.objectContaining({ link: '/forum/t/43?page=3#post-44' }));
  });

  it.each(['approve', 'reject'])('labels only a quoted reply on %s, never an admin reason', async action => {
    requireAuthMock.mockResolvedValue({ uid: 7, wcaId: 'u7', name: 'Moderator', isAdmin: true });
    queryMock.mockResolvedValueOnce([{ thread_id: '43' }]).mockResolvedValueOnce([{ id: '43' }])
      .mockResolvedValueOnce([{ title: 'Topic', author_id: 'u9', post_no: 21 }])
      .mockResolvedValueOnce([{ content: 'Reply', author_id: 'u8', ai_generated: true }]);
    const res = await write('/forum/review/post/44/' + action, { reason: 'Moderator feedback' });
    expect(res.status).toBe(200);
    expect(queryMock.mock.calls[2][0]).toContain("status = 'approved'");
    for (const [input] of notifyMock.mock.calls) expect(input.link).toBe('/forum/t/43?page=2#post-44');
    if (action === 'approve') {
      expect(notifyMock).toHaveBeenCalledTimes(2);
      for (const [input] of notifyMock.mock.calls) expect(input.excerpt).toMatch(/^\[作者声明.*AI-generated.*\] Reply$/);
    } else {
      expect(notifyMock).toHaveBeenCalledOnce();
      expect(notifyMock.mock.calls[0][0]).toMatchObject({ recipients: ['u8'], excerpt: 'Moderator feedback' });
    }
  });

  it.each([true, false])('rejects a moderator setting another author’s declaration to %s on either edit route', async aiGenerated => {
    requireAuthMock.mockResolvedValue({ uid: 7, wcaId: 'u7', name: 'Moderator', isAdmin: true });
    queryMock.mockResolvedValueOnce([{ id: '43' }]).mockResolvedValueOnce([{ author_id: 'u8' }])
      .mockResolvedValueOnce([{ thread_id: '43' }]).mockResolvedValueOnce([{ id: '43' }]).mockResolvedValueOnce([{ author_id: 'u8' }]);
    expect((await write('/forum/threads/43', { title: 'Title', aiGenerated }, 'PATCH')).status).toBe(403);
    expect((await write('/forum/posts/44', { content: 'Text', aiGenerated }, 'PATCH')).status).toBe(403);
    expect(queryMock).toHaveBeenCalledTimes(5);
    for (const [sql] of queryMock.mock.calls) expect(sql).toMatch(/^SELECT /);
  });

  it('allows moderation of others’ locked content without overwriting their declaration', async () => {
    requireAuthMock.mockResolvedValue({ uid: 7, wcaId: 'u7', name: 'Moderator', isAdmin: true });
    const owner = { author_id: 'u8', is_locked: true };
    queryMock.mockResolvedValueOnce([{ id: '43' }]).mockResolvedValueOnce([owner]).mockResolvedValueOnce([])
      .mockResolvedValueOnce([{ thread_id: '43' }]).mockResolvedValueOnce([{ id: '43' }]).mockResolvedValueOnce([owner])
      .mockResolvedValueOnce([{ ai_generated: true }]);
    expect((await write('/forum/threads/43', { title: 'Title', isPinned: true }, 'PATCH')).status).toBe(200);
    const response = await write('/forum/posts/44', { content: 'Text' }, 'PATCH');
    expect(await response.json()).toEqual({ ok: true, aiGenerated: true, aiDetected: false });
    expect(queryMock.mock.calls[6][1]).toEqual(['Text', null, '', 44]);
  });

  it('notifies only newly mentioned users after an approved edit and links the exact floor', async () => {
    queryMock.mockResolvedValueOnce([{ thread_id: '43' }]).mockResolvedValueOnce([{ id: '43' }])
      .mockResolvedValueOnce([{ author_id: 'u7', status: 'approved', thread_status: 'approved', post_no: 21,
        title: 'Original thread', content: ':mention[Existing]{id=8}' }])
      .mockResolvedValueOnce([{ ai_generated: false }])
      .mockResolvedValueOnce([{ id: '9', wca_id: null }]);
    const result = await write('/forum/posts/44', {
      content: ':mention[Renamed]{id=8} :mention[New]{id=9} :mention[New]{id=9}',
    }, 'PATCH');
    expect(await result.json()).toMatchObject({ status: 'approved' });
    expect(queryMock.mock.calls[4][1]).toEqual([9]);
    expect(notifyMock).toHaveBeenCalledOnce();
    expect(notifyMock).toHaveBeenCalledWith(expect.objectContaining({
      kind: 'forum_mention', recipients: ['u9'], link: '/forum/t/43?page=2#post-44',
      dedupeKey: '/forum/t/43?page=2#post-44',
    }));
  });

  it.each([[2, ''], [20, ''], [21, '?page=2'], [41, '?page=3']] as const)('links replies and mentions to floor %i and excludes self and duplicate recipients', async (n, page) => {
    queryMock
      .mockResolvedValueOnce([{ id: '43' }])
      .mockResolvedValueOnce([{ is_locked: false, is_deleted: false, title: 'Mention Topic', author_id: 'u8', status: 'approved' }])
      .mockResolvedValueOnce([{ id: '44' }])
      .mockResolvedValueOnce([{ n }])
      .mockResolvedValueOnce([
        { id: '7', wca_id: null },
        { id: '8', wca_id: null },
        { id: '9', wca_id: '2022BOB01' },
      ]);

    const response = await write('/forum/posts', {
      threadId: 43,
      content: 'Hi :mention[Self]{id=7} :mention[Author]{id=8} :mention[Bob]{id=9}!',
    });

    expect(response.status).toBe(200);
    expect(notifyMock).toHaveBeenCalledTimes(2);
    expect(notifyMock).toHaveBeenNthCalledWith(1, expect.objectContaining({
      kind: 'forum_reply',
      recipients: ['u8'],
      link: `/forum/t/43${page}#post-44`,
    }));
    expect(notifyMock).toHaveBeenNthCalledWith(2, expect.objectContaining({
      kind: 'forum_mention',
      actorKey: 'u7',
      recipients: ['2022BOB01'],
      title: 'Mention Topic',
      link: `/forum/t/43${page}#post-44`,
    }));
  });
});
