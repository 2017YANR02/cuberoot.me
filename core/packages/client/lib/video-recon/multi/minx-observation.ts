import type { PixelFrame } from './types';
import type { Observation, Region } from './pixels';
import { measureFrame } from './pixels';

const clip01 = (x: number) => (x >= 1 ? 1 : x <= 0 ? 0 : x);
export const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));

/** Saturated stickerless plastic in audience recordings can be far from the
 * palette used by a renderer. Use hue with confidence bands for nuisance
 * colours, particularly finger tones near orange and beige. */
function minxColor(r: number, g: number, b: number) {
  const high = Math.max(r, g, b),
    low = Math.min(r, g, b),
    chroma = high - low;
  if (high < 30 || (high < 55 && chroma < 20)) return 14;
  const sat = chroma / high;
  let hue =
    high === r
      ? (60 * (g - b)) / chroma
      : high === g
        ? 120 + (60 * (b - r)) / chroma
        : 240 + (60 * (r - g)) / chroma;
  if (hue < 0) hue += 360;
  if (hue >= 17 && hue < 44 && high >= 187 && sat > 0.5 + (hue < 21 ? 0.12 : 0))
    return (Math.round(255 * clip01((sat - 0.43) * 5)) << 8) | 8;
  if (hue >= 83 && hue < 128 && high > 182 && sat > 0.14)
    return (Math.round(255 * clip01((sat - 0.1) * 5)) << 8) | 9;
  if (high > 155 && hue >= 24 && hue < 44 && sat < 0.33) return 145 << 8;
  if (high > 112 && hue >= 44 && hue < 65 && sat < 0.39) return (164 << 8) | 6;
  if (sat < 0.21 || chroma < 22) {
    if (hue > 34 && hue < 84 && sat > 0.076 && high > 92) return (96 << 8) | 6;
    if (sat < 0.135 && high >= 105) return (96 << 8) | (high > 228 ? 0 : 11);
    return 15;
  }
  let c = 0,
    w = 0;
  if (hue > 346 || hue < 10) {
    c = 5;
    w = (sat - 0.42) * 3.7;
    if (hue < 10 && hue > 4) w *= 0.72;
  } else if (hue < 45) {
    c = 8;
    w = (sat - (hue >= 31 ? 0.53 : 0.79)) * 5.6;
  } else if (hue < 80) {
    c = 3;
    w = (sat - 0.23) * 3.5;
  } else if (hue < 103 || (hue < 115 && (sat < 0.55 || high > 156)) || (hue < 140 && sat < 0.465)) {
    c = 9;
    w = (sat - 0.21) * 4.6;
  } else if (hue < 178) {
    c = 1;
    w = (sat - 0.24) * 3.8;
  } else if (hue < 210 || (hue < 220 && sat < 0.65)) {
    c = 7;
    w = (sat - 0.19) * 3.8;
  } else if (hue < 254) {
    c = 4;
    w = (sat - 0.32) * 3.3;
  } else if (hue < 308) {
    c = 2;
    w = (sat - 0.3) * 3.9;
  } else if (hue < 346 && sat < 0.78) {
    c = 10;
    w = (sat - 0.25) * 3.6;
  } else {
    c = 5;
    w = (sat - 0.39) * 3.5;
  }
  if (w < 0.1) return 15;
  if (c === 4 && sat < 0.6) w *= 0.65;
  if ((c === 10 && hue > 341) || (c === 7 && hue > 210) || (c === 5 && hue > 341 && hue < 350)) w *= 0.75;
  return (Math.round(255 * clip01(w) * clip01((chroma - 5) / 55)) << 8) | c;
}

// Seven chromatic groups vote in integral images. White, grey and cream
// are retained for reading, but cannot localise a puzzle against a shirt.
const flags = new Int8Array([-1, 0, 1, 2, 3, 4, -1, 3, 5, 0, 6, -1, -1, -1, -1, -1]);
/** Compare a candidate square to the surrounding ring. Prefer more
 * distinct sticker colours and suppress large, uniformly coloured logos. */
