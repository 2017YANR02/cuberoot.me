import { beforeEach, expect, it, vi } from 'vitest';
import { musicRoutes } from '../src/routes/music.js';

const mocks = vi.hoisted(() => ({
  query: vi.fn(), receive: vi.fn(), unlink: vi.fn(), rename: vi.fn(), mkdir: vi.fn(),
}));
vi.mock('../src/db/connection.js', () => ({ query: mocks.query }));
vi.mock('../src/utils/membership.js', () => ({ hasActiveMembership: async () => true }));
vi.mock('../src/utils/app_user_auth.js', () => ({ requireAppUserId: async () => 7 }));
vi.mock('../src/utils/recon_helpers.js', () => ({
  requireAuth: async () => ({ isAdmin: false, wcaId: 'u7' }), checkRateLimit: vi.fn(),
}));
vi.mock('../src/utils/music_upload.js', async original => ({
  ...await original<typeof import('../src/utils/music_upload.js')>(), receiveMusicFile: mocks.receive,
}));
vi.mock('node:fs', async original => {
  const fs = await original<typeof import('node:fs')>();
  return { ...fs, promises: { ...fs.promises, mkdir: mocks.mkdir, rename: mocks.rename, unlink: mocks.unlink } };
});

const id = '12345678-1234-1234-1234-123456789012';
const returned = { id, owner_user_id: 7, status: 'rejected', review_note: 'Replace image', cover_storage_key: null };
const patch = () => musicRoutes.request('/music/tracks/' + id, {
  method: 'PATCH', body: JSON.stringify({ title: ' Updated ', artist: 'Artist', album: '', genre: 'Test', lyricsLrc: '', status: 'published' }),
});
const cover = () => musicRoutes.request('/music/tracks/' + id + '/cover', { method: 'PUT' });

beforeEach(() => {
  vi.resetAllMocks();
  mocks.receive.mockResolvedValue({ tempPath: 'temporary', mime: 'image/png' });
  mocks.unlink.mockResolvedValue(undefined);
});

it('allows replacing a returned cover, then resubmits only through a valid owner save', async () => {
  mocks.query.mockResolvedValueOnce([returned]).mockResolvedValueOnce([{ ...returned, cover_storage_key: 'new' }]);
  const uploaded = await cover();
  expect(await uploaded.json()).toMatchObject({ track: { status: 'rejected', reviewNote: 'Replace image' } });
  expect(mocks.query.mock.calls[1][1]).toEqual([expect.stringMatching(/^covers\/.+\.png$/), 'image/png', id, null, 7, 'rejected']);
  mocks.query.mockResolvedValueOnce([returned]).mockResolvedValueOnce([{ ...returned, status: 'pending', review_note: null }]);
  const response = await patch();
  expect(await response.json()).toMatchObject({ track: { status: 'pending', reviewNote: null, audioUrl: null } });
  const [sql, params] = mocks.query.mock.calls[3];
  expect(sql).toContain("status = 'pending', review_note = NULL");
  expect(sql).toContain('WHERE id = ? AND owner_user_id = ? AND status = ?');
  expect(params).toEqual(['Updated', 'Artist', null, 'Test', null, id, 7, 'rejected']);
});

it.each([{ owner_user_id: 8 }, { status: 'published' }])('keeps the owner edit boundary for %o', async overrides => {
  mocks.query.mockResolvedValue([{ ...returned, ...overrides }]);
  expect((await cover()).status).toBe(404);
  expect((await patch()).status).toBe(404);
  expect(mocks.query).toHaveBeenCalledTimes(2);
  expect(mocks.receive).not.toHaveBeenCalled();
});

it('removes only the new file if an approval or another cover wins during upload', async () => {
  mocks.query.mockResolvedValueOnce([returned]).mockResolvedValueOnce([]);
  expect((await cover()).status).toBe(409);
  expect(mocks.query.mock.calls[1][0]).toContain('AND owner_user_id = ? AND status = ?');
  expect(mocks.unlink).toHaveBeenCalledExactlyOnceWith(mocks.rename.mock.calls[0][1]);
  mocks.query.mockResolvedValueOnce([returned]).mockResolvedValueOnce([]);
  expect((await patch()).status).toBe(409);
});
