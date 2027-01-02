import { clip, crop, delta, ImageOps, quantile, round } from './vision';
import type { Kernel } from './kernel';

export type Box = [number, number, number];
export type Detection = [number, number, number, number, number];
export type Region = {
  center: { x: number; y: number };
  medianWidth: number;
  area: number[];
  peak?: number[];
  pilot?: boolean;
};
type Patch = [number, number, Uint8Array];
type Candidate = [number, number, number, number, number, number, number];
export const dist = (p: ArrayLike<number>, q: ArrayLike<number>) => Math.hypot(p[0] - q[0], p[1] - q[1]);
export const center = (a: number[][]) => [0, 1].map((k) => quantile(a.map((p) => p[k])));
export function maxIndex(a: ArrayLike<number>) {
  let best = 0;
  for (let i = 1; i < a.length; i++) if (a[i] > a[best]) best = i;
  return best;
}
export const size = (p: number[]) => Math.max(p[2], p[3]);
export const position = ([x, y, d]: number[]) => [x + d / 2, y + d / 2];
export const square = (x: number, y: number, d: number, w: number, h: number): Box => [
  clip(round(x), 0, w - d),
  clip(round(y), 0, h - d),
  d,
];

export function reliable(points: Detection[], width: number, height: number, threshold: number): Region | undefined {
  const good = points.filter((p) => p[4] >= threshold);
  if (!good.length) return;
  const unit = quantile(good.map(size));
  const valid = (p: Detection) => p[4] >= threshold && size(p) > 0.5 * unit && size(p) < 1.9 * unit;
  const ok = points.filter(valid);
  if (!ok.length) return;
  const [x, y] = [0, 1].map((k) => ok.map((p) => p[k]).sort((a, b) => a - b)[ok.length >> 1]);
  const near = points.map((p) => valid(p) && dist(p, [x, y]) < 4.5 * unit);
  const subset = points.filter(
    (p, i) => near[i] && [-2, -1, 1, 2].some((j) => near[i + j] && dist(p, points[i + j]) < 1.3 * unit),
  );
  if (!subset.length) return;
  const pad = round(0.65 * unit);
  const [l, t] = [0, 1].map((k) =>
    Math.max(0, Math.floor((Math.min(...subset.map((p) => p[k] - p[k + 2] / 2)) - 0.4 * unit) / 2) * 2 - pad),
  );
  const [r, b] = [width, height].map((v, k) =>
    Math.min(v, Math.ceil((Math.max(...subset.map((p) => p[k] + p[k + 2] / 2)) + 0.4 * unit) / 2) * 2 + pad),
  );
  return { center: { x, y }, medianWidth: unit, area: [l, t, r - l, b - t] };
}

