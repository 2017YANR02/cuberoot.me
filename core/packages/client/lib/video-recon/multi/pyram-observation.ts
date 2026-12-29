import type { PixelFrame } from './types';
import type { ColorClassifier } from './color-model';
import type { Region } from './pixels';

export interface Observation {
  width: number;
  height: number;
  time: number;
  ink: Uint8Array;
}
// HSV suppresses low-chroma backgrounds. /sim assigns blue, red, green,
// yellow in this order. A zero confidence nibble denotes an occlusion.
const clip = (x: number) => Math.min(1, Math.max(0, x));
function classify(r: number, g: number, b: number) {
  const m = Math.max(r, g, b),
    lo = Math.min(r, g, b),
    s = m - lo;
  if (m < 40 || s < 32) return 15;
  let hue = m === r ? (g - b) / s : m === g ? 2 + (b - r) / s : 4 + (r - g) / s;
  if (hue > 5) hue -= 6;
  let v = 0,
    c = 15;
  if (hue >= -0.54 && hue < 0.42) {
    c = 1;
    v = clip((s / m - 0.55) * 3.8) * clip((0.42 - hue) * 4.4);
  } else if (hue >= 0.54 && hue < 1.4) {
    c = 3;
    v = clip((s / m - 0.36) * 4) * clip((hue - 0.54) * 5);
  } else if (hue >= 1.4 && hue < 2.89) {
    c = 2;
    v = clip((s / m - 0.34) * 4) * clip((2.89 - hue) * 6.2);
  } else if (hue >= 2.93 && hue < 4.62) {
    c = 0;
    v = clip((s / m - 0.36) * 4) * clip((hue - 3.12) * 3.8) * clip((4.13 - hue) * 5.8) * clip((m - 70) / 95);
  }
  v *= clip((s - 35) / 75);
  return v < 0.16 ? 15 : (Math.floor(v * 15 + 0.5) << 4) | c;
}

// A blue timing mat can occupy more image area than the puzzle. Look
// only at the periphery for this prior, then retain deep blue sticker
// pixels. Never assume that the puzzle itself has a blue face in view.
function hasBlueMat({ width, height, data }: PixelFrame) {
  const stride = Math.ceil(Math.max(width, height) / 80);
  let field = 0;
  for (let y = 0; y < height; y += stride)
    for (let x = 0; x < width; x += stride) {
      if (x >= 0.2 * width && x <= 0.8 * width && y >= 0.2 * height && y <= 0.8 * height) continue;
      const i = (y * width + x) * 4,
        r = data[i],
        g = data[i + 1],
        b = data[i + 2];
      if (data[i + 3] <= 192 || b <= 100 || b >= 220 || b <= r || b <= g) continue;
      const c = b - Math.min(r, g);
      const hue = 4 + (r - g) / c;
      if (c > 0.4 * b && c < 0.8 * b && hue >= 3.16 && hue < 4.13) field++;
    }
  return field > 0.07 * Math.ceil(width / stride) * Math.ceil(height / stride);
}

/** Keep the trained colour likelihoods alongside the conservative saturated
 * mask. Both are one byte per pixel. Decide which tracks a more coherent
 * object over the clip before generating poses, without seeing the setup. */
export function capture(f: PixelFrame, model: ColorClassifier, edge: number) {
  const { width: w, height: h, time, data } = f;
  const ratio = Math.min(1, edge / Math.max(w, h));
  const width = Math.max(1, Math.round(w * ratio)),
    height = Math.max(1, Math.round(h * ratio));
  const ink = new Uint8Array(width * height),
    learned = new Uint8Array(ink.length);
  const filterMat = hasBlueMat(f);
  for (let y = 0, i = 0; y < height; y++) {
    const row = Math.floor(((y + 0.5) * h) / height) * w;
    for (let x = 0; x < width; x++, i++) {
      const j = (row + Math.floor(((x + 0.5) * w) / width)) * 4;
      if (data[j + 3] <= 192) {
        ink[i] = learned[i] = 15;
        continue;
      }
      const r = data[j],
        g = data[j + 1],
        b = data[j + 2];
      ink[i] = classify(r, g, b);
      const result = model(r, g, b);
      const color = result & 255,
        confidence = result >>> 12;
      learned[i] = color < 4 && confidence >= 8 ? (confidence << 4) | color : 15;
      if (filterMat && b - Math.min(r, g) < 0.8 * b) {
        if ((ink[i] & 15) === 0) ink[i] = 15;
        if (color === 0) learned[i] = 15;
      }
    }
  }
  return { width, height, time, ink, learned };
}

