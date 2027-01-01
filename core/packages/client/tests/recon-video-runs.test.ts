import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { resolve } from 'node:path';
import { verifyVideoRun, videoRunState, type VideoRunDraft } from '@cuberoot/shared/recon-video-run';
import { recognitionReceipt } from '@/lib/video-recon/run-receipt';
import { compareFourRun } from '@/lib/video-recon/compare-four-run';
import { cubeGeometry } from '@/lib/video-recon/multi/cube-geometry';
import { playTurns } from '@/lib/video-recon/multi/geometry';
import type { MultiResult } from '@/lib/video-recon/multi/types';
import { readLocalVideoRuns, writeLocalVideoRun } from '@/lib/recon-video-runs.server';
import { GET, POST } from '@/app/api/admin/recon-video-runs/route';

const mocks = vi.hoisted(() => ({ root: vi.fn(), fetch: vi.fn() }));
vi.mock('@/lib/recon-test-history.server', () => ({ findCheckoutRoot: mocks.root }));
const solve = { id: 7, event: '4x4', wcaScramble: 'R U', videoUrl: 'https://example.org/solve', value: '20.90', solveNum: 1 };
const draft: VideoRunDraft = {
  version: 1, mode: 'given', source: 'pixels', id: 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',
  reconId: 7, event: '4x4', scramble: 'R U', algorithm: "U' R'", engine: 'web', outcome: 'matched',
  elapsedMs: 15, start: 0, end: 3, frames: 90,
};
const request = (token?: string, value?: unknown, suffix = '') => {
  const body = value === undefined ? undefined : JSON.stringify(value);
  return new Request('http://localhost/api/admin/recon-video-runs' + suffix, {
    method: body ? 'POST' : 'GET', body, headers: {
      ...(token && { Authorization: 'Bearer ' + token }),
      ...(body && { 'Content-Type': 'application/json', 'Content-Length': String(Buffer.byteLength(body)) }),
    },
  });
};
const asUser = (isAdmin: boolean) => Response.json({ user: { uid: 101, name: 'Test', wcaId: null, avatar: '', isAdmin } });

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv('NODE_ENV', 'development');
  vi.stubGlobal('fetch', mocks.fetch);
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

