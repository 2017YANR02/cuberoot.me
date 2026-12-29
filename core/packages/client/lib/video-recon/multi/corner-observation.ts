import { HIDDEN, SEAM, type Observation } from './pixels';
export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
/** CubeRoot supports conventional white/red/green/yellow/orange/blue sets.
 * Saturated stickerless plastic can have extreme changes in brightness. Hue
 * remains usable under shadows, with lower confidence near skin and cyan. */
export function cornerRGB(r: number, g: number, b: number) {
  const high = Math.max(r, g, b),
    low = Math.min(r, g, b),
    chroma = high - low;
  if (high < 36 || (high < 72 && chroma < 25)) return 0xff00 | SEAM;
  if (high >= 102 && chroma < 0.19 * high) {
    const w = clamp((0.25 - chroma / high) * 6.8, 0, 1) * clamp((high - 81) / 83, 0.2, 1);
    return Math.floor(255 * w) << 8;
  }
  if (chroma < 31 || chroma < 0.2 * high) return HIDDEN;
  const hue =
    high === r
      ? (60 * (g - b)) / chroma
      : high === g
        ? 120 + (60 * (b - r)) / chroma
        : 240 + (60 * (r - g)) / chroma;
  const sat = chroma / high;
  let id = 0,
    w = 0;
  if (hue >= -32 && hue < 11) {
    id = 1;
    w = (sat - 0.41) * 3.8;
  } else if (hue < 46) {
    id = 4;
    w = (sat - (hue >= 30 ? 0.59 : 0.76)) * 5.5;
  } else if (hue < 76) {
    id = 3;
    w = (sat - 0.23) * 4.2;
  } else if (hue < 167) {
    id = 2;
    w = (sat - 0.22) * 4;
  } else if (hue < 263) {
    id = 5;
    w = (sat - 0.3) * 4.8;
  }
  if (w < 0.13) return HIDDEN;
  if (id === 4 && high < 115) w *= 0.73;
  if (id === 5 && hue > 240) w *= 0.7;
  if (id === 3 && hue < 52) w *= 0.72;
  if (id === 3 && hue > 70) w *= 0.8;
  if (id === 1 && hue > 6) w *= 0.79;
  return (Math.floor(255 * Math.min(w, 1) * Math.min(1, (chroma + 12) / 70)) << 8) | id;
}

export interface Spot {
  x: number;
  y: number;
  size: number;
  score: number;
}

/** An integral image per hue makes the cost of each candidate independent
 * of size. Reward a compact, varied patch, reducing the influence of
 * saturated pixels continuing far beyond it (mat, logo, clothing). */
