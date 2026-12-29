import { expect, it, vi } from 'vitest';
import { applySequence, parseMoves, solvedCubie } from '@cuberoot/puzzle-solvers/kociemba/cube';
import { blindExecution, type BlindFrame } from '@/lib/video-recon/engine/blind-execution';
import { observedState } from '@/lib/video-recon/engine/blind-memory';
import { buildColorTimeline } from '@/lib/video-recon/engine/cube-colors';
import { MoveSearch } from '@/lib/video-recon/engine/move-search';
import type { FittedPose } from '@/lib/video-recon/engine/pose-types';
import type { FrameResult } from '@/lib/video-recon/engine/detector';
import { createSearchConfig } from '@/lib/video-recon/pose-fitter/runtime/reconstruction-policy.mjs';

function sample(sequence: number, turning: boolean, colors: string[] = []): BlindFrame {
  const valid = Array<boolean>(colors.length || 12).fill(true);
  return {
    sequence, frame: 4201 + sequence * 33 + Math.floor(sequence / 7), colors, landmark_count: 12,
    bank: [{
      axis: 0, angles: turning ? [24, 0, 0] : [0, 0, 0], params: [], score: 1,
      metrics: { robust_error: 0.01, layer_inlier_count: 7 },
      flat_fallback: false, nearest: valid.map((_, i) => i), valid,
    }],
  };
}

it('retains the first sustained turns and refuses to cut at a later pause', () => {
  const latePause = Array.from({ length: 200 }, (_, i) => sample(i, i < 40 || i >= 140));
  expect(blindExecution(latePause)).toBeUndefined();
  const rigid = latePause.map((_, i) => sample(i, false));
  for (const frame of rigid) frame.bank[0].angles = [28, 28, 28];
  expect(blindExecution(rigid)).toBeUndefined();
});

it('reconstructs a legal opening from multiple center-anchored views and rejects unresolved or conflicting views', () => {
  const scramble = "R U2 B' L2 F D2";
  const views = (alg: string) => Array.from({ length: 12 }, (_, i) => {
    const rotation = ['x', 'y2', "z'", 'x y'][i % 4];
    return sample(i, false, buildColorTimeline(alg + ' ' + rotation, []).initial);
  });
  const rows = views(scramble);
  expect(observedState(rows)).toEqual(applySequence(solvedCubie(), parseMoves(scramble)));
  expect(observedState(rows.map(row => ({ ...row, colors: row.colors.slice(0, 9) })))).toBeUndefined();
  expect(observedState([...rows, ...views("L' B2 F R2")])).toBeUndefined();
});

it.each(['', 'R U'])('sends a dense execution suffix with original PTS for blind video with scramble %j', async scramble => {
  const post = vi.fn();
  vi.stubGlobal('Worker', class { postMessage = post; terminate() {} });
  const config = createSearchConfig({ scramble, inferScramble: !scramble, bidirectional: !!scramble, fps: 30, video: true });
  const error = vi.fn();
  const search = new MoveSearch('', config, vi.fn(), error, true, undefined, true);
  try {
    const rows = Array.from({ length: 145 }, (_, i) => sample(i, i >= 97));
    const detections = Array.from({ length: 12 }, () => ({ classId: 0 }));
    const first = Promise.withResolvers<FittedPose>();
    for (const row of rows) {
      const fit = row.sequence === 0 ? first.promise : Promise.resolve({ bank: row.bank } as FittedPose);
      search.submit(row.frame / 1000, { detections } as FrameResult, fit);
    }
    const ended = search.end();
    first.resolve({ bank: rows[0].bank } as FittedPose);
    await ended;
    await vi.waitFor(() => expect(post.mock.calls.at(-1)?.[0].type).toBe('end'));
    const [init, ...messages] = post.mock.calls.map(([message]) => message);
    expect(init.config).toMatchObject({ scramble, bidirectional: false, source_origin_seconds: rows[92].frame / 1000 });
    if (!scramble) expect(init.config.infer_scramble).toBe(true);
    expect(messages.slice(0, -1).map(({ frame }) => [frame.sequence, frame.frame, frame.timestamp_ms]))
      .toEqual(rows.slice(92).map(({ frame }, i) => [i, frame, frame]));
    expect(error).not.toHaveBeenCalled();
  } finally {
    search.dispose();
    vi.unstubAllGlobals();
  }
});
