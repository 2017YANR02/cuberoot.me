import { Hono } from 'hono';
import { beforeEach, expect, it, vi } from 'vitest';
import { ADMIN_WCA_IDS } from '@cuberoot/shared/admin';
import { videoRunState, videoSourceKey, type VideoRunDraft } from '@cuberoot/shared/recon-video-run';

// Keep the real requireAdmin, validation and cube replay. Only identity lookup,
// token decoding and database I/O are replaced.
const mocks = vi.hoisted(() => ({ query: vi.fn() }));
vi.mock('../src/db/connection.js', () => ({ query: mocks.query }));
vi.mock('jsonwebtoken', () => ({ default: { verify: (token: string) => ({ uid: Number(token) }) } }));
vi.mock('../src/utils/session.js', () => ({ JWT_SECRET: '', getActiveRolePreview: vi.fn() }));
vi.mock('../src/utils/account.js', () => ({
  ownerKey: (uid: number, wcaId: string | null) => wcaId ?? 'user-' + uid,
  getUserById: async (uid: number) => ({
    id: uid, wca_id: uid === 3 ? ADMIN_WCA_IDS[0] : null, is_admin: uid === 2,
  }),
}));
import { reconVideoRuns } from '../src/routes/recon_video_runs.js';

const app = new Hono().route('/v1', reconVideoRuns);
// Same handling for requireAuth and requireAdmin errors as the API entry point.
app.onError((error, c) => {
  if (error.message === 'Authentication required') return c.json({ error: error.message }, 401);
  if (error.message === 'Admin access required') return c.json({ error: error.message }, 403);
  throw error;
});
const path = '/v1/recon-video-runs';
const source = {
  id: 77, event: '4x4', value: '27.00', solveNum: 2, personId: '2020TEST01',
  videoUrl: 'exampleId01', wcaScramble: "Rw U F2", optimalScramble: 'F2 D',
};
const draft: VideoRunDraft = {
  version: 1, id: 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee', reconId: source.id, event: source.event,
  mode: 'given', source: 'pixels', outcome: 'matched', scramble: source.wcaScramble, algorithm: "F2 U' Rw'",
  engine: 'four-local', elapsedMs: 27_100, frames: 1_620, start: 4, end: 31,
};
const auth = (user: number): Record<string, string> => user ? { Authorization: 'Bearer ' + user } : {};
const get = (suffix: string, user = 2) => app.request(path + suffix, { headers: auth(user) });
const post = (input: unknown, user = 2) => app.request(path, {
  method: 'POST', headers: { ...auth(user), 'Content-Type': 'application/json' }, body: JSON.stringify(input),
});

beforeEach(() => { mocks.query.mockReset().mockResolvedValue([]); });

it.each([[0, 401], [1, 403]])('blocks account %i before reading or recording a run', async (user, status) => {
  for (const res of [await get('', user), await get('?id=77', user), await post(draft, user)]) {
    expect(res.status).toBe(status);
    expect(res.headers.get('Cache-Control')).toBe('private, no-store');
  }
  expect(mocks.query).not.toHaveBeenCalled();
});

it.each([2, 3])('allows administrator %i to write and read a private receipt', async user => {
  mocks.query.mockResolvedValueOnce([source]).mockResolvedValueOnce([{ id: draft.id }]);
  const created = await post({
    ...draft, solved: false, steps: 100, preview: { bundle: '/Users/private/clip.mp4', attempt: 2 },
    file: 'file:///Volumes/private/movie.mp4', frameData: 'data:video/mp4;base64,dGVzdA==',
    sourceKey: '/private/file', comparison: { hits: 3, expected: 3, video: 'private' },
  }, user);
  expect(created.status).toBe(201);
  const [sql, [id, reconId, json]] = mocks.query.mock.calls[1];
  expect(sql).toContain('ON CONFLICT (id) DO NOTHING');
  expect([id, reconId]).toEqual([draft.id, source.id]);
  expect(json).not.toMatch(/private|base64|preview|mp4/);
  const payload = JSON.parse(json);
  expect(payload).toMatchObject({ solved: true, steps: 3, sourceKey: videoSourceKey(source) });
  mocks.query.mockResolvedValueOnce([{ payload }]).mockResolvedValueOnce([{ ...source, payload, previously_solved: true }]);
  const history = await get('?id=77', user);
  const index = await get('', user);
  for (const res of [created, history, index]) {
    expect(res.headers.get('Cache-Control')).toBe('private, no-store');
    expect(res.headers.get('Vary')).toContain('Authorization');
  }
  expect(await history.json()).toEqual({ runs: [payload] });
  const { rows } = await index.json();
  expect(videoRunState(source, rows[0])).toBe('solved');
  expect(rows[0]).not.toHaveProperty('algorithm');
  expect(rows[0]).not.toHaveProperty('issue');
  expect(rows[0]).not.toHaveProperty('scramble');
});

