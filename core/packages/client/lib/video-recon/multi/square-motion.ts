import { createNetwork } from './locator-network';
import fast from './square-burst.generated.json';
import weights from './square-motion.generated.json';
import type { SquareSample } from './square-observation';
import type { PixelFrame } from './types';

const { max, min, abs, floor } = Math;
const clamp = (x: number, lo = 0, hi = 1) => max(lo, min(hi, x));
const motionNetwork = createNetwork(weights);
let burstNetwork: typeof motionNetwork | undefined;

/** One small patch per timestamp. Decoder surfaces are never retained. */
export function motionPatch({ width, height, data }: PixelFrame, sample: SquareSample) {
  const out = new Uint8ClampedArray(32 * 32 * 3);
  const scale = sample.pose.s / 5;
  for (let v = 0; v < 32; v++) {
    const fy = sample.y + (v - 15.5) * scale - .5;
    const row = floor(fy), dy = fy - row;
    for (let u = 0; u < 32; u++) {
      const fx = sample.x + (u - 15.5) * scale - .5;
      const col = floor(fx), dx = fx - col;
      const dst = (v * 32 + u) * 3;
      if (row < 0 || col < 0 || row >= height - 1 || col >= width - 1) {
        out[dst] = out[dst + 1] = out[dst + 2] = 127;
        continue;
      }
      const src = (row * width + col) * 4;
      for (let c = 0; c < 3; c++) {
        const a = data[src + c] + (data[src + c + 4] - data[src + c]) * dx;
        const b = data[src + c + width * 4] + (data[src + c + width * 4 + 4] - data[src + c + width * 4]) * dx;
        out[dst + c] = a + (b - a) * dy;
      }
    }
  }
  return out;
}

/** Four successive 32px tracked views form one 64px input. The model
 * estimates a cut peak, fraction turned, and sense of relative rotation. */
function temporal(patches: Uint8ClampedArray[], rapid: boolean) {
  const network = rapid ? (burstNetwork ??= createNetwork(fast)) : motionNetwork;
  const data = new Uint8ClampedArray(64 * 64 * 4);
  return patches.map((_, i) => {
    for (let k = 0; k < 4; k++) {
      const patch = patches[clamp(i + k - 2, 0, patches.length - 1)];
      const offset = ((k >> 1) * 64 + k % 2) * 32;
      for (let y = 0, p = 0; y < 32; y++) {
        for (let x = 0; x < 32; x++, p += 3) {
          const q = (offset + 64 * y + x) * 4;
          data[q] = patch[p];
          data[q + 1] = patch[p + 1];
          data[q + 2] = patch[p + 2];
        }
      }
    }
    const v = network({ width: 64, height: 64, data, time: 0 }, 1, 0, 0);
    return { peak: v[48], amount: v[49], direction: v[50] };
  });
}

function motionMap({ frame, pose }: SquareSample) {
  const out = new Uint8Array(32 * 32 * 2);
  const scale = pose.s * 4.15 / 32;
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
    const u = floor(pose.x + scale * (x - 15.5)), v = floor(pose.y + scale * (y - 15.5));
    if (u < 0 || v < 0 || u >= frame.width || v >= frame.height) continue;
    const src = v * frame.width + u, dst = (y * 32 + x) * 2;
    const c = frame.ink[src] & 15;
    out[dst] = c === 0 ? 0 : c === 3 ? 1 : c === 2 ? 2 : c === 5 ? 3 : c === 1 ? 4 : c === 4 ? 5 : 6;
    out[dst + 1] = frame.light[src];
  }
  return out;
}

/** Opposed vertical motion across the slit carries more information than
 * whole-puzzle pickup, wrist tilt or movement in the background. */
function flow(a: Uint8Array, b: Uint8Array) {
  let total = 0, vertical = 0, change = 0;
  let left = 0, leftMass = 0, right = 0, rightMass = 0;
  for (let y = 6; y < 28; y += 4) for (let x = 6; x < 28; x += 4) {
    let best = Infinity, jump = 0, chroma = 0;
    for (let dy = -5; dy <= 5; dy++) for (let dx = -5; dx <= 5; dx++) {
      if (x + dx < 2 || x + dx >= 31 || y + dy < 2 || y + dy >= 31) continue;
      let cost = 0, amount = 0;
      for (let r = -2; r < 2; r++) for (let j = -2; j < 2; j++) {
        const ia = ((y + r) * 32 + x + j) * 2, ib = ia + (dy * 32 + dx) * 2;
        const u = a[ia], v = b[ib];
        if (u > 1 && u < 6) amount++;
        cost += u === v ? abs(a[ia + 1] - b[ib + 1]) * .004 : u >= 6 || v >= 6 ? .27 : .75;
      }
      if (!dx && !dy) change += cost;
      cost += (dx * dx + dy * dy) * .054;
      if (cost < best) { best = cost; jump = dy; chroma = amount; }
    }
    const weight = Math.exp(-best * .24) * (.1 + chroma / 16);
    total += weight;
    vertical += abs(jump) * weight;
    if (x < 16) { left += jump * weight; leftMass += weight; }
    else { right += jump * weight; rightMass += weight; }
  }
  return {
    motion: change / 36,
    vertical: vertical / max(.001, total),
    shear: abs(left / max(leftMass, .1) - right / max(rightMass, .1)),
  };
}