// A stationary spare can win the detector. Estimate activity from colour
// changes in reduced survey images before choosing the detailed camera area.
export function activeTarget(
  images: ImageOps,
  groups: Detection[][],
  decode: (i: number) => Uint8Array,
  w: number,
  h: number,
  threshold: number,
) {
  let previous = decode(0);
  const samples: number[][] = [];
  const sw = Math.ceil(w / 4),
    sh = Math.ceil(h / 4);
  for (let j = 2; j < groups.length; j += 3) {
    const frame = decode(j);
    for (const [x, y, a, b, p] of groups[j]) {
      const d = Math.max(a, b);
      if (p < 0.06 || Math.min(a, b) < Math.max(10, 0.43 * d)) continue;
      const l = Math.max(0, Math.trunc((x - a * 0.4) / 4)),
        t = Math.max(0, Math.trunc((y - b * 0.4) / 4));
      const r = Math.min(sw, Math.trunc((x + a * 0.4) / 4)),
        end = Math.min(sh, Math.trunc((y + b * 0.4) / 4));
      if (r <= l || end <= t) continue;
      let energy = 0;
      for (let row = t; row < end; row++)
        for (let col = l; col < r; col++) {
          const k = 3 * (row * sw + col),
            u = frame[k],
            v = frame[k + 1],
            z = frame[k + 2],
            rgb = Math.max(u, v, z);
          const diff = Math.max(
            Math.abs(u - previous[k]),
            Math.abs(v - previous[k + 1]),
            Math.abs(z - previous[k + 2]),
          );
          energy += clip((diff - 15) / 55) * clip((rgb - Math.min(u, v, z) - 32) / 68) * clip((rgb - 65) / 65);
        }
      samples.push([x, y, d, (energy / ((end - t) * (r - l))) * (0.22 + p) * Math.min(1, d / (0.09 * Math.min(w, h)))]);
    }
    previous = frame;
  }
  if (!samples.length) throw Error('No active cube candidates');
  const width = w >> 2,
    height = h >> 2,
    heat = new Float32Array(width * height);
  for (const [x, y, , score] of samples)
    heat[clip(round(y / 4), 0, height - 1) * width + clip(round(x / 4), 0, width - 1)] += score;
  const sigma = Math.max(3, quantile(samples.map((p) => p[2])) * 0.16);
  const map = images.using((mat) => {
    const out = mat(),
      cv = images.cv;
    cv.GaussianBlur(mat(heat, width, height, cv.CV_32FC1), out, { width: 0, height: 0 }, sigma, 0, 0);
    return new Float32Array(out.data.slice().buffer);
  });
  const at = maxIndex(map);
  if (map[at] <= 0) throw Error('No measurable puzzle activity');
  const x = (at % width) * 4,
    y = Math.floor(at / width) * 4,
    peak = [x, y];
  const nearby = samples.filter((p) => dist(p, peak) < sigma * 6);
  const level = quantile(
    nearby.map((p) => p[3]),
    0.45,
  );
  const unit = quantile(nearby.filter((p) => p[3] >= level).map((p) => p[2]));
  const prior = groups.map((group) => {
    const scores = group.map(
      (p) => p[4] - (0.4 * dist(p, peak)) / unit - 0.8 * Math.abs(Math.log(Math.max(1, size(p)) / unit)),
    );
    const k = maxIndex(scores);
    return scores[k] >= -0.35 ? group[k] : ([x, y, unit, unit, 0] as Detection);
  });
  const region = reliable(prior, w, h, threshold);
  const use = region && dist([region.center.x, region.center.y], peak) <= unit ? region : undefined;
  const [a, b, c, d] = use?.area ?? [x, y, 0, 0];
  const l = Math.min(a, Math.max(0, Math.floor(x - 2.65 * unit))),
    t = Math.min(b, Math.max(0, Math.floor(y - 2.65 * unit)));
  const r = Math.max(a + c, Math.min(w, Math.ceil(x + 2.65 * unit))),
    e = Math.max(b + d, Math.min(h, Math.ceil(y + 2.65 * unit)));
  return {
    prior,
    region: {
      center: use?.center ?? { x, y },
      medianWidth: use?.medianWidth ?? unit,
      peak,
      area: [l, t, r - l, e - t],
    },
  };
}

export class Trajectory {
  private readonly rows: Candidate[][] = [];
  private readonly patches: Patch[][] = [];
  constructor(
    private readonly images: ImageOps,
    private readonly kernel: Kernel,
    private readonly width: number,
    private readonly height: number,
  ) {}

