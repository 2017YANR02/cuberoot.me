import { measureFrame } from '@/lib/video-recon/multi/pixels';
import { createColorModel } from '@/lib/video-recon/multi/color-model';
import { traceVideo } from '@/lib/video-recon/multi/motion';
import { expect, it } from 'vitest';
import { cubeGeometry } from '@/lib/video-recon/multi/cube-geometry';
import { playTurns } from '@/lib/video-recon/multi/geometry';
import { camera } from '@/lib/video-recon/multi/camera-fit';
import { dot } from '@/lib/video-recon/multi/projection';
import { createCornerTracker } from '@/lib/video-recon/multi/corner-tracker';

const puzzle = cubeGeometry(2);
// Ray-cast the visible plastic onto a small frame independently of the
// tracker's projection bank. Its input contains no puzzle state or metadata.
function rasterize(state: Uint8Array, side = 152) {
  const { right, up, toward } = camera({
    x: 0,
    y: 0,
    scale: 1,
    perspective: 0,
    yaw: 0.32,
    pitch: 0.49,
    roll: 0.045,
  });
  const data = new Uint8ClampedArray(side * side * 4);
  const paint = puzzle.palette.map((hex) => parseInt(hex, 16));
  for (let y = 0; y < side; y++)
    for (let x = 0; x < side; x++) {
      const i = 4 * (y * side + x);
      const ray = right.map((v, j) => ((v * (x - 0.5 * side) - up[j] * (y - 0.5 * side)) * 5) / side) as [
        number,
        number,
        number,
      ];
      let rgb = 0x282528;
      for (const [n, slot] of puzzle.slots.entries()) {
        const f = dot(toward, slot.normal);
        if (f <= 0) continue;
        const t = (1.5 - dot(ray, slot.normal)) / f;
        if (slot.center.every((a, k) => Math.abs(ray[k] + t * toward[k] - a) < 0.688)) {
          rgb = paint[state[n]];
          break;
        }
      }
      data[i] = rgb >>> 16;
      data[i + 1] = (rgb >>> 8) & 255;
      data[i + 2] = rgb & 255;
      data[i + 3] = 255;
    }
  return data;
}
// On a 2x2, (R2 U2)^3 is the identity. Stop after the first pair, then
// make the remaining four turns. Simply undoing the setup gives two turns
// and cannot satisfy the observed checkpoints.
const opening = 'R2 U2';
const moves = ['R2', 'U2', 'R2', 'U2'];
const frames = [playTurns(puzzle, puzzle.parse(opening))];
for (const token of moves) frames.push(playTurns(puzzle, [token], frames.at(-1)!));

const images = frames.map((state) => rasterize(state));

function run(setup: string, samples = images) {
  const tracker = createCornerTracker(1);
  const data = new Uint8ClampedArray(images[0].length);
  let index = 0;
  for (const image of samples)
    for (let k = 0; k < 4; k++) {
      data.set(image);
      tracker.add({ width: 152, height: 152, time: 2 + index++ / 30, data });
      // A decoder is allowed to reuse this surface immediately.
      data.fill(0);
    }
  return tracker.finish(setup);
}

it.each([opening, ''])('reconstructs the measured path and times with setup %j', (setup) => {
  const result = run(setup);
  expect(result?.status).toBe(setup ? 'matched' : 'inferred');
  expect(result?.moves.map((m) => m.token)).toEqual(moves);
  expect(playTurns(puzzle, puzzle.parse(result!.scramble))).toEqual(frames[0]);
  for (const [i, turn] of result!.moves.entries()) {
    const transition = 2 + (4 * i + 3.5) / 30;
    expect(turn.start).toBeLessThan(transition);
    expect(turn.end).toBeGreaterThan(transition);
    if (i) expect(turn.start).toBeGreaterThanOrEqual(result!.moves[i - 1].end);
    const interval = result!.diagnostics!.intervals[i];
    expect(interval.token).toBe(turn.token);
    expect(Number.isInteger(interval.peak)).toBe(true);
    expect(interval.peak).toBeGreaterThanOrEqual(interval.from);
    expect(interval.peak).toBeLessThanOrEqual(interval.to);
    expect(interval.gain! + interval.historyGain!).toBeCloseTo(interval.margin!, 6);
  }
});

it('abstains on a wrong setup, a missing finish and a still image', () => {
  expect(run("R F2 U' R2 U F")).toBeUndefined();
  expect(run('invalid input')).toBeUndefined();
  expect(run('', images.slice(0, -1))).toBeUndefined();
  expect(run(opening, [images[0], images[0]])).toBeUndefined();
});

it('keeps a visible same-face correction before the half-turn', () => {
  const text = opening + ' R';
  const first = rasterize(playTurns(puzzle, puzzle.parse(text)));
  const result = run(text, [first, ...images]);
  expect(result?.moves.map((m) => m.token)).toEqual(["R'", ...moves]);
});