it('refuses false successes, changed inputs, unsafe tags and impossible clip frames', async () => {
  mocks.query.mockResolvedValue([source]);
  for (const change of [
    { source: 'reference' }, { mode: 'blind' }, { segment: true }, { referenceOnly: true },
    { frames: 0 }, { algorithm: 'U', solved: true }, { scramble: 'F2 D', algorithm: "D' F2" },
    { engine: '/Users/private/run.log' }, { algorithm: 'file:///private/clip.mp4' },
    { issue: { stage: 'comparison', code: 'bad', clipFrame: true, frame: draft.frames } },
    { issue: { stage: 'searching', code: 'no-consistent-path' } },
  ]) expect((await post({ ...draft, ...change })).status, JSON.stringify(change)).toBe(422);
  expect(mocks.query.mock.calls.every(([sql]) => sql.trim().startsWith('SELECT'))).toBe(true);
});

it.each(['failed', 'partial'])('keeps %s even when a previous run solved and the client claims success', async outcome => {
  const issue = { stage: 'searching', code: 'no-consistent-path', step: 8, frame: 245, lastFrame: 253 };
  mocks.query.mockResolvedValueOnce([source]).mockResolvedValueOnce([{ id: draft.id }]);
  const result = await post({
    ...draft, outcome, solved: true, algorithm: '', issue: { ...issue, path: '/Users/private/movie.mp4', raw: 'data:video/mp4' },
  });
  expect(result.status).toBe(201);
  const payload = JSON.parse(mocks.query.mock.calls[1][1][2]);
  expect(payload.issue).toEqual(issue);
  expect(payload).toMatchObject({ solved: false, steps: 0 });
  mocks.query.mockResolvedValueOnce([{ ...source, payload, previously_solved: true }]);
  const { rows } = await (await get('')).json();
  expect(rows[0].previouslySolved).toBe(true);
  expect(videoRunState(source, rows[0])).toBe(outcome);
});

it('invalidates the check when only the official scramble changed under the same displayed setup', async () => {
  const changed = { ...source, wcaScramble: 'Rw U2 F2' };
  const payload = { ...draft, sourceKey: videoSourceKey(source), solved: true, steps: 3 };
  mocks.query.mockResolvedValueOnce([{ ...changed, payload, previously_solved: true }]);
  const { rows } = await (await get('')).json();
  expect(videoRunState(changed, rows[0])).toBe('stale');
  expect(rows[0].solved).toBe(false);
});

it('never copies a local video URI or inline recording into the persisted source key', async () => {
  for (const videoUrl of ['file:///Users/private/solve.mp4', '/Volumes/library/solve.mov', 'data:video/mp4;base64,dGVzdA==']) {
    mocks.query.mockResolvedValueOnce([{ ...source, videoUrl }]);
    expect((await post(draft)).status).toBe(422);
  }
  expect(mocks.query.mock.calls.every(([sql]) => sql.trim().startsWith('SELECT'))).toBe(true);
});

it('validates ids and bounds request size before querying the source', async () => {
  expect((await get('?id=1.5')).status).toBe(400);
  expect((await post({ ...draft, reconId: 0 })).status).toBe(400);
  expect((await post({ ...draft, film: 'x'.repeat(32768) })).status).toBe(413);
  expect(mocks.query).not.toHaveBeenCalled();
  expect((await post(draft)).status).toBe(404);
  mocks.query.mockResolvedValueOnce([source]);
  expect((await post(draft)).status).toBe(409);
});