  add(region: Region, prior: Detection, group: Detection[], image: Uint8Array) {
    const { width: W, height: H, images, rows } = this;
    const { area, medianWidth: unit } = region;
    const patches: Patch[] = [];
    for (const [x, y, w, h, p] of group) {
      const d = Math.max(w, h),
        r = round(0.31 * d),
        u = round(x),
        v = round(y);
      if (p < 0.2 || d <= 0.5 * unit || d >= 1.93 * unit || r <= 1 || u < r || u > W - r || v < r || v > H - r)
        continue;
      if (patches.some(([a, b]) => Math.hypot(a - x, b - y) < 0.6 * unit)) continue;
      patches.push([x, y, images.resize(crop(image, W, [u - r, v - r, 2 * r, 2 * r]), 2 * r, 2 * r, 12, 12)]);
    }
    this.patches.push(patches);
    const [x, y, w, h] = area,
      sw = w >> 2,
      sh = h >> 2;
    if (!sw || !sh) throw Error('Invalid tracking region');
    const small = images.resize(crop(image, W, area), w, h, sw, sh);
    const scores = this.kernel.run('mask', small, new Float32Array(sw * sh), sw, sh, unit);
    const options: Candidate[] = [];
    function option(cx: number, cy: number, a: number, v: number, source: number) {
      if (cx < 0 || cx >= W || cy < 0 || cy >= H || a <= 0.5 * unit || a >= 1.93 * unit) return;
      if (source !== 3 && (cx <= x || cx >= x + w || cy <= y || cy >= y + h)) return;
      const i = Math.trunc((cx - x) / 4),
        j = Math.trunc((cy - y) / 4);
      const m = i >= 0 && i < sw && j >= 0 && j < sh ? scores[j * sw + i] : 0;
      const bias = source === 0 ? 2.15 * v : source === 1 ? 1.72 * v : 0.04;
      const score = 9.4 * m + bias - 1.41 * Math.log(a / unit) ** 2 - 0.035 * ((cx - region.center.x) / unit) ** 2;
      options.push([cx, cy, a, v, source, m, score]);
    }
    for (const p of group) option(p[0], p[1], size(p), p[4], 0);
    option(prior[0], prior[1], size(prior), prior[4], 1);
    const peaks = scores.slice(),
      r = Math.trunc((0.75 * unit) / 4);
    for (let j = 0; j < 3; j++) {
      const at = maxIndex(peaks);
      if (peaks[at] < 0.045) break;
      const u = at % sw,
        v = Math.floor(at / sw);
      option(x + u * 4 + 2, y + v * 4 + 2, unit, 0.18, 3);
      for (let b = Math.max(0, v - r); b <= Math.min(sh - 1, v + r); b++) {
        const span = Math.floor(Math.sqrt(r * r - (b - v) ** 2));
        peaks.fill(0, b * sw + Math.max(0, u - span), b * sw + Math.min(sw, u + span + 1));
      }
    }
    if (!options.length) {
      if (!rows.length) throw Error('No initial position');
      const last = rows[rows.length - 1],
        p = last[maxIndex(last.map((c) => c[6]))];
      options.push([p[0], p[1], unit, 0, 4, 0, -1]);
    }
    const locks = options.filter((p) => p[4] === 0 && p[3] >= 0.55);
    rows.push(!locks.length ? options : options.filter((p) => !p[4] || locks.some((q) => dist(q, p) <= 0.85 * unit)));
  }

  private choose(unit: number) {
    const input = new Float64Array(this.rows.reduce((n, row) => n + 1 + 4 * row.length, 0));
    let i = 0;
    for (const row of this.rows) {
      input[i++] = row.length;
      for (const [x, y, d, , , , score] of row) {
        input[i++] = x;
        input[i++] = y;
        input[i++] = d;
        input[i++] = score;
      }
    }
    const path = this.kernel.run(
      'trajectory',
      input,
      new Uint32Array(this.rows.length),
      this.rows.length,
      input.length,
      unit,
    );
    return this.rows.map((row, j) => row[path[j]]);
  }