describe('private recognition logs', () => {
  it('checks the account before disk access, including writes and detail reads', async () => {
    expect((await GET(request())).status).toBe(401);
    mocks.fetch.mockImplementation(() => asUser(false));
    expect((await GET(request('member', undefined, '?id=7'))).status).toBe(403);
    expect((await POST(request('member', { ...draft, isAdmin: true }))).status).toBe(403);
    mocks.fetch.mockResolvedValueOnce(new Response(null, { status: 503 }));
    expect((await GET(request('offline'))).status).toBe(503);
    vi.stubEnv('NODE_ENV', 'production');
    expect((await GET(request('admin'))).status).toBe(404);
    expect(mocks.root).not.toHaveBeenCalled();
  });

  it('verifies the source and final state, retains past runs and never leaks a move list in the index', async () => {
    const temp = resolve(process.cwd(), '../../../.tmp/scratch');
    await mkdir(temp, { recursive: true });
    const root = await mkdtemp(temp + '/video-admin-');
    try {
      mocks.root.mockReturnValue(root);
      mocks.fetch.mockImplementation((url: string) => String(url).includes('/v1/auth/me') ? asUser(true) : Response.json(solve));
      expect((await POST(request('admin', { ...draft, algorithm: 'R U', solved: true }))).status).toBe(422);
      expect((await POST(request('admin', draft))).status).toBe(201);
      expect((await POST(request('admin', draft))).status).toBe(409);
      const detail = await GET(request('admin', undefined, '?id=7'));
      expect(detail.headers.get('Cache-Control')).toBe('private, no-store');
      expect(detail.headers.get('Vary')).toContain('Authorization');
      const { runs: [first] } = await detail.json();
      expect(first).toMatchObject({ solved: true, steps: 2 });
      const later = await verifyVideoRun({ ...draft, id: 'bbbbbbbb-bbbb-cccc-dddd-eeeeeeeeeeee',
        outcome: 'failed', algorithm: '', issue: { code: 'no-opening', stage: 'tracking' } }, solve);
      await writeLocalVideoRun(root, { ...later!, recordedAt: new Date(Date.parse(first.recordedAt) + 1).toISOString() });
      const { rows: [last] } = await (await GET(request('admin'))).json();
      expect(last).not.toHaveProperty('algorithm');
      expect(last).not.toHaveProperty('issue');
      expect(last.previouslySolved).toBe(true);
      expect(videoRunState(solve, last)).toBe('failed');
      expect(videoRunState({ ...solve, videoUrl: 'changed' }, last)).toBe('stale');
      expect((await readLocalVideoRuns(root, solve.id)).runs).toHaveLength(2);
      expect((await GET(request('admin', undefined, '?id=0'))).status).toBe(400);
    } finally { await rm(root, { recursive: true, force: true }); }
  });

  it('rejects wrong inputs, assisted answers and cached replays, and only reports evidence for uncertain frames', async () => {
    for (const change of [{ mode: 'unknown' }, { scramble: 'U' }, { source: 'imported' }, { frames: 0 },
      { savedReview: true }, { referenceSource: 'ai-assisted' }, { segment: {} }, { algorithm: "b b' U' R'" }])
      expect(await verifyVideoRun({ ...draft, ...change }, solve)).toBeUndefined();
    const result: MultiResult = { event: '444', puzzle: '444', status: 'matched', frames: 3, frameTimes: [0, 1, 2],
      moves: [{ token: "U'", start: 0, end: 1, uncertain: false }, { token: "R'", start: 1, end: 2, uncertain: true }],
      scramble: 'R U', coverage: 1, elapsedMs: 25 };
    const receipt = (v: MultiResult) => recognitionReceipt(solve, v, { start: 0, end: 3 }, draft.id);
    expect(receipt({ ...result, savedReview: true })).toBeUndefined();
    expect(receipt({ ...result, referenceOnly: true })).toBeUndefined();
    const partial = await verifyVideoRun(receipt(result), solve);
    expect(partial).toMatchObject({ solved: false, outcome: 'partial', issue: { step: 2, frame: 1, time: 1 } });
    const failure = receipt({ ...result, status: 'failed', moves: [], failure: {
      stage: 'path-fusion', frame: 1, lastFrame: 2, stickerErrors: 8, forward: 'F', reverse: "U'" },
    });
    expect(failure?.issue).toMatchObject({ code: 'path-fusion', frame: 1, lastFrame: 2, time: 1, stickerErrors: 8 });
    expect(failure?.issue?.step).toBeUndefined();
  });

  it('replays a contiguous layer block as one step and validates bounds in unsolved runs too', async () => {
    const source = { ...solve, event: '5x5', wcaScramble: "4Rw R'" };
    const run = { ...draft, event: source.event, scramble: source.wcaScramble, algorithm: "2-4Rw'" };
    expect(await verifyVideoRun(run, source)).toMatchObject({ steps: 1, solved: true });
    expect(await verifyVideoRun({ ...run, algorithm: "2-3Rw'" }, source)).toBeUndefined();
    const issue = { stage: 'searching', code: 'inconsistent' };
    for (const token of ['0-3Rw', '2-2Rw', '4-2Rw', '2-6Rw', '1-5Rw', '2-4b', '2-4Rw/', '6Rw']) {
      const failed = { ...run, outcome: 'failed', issue };
      expect(await verifyVideoRun({ ...failed, algorithm: token }, source)).toBeUndefined();
      expect(await verifyVideoRun({ ...failed, issue: { ...issue, actual: token } }, source)).toBeUndefined();
    }
  });

  it('locates a missing state after a split move, independently of the closest failed splice', async () => {
    const source = { ...solve, wcaScramble: 'R U F' };
    const cube = cubeGeometry(4);
    const initial = playTurns(cube, cube.parse(source.wcaScramble)).join('');
    const run: MultiResult = {
      event: '444', puzzle: '444', status: 'failed', scramble: source.wcaScramble,
      frames: 6, frameTimes: [11, 11.03, 11.08, 11.14, 11.17, 11.22], elapsedMs: 25, moves: [], coverage: 0,
      failure: { stage: 'path-fusion', frame: 4, lastFrame: 5, stickerErrors: 12,
        tracks: [{ initial, reverse: false, frame: 0, moves: [[1, 'F2'], [2, 'F'], [3, 'L']] }] },
    };
    const receipt = recognitionReceipt(source, run, { start: 11, end: 12 }, draft.id)!;
    await compareFourRun(receipt, run, "x2 // inspection\nB' D' R'");
    const saved = await verifyVideoRun(receipt, source);
    expect(saved).toMatchObject({ solved: false, outcome: 'failed', algorithm: '', steps: 0, issue: {
      frame: 4, lastFrame: 5, time: 11.17, endTime: 11.22, stickerErrors: 12,
      gap: { step: 2, expected: "D'", total: 3, frame: 2, lastFrame: 3, time: 11.08, endTime: 11.14,
        alternatives: [{ frame: 3, token: 'L' }] },
    } });
    expect(saved?.issue).not.toHaveProperty('tracks');
    expect(saved?.comparison).toBeUndefined();
    expect(await verifyVideoRun({ ...receipt, frames: 3, issue: {
      stage: 'searching', code: 'path-fusion', gap: receipt.issue?.gap,
    } }, source)).toBeUndefined();
  });
});

