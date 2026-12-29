import { expect, it } from 'vitest';
import { polyGeometry } from '@/lib/video-recon/multi/poly-geometry';
import { playTurns } from '@/lib/video-recon/multi/geometry';
import { camera } from '@/lib/video-recon/multi/camera-fit';
import { project, facing } from '@/lib/video-recon/multi/projection';
import { createPyramTracker } from '@/lib/video-recon/multi/pyram-tracker';
// A visible R followed by R' is lost by simply inverting the input.
// These adjacent turns also check that the recorded source times survive.
const p = polyGeometry('pyram');
const size = 144;
const count = 6;
const opening = "R U' L B' u";
const expected = ["u'", 'B', 'R', "R'", "L'", 'U', "R'"];
const states = [playTurns(p, p.parse(opening))];
for (const t of expected) states.push(playTurns(p, [t], states.at(-1)!));
// Scan-convert the actual /sim cap polygons, independently of the pose
// proposals, moving the camera between successive resting arrangements.
function draw(state: Uint8Array, idx: number, offsetY = 0) {
  const pitch = -0.32;
  const view = camera({
    x: size / 2 + 2 * Math.cos(idx),
    y: size / 2 + offsetY,
    scale: 28,
    yaw: 0.47 + 0.09 * idx,
    pitch,
    roll: 0.07 * idx,
    perspective: 0.035,
  });
  const image = new Uint8ClampedArray(4 * size * size);
  for (let i = 0; i < image.length; i += 4) image.set([24, 27, 32, 255], i);
  for (const [k, slot] of p.slots.entries()) {
    if (facing(view, slot.center, slot.normal) <= 0) continue;
    const vertices = slot.vertices.map((c) => project(view, c));
    const rgb = parseInt(p.palette[state[k]], 16);
    const y0 = Math.min(...vertices.map((v) => v[1])),
      y1 = Math.max(...vertices.map((v) => v[1]));
    for (let y = Math.max(0, Math.floor(y0)); y < Math.min(size, y1); y++) {
      const xcuts: number[] = [];
      for (let i = 0; i < vertices.length; i++) {
        const [x0, y0] = vertices[i],
          [x1, y1] = vertices[(i + 1) % vertices.length];
        if (y0 > y + 0.5 !== y1 > y + 0.5) xcuts.push(x0 + ((x1 - x0) * (y + 0.5 - y0)) / (y1 - y0));
      }
      if (xcuts.length === 2) {
        for (
          let x = Math.max(0, Math.ceil(Math.min(...xcuts) - 0.5));
          x < Math.min(size, Math.max(...xcuts) - 0.5);
          x++
        )
          image.set([rgb >> 16, (rgb >> 8) & 255, rgb & 255, 255], 4 * (y * size + x));
      }
    }
  }
  return image;
}
const pts = (n: number) => 3 + n / 30 + (n % 2) * 0.001;
function run(images: Uint8ClampedArray[], text: string) {
  const tracker = createPyramTracker((images.length * count) / 30);
  const data = new Uint8ClampedArray(size * size * 4);
  let n = 0;
  for (const image of images)
    for (let i = 0; i < count; i++) {
      data.set(image);
      tracker.add({ data, width: size, height: size, time: pts(n++) });
      // Camera surfaces can be reused as soon as add() returns.
      data.fill(0);
    }
  return tracker.finish(text);
}

const images = states.map((state, i) => draw(state, i));

it.each([opening, ''])(
  'keeps the initial tip, an in-solve correction and input timestamps for %j',
  (setup) => {
    const result = run(images, setup);
    expect(result?.status).toBe(setup ? 'matched' : 'inferred');
    expect(result?.moves.map((m) => m.token)).toEqual(expected);
    expect(playTurns(p, p.parse(result!.scramble))).toEqual(states[0]);
    for (const [i, t] of result!.moves.entries()) {
      const n = (i + 1) * count;
      const change = (pts(n - 1) + pts(n)) / 2;
      expect(t.start).toBeLessThan(change);
      expect(t.end).toBeGreaterThan(change);
      if (i) expect(t.start).toBeGreaterThanOrEqual(result!.moves[i - 1].end);
      const interval = result!.diagnostics!.intervals[i];
      expect(interval.peak).toBe(n);
      expect(interval.margin).toBeCloseTo(interval.gain! + interval.historyGain!, 5);
    }
  },
);