it('keeps the overlay aligned when a recorded clip has off-centre black borders', () => {
  const tracker = createCornerTracker(1);
  const x = 50,
    y = 26,
    width = 228,
    height = 202;
  let i = 0;
  for (const image of images) {
    const data = new Uint8ClampedArray(width * height * 4);
    for (let j = 3; j < data.length; j += 4) data[j] = 255;
    for (let j = 0; j < 152; j++)
      data.set(image.subarray(j * 152 * 4, (j + 1) * 152 * 4), 4 * ((j + y) * width + x));
    for (let k = 0; k < 4; k++) tracker.add({ width, height, time: i++ / 30, data });
  }
  const result = tracker.finish();
  expect(result?.moves.map((m) => m.token)).toEqual(moves);
  const diagnostics = result!.diagnostics!;
  expect([diagnostics.width, diagnostics.height]).toEqual([width, height]);
  const [cx, cy] = diagnostics.track[0].pose;
  expect(Math.abs(cx - (x + 76))).toBeLessThan(6);
  expect(Math.abs(cy - (y + 76))).toBeLessThan(6);
});

it('does not cut off a held cube when a solved pause is followed by a visible correction', () => {
  const shifted = rasterize(playTurns(puzzle, ["R'"]));
  const samples = [...images, shifted, images.at(-1)!];
  const result = run(opening, samples);
  expect(result?.moves.map((m) => m.token)).toEqual([...moves, "R'", 'R']);
});

it('rejects a decoder discontinuity even after a valid prefix', () => {
  const tracker = createCornerTracker(1);
  let i = 0;
  for (const data of images)
    for (let j = 0; j < 4; j++) tracker.add({ width: 152, height: 152, data, time: i++ / 30 });
  tracker.add({ width: 152, height: 152, data: images[0], time: 0 });
  expect(tracker.finish(opening)).toBeUndefined();
});

it('keeps the primary sample clock and solution when supplemental images disagree', () => {
  const tracker = createCornerTracker(1);
  const times: number[] = [];
  const data = new Uint8ClampedArray(images[0].length);
  const width = 152,
    height = 152;
  for (const image of images)
    for (let i = 0; i < 4; i++) {
      const time = 1 + times.length / 30;
      times.push(time);
      data.set(image);
      tracker.add({ width, height, time, data });
      // A late intermediate frame can be almost completely covered by a hand.
      data.fill(53);
      for (let j = 3; j < data.length; j += 4) data[j] = 255;
      tracker.addDense({ width, height, time: time + 1 / 60, data, extra: true });
      data.fill(0);
    }
  const progress: number[] = [];
  const result = tracker.finish(opening, (f) => progress.push(f));
  expect(result?.moves.map((m) => m.token)).toEqual(moves);
  expect(result?.frameTimes).toEqual(times);
  expect(result?.frames).toBe(times.length);
  expect(progress.at(-1)).toBe(1);
  expect(progress.every((f, i) => !i || f >= progress[i - 1])).toBe(true);
});

// On a centreless 2x2, two opposite quarter turns have the same net
// effect as a half turn followed by a whole-cube rotation. The order
// can only be recovered from the observed intermediate position.
it.each([
  { pair: 'R L', setup: opening },
  { pair: 'L R', setup: '' },
  { pair: 'R R', setup: '' },
])('distinguishes the observed quarter turns in $pair', ({ pair, setup }) => {
  const same = pair === 'R R';
  const ending = same ? 'U2' : 'F2';
  const actions = ['R2', 'U2', ...pair.split(' '), ending];
  let state = frames[0];
  const samples = [images[0]];
  for (const token of actions) {
    state = playTurns(puzzle, [token], state);
    samples.push(rasterize(state));
  }
  const result = run(setup, samples);
  expect(result?.moves.map((m) => m.token)).toEqual(same ? moves : actions);
  expect(playTurns(puzzle, puzzle.parse(result!.scramble))).toEqual(frames[0]);
  if (!same) expect(result!.moves[2].end).toBeLessThan(result!.moves[3].start);
});

it('recovers a measured solved view followed by 1.5 seconds of occlusion', () => {
  const classify = createColorModel(puzzle.palette);
  const blank = new Uint8ClampedArray(152 * 152 * 4);
  const sequence = [...images.slice(0, -1), images.at(-1)!, images.at(-1)!];
  const clip = Array.from({ length: 69 }, (_, i) => measureFrame({
    width: 152, height: 152, time: 10 + i / 30, data: sequence[Math.floor(i / 4)] ?? blank,
  }, 152, classify));
  const result = traceVideo(puzzle, clip, () => {});
  expect(result.anchor).toBeGreaterThanOrEqual(16);
  expect(result.anchor).toBeLessThan(24);
});