export function locate(
  ink: Uint8Array,
  W: number,
  H: number,
  prev?: Spot,
  scale?: number,
  pool?: Spot[],
  solidFaces?: 'tight' | 'wide',
) {
  const skip = Math.max(1, Math.round(Math.max(W, H) / 128));
  const w = Math.floor(W / skip),
    h = Math.floor(H / skip),
    stride = w + 1;
  const n = (w + 1) * (h + 1);
  const integral = new Float32Array(n * 6);
  for (let y = 0; y < h; y++) {
    const row = [0, 0, 0, 0, 0, 0];
    for (let x = 0; x < w; x++) {
      const v = ink[(y * skip + (skip >> 1)) * W + x * skip + (skip >> 1)],
        id = v & 15;
      if (id < 6) row[id] += (v >>> 4) / 15;
      const i = (y + 1) * stride + x + 1;
      for (let k = 0, p = i; k < 6; k++, p += n) integral[p] = integral[p - stride] + row[k];
    }
  }
  const maxSide = Math.min(w, h),
    midX = w / 2,
    midY = h / 2;
  const best: Spot = { x: W / 2, y: H / 2, size: Math.min(W, H) / 3, score: 0 };
  const freq = Array.from({ length: 6 }, (_, k) => integral[(k + 1) * n - 1] / (w * h));
  const weights = freq.map((frequency, k) => {
    if (k === 5) return clamp(0.041 / frequency, 0.098, 1);
    if (k === 1) return clamp(0.11 / frequency, 0.27, 1);
    return k === 4 ? 0.92 : 1;
  });
  for (let side = Math.max(9, maxSide / 12); side <= maxSide * 1.26; side *= 1.27) {
    const len = Math.round(side),
      radius = Math.floor(len / 2),
      area = 4 * radius * radius;
    const step = Math.max(2, Math.round(len / 5));
    if (scale && (len * skip < 0.72 * scale || len * skip > 1.42 * scale)) continue;
    const pref = (len / maxSide) ** 0.4,
      outer = Math.round(1.75 * radius);
    for (let y = Math.floor(0.7 * radius); y < h - 0.7 * radius; y += step) {
      const y0 = Math.max(0, y - radius) * stride,
        y1 = Math.min(h, y + radius) * stride;
      for (let x = Math.floor(0.7 * radius); x < w - 0.7 * radius; x += step) {
        const x0 = Math.max(0, x - radius),
          x1 = Math.min(w, x + radius);
        let sum = 0,
          white = 0,
          diversity = 0,
          ring = 0,
          dominant = 0;
        const ax = Math.max(0, x - outer),
          bx = Math.min(w, x + outer);
        const ay = Math.max(0, y - outer) * stride,
          by = Math.min(h, y + outer) * stride;
        for (let p = 0, k = 0; k < 6; p += n, k++) {
          const value =
            integral[p + y1 + x1] - integral[p + y1 + x0] - integral[p + y0 + x1] + integral[p + y0 + x0];
          const circ =
            integral[p + by + bx] - integral[p + by + ax] - integral[p + ay + bx] + integral[p + ay + ax];
          if (k) ring += (weights[k] * (circ - value)) / area;
          if (!k) white = value / area;
          else {
            const fraction = (weights[k] * value) / area;
            sum += fraction;
            dominant = Math.max(dominant, fraction);
            diversity += Math.sqrt(Math.max(0, (weights[k] * value) / area));
          }
        }
        if (sum < (solidFaces ? 0.046 : 0.1)) continue;
        const dc = ((x - midX) ** 2 + (y - midY) ** 2) / (maxSide * maxSide);
        const bonus = !prev
          ? 0
          : clamp(1 - Math.hypot(prev.x - x * skip, prev.y - y * skip) / (prev.size * 1.04), 0, 1) *
            Math.exp(-Math.abs(Math.log(prev.size / (2 * radius * skip))));
        const multi = scale ? 1 : clamp(0.77 + 3.7 * (sum - dominant + 0.38 * white), 0.77, 1);
        const score =
          multi *
          (solidFaces
            ? 0.85 * sum + 0.15 * diversity + (solidFaces === 'tight' ? 0.56 : 0.42) * Math.min(0.51, white)
            : 0.69 * sum + 0.31 * diversity + 0.51 * Math.min(0.29, white)) *
          clamp(1.038 - 0.18 * ring, 0.62, 1) *
          pref *
          (1 - 0.59 * Math.min(0.72, dc)) *
          (1 + 0.3 * bonus) *
          (scale ? Math.exp(-0.32 * Math.abs(Math.log(scale / (len * skip)))) : 1);
        if (pool && score > (solidFaces ? 0.065 : 0.12)) {
          const spot = { x: x * skip, y: y * skip, size: 2 * radius * skip, score };
          const replace = pool.findIndex(
            (q) => (q.x - spot.x) ** 2 + (q.y - spot.y) ** 2 < (spot.size * 0.46) ** 2,
          );
          if (replace >= 0) {
            if (pool[replace].score < score) pool[replace] = spot;
          } else if (pool.length < 10) pool.push(spot);
          else {
            let j = 0;
            for (let i = 1; i < pool.length; i++) if (pool[i].score < pool[j].score) j = i;
            if (score > pool[j].score) pool[j] = spot;
          }
        }
        if (score > best.score) {
          best.x = x * skip;
          best.y = y * skip;
          best.size = 2 * radius * skip;
          best.score = score;
        }
      }
    }
  }
  return best;
}
export const CORNER_SIDE = 44;
export const CORNER_WIDTH = 144;
const SIDE = CORNER_SIDE,
  W = CORNER_WIDTH,
  MID = W / 2;