it('rejects an incompatible setup, a still image and a missing final turn', () => {
  expect(run(images, opening + ' L B')).toBeUndefined();
  expect(run(images, 'invalid')).toBeUndefined();
  expect(run([images[0], images[0]], opening)).toBeUndefined();
  expect(run(images.slice(0, -1), opening)).toBeUndefined();
});

it('marks a missing opening tip when the puzzle enters from outside the image', () => {
  const clipped = [draw(states[0], 0, size * 0.5), ...images.slice(1)];
  const result = run(clipped, '');
  expect(result?.status).toBe('partial');
  expect(result?.issue).toBe('ambiguous');
  expect(result?.moves.map((m) => m.token)).toEqual(expected.slice(1));
  expect(result?.moves[0].uncertain).toBe(true);
});

it('recovers only the observed suffix when the first state was fully outside the image', () => {
  const clipped = [draw(states[0], 0, size), ...images.slice(1)];
  const result = run(clipped, '');
  expect(result?.status).toBe('partial');
  expect(result?.segment?.kind).toBe('suffix');
  expect(result?.segment?.start).toBeGreaterThanOrEqual(pts(count));
  expect(result?.segment?.start).toBeLessThanOrEqual(result!.moves[0].start);
  expect(result?.segment?.end).toBeGreaterThanOrEqual(result!.moves.at(-1)!.end);
  expect(result?.moves.map((m) => m.token)).toEqual(expected.slice(1));
  const setup = playTurns(p, p.parse(result!.segment!.setup));
  expect(setup).toEqual(states[1]);
  expect(
    playTurns(
      p,
      result!.moves.map((m) => m.token),
      setup,
    ),
  ).toEqual(p.solved);
});

it('does not declare a complete solve across an edited opening', () => {
  const skipped = [images[3], images[5], ...images.slice(2)];
  expect(run(skipped, '')?.status).not.toBe('inferred');
});

it('keeps both tip directions but marks the order unknown between shared samples', () => {
  const setup = opening + ' l';
  const paired = [draw(playTurns(p, p.parse(setup)), 0), ...images.slice(1)];
  const r = run(paired, '');
  expect(r?.status).toBe('partial');
  const [a, b] = r!.moves;
  expect([a.token, b.token].sort()).toEqual(["l'", "u'"]);
  expect(a.uncertain && b.uncertain).toBe(true);
  expect(a.start).toBeGreaterThanOrEqual(pts(count - 1));
  expect(a.end).toBeLessThanOrEqual(b.start);
  expect(b.end).toBeLessThanOrEqual(pts(count) + 1e-8);
  expect(r!.moves.slice(2).map((t) => t.token)).toEqual(expected.slice(1));
});

it.each([opening, ''])('distinguishes the opening and closing tip over a blue mat for %j', (setup) => {
  for (const turns of [expected, [...expected.slice(1), expected[0]]]) {
    const poses = [states[0]];
    for (const turn of turns) poses.push(playTurns(p, [turn], poses.at(-1)!));
    const clip = poses.map((state, index) => {
      const rgba = draw(state, index);
      for (let i = 0; i < rgba.length; i += 4) if (rgba[i] === 24) rgba.set([66, 125, 175, 255], i);
      return rgba;
    });
    const result = run(clip, setup);
    expect(result?.status).toBe(setup ? 'matched' : 'inferred');
    expect(result?.moves.map((m) => m.token)).toEqual(turns);
  }
});
