import { expect, it } from 'vitest';
import { testKernel } from './video-recon-kernel';
import { createAnalyzer } from '@/lib/video-recon/multi/analysis';
import { createVideoColorModel } from '@/lib/video-recon/multi/color-balance';
import { createColorModel } from '@/lib/video-recon/multi/color-model';
import { cubeGeometry } from '@/lib/video-recon/multi/cube-geometry';
import { applyTurn, playTurns } from '@/lib/video-recon/multi/geometry';
import type { GridPoint } from '@/lib/video-recon/multi/grid-continuation';
import { gridFrame } from '@/lib/video-recon/multi/grid-observation';
import { rigidGridFlicks } from '@/lib/video-recon/multi/grid-rigid';
import { readTrackedGrid } from '@/lib/video-recon/multi/grid-tracked';
import type { PixelFrame } from '@/lib/video-recon/multi/types';
import { measureFrame, type Observation } from '@/lib/video-recon/multi/pixels';
import { buildRenderer, makeCamera } from '../scripts/video-recon-data/fast-raster.mts';
import { compile } from '../scripts/video-recon-data/motion.mts';

const puzzle = cubeGeometry(4);
const size = 256;

function renderer(model: ReturnType<typeof compile>, seed: number) {
  const camera = makeCamera(seed, size, 'steady')(0), render = buildRenderer(model, size, camera);
  const rgba = new Uint8ClampedArray(4 * size * size).fill(255);
  return (index: number, phase: number, time: number): PixelFrame => {
    const { frame } = render(index, phase * phase * (3 - 2 * phase), camera, time);
    for (let a = 0, b = 0; a < frame.length; a += 3, b += 4) {
      rgba[b] = frame[a];
      rgba[b + 1] = frame[a + 1];
      rgba[b + 2] = frame[a + 2];
    }
    return { data: rgba, time, width: size, height: size };
  };
}

it('reads a fast stationary grid with signed half turns, two separate U turns and a correction', () => {
  // The scramble contains neither the correction nor two single U turns.
  const setup = "D' L U' z R2 2F' U2 3Bw' D2 2R' y' L F2 Rw' U' x'";
  const target = "x U Rw F2' L' y 2R D2 3Bw U U Dw Dw' 2F R2 z' U L' D";
  const seed = 903210, model = compile('444', seed, setup, target);
  const render = renderer(model, seed);
  const n = model.steps.length * 3;
  const readers = [setup, ''].map(s => createAnalyzer('444', s, () => {}, (n + 9) / 25, testKernel));
  const balance = createVideoColorModel(createColorModel(puzzle.palette));
  const frames: Observation[] = [];
  for (let i = -4; i <= n + 4; i++) {
    const at = Math.max(0, Math.min(i, n)), time = (i + 4) / 25;
    const pixels = render(Math.floor(at / 3), (at % 3) / 2, time);
    frames.push(measureFrame(pixels, size, balance(pixels.data, time)));
    for (const reader of readers) reader.add(pixels);
  }
  for (const [i, reader] of readers.entries()) {
    const result = reader.finish();
    expect(result.status).toBe(i ? 'inferred' : 'matched');
    expect(result.moves.map(m => m.token).join(' ')).toBe(target);
    expect(result.moves.every((m, j) => m.start === (3 * j + 4) / 25 && m.end === (3 * j + 6) / 25)).toBe(true);
  }

  const attempt = (rows: Observation[], text = '') => readTrackedGrid(puzzle, '444', rows, text,
    text ? playTurns(puzzle, puzzle.parse(text)) : undefined);
  expect(attempt(frames)?.moves.map(m => m.token).join(' ')).toBe(target);
  expect(attempt(frames, setup + ' R')).toBeUndefined();
  expect(attempt(frames.slice().reverse())).toBeUndefined();
  expect(attempt(frames.map((row, i) => i < 5 ? row : { ...row, time: row.time + .7 }))).toBeUndefined();
  expect(attempt(frames.map(row => ({ ...frames.at(-1)!, time: row.time })))).toBeUndefined();
  // Endpoints alone cannot establish that the intervening sweep was filmed.
  for (const missing of [0, 5, frames.length - 1]) {
    expect(attempt(frames.map((row, i) => i !== missing ? row : {
      ...row, ink: row.ink.map(() => 15),
    }))).toBeUndefined();
  }
});