const D = Math.PI / 180;

/** Orthographic views in degrees. A front-facing cube has all angles zero. */
export function basis(yaw: number, pitch: number, roll: number) {
  const y = yaw * D,
    p = pitch * D,
    r = roll * D;
  const cy = Math.cos(y),
    sy = Math.sin(y),
    cp = Math.cos(p),
    sp = Math.sin(p),
    cr = Math.cos(r),
    sr = Math.sin(r);
  return {
    right: [cy * cr + sy * sp * sr, -cp * sr, -sy * cr + cy * sp * sr],
    up: [cy * sr - sy * sp * cr, cp * cr, -sy * sr - cy * sp * cr],
    toward: [sy * cp, sp, cy * cp],
  } as const;
}
export interface CornerMap {
  obs: Observation;
  cx: number;
  cy: number;
  pitch: number;
  ink: Uint8Array;
  edge: Float32Array;
}
function blur(src: Float32Array, r: number) {
  const buf = new Float32Array(src.length);
  const w = 2 * r + 1;
  for (let i = 0; i < W * W; i += W) {
    let s = 0;
    for (let k = -r; k < W; k++) {
      if (k + r < W) s += src[i + k + r];
      if (k > r) s -= src[i + k - r - 1];
      if (k >= 0) buf[i + k] = s / w;
    }
  }
  for (let i = 0; i < W; i++) {
    let s = 0;
    for (let k = -r; k < W; k++) {
      if (k + r < W) s += buf[i + (k + r) * W];
      if (k > r) s -= buf[i + (k - r - 1) * W];
      if (k >= 0) src[i + k * W] = s / w;
    }
  }
}

export function cornerMap(obs: Observation, spot: Spot, side: number): CornerMap {
  const ink = new Uint8Array(W * W),
    light = new Uint8Array(W * W),
    edge = new Float32Array(W * W);
  const pitch = (1.063 * side) / SIDE,
    cx = spot.x,
    cy = spot.y;
  const { width: w, height: h } = obs;
  for (let y = 0, i = 0; y < W; y++) {
    const fy = Math.floor(cy + (y - MID) * pitch);
    for (let x = 0; x < W; x++, i++) {
      const fx = Math.floor(cx + (x - MID) * pitch);
      if (fx < 0 || fy < 0 || fx >= w || fy >= h) {
        ink[i] = 6;
        continue;
      }
      const j = fy * w + fx,
        v = obs.ink[j];
      ink[i] = (v & 15) > 5 ? 6 : v;
      light[i] = obs.light[j];
    }
  }
  const s = 1;
  for (let y = s; y < W - s; y++)
    for (let i = y * W + s, end = (y + 1) * W - s; i < end; i++) {
      const a = i - s,
        b = i + s,
        c = i - s * W,
        d = i + s * W;
      const l = Math.max(Math.abs(light[a] - light[b]), Math.abs(light[c] - light[d]));
      const u = ((ink[a] ^ ink[b]) & 15) === 0 ? 0 : (ink[a] >>> 4) + (ink[b] >>> 4);
      const v = ((ink[c] ^ ink[d]) & 15) === 0 ? 0 : (ink[c] >>> 4) + (ink[d] >>> 4);
      edge[i] = Math.min(1, Math.max(u, v) / 24 + Math.max(0, l - 8) / 112);
    }
  blur(edge, 1);
  blur(edge, 2);
  return { obs, ink, edge, cx, cy, pitch };
}
interface TrackNode {
  spot: Spot;
  score: number;
  prior?: TrackNode;
}
/** Estimate the side length over the clip, then refit the region in each
 * frame. Persistent distractors and small cubes need a temporal track.
 * A colour recurring at one location is muted for localisation only. */
