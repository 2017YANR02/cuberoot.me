import { ftoActions } from './fto-actions';
import { clamp, fto, type FtoFrame } from './fto-observation';
import type { FtoTrack } from './fto-trajectory';
import type { Vec3 } from './geometry';
import { dot, facing, project, rotate, type CameraPose } from './projection';

const normals = fto.palette.map((_, i) => fto.slots[fto.solved.indexOf(i)].normal);
const radius = 1.01 * dot(fto.slots[0].normal, fto.slots[0].center);
const pigments = fto.palette.map(hex => {
  const rgb = [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16)), low = Math.min(...rgb);
  return rgb.map(v => (v - low) / Math.max(1, Math.max(...rgb) - low));
});

/** Even a far-side turn may briefly carry a corner past the silhouette.
 * Sample the actual quarter and three-quarter positions of each outer
 * layer. Slice turns and holds are handled by the aligned-sticker model. */
const arcs = ftoActions.map((a, m) => !m || a.token.includes('s') ? undefined : [.25, .75].map(phase => {
  const spin = a.spins[0];
  const transform = (v: Vec3) => rotate(v, spin.axis, phase * spin.radians);
  return spin.slots.flatMap(k => {
    const slot = fto.slots[k], p = slot.center;
    const center = transform(p), normal = transform(slot.normal);
    const taps = [center, ...slot.vertices.flatMap(v => [.55, -.26].map(d => transform([
      p[0] + d * (v[0] - p[0]), p[1] + d * (v[1] - p[1]), p[2] + d * (v[2] - p[2]),
    ])))].filter(q => normals.some(n => dot(n, q) > radius));
    return taps.length ? [{ k, dest: a.to[k], normal, center, taps }] : [];
  });
}));

/** Clip the whole camera ray against the eight face half-spaces. A point
 * protruding towards the lens but still inside the image outline is not a
 * silhouette witness. */
function outside(pose: CameraPose, q: Vec3) {
  let start = -Infinity, end = 1;
  for (const n of normals) {
    const p = dot(q, n);
    const delta = dot(pose.toward, n) / pose.perspective - p;
    if (delta > 0) end = Math.min(end, (radius - p) / delta);
    else if (delta < 0) start = Math.max(start, (radius - p) / delta);
    else if (p > radius) return true;
    if (start > end) return true;
  }
  return false;
}

function pixel(frame: FtoFrame, p: Vec3, pose: CameraPose) {
  const [x, y] = project(pose, p);
  if (x < 0 || y < 0 || x >= frame.width || y >= frame.height) return -1;
  return 4 * ((y | 0) * frame.width + (x | 0));
}

/** Demand a transient chromatic change on both sides of this timestamp.
 * Warm skin and static background details alone must not support a turn. */
function evidence(frames: FtoFrame[], track: FtoTrack[], i: number, p: Vec3) {
  const frame = frames[i], k = pixel(frame, p, track[i].pose);
  if (k < 0) return;
  const r = frame.data[k], g = frame.data[k + 1], b = frame.data[k + 2];
  const lo = Math.min(r, g, b), hi = Math.max(r, g, b), d = hi - lo;
  const strength = clamp((d - .37 * hi) / (.33 * hi)) * clamp((d - 30) / 50);
  if (!(strength > 0)) return;
  let changed = 1;
  for (const j of [Math.max(0, i - 2), Math.min(frames.length - 1, i + 2)]) {
    const other = frames[j], t = pixel(other, p, track[j].pose);
    if (t < 0) continue;
    const distance = Math.abs(r - other.data[t]) + Math.abs(g - other.data[t + 1]) + Math.abs(b - other.data[t + 2]);
    changed = Math.min(changed, clamp((distance - 25) / 90));
  }
  if (!changed) return;
  const x = (r - lo) / d, y = (g - lo) / d, z = (b - lo) / d;
  let best = .4, colour = -1;
  for (let j = 0; j < 8; j++) {
    if (j === 0 || j === 6) continue;
    const c = pigments[j];
    const distance = (x - c[0]) ** 2 + (y - c[1]) ** 2 + (z - c[2]) ** 2;
    if (distance < best) { colour = j; best = distance; }
  }
  if (colour >= 0) return { colour, weight: strength * changed };
}

interface Witness { k: number; dest: number; colour: number; weight: number }
export function ftoSilhouette(frames: FtoFrame[], track: FtoTrack[]) {
  return track.map(({ pose }, i) => arcs.map(samples => samples?.map(points => {
    const hits: Witness[] = [];
    for (const { center, k, dest, normal, taps } of points) {
      const face = facing(pose, center, normal);
      if (face < .06) continue;
      const view = Math.min(1, face * 2);
      for (const q of taps) {
        if (!outside(pose, q)) continue;
        const hit = evidence(frames, track, i, q);
        if (hit) hits.push({ k, dest, colour: hit.colour, weight: view * hit.weight });
      }
    }
    return hits;
  })));
}
export type FtoSilhouette = ReturnType<typeof ftoSilhouette>;

export function sweepSupport(table: FtoSilhouette, at: number, move: number, state: Uint8Array, forward = false,
  allowMiddle = false) {
  // The exact midpoint may occupy a frame of its own. Test the adjacent
  // frames on either side, preserving the physical order of the two arcs.
  const direct = pair(table, at - 1, at, move, state, forward);
  if (!allowMiddle) return direct;
  return Math.max(direct,
    pair(table, at - 1, at + 1, move, state, forward),
    pair(table, at - 2, at, move, state, forward));
}

function pair(table: FtoSilhouette, left: number, right: number, move: number, state: Uint8Array, forward: boolean) {
  const before = table[left]?.[move]?.[0], after = table[right]?.[move]?.[1];
  if (!before?.length || !after?.length) return 0;
  let a = 0, b = 0, missed = 0;
  for (const h of before) {
    if (state[forward ? h.k : h.dest] === h.colour) a += h.weight;
    else missed += h.weight;
  }
  for (const h of after) {
    if (state[forward ? h.k : h.dest] === h.colour) b += h.weight;
    else missed += h.weight;
  }
  if (Math.min(a, b) < 1) return 0;
  return clamp((a + b + Math.min(a, b) - .5 * missed - 2) / 7, 0, 1.6);
}
