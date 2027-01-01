import { beforeEach, expect, it, vi } from 'vitest';
import { wcaResultWatchRoutes } from '../src/routes/wca_result_watch';

const query = vi.hoisted(() => vi.fn());
const actor = { wcaId: '2025LIAN01', isAdmin: true };
vi.mock('../src/db/connection.js', () => ({ query }));
vi.mock('../src/utils/recon_helpers.js', () => ({
  requireAdminOrApiKey: vi.fn(), requireAuth: async () => actor, checkRateLimit: vi.fn(),
}));

const change = { wcaId: actor.wcaId, competitionId: 'DeqingWinter2026', eventId: '333', roundTypeId: '2', changeType: 'modified' };
const videos = { field: 'attempt_videos', old: null, new: ['', 'http://example.org/a\nhttps://example.org/b', ''] };
function write(method: string, body: unknown) {
  return wcaResultWatchRoutes.request('/wca/result-watch/changes' + (method === 'PUT' ? '/1' : ''), {
    method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
}

beforeEach(() => {
  actor.wcaId = change.wcaId;
  actor.isAdmin = true;
  query.mockReset().mockResolvedValue([{ id: 1 }]);
});

for (const method of ['POST', 'PUT']) {
  it(method + ' accepts well-formed attempts including cleared and multiline video links', async () => {
    const fields = [videos, {field: 'attempts', old: [-2, -1, 0], new: [411, 361, 455]},
      {field: 'best', old: null, new: 361}, {field: 'regional_single_record', old: 'AsR', new: null}];
    expect((await write(method, { ...change, fields })).status).toBe(200);
    expect(query.mock.calls[0][1][6]).toEqual(fields);
  });

  it(method + ' requires a WCA identity on the session even for a valid result owner', async () => {
    actor.wcaId = 'u123';
    for (const field of ['attempt_videos', 'attempt_video_additions', 'average_video']) {
      const value = field === 'average_video' ? videos.new[1] : videos.new;
      expect((await write(method, { ...change, fields: [{ field, new: value }] })).status).toBe(403);
    }
    expect(query).not.toHaveBeenCalled();
  });

  it(method + ' rejects malformed values before any database access', async () => {
    for (const entry of [
      { field: 'average_video', new: 'data:text/plain,a' },
      { field: 'average_video', new: 'https://example.org@other.invalid/a' },
      { field: 'attempt_video_additions', new: ['', 'javascript:alert(1)'] },
      { ...videos, new: ['javascript:alert(1)'] }, { ...videos, old: ['https://example.org\ndata:text/plain,test'] },
      { ...videos, new: ['//example.org'] }, { ...videos, new: ['https://'] }, { ...videos, new: [123] },
      { ...videos, new: ['https://example.org/' + 'a'.repeat(4096)] },
      { field: 'attempt_penalties', new: [199] }, { field: 'attempts', new: [1.23] },
      { field: 'attempts', new: Array(11).fill(500) }, { field: 'pos', new: -1 },
      { field: 'best', new: '400' }, { field: 'average', old: {}, new: 420 },
      { field: 'regional_average_record', new: 'A'.repeat(50) }, { field: ['best'], new: 1 },
    ]) {
      expect((await write(method, { ...change, fields: [entry] })).status, JSON.stringify(entry)).toBe(400);
    }
    for (const body of [null, { ...change, fields: [videos, videos] }, { ...change, fields: [videos], note: 'a'.repeat(1001) }]) {
      expect((await write(method, body)).status).toBe(400);
    }
    expect((await write(method, { ...change, fields: [videos], ignored: 'a'.repeat(65536) })).status).toBe(413);
    expect(query).not.toHaveBeenCalled();
  });
}

it('retains self-service penalties and moderation of valid video proposals', async () => {
  actor.isAdmin = false;
  const penalties = { field: 'attempt_penalties', old: null, new: [200, 0, 400] };
  for (const [field, status] of [[penalties, 'approved'], [videos, 'pending'],
    [{ ...videos, field: 'attempt_video_additions' }, 'pending'],
    [{ field: 'average_video', new: videos.new[1] }, 'pending']] as const) {
    expect(await (await write('POST', { ...change, fields: [field] })).json()).toMatchObject({ status });
  }
});