export function localize(
  views: Observation[],
  recovery?: {
    tight: boolean;
    rescore: (i: number, side: number, options: Spot[]) => void;
  },
) {
  const { rescore, tight } = recovery ?? {};
  if (!views.length) return { side: 0, spots: [] as Spot[] };
  const n = views[0].ink.length;
  const counts = new Uint8Array(n * 6);
  const N = Math.min(32, views.length);
  for (let k = 0; k < N; k++) {
    const src = views[Math.floor(((k + 0.5) * views.length) / N)].ink;
    for (let j = 0; j < n; j++) {
      const c = src[j] & 15;
      if (c < 6 && src[j] >= 100) counts[j * 6 + c]++;
    }
  }
  let active = 0;
  for (let j = 0; j < n; j++) for (let k = 1; k < 6; k++) if (counts[j * 6 + k] > N * 0.76) active++;
  const mask = !!rescore || active > n * 0.04;
  const muted = N * (tight ? 0.63 : rescore ? 0.49 : 0.74);
  const copy = new Uint8Array(n);
  const visible = (src: Uint8Array) => {
    if (!mask) return src;
    for (let j = 0; j < n; j++) {
      const c = src[j] & 15;
      copy[j] = c > 5 || counts[j * 6 + c] < muted ? src[j] : 6;
    }
    return copy;
  };
  let prev: Spot | undefined;
  const raw = views.map((v) => (prev = locate(visible(v.ink), v.width, v.height, prev)));
  const sizes = raw.map((s) => s.size).sort((a, b) => a - b);
  const median = sizes[Math.floor(sizes.length * 0.5)];
  // Tightly sampled motion can follow the centre between the fingers.
  // A coarse track needs room to include a fast-moving release instead.
  const side = tight
    ? Math.round(median * 0.8)
    : rescore
      ? Math.round(sizes[Math.floor(sizes.length * 0.8)] * 1.02)
      : median;
  prev = undefined;
  let spots: Spot[];
  if (mask || side < 0.18 * views[0].width) {
    let tail: TrackNode[] = [];
    for (const [i, v] of views.entries()) {
      const options: Spot[] = [];
      const peak = locate(
        visible(v.ink),
        v.width,
        v.height,
        undefined,
        side,
        options,
        tight ? 'tight' : rescore ? 'wide' : undefined,
      );
      if (!options.length) options.push(peak);
      rescore?.(i, side, options);
      tail = options.map((spot) => {
        let best = -Infinity,
          prior;
        for (const node of tail) {
          const q = node.spot;
          const drift = Math.hypot(q.x - spot.x, q.y - spot.y) / side;
          const link =
            node.score -
            (rescore
              ? Math.min(3.4, 0.21 * drift + 0.91 * drift * drift)
              : Math.min(1.22, 0.44 * drift + 0.74 * drift * drift));
          if (link > best) {
            best = link;
            prior = node;
          }
        }
        return { spot, score: spot.score + (prior ? best : 0), prior };
      });
    }
    tail.sort((a, b) => b.score - a.score);
    spots = [];
    for (let p: TrackNode | undefined = tail[0]; p; p = p.prior) spots.push(p.spot);
    spots.reverse();
  } else spots = views.map((v) => (prev = locate(visible(v.ink), v.width, v.height, prev, side)));
  if (!rescore) return { side, spots };
  // At most one dominant hue can occupy a pixel a majority of the time.
  // Return it to the recovery pass for optional downweighting. Retain the
  // original observations so that another pass can still inspect them.
  const background = new Uint8Array(n).fill(255),
    recurring = N * (tight ? 0.63 : 0.7);
  for (let j = 0; j < n; j++) for (let c = 0; c < 6; c++) if (counts[j * 6 + c] > recurring) background[j] = c;
  return { side, spots, background };
}
