import { expect, it } from 'vitest';
import { camera } from '@/lib/video-recon/multi/camera-fit';
import { cubeGeometry } from '@/lib/video-recon/multi/cube-geometry';
import { applyTurn, playTurns } from '@/lib/video-recon/multi/geometry';
import type { GridFrame } from '@/lib/video-recon/multi/grid-observation';
import { readGridOpening } from '@/lib/video-recon/multi/grid-open';
import type { OpenSearch } from '@/lib/video-recon/multi/grid-open-search';
import { createGridOpening } from '@/lib/video-recon/multi/grid-open-stream';
import { verifyOpening } from '@/lib/video-recon/multi/grid-open-verify';
import { openingModel } from '@/lib/video-recon/multi/grid-open-votes';
import { cubePoseVariants } from '@/lib/video-recon/multi/locator-orientation';

it.each([4, 5, 6, 7])('scores every layer width as an exact %i-layer permutation', order => {
  const puzzle = cubeGeometry(order), model = openingModel(puzzle);
  const state = playTurns(puzzle, puzzle.parse("Rw2 U' 2R Fw Lw' U2 3Fw' B Rw D2 Bw"));
  const counts = Float32Array.from(state, (_, i) => i % 5 === 0 ? 0 : 1);
  const values = Float32Array.from({ length: 6 * state.length }, (_, i) =>
    counts[Math.floor(i / 6)] * (Math.sin(i * 1.782) - .29));
  const deltas = new Float64Array(model.actions.length);
  const initial = model.observe({ counts, values, visible: counts, colors: 6 })(state, deltas);
  const score = (s: Uint8Array) => s.reduce((sum, c, i) => sum + values[6 * i + c] + .29 * counts[i], 0);
  expect(initial).toBeCloseTo(score(state), 4);
  for (const [i, { turn }] of model.actions.entries()) {
    expect(initial + deltas[i], turn.token).toBeCloseTo(score(applyTurn(state, turn)), 4);
  }
});

const puzzle = cubeGeometry(6);
const setup = "3Fw' B2 U2 2D Rw L2 U' Bw 3Lw F2 D Rw' B Dw2 R Uw2";
const solution = ['Rw', "B'", '3Uw'];
const size = 132;

it('combines two sampled quarters during a regrip and preserves subsequent moves', () => {
  const model = openingModel(puzzle);
  const frames: GridFrame[] = [];
  const result: OpenSearch = { path: [], reads: [], candidates: 0 };
  let state = playTurns(puzzle, puzzle.parse(setup));
  const pose = camera({ x: 1, y: 1, scale: 1, yaw: 0, pitch: .45, roll: 0, perspective: 0 });
  for (const token of ['', 'U', '5Dw', 'Rw', "F'"]) {
    const action = model.actions.find(a => a.turn.token === token);
    if (action) state = applyTurn(state, action.turn);
    for (let j = 0; j < (token === 'U' ? 2 : 5); j++) {
      const index = frames.length;
      frames.push({ time: 3 + index / 30, width: 1, height: 1, ink: new Uint8Array(1),
        light: new Uint8Array(1), candidates: [] });
      result.path.push({ index, state, pose, action: j === 0 ? action : undefined, score: 0, gain: 0 });
      const counts = new Float32Array(state.length).fill(1);
      const values = Float32Array.from({ length: 6 * state.length }, (_, i) =>
        (i % 6 === state[Math.floor(i / 6)] ? 1 : 0) - .62);
      result.reads.push({ counts, values, colors: 6, visible: counts });
    }
  }
  const verified = verifyOpening(frames, model, result)!;
  const moves = verified.intervals.map(s => s.token);
  expect(moves).toHaveLength(3);
  expect(moves[0]).toBe('U2');
  expect(verified.rotations).toHaveLength(1);
  expect(playTurns(puzzle, puzzle.parse(setup + ' ' + moves.join(' '))))
    .toEqual(applyTurn(state, verified.rotations[0].grip));
});