  private suppress(unit: number, best: Candidate[]) {
    const pairs: number[][] = [],
      paired = new Set<number>(),
      locked = new Set<number>();
    for (let i = 4; i < this.patches.length; i++) {
      const old = this.patches[i - 4],
        current = this.patches[i];
      if (!old.length || current.length < 2) continue;
      const active: number[][] = [],
        still: number[][] = [];
      for (const [x, y, patch] of current) {
        const p = [x, y],
          nearest = old[maxIndex(old.map(([u, v]) => -dist(p, [u, v])))];
        if (dist(p, [nearest[0], nearest[1]]) > 0.55 * unit) continue;
        const diff = delta(patch, nearest[2]);
        if (diff < 14) still.push(p);
        if (diff > 25) active.push(p);
      }
      for (const p of still)
        for (const q of active)
          if (dist(p, q) > unit) {
            pairs.push([i, ...p, ...q]);
            paired.add(i);
            if (dist(best[i], p) < 0.5 * unit) locked.add(i);
          }
    }
    const spareCorrection =
      paired.size >= Math.max(11, 0.15 * this.rows.length) && locked.size >= Math.max(5, 0.1 * paired.size);
    if (spareCorrection)
      this.rows.forEach((row, i) => {
        const near = pairs.toSorted((a, b) => Math.abs(a[0] - i) - Math.abs(b[0] - i)).slice(0, 11);
        const stationary = near.map((p) => p.slice(1, 3)),
          target = center(stationary);
        if (stationary.filter((p) => dist(p, target) < 0.35 * unit).length < 3) return;
        for (const p of row) p[6] -= 8 * clip((0.78 - dist(p, target) / unit) / 0.25);
        const moving = center(near.map((p) => p.slice(3)));
        if (dist(moving, target) > unit) {
          for (const p of row) p[6] -= 1.5 * clip(dist(p, moving) / unit - 0.6, 0, 1.5);
          if (row.every((p) => dist(p, moving) > 0.25 * unit)) row.push([moving[0], moving[1], unit, 0, 4, 0, -0.15]);
        }
      });
    return { pairedActivityFrames: paired.size, spareLockFrames: locked.size, spareCorrection };
  }

  finish(region: Region) {
    const { medianWidth: unit } = region;
    let best = this.choose(unit);
    const n = best.length;
    if (n <= 50) throw Error('Expected a full solve');
    const spare = this.suppress(unit, best);
    if (spare.spareCorrection) {
      best = this.choose(unit);
      let a = -1;
      for (let b = 0; b < n; b++)
        if (best[b][4] !== 4) {
          if (a >= 0 && b - a > 2) {
            const left = center(best.slice(Math.max(0, a - 2), a + 1)),
              right = center(best.slice(b, b + 3));
            const mid = left.map((v, k) => (v + right[k]) / 2);
            if (dist(left, right) < unit && dist(center(best.slice(a + 1, b)), mid) > 0.5 * unit)
              for (let j = a + 1; j < b; j++)
                for (let k = 0; k < 2; k++) best[j][k] = left[k] + ((right[k] - left[k]) * (j - a)) / (b - a);
          }
          a = b;
        }
    }
    const sizes = best.map((_, i) => quantile(best.slice(Math.max(0, i - 5), i + 6).map((p) => p[2])));
    const robust = quantile(sizes.slice(25, -25));
    const edges = best.map((p, i) =>
      Math.max(
        1.5 * robust,
        1.4 * sizes[i],
        i < 21 || i >= n - 22 ? Math.max(1.74 * unit, 1.32 * p[2]) : 0,
        p[4] < 2 && p[3] > 0.62 ? 1.19 * p[2] : 0,
      ),
    );
    const weights = [0.06, 0.23, 0.42, 0.23, 0.06];
    const boxes = best.map((p, i) => {
      const avg = [0, 1].map((k) => weights.reduce((v, w, j) => v + w * best[clip(i + j - 2, 0, n - 1)][k], 0));
      const weight = clip((dist(p, avg) / unit - 0.055) * 3.2, 0, 0.88);
      let edge = 0;
      for (let j = Math.max(0, i - 5); j < Math.min(n, i + 6); j++)
        edge = Math.max(edge, edges[j] * 0.94 ** Math.abs(i - j));
      const side = clip(round(edge / 2) * 2, 4, Math.min(this.width, this.height));
      const [x, y] = avg.map((v, k) => v * (1 - weight) + p[k] * weight - side / 2);
      return square(x, y, side, this.width, this.height);
    });
    return {
      a: 0,
      z: n,
      frameCount: n,
      fps: 25,
      size: 256,
      region,
      boxes,
      ...spare,
      measured: best.map((p) => p.map((v) => round(v * 1e4) / 1e4)),
      median: quantile(best.map((p, i) => p[2] / boxes[i][2])),
      medianRawWidth: quantile(best.map((p) => p[2])),
      useDetector: best.filter((p) => p[4] < 2).length,
    };
  }
}