export function area(obs: Observation, previous?: Region, referenceDiameter?: number): Region {
  const { width: W, height: H, ink } = obs;
  const step = Math.max(1, Math.round(Math.max(W, H) / 140));
  const w = Math.floor(W / step),
    h = Math.floor(H / step),
    stride = w + 1,
    n = stride * (h + 1);
  const plane = new Float32Array(n * 7);
  const sums = new Float32Array(7);
  for (let y = 0; y < h; y++) {
    sums.fill(0);
    for (let x = 0; x < w; x++) {
      const code = ink[(y * step + (step >> 1)) * W + x * step + (step >> 1)],
        channel = flags[code & 15];
      if (channel >= 0) sums[channel] += (code >> 4) / 15;
      for (let k = 0, i = (y + 1) * stride + x + 1; k < 7; k++, i += n) plane[i] = plane[i - stride] + sums[k];
    }
  }
  const weights = sums.map((_, i) =>
    Math.min(1, Math.max(0.12, (w * h * 0.033) / Math.max(1, plane[(i + 1) * n - 1]))),
  );
  const side = Math.min(w, h);
  const region: Region = { x: W / 2, y: H / 2, size: side * step * 0.4, confidence: 0 };
  let best = 0;
  for (let scale = Math.max(4, side * 0.05); scale <= side * 0.64; scale *= 1.2) {
    const r = Math.round(scale),
      d = r * 2 * step;
    if (referenceDiameter && (d < 0.56 * referenceDiameter || d > 1.32 * referenceDiameter)) continue;
    const stride = Math.max(1, Math.round(r * 0.31)),
      t = Math.round(r * 1.5),
      a = 4 * r * r;
    for (let y = r; y <= h - r; y += stride) {
      const top = (y - r) * (w + 1),
        bottom = (y + r) * (w + 1),
        upper = Math.max(0, y - t) * (w + 1),
        lower = Math.min(h, y + t) * (w + 1);
      for (let x = r; x <= w - r; x += stride) {
        const left = x - r,
          right = x + r,
          outerLeft = Math.max(0, x - t),
          outerRight = Math.min(w, x + t);
        let mass = 0,
          ring = 0,
          rich = 0;
        for (let k = 0, p = 0; k < 7; k++, p += n) {
          const value =
            plane[p + bottom + right] -
            plane[p + top + right] -
            plane[p + bottom + left] +
            plane[p + top + left];
          const all =
            plane[p + lower + outerRight] -
            plane[p + upper + outerRight] -
            plane[p + lower + outerLeft] +
            plane[p + upper + outerLeft];
          const share = (weights[k] * value) / a;
          mass += share;
          ring += ((all - value) * weights[k]) / a;
          rich += Math.sqrt(Math.max(0, share));
        }
        if (mass < 0.055) continue;
        const center = (x - w * 0.5) ** 2 + (y - h * 0.5) ** 2;
        let score =
          (mass + 0.28 * rich - 0.5 * ring) *
          Math.pow(r / side, 0.4) *
          (1 - 0.6 * Math.min(0.8, center / (side * side)));
        if (referenceDiameter) score *= 1 - 0.5 * Math.abs(d / referenceDiameter - 0.85);
        if (previous) {
          const shift =
            Math.sqrt((x * step - previous.x) ** 2 + (y * step - previous.y) ** 2) / (previous.size + 1);
          score *= 1 + 0.34 * Math.max(0, 1 - shift / 0.65);
        }
        if (score <= best) continue;
        best = score;
        region.x = x * step;
        region.y = y * step;
        region.size = d * 1.19;
        region.confidence = clip01(best * 2.4);
      }
    }
  }
  return region;
}
export function minxFrame(frame: PixelFrame) {
  return measureFrame(frame, 384, minxColor);
}