interface Spot extends Region {
  affinity: number;
  previous?: Spot;
  value: number;
}
const clamp = (x: number, l: number, h: number) => Math.min(h, Math.max(l, x));
function detect(frame: Observation) {
  const { width: w, height: h, ink } = frame;
  const size = w * h,
    foreground = new Uint8Array(size),
    stack = new Int32Array(size);
  for (let i = 0; i < size; i++) if (ink[i] >= 60) foreground[i] = 1;
  // discard isolated points and very narrow saturated strips
  for (let i = w + 1; i < size - w - 1; i++)
    if (foreground[i] === 1) {
      let active = 0;
      for (let k = i - w; k <= i + w; k += w)
        active +=
          (foreground[k - 1] > 0 ? 1 : 0) + (foreground[k] > 0 ? 1 : 0) + (foreground[k + 1] > 0 ? 1 : 0);
      if (active >= 6) foreground[i] = 2;
    }
  const step = [-w - 1, -w, -w + 1, -1, 1, w - 1, w, w + 1, -2 * w, -2, 2, 2 * w];
  const colors = new Float64Array(4);
  const spots: Spot[] = [];
  for (let i = 0; i < size; i++)
    if (foreground[i] === 2) {
      let n = 1;
      stack[0] = i;
      foreground[i] = 3;
      colors.fill(0);
      let x0 = w,
        y0 = h,
        x1 = 0,
        y1 = 0,
        sx = 0,
        sy = 0,
        sw = 0,
        s2 = 0;
      for (let j = 0; j < n; j++) {
        const k = stack[j],
          y = (k / w) | 0,
          x = k - w * y;
        for (const d of step)
          if (foreground[k + d] === 2) {
            if ((x < 2 || x >= w - 2) && Math.abs(((k + d) % w) - x) > 2) continue;
            foreground[k + d] = 3;
            stack[n++] = k + d;
          }
        const v = (ink[k] >> 4) / 15;
        colors[ink[k] & 15] += v;
        sx += v * x;
        sy += v * y;
        sw += v;
        s2 += v * (x * x + y * y);
        x0 = Math.min(x, x0);
        x1 = Math.max(x, x1);
        y0 = Math.min(y, y0);
        y1 = Math.max(y, y1);
      }
      if (sw < 24) continue;
      const x = sx / sw,
        y = sy / sw;
      const dim = Math.max(x1 - x0, y1 - y0);
      const compact = sw / Math.max(1, s2 / sw - x * x - y * y);
      const extent = clamp(Math.sqrt(sw / 0.34), dim * 0.63, dim * 1.35);
      const dist = Math.hypot((x / w - 0.5) * 1.45, (y / h - 0.5) * 0.78);
      const diversity = colors.reduce((sum, v) => sum + (v > 0 ? (-v / sw) * Math.log(v / sw) : 0), 0);
      const value =
        2.2 * Math.log(sw / (w * h)) +
        Math.min(1.1, diversity) * 1.4 -
        6 * dist * dist +
        Math.min(5.6, compact) * 0.48;
      spots.push({
        x: x + 0.5,
        y: y + 0.5,
        size: extent,
        confidence: Math.min(1, compact * 0.225),
        value,
        affinity: value,
      });
    }
  spots.sort((a, b) => b.value - a.value);
  return spots.slice(0, 8);
}
function trackRegion(frames: Observation[]) {
  const { width: w, height: h } = frames[0];
  const results: Spot[][] = [];
  for (let i = 0; i < frames.length; i++) {
    const spots = detect(frames[i]);
    const pre = results[i - 1];
    if (!spots.length) {
      const { x, y, size } = pre?.[0] ?? { x: w * 0.5, y: h * 0.5, size: Math.min(w, h) * 0.3 };
      spots.push({ x, y, size, confidence: 0, affinity: -11, value: -11 });
    }
    if (pre)
      for (const spot of spots) {
        let best = -Infinity;
        for (const prev of pre) {
          const d = Math.hypot(prev.x - spot.x, prev.y - spot.y) / ((prev.size + spot.size) * 0.5);
          const ds = Math.log(prev.size / spot.size);
          const val = prev.affinity - Math.min(18, (Math.sqrt(1 + d * d * 9) - 1) * 3.4 + 3.5 * ds * ds);
          if (val > best) {
            spot.previous = prev;
            best = val;
          }
        }
        spot.affinity += best;
      }
    spots.sort((a, b) => b.affinity - a.affinity);
    results.push(spots);
  }
  // Keep a continuous path across hand occlusions and track abrupt drops.
  let pick = results.at(-1)![0];
  const chosen: Region[] = [];
  for (let i = frames.length - 1; i >= 0; i--) {
    const { x, y, size, confidence } = pick;
    chosen[i] = { x, y, size, confidence };
    pick = pick.previous!;
  }
  const width = chosen.map((x) => x.size).sort((a, b) => a - b)[Math.floor(chosen.length * 0.78)];
  return chosen.map((p, i) => {
    const v = frames[i];
    let { x, y } = p,
      size = clamp(p.size, width * 0.8, width * 1.24);
    for (let rep = 0; rep < 2; rep++) {
      const radius = size * 0.7;
      let sx = 0,
        sy = 0,
        sw = 0,
        s2 = 0;
      for (let py = Math.max(0, Math.floor(y - radius)); py <= Math.min(h - 1, y + radius); py++) {
        for (let px = Math.max(0, Math.floor(x - radius)); px <= Math.min(w - 1, x + radius); px++) {
          const k = py * w + px;
          if (v.ink[k] < 46) continue;
          const d = ((px - x) ** 2 + (py - y) ** 2) / (radius * radius);
          const weight = ((v.ink[k] >> 4) / 15) * clamp((1 - d) * 2.6, 0, 1);
          sx += px * weight;
          sy += py * weight;
          sw += weight;
          s2 += weight * (px * px + py * py);
        }
      }
      if (sw < 25) continue;
      x = sx / sw + 0.5;
      y = sy / sw + 0.5;
      const spread = Math.sqrt(Math.max(1, s2 / sw - (x - 0.5) ** 2 - (y - 0.5) ** 2));
      size = clamp(0.36 * size + spread * 2.65, width * 0.73, width * 1.28);
    }
    return { x, y, size, confidence: p.confidence };
  });
}