function range(samples: SquareSample[]) {
  const n = samples.length;
  const scale = samples.map(p => p.pose.s).sort((a, b) => a - b)[floor(.5 * n)];
  const height = samples.map(p => p.y).sort((a, b) => a - b)[floor(.33 * n)];
  const raised = samples.findIndex(p => p.y < height + 1.45 * scale && p.present > .7);
  const start = max(0, raised - 6);
  let end = n - 1;
  for (let i = floor(n * .66); i < n; i++) {
    if (samples[i].y > height + scale * 2.2 && samples[min(n - 1, i + 3)].y > height + scale * 2.2 &&
      samples[i].y - samples[i - 2].y > scale * 1.34) {
      end = i - 2;
      break;
    }
  }
  return { start, end };
}

export function squareMotion(
  samples: SquareSample[], patches: Uint8ClampedArray[], rapid?: ReturnType<typeof flow>[],
) {
  const { start, end } = range(samples);
  const n = samples.length, time = temporal(patches, !!rapid);
  let prev = motionMap(samples[0]);
  const movement = rapid ?? samples.map(row => {
    const next = motionMap(row), value = flow(prev, next);
    prev = next;
    return value;
  });
  const at = (i: number) => samples[clamp(i, 0, n - 1)];
  const window = (i: number) => time[clamp(i, 0, n - 1)];
  const tilt = (i: number) => at(i).pose.tilt;
  const delta = (i: number, j: number) => min(1, abs(tilt(i) - tilt(j)) * .76);
  const slicing = (i: number) => max(0, 1 - at(i).alignment);
  const even = samples.map(s => clamp(s.parity * .85 + s.waist * .52, -1, 1) * (.5 + .5 * max(0, s.alignment)));
  const parity = (i: number) => {
    const s = at(i);
    // A nearly overhead camera sees almost none of the waist. A wrong
    // sign there must not veto a cut seen by the other motion features.
    return clamp(s.parity + .55 * s.waist, -1, 1) *
      (.2 + .8 * clamp(s.alignment)) * clamp(abs(s.tiltCosine) * 1.22) ** 1.45;
  };
  const peaks = samples.map((s, i) => {
    if (i < start || i > end) return { weight: 0, direction: 0 };
    const a = movement[i], b = movement[min(i + 1, n - 1)];
    const swing = max(delta(i - 1, i + 1), .81 * delta(i - 2, i + 1), .81 * delta(i - 1, i + 2));
    const slice = slicing(i) * .55 + max(slicing(i - 1), slicing(i + 1)) * .14;
    const motion = swing * .66 + min(1, (a.motion + b.motion) * .094) * .5 +
      min(1, (a.vertical + b.vertical) * .255) * .49 + min(1, (a.shear + b.shear) * .31) * .24 +
      slice * .78 + abs(s.sliceSine) * .36;
    const p = window(i), q = window(i + 1), u = window(i - 1), v = window(i + 2);
    const strength = (p.peak + q.peak) * .53 + (p.amount + q.amount) * .22 + (u.peak + v.peak) * .19;
    const direction = (p.direction + q.direction) * .46 + (u.direction + v.direction) * .12;
    const angle = clamp((tilt(i - 1) - tilt(i + 1)) * .81, -1, 1);
    return { weight: strength + .25 * motion + .17 * angle * direction, direction };
  });
  // Rank the middle of a swing above its shoulders. Two rapid successive
  // swings otherwise compete even though their directions are opposite.
  const rank = peaks.map((p, i) => p.weight + .24 * abs(p.direction) + .07 * abs(at(i).sliceSine));
  const likely: number[] = [], possible: number[] = [];
  for (let i = start + 2; i <= end - 2; i++) {
    const weight = peaks[i].weight;
    if (weight >= .85) possible.push(i);
    if (weight <= 1.29 || rank[i] <= 1.33 || rank.slice(i - 2, i + 3).some(r => r > rank[i])) continue;
    let before = 0, after = 0;
    for (let k = 1; k <= 5; k++) { before += parity(i - k) / 5; after += parity(i + k) / 5; }
    // A strong, unchanged waist on both sides of a peak suggests
    // reorientation or an aborted slice.
    if (before * after >= .10 || (before * after >= .02 && at(i).alignment >= .45)) continue;
    const swing = max(abs(tilt(i - 1) - tilt(i + 1)), abs(tilt(i - 2) - tilt(i + 2)),
      .83 * abs(tilt(i - 3) - tilt(i + 1)), .83 * abs(tilt(i - 1) - tilt(i + 3)));
    const mid = (abs(at(i).sliceSine) + abs(at(i + 1).sliceSine)) / 2;
    if (at(i).alignment < -.6 || swing > .84 || mid > .45 || abs(before - after) > .42) likely.push(i);
  }
  const prefix = [0];
  const rows = samples.map((p, i) => {
    prefix.push(prefix[i] + even[i] * .22 * clamp(abs(p.tiltCosine) + .25));
    const w = clamp(p.present) * clamp(.78 + .22 * p.alignment, .35, 1) * clamp(.32 + movement[i].motion * .115, .25, 1.1);
    return p.emission.map(value => value * w);
  });
  return { start, end, likely, possible, rows, prefix, movement, peaks, samples };
}

export type SquareMotion = ReturnType<typeof squareMotion>;

