import { expect, it } from 'vitest';
import { polyGeometry } from '@/lib/video-recon/multi/poly-geometry';
import { playTurns } from '@/lib/video-recon/multi/geometry';
import { camera } from '@/lib/video-recon/multi/camera-fit';
import { dot, project } from '@/lib/video-recon/multi/projection';
import { createSkewbTracker } from '@/lib/video-recon/multi/skewb-tracker';

const puzzle = polyGeometry('skewb');
const size = 152,
  repeat = 8;

// Rasterize the simulator's actual sticker polygons, independently of
// the tracker's colour probes. The recognizer only receives RGBA and PTS.
function picture(state: Uint8Array, scale = 25) {
  const view = camera({ x: size / 2, y: size / 2, scale, perspective: 0, yaw: 0.42, pitch: 0.55, roll: 0.04 });
  const data = new Uint8ClampedArray(size * size * 4);
  for (let i = 0; i < data.length; i += 4) data.set([38, 36, 38, 255], i);
  for (const [i, slot] of puzzle.slots.entries()) {
    if (dot(view.toward, slot.normal) <= 0) continue;
    const [u, v] = project(view, slot.center);
    const corners = slot.vertices.map((point) => {
      const [x, y] = project(view, point);
      return [u + 0.93 * (x - u), v + 0.93 * (y - v)];
    });
    const color = parseInt(puzzle.palette[state[i]], 16);
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        let inside = false;
        for (let k = 0; k < corners.length; k++) {
          const [a, b] = corners[k],
            [c, d] = corners[(k + 1) % corners.length];
          if (b > y !== d > y && x < a + ((y - b) * (c - a)) / (d - b)) inside = !inside;
        }
        if (inside) data.set([color >>> 16, (color >>> 8) & 255, color & 255, 255], 4 * (y * size + x));
      }
  }
  return data;
}
// The two-turn correction in the middle is visible in the footage.
// Solving from the input alone would miss both physical turns.
const opening = "U L' R B'";
const actions = ['B', "R'", 'U', "U'", 'L', "U'"];
const states = [playTurns(puzzle, puzzle.parse(opening))];
for (const token of actions) states.push(playTurns(puzzle, [token], states.at(-1)!));
const frames = states.map((s) => picture(s));
function run(setup: string, input = frames, fps: 30 | 60 = 30) {
  const tracker = createSkewbTracker((input.length * repeat) / fps, fps);
  const data = new Uint8ClampedArray(size * size * 4);
  let frame = 0;
  for (const image of input)
    for (let j = 0; j < repeat; j++) {
      data.set(image);
      tracker.add({ width: size, height: size, time: 4 + frame++ / fps, data });
      data.fill(0);
    }
  return tracker.finish(setup);
}

it.each([opening, '', opening + ' x y2'])(
  'retains the observed correction and source times with setup %j',
  (setup) => {
    const result = run(setup);
    expect(result?.status).toBe(setup ? 'matched' : 'inferred');
    expect(result?.moves.map((m) => m.token)).toEqual(actions);
    expect(
      playTurns(puzzle, puzzle.parse([result!.scramble, result!.initialGrip].filter(Boolean).join(' '))),
    ).toEqual(states[0]);
    for (const [j, m] of result!.moves.entries()) {
      const change = 4 + ((j + 1) * repeat - 0.5) / 30;
      expect(m.start).toBeLessThan(change);
      expect(m.end).toBeGreaterThan(change);
      const interval = result!.diagnostics!.intervals[j];
      expect(interval.peak).toBe((j + 1) * repeat);
      expect(interval.margin).toBeCloseTo(interval.gain! + interval.historyGain!, 5);
      if (j) expect(m.start).toBeGreaterThanOrEqual(result!.moves[j - 1].end);
    }
  },
);
it('retains the solved view and source timestamps beyond the Skewb observation budget at 60 Hz', () => {
  const input = frames.flatMap((image) => [image, image, image]);
  const result = run(opening, input, 60);
  expect(result?.status).toBe('matched');
  expect(result?.moves.map((move) => move.token)).toEqual(actions);
  expect(result?.frameTimes).toEqual(Array.from({ length: input.length * repeat }, (_, i) => 4 + i / 60));
});

it('keeps orange and yellow distinct when the decoder brightens midtones', () => {
  const brightened = frames.map((image) => image.map((value) => 255 * (value / 255) ** 0.8));
  expect(run('', brightened)?.moves.map((move) => move.token)).toEqual(actions);
});

it('preserves a visible undo against a large static blue mat', () => {
  const onMat = frames.map((image) => {
    const result = image.slice();
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const offset = 4 * (y * size + x);
        if (image[offset] === 38 && Math.abs(x - size / 2) + Math.abs(y - size / 2) > 0.4 * size)
          result.set([24, 109, 195], offset);
      }
    return result;
  });
  expect(run('', onMat)?.moves.map((move) => move.token)).toEqual(actions);
});

it('retains the first layer on a distant, stationary, warm-lit puzzle', () => {
  const input = states.map((state) => {
    // Cast the entire scene warm. A highlight from another object makes
    // the per-channel blue maximum unsuitable for white balance.
    const source = picture(state, 8);
    const cast = [0.9, 0.72, 0.54, 1];
    let pixels = source.map((value, i) => value * cast[i % 4]);
    for (let y = 0; y < size * 0.17; y++)
      for (let x = 0; x < size; x++) {
        const blue = y < size * 0.085 && x < size * 0.3;
        pixels.set(blue ? [17, 83, 239, 255] : [226, 182, 137, 255], 4 * (y * size + x));
      }
    // Repeated short diffusion gives roughly two pixels of defocus.
    for (let pass = 0; pass < 16; pass++) {
      const src = pixels;
      pixels = src.slice();
      const stride = 4 * size;
      for (let y = 1; y < size - 1; y++)
        for (let x = 1; x < size - 1; x++)
          for (let c = 0; c < 3; c++) {
            const i = 4 * (size * y + x) + c;
            pixels[i] = (4 * src[i] + src[i - 4] + src[i + 4] + src[i - stride] + src[i + stride]) / 8;
          }
    }
    return pixels;
  });
  const result = run('', input);
  expect(result?.moves.map((move) => move.token)).toEqual(actions);
  expect(result?.moves.every((move) => move.inferredTiming)).toBe(true);
  // Ending the supplied setup one physical action later must not turn
  // this into an apparently consistent five-turn solve.
  expect(run(opening + ' B', input)).toBeUndefined();
});

it('rejects a wrong setup, unfinished clip and still image', () => {
  expect(run(opening + ' L')).toBeUndefined();
  expect(run('', frames.slice(0, -1))).toBeUndefined();
  expect(run(opening, [frames[0], frames[0]])).toBeUndefined();
});
