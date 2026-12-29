import { expect, it, vi } from 'vitest';
import * as wideTurns from '@/lib/video-recon/measured-wide-turns';
import { invertMoveString } from '@cuberoot/shared/alg-notation';
import { axisAngle, type V3 } from '@/lib/video-recon/engine/cube-motion';
import { displaySliceCommits } from '@/lib/video-recon/engine/cube-display-slices';
import type { MeasuredCubeFrame } from '@/lib/video-recon/engine/projected-cube';
import { observeVideoSolve } from '@/lib/video-recon/solve-analysis';

const step = (frame_index: number, ...state_moves: string[]) =>
  ({ frame_index, state_moves, geometry_option_index: 0 });

it.each([
  { first: 'R', second: "L'", axis: 0, rotation: "x'" },
  { first: 'U', second: "D'", axis: 2, rotation: "y'" },
])('distinguishes a held slice from wrist motion during $first $second', ({ first, second, axis, rotation }) => {
  const steps = [step(1440, first), step(1500, second), step(1580, "F'"), step(1600, 'B')];
  const scramble = invertMoveString(steps.flatMap(step => step.state_moves).join(' '));
  // Deqing attempt 3. Relative to 1340 ms, the 1540 ms pose fits within
  // 7 degrees of a slice. It still fits at +40 ms but misses by 49 at +60 ms.
  function track(held: boolean): MeasuredCubeFrame[] {
    return [[1340, 0], [1380, 17], [1400, 23], [1440, 28], [1480, 32],
      [1500, 55], [1540, 83], [1580, 65], [1600, 41], [1640, 26], [1680, 27]].map(([frame, degrees]) => {
      const vector: V3 = [0, 0, 0];
      vector[axis] = (held && frame > 1540 ? 90 : degrees) * Math.PI / 180;
      return { frame, timestamp: frame / 1000, pose: {
        rotation: axisAngle(vector), axis, angles: [0, 0, 0], state: { colors: [], stickers: [], moves: [] },
      } };
    });
  }
  const observation = (held: boolean) => observeVideoSolve(scramble, steps, track(held), 30, 1.34, 1.68, 1000);
  expect(displaySliceCommits(track(false), steps, 1000)).toEqual([]);
  expect(observation(false).core.events).toEqual([]);
  expect(displaySliceCommits(track(true), steps, 1000)).toMatchObject([
    { coreRotation: rotation, sourceFrames: [1440, 1500], afterFrame: 1540 },
  ]);
  expect(observation(true).core.events).toMatchObject([{ token: rotation }]);
  // Both faces can land together at the very end of a solve. Use the
  // measured tail as confirmation, without creating any later move.
  const finalPair = [step(1540, first, second)];
  const atEnd = (held: boolean) => {
    const rows = track(held);
    for (const row of rows) if (row.frame < 1540) row.pose.rotation = [0, 0, 0, 1];
    return displaySliceCommits(rows, finalPair, 1000);
  };
  expect(atEnd(false)).toEqual([]);
  expect(atEnd(true)).toMatchObject([
    { coreRotation: rotation, sourceFrames: [1540], afterFrame: 1540 },
  ]);
});

it('preserves both gesture assignments when the wide turn and slice settle on one frame', () => {
  const steps = [step(40, "L'"), step(80, "U'", 'D')];
  const rows: MeasuredCubeFrame[] = [0, 40, 80, 140].map(frame => ({
    frame, timestamp: frame / 1000, pose: {
      rotation: axisAngle([0, 0, frame < 80 ? 0 : -Math.PI / 2]),
      axis: 2, angles: [0, 0, 0], state: { colors: [], stickers: [], moves: [] },
    },
  }));
  // Feed the observation combiner a delayed wide-turn confirmation. The
  // real slice detector uses that same measured pose to confirm the slice.
  const wide = vi.spyOn(wideTurns, 'measuredWideTurns').mockReturnValueOnce([
    { token: "x'", first: rows[0], last: rows[2], commit: 40 },
  ]);
  try {
    const result = observeVideoSolve("D' U L", steps, rows, 25, 0, 0.14, 1000);
    expect(result.core.events).toMatchObject([
      { token: "x'", tMs: 80, notationMs: 40, wide: true, wideEndIdx: 0 },
      { token: 'y', tMs: 80, notationMs: 80, exactSliceCommits: true },
    ]);
  } finally {
    wide.mockRestore();
  }
});

it.each([24, 25, 30])('measures the full moving layer across a missing frame at %i fps on a millisecond clock', fps => {
  // Include larger gaps on both sides, which must not extend the solve.
  const gap = Math.ceil(2000 / fps);
  const rows: MeasuredCubeFrame[] = [700, 1000 - gap, 1000, 1000 + gap, 1300].map(frame => ({
    frame, timestamp: frame / 1000, pose: {
      rotation: axisAngle([0, 0, 0]), axis: 2, angles: [0, 0, -45], state: { colors: [], stickers: [], moves: [] },
    },
  }));
  const result = observeVideoSolve("U'", [step(1000, 'U')], rows, fps, .5, 1.5, 1000);
  expect(result.solveStartMs).toBe(500 - gap);
  expect(result.timeMs).toBe(2 * gap);
  expect(result.moves).toEqual([{ m: 'U', ts: 500 }]);
});