// Cast orthographic rays through a scrambled 6x6 with a translated camera.
// Give the tracker the same orientation ambiguity as the image detector.
function image(state: Uint8Array, x: number): GridFrame {
  const view = camera({ x, y: 66, scale: 23, yaw: .5, pitch: .42, roll: .1, perspective: 0 });
  const pose = { ...cubePoseVariants(view)[15], confidence: .85 };
  const ink = new Uint8Array(size * size).fill(15), light = new Uint8Array(ink.length);
  for (const [i, slot] of puzzle.slots.entries()) {
    const k = slot.normal.findIndex(v => v);
    if (view.toward[k] * slot.normal[k] <= 0) continue;
    for (let u = 0; u < size; u++) for (let v = 0; v < size; v++) {
      const ray = (j: number) => (view.right[j] * (u + .5 - x) - view.up[j] * (v + .5 - view.y)) / view.scale;
      const t = (slot.center[k] - ray(k)) / view.toward[k];
      const hit = (j: number) => Math.abs(ray(j) + t * view.toward[j] - slot.center[j]) < .235;
      if (!hit((k + 1) % 3) || !hit((k + 2) % 3)) continue;
      ink[v * size + u] = 240 | state[i];
      light[v * size + u] = 250 - 37 * state[i];
    }
  }
  return { width: size, height: size, time: 0, ink, light, candidates: [{ pose, confidence: .9, size: 106, x, y: 66 }] };
}

it('tracks the known setup in source time and refuses a mismatched setup or stills', () => {
  let state = playTurns(puzzle, puzzle.parse(setup));
  const frames: GridFrame[] = [];
  function add(x: number, count: number) {
    const row = image(state, x);
    for (let k = 0; k < count; k++) frames.push({ ...row, time: 12 + frames.length / 30 });
  }
  add(52, 5);
  add(59, 1);
  add(66, 2);
  for (const token of solution) {
    state = playTurns(puzzle, [token], state);
    add(66, 4);
  }
  const result = readGridOpening(frames, puzzle, setup, () => {});
  expect(result?.status).toBe('partial');
  expect(result?.segment).toMatchObject({ kind: 'prefix', setup });
  expect(result?.moves.map(m => m.token)).toEqual(solution);
  for (const [i, move] of result!.moves.entries()) {
    const expectedTime = 12 + (7.5 + 4 * i) / 30;
    expect(move.start).toBeLessThan(expectedTime);
    expect(move.end).toBeGreaterThan(expectedTime);
    expect(move.start).toBeGreaterThanOrEqual(i ? result!.moves[i - 1].end : result!.segment!.start);
    expect(move.end).toBeLessThanOrEqual(result!.segment!.end);
  }
  expect(readGridOpening(frames, puzzle, setup + " U'", () => {})).toBeUndefined();
  const still = frames.map(({ time }) => ({ ...frames[0], time }));
  expect(readGridOpening(still, puzzle, setup, () => {})).toBeUndefined();
});

it('hands off an overlapping window once and retains absolute video times at the frame limit', () => {
  const moves = [...solution, 'U', "Rw'", 'F', '3Uw'];
  const limit = 140, stream = createGridOpening(puzzle, setup, limit);
  const start = 23.417;
  let count = 0, state = playTurns(puzzle, puzzle.parse(setup));
  function add(x: number, repeat: number) {
    const row = image(state, x);
    for (let i = 0; i < repeat; i++) {
      expect(stream.active).toBe(count < limit);
      stream.add({ ...row, time: start + count++ / 30 });
    }
  }
  add(52, 5);
  add(59, 1);
  add(66, 2);
  for (const token of moves) {
    state = playTurns(puzzle, [token], state);
    add(66, 20);
  }
  const result = stream.finish()!;
  expect(result.frames).toBe(limit);
  expect(result.moves.map(t => t.token)).toEqual(moves);
  for (const [i, { start: from, end: to }] of result.moves.entries()) {
    const t = start + (7.5 + 20 * i) / 30;
    const interval = result.diagnostics!.intervals[i];
    expect(from).toBeLessThan(t);
    expect(to).toBeGreaterThan(t);
    expect(result.diagnostics!.track[interval.from].time).toBe(from);
    expect(result.diagnostics!.track[interval.to].time).toBe(to);
  }
  expect(result.segment!.end).toBe(result.moves.at(-1)!.end);
  expect(stream.finish()).toBe(result);
});