it('distinguishes back-to-back flicks from one continuous sweep with identical endpoints and duration', () => {
  const seed = 7530931;
  const double = "x x B D' D' Uw F F R 2R 2R F B B L Rw Rw U L' L' Rw U U D 3Fw 3Fw F y y 2L Uw' Uw' B 2F 2F Dw";
  const half = "x2 B D2' Uw F2 R 2R2 F B2 L Rw2 U L2' Rw U2 D 3Fw2 F y2 2L Uw2' B 2F2 Dw";
  const setup = compile('444', seed, half).steps.map(s => s.token).join(' ');
  for (const target of [double, half]) {
    const model = compile('444', seed, setup, target);
    const render = renderer(model, seed), frames: Observation[] = [];
    const balance = createVideoColorModel(createColorModel(puzzle.palette));
    function take(index: number, phase: number) {
      const pixels = render(index, phase, frames.length / 25);
      return measureFrame(pixels, size, balance(pixels.data, pixels.time));
    }
    for (let i = 0; i < 4; i++) frames.push(take(0, 0));
    for (const [index, move] of model.steps.entries()) {
      const length = /2'?$/.test(move.token) ? 4 : 2;
      for (let j = 0; j < length; j++) frames.push(take(index, j / length));
      if ((index + 1) % (target === double ? 3 : 2) === 0) frames.push(take(index, 1));
    }
    for (let i = 0; i < 5; i++) frames.push(take(model.steps.length, 0));
    expect(frames).toHaveLength(93);
    const result = readTrackedGrid(puzzle, '444', frames, '');
    expect(result?.moves.map(m => m.token).join(' ')).toBe(target);
  }
});

it('keeps a measured reversal, but excludes a stalled slice that returned without reaching a quarter turn', () => {
  const setup = "R' Dw2 D' U' L B' L2 U Fw' R F2' Lw2 Rw U B D2' Uw", seed = 6281374;
  const solution = compile('444', seed, setup).steps.map(m => m.token).join(' ');
  const model = compile('444', seed, setup, "Uw Uw' " + solution);
  const camera = makeCamera(seed, size, 'steady')(0), raster = buildRenderer(model, size, camera);
  const rgba = new Uint8ClampedArray(4 * size * size).fill(255);
  function take(fraction: number, i: number) {
    const { frame, view } = raster(0, fraction, camera, i / 30);
    for (let a = 0, b = 0; a < frame.length; a += 3, b += 4) {
      rgba[b] = frame[a];
      rgba[b + 1] = frame[a + 1];
      rgba[b + 2] = frame[a + 2];
    }
    const scale = camera.focal / -view[14];
    const pose = {
      right: [view[0], view[4], view[8]], up: [view[1], view[5], view[9]], toward: [view[2], view[6], view[10]],
      x: size / 2 + view[12] * scale + 2, y: size / 2 - view[13] * scale - 1.5, scale: scale * 1.02,
      perspective: -1 / view[14],
    } as const;
    return { pose, frame: gridFrame({ data: rgba, time: i / 30, width: size, height: size }, size, [], 4) };
  }
  const { pose } = take(0, 0);
  const state = playTurns(puzzle, puzzle.parse(setup));
  const forward = puzzle.turns.find(t => t.token === 'Uw')!, reverse = puzzle.turns.find(t => t.token === "Uw'")!;
  const base = { pose, state, gain: 1, agreement: .93, coverage: .6, mass: 20, shift: 0 };
  const path: GridPoint[] = [
    { ...base, index: 0, to: 4, action: forward },
    { ...base, index: 4, to: 8, action: reverse, state: applyTurn(state, forward) },
    { ...base, index: 8, to: 8, action: undefined },
  ];
  function strokes(peak: number, cover = false) {
    const frames = [0, .2, .42, .5, peak, .51, .46, .23, 0].map((amount, i) => take(amount, i).frame);
    if (cover) frames[4].ink.fill(15);
    return rigidGridFlicks(puzzle, frames, path).flatMap(p => p.action?.token ?? []);
  }
  expect(strokes(.59)).toEqual([]);
  expect(strokes(1)).toEqual(['Uw', "Uw'"]);
  expect(strokes(.59, true)).toEqual(['Uw', "Uw'"]);
});
