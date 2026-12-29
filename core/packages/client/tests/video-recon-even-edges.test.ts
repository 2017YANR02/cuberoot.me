import { expect, it } from 'vitest';
import { camera } from '@/lib/video-recon/multi/camera-fit';
import { cubeGeometry } from '@/lib/video-recon/multi/cube-geometry';
import { evenCases, evenModel } from '@/lib/video-recon/multi/even-paths';
import { readEven } from '@/lib/video-recon/multi/even-tracker';
import { playTurns, type PuzzleGeometry } from '@/lib/video-recon/multi/geometry';
import type { GridFrame } from '@/lib/video-recon/multi/grid-observation';
import { cubePoseVariants } from '@/lib/video-recon/multi/locator-orientation';

it('preserves the solved model when generating the zero-adjustment exchange', () => {
  const { cube, starts } = evenModel();
  const solved = cubeGeometry(4).solved;
  expect(starts[0]).not.toEqual(solved);
  expect(cube.solved).toEqual(solved);
  for (const { physical } of evenCases()) {
    const colors = new Uint8Array(6);
    for (const c of physical) colors[c]++;
    expect(Array.from(colors)).toEqual([16, 16, 16, 16, 16, 16]);
  }
});

// Independently cast orthographic rays at the full-size cube. Only the
// visible caps, a color-blind camera proposal, and original times go into
// the tracker. Neither the timeline nor the hidden stickers are inputs.
function film(cube: PuzzleGeometry, moves: string[], refined = false) {
  const size = 144, width = 1.38 / Number(cube.id[0]);
  const view = camera({ x: 71, y: 72, scale: 25, yaw: .31, pitch: .43, roll: .08, perspective: 0 });
  const pose = { ...cubePoseVariants(view)[17], confidence: .9 };
  const pixels = new Int16Array(size * size).fill(-1);
  for (const [i, slot] of cube.slots.entries()) {
    const k = slot.normal.findIndex(v => v !== 0);
    if (slot.normal[k] * view.toward[k] <= 0) continue;
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const ray = (j: number) => (view.right[j] * (x + .5 - view.x) - view.up[j] * (y + .5 - view.y)) / view.scale;
      const depth = (slot.center[k] - ray(k)) / view.toward[k];
      const inside = (j: number) => Math.abs(ray(j) + view.toward[j] * depth - slot.center[j]) < width;
      if (inside((k + 1) % 3) && inside((k + 2) % 3)) pixels[y * size + x] = i;
    }
  }
  const setup = moves.slice().reverse().map(t => t.endsWith('2') ? t
    : t.endsWith("'") ? t.slice(0, -1) : t + "'").join(' ');
  let state = playTurns(cube, cube.parse(setup));
  const frames: GridFrame[] = [];
  const hold = (n: number) => {
    const ink = Uint8Array.from(pixels, i => i < 0 ? 15 : 240 + state[i]);
    const light = Uint8Array.from(pixels, i => i < 0 ? 58 : 240 - 32 * state[i]);
    for (let j = 0; j < n; j++) frames.push({
      width: size, height: size, ink, light, time: 12 + frames.length / 30,
      candidates: [{ pose, refined: refined ? pose : undefined, x: 71, y: 72, size: 98, confidence: .92 }],
    });
  };
  hold(5);
  for (const move of moves) {
    const steps = move.endsWith('2') ? [move.slice(0, -1), move.slice(0, -1)] : [move];
    for (const step of steps) {
      state = playTurns(cube, [step], state);
      hold(2);
    }
  }
  hold(3);
  expect(state).toEqual(cube.solved);
  return { frames, setup };
}

it('uses intermediate pixels to distinguish commuting turns with the same setup and endpoint', () => {
  const cube = cubeGeometry(6);
  const first = cube.parse('3Rw2 B2 U2 3Rw2 R2 U2 B2 3Rw2 U');
  const other = first.slice();
  [other[3], other[4]] = [other[4], other[3]];
  const a = film(cube, first), b = film(cube, other);
  const supplied = "D D' " + a.setup;
  expect(playTurns(cube, cube.parse(supplied))).toEqual(playTurns(cube, cube.parse(b.setup)));
  const inferred = readEven(a.frames, cube, '', () => {});
  expect(inferred?.status).toBe('inferred');
  expect(inferred?.moves.map(m => m.token)).toEqual(first);
  const matched = readEven(b.frames, cube, supplied, () => {});
  expect(matched?.status).toBe('matched');
  expect(matched?.scramble).toBe(supplied);
  expect(matched?.moves.map(m => m.token)).toEqual(other);
  const interior = first.slice();
  interior.splice(3, 2, '2-3Rw2');
  const single = film(cube, interior);
  expect(playTurns(cube, cube.parse(single.setup))).toEqual(playTurns(cube, cube.parse(supplied)));
  expect(readEven(single.frames, cube, '', () => {})?.moves.map(m => m.token)).toEqual(interior);
  expect(matched?.moves.every((m, i, all) =>
    !m.uncertain && m.start >= (all[i - 1]?.end ?? 12) && m.start < m.end && m.end <= b.frames.at(-1)!.time)).toBe(true);
});

it('keeps a visible turn and immediate undo on the timeline even when they cancel in the setup', () => {
  const cube = cubeGeometry(4);
  const turns = cube.parse("2R2 U2 2R2 F F' Uw2 2R2 Uw2");
  const { frames } = film(cube, turns, true);
  const result = readEven(frames, cube, '', () => {});
  expect(result?.moves.map(m => m.token)).toEqual(turns);
  expect(result?.diagnostics?.reducedMoves).toEqual(cube.parse('2R2 U2 2R2 Uw2 2R2 Uw2'));
  expect(result?.moves[3].end).toBeLessThanOrEqual(result!.moves[4].start);
});

it('marks a solved-to-unsolved film as a prefix and declines inconsistent evidence', () => {
  const cube = cubeGeometry(4);
  const moves = cube.parse('2R2 U2 2R2 Uw2 2R2 Uw2');
  const { frames } = film(cube, moves);
  const backward = frames.map((row, i) => ({ ...frames[frames.length - i - 1], time: row.time }));
  const result = readEven(backward, cube, '', () => {});
  expect(result).toMatchObject({ status: 'partial', issue: 'no-finish', segment: { kind: 'prefix', setup: '' } });
  expect(result?.moves.map(m => m.token)).toEqual(moves.slice().reverse());
  expect(readEven(frames, cube, 'R U L', () => {})).toBeUndefined();
  const jump = frames.map((row, i) => ({ ...frames[i < frames.length / 2 ? 0 : frames.length - 1], time: row.time }));
  expect(readEven(jump, cube, '', () => {})).toBeUndefined();
});