/** Suppress a large solid-colour shirt or table from the learned mask.
 * Break close ties in favour of the more conservative saturation gate. */
export function localize(input: ReturnType<typeof capture>[]) {
  const saturated = trackRegion(input);
  const trained = input.map(({ width, height, time, learned }) => ({ width, height, time, ink: learned }));
  const predicted = trackRegion(trained);
  let distance = 0,
    advantage = 0;
  for (let i = 0; i < input.length; i++) {
    const a = saturated[i],
      b = predicted[i];
    distance += Math.min(1, Math.hypot(a.x - b.x, a.y - b.y) / Math.max(a.size, b.size));
    advantage += b.confidence - a.confidence;
  }
  const useModel = advantage > input.length * 0.09 && distance < input.length * 0.38;
  const rois = useModel ? predicted : saturated;
  const frames = useModel ? trained : input;
  const width = rois.map((r) => r.size).sort((a, b) => a - b)[Math.floor(rois.length * 0.65)];
  const alternate = stationaryDistractor(frames, rois, width, useModel ? input : trained);
  return alternate ?? { frames, rois, width, moving: false };
}

function offset(rois: Region[], side: number) {
  const x = rois.reduce((s, r) => s + r.x, 0) / rois.length;
  const y = rois.reduce((s, r) => s + r.y, 0) / rois.length;
  const distances = rois.map((r) => Math.hypot(r.x - x, r.y - y) / side).sort((a, b) => a - b);
  return distances[Math.floor(rois.length * 0.9)];
}

/** A second, solved puzzle can stay in front of the timer while another
 * one is picked up. Subtract long-lived colours with a small allowance for
 * camera motion. Accept the alternate crop only if a compact object moves
 * independently. Reuse the discarded mask to keep the same byte budget. */
function stationaryDistractor(frames: Observation[], rois: Region[], width: number, spare: Observation[]) {
  if (offset(rois, width) > 0.3) return;
  const { width: w, height: h } = frames[0];
  const counts = new Uint16Array(w * h * 4);
  for (const { ink } of frames)
    for (let i = 0; i < ink.length; i++) if (ink[i] >= 50) counts[i * 4 + (ink[i] & 3)]++;
  const radius = Math.ceil(Math.min(w, h) / 45);
  const bits = new Uint8Array(w * h);
  let count = 0;
  for (let i = 0; i < counts.length; i++)
    if (counts[i] >= frames.length * 0.78) {
      const pixel = i >> 2,
        x = pixel % w,
        y = (pixel / w) | 0;
      count++;
      for (let iy = Math.max(0, y - radius); iy <= Math.min(h - 1, y + radius); iy++)
        for (let j = iy * w + Math.max(0, x - radius), e = iy * w + Math.min(w - 1, x + radius); j <= e; j++)
          bits[j] |= 1 << (i & 3);
    }
  if (count < width * width * 0.03) return;
  frames.forEach(({ ink }, i) => {
    const dst = spare[i].ink;
    for (let j = 0; j < ink.length; j++) dst[j] = ink[j] >= 32 && bits[j] & (1 << (ink[j] & 3)) ? 15 : ink[j];
  });
  const moving = trackRegion(spare);
  const side = moving.map((r) => r.size).sort((a, b) => a - b)[Math.floor(rois.length * 0.65)];
  if (offset(moving, side) < 0.45 || moving.filter((r) => r.confidence > 0.4).length < 0.55 * moving.length)
    return;
  return { frames: spare, rois: moving, width: side, moving: true };
}
