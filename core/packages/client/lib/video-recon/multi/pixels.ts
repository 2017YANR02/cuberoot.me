import type { PixelFrame } from './types';
import type { CubePoseEstimate } from './locator-pose';

export interface Region {
  x: number;
  y: number;
  size: number;
  confidence: number;
}

/** Two bytes per sample, with the video clock retained separately. Never
 * keep a decoded VideoFrame, an RGBA surface, or file metadata in search. */
export interface Observation {
  time: number;
  width: number;
  height: number;
  /** High nibble: evidence. Low nibble: palette index, 14 seam, 15 occluded. */
  ink: Uint8Array;
  light: Uint8Array;
  region?: Region;
  estimate?: CubePoseEstimate;
}
export const SEAM = 14;
export const HIDDEN = 15;
export const PIXEL_BUDGET = 56 * 1024 * 1024;

/** Budget actual image area, including the short-edge rounding in measureFrame.
 * Wide and portrait footage otherwise pay for an unused square of pixels. */
export function observationEdge(width: number, height: number, duration: number) {
  const area = PIXEL_BUDGET / (Math.ceil(duration * 30) + 3);
  const ratio = Math.min(width, height) / Math.max(width, height);
  let edge = Math.min(256, Math.floor(Math.sqrt(area / ratio)));
  while (edge * Math.max(1, Math.round(edge * ratio)) > area) edge--;
  return edge;
}

export function measureFrame(
  frame: PixelFrame, edge: number, classify: (r: number, g: number, b: number) => number, hint?: Region,
): Observation {
  const { data, width: w, height: h, time } = frame;
  const scale = Math.min(edge / Math.max(w, h), 1);
  const width = Math.max(1, Math.round(w * scale));
  const height = Math.max(1, Math.round(h * scale));
  const ink = new Uint8Array(width * height), light = new Uint8Array(ink.length);
  for (let y = 0, i = 0; y < height; y++) {
    const row = Math.floor((y + .5) * h / height) * w;
    for (let x = 0; x < width; x++, i++) {
      const k = (row + Math.floor((x + .5) * w / width)) * 4;
      const r = data[k], g = data[k + 1], b = data[k + 2];
      light[i] = (77 * r + 150 * g + 29 * b) >> 8;
      const result = data[k + 3] > 192 ? classify(r, g, b) : HIDDEN;
      ink[i] = (result & 15) | ((result >>> 8) & 240);
    }
  }
  const region = hint && { x: hint.x * scale, y: hint.y * scale, size: hint.size * scale, confidence: hint.confidence };
  return { time, width, height, ink, light, region };
}

/** Sub-pixel evidence on the nearest seam or colour transition. A light
 * sticker flank can be visible even with the opposite flank under a thumb. */
export function seamField(frame: Observation): Uint8Array {
  const { width: w, height: h, ink, light } = frame;
  const field = new Uint8Array(ink.length);
  for (let y = 1; y + 1 < h; y++) {
    for (let i = y * w + 1, end = (y + 1) * w - 1; i < end; i++) {
      const dx = light[i + 1] - light[i - 1], dy = light[i + w] - light[i - w];
      const contrast = Math.max(Math.abs(dx), Math.abs(dy));
      const ridge = Math.max(light[i - 1] + light[i + 1], light[i - w] + light[i + w]) - 2 * light[i];
      const change = (ink[i - 1] & 15) !== (ink[i + 1] & 15) || (ink[i - w] & 15) !== (ink[i + w] & 15);
      field[i] = Math.min(255, Math.max(contrast * 1.35 + (change ? 64 : 0), ridge * 1.6, (ink[i] & 15) === SEAM ? 110 : 0));
    }
  }
  return field;
}

export function smoothField(field: Uint8Array, width: number, radius: number) {
  const dest = new Uint8Array(field.length);
  const temp = new Uint8Array(field.length);
  const n = 2 * radius + 1, h = field.length / width;
  for (let row = 0; row < field.length; row += width) {
    let v = 0;
    for (let x = -radius; x < width; x++) {
      if (x + radius < width) v += field[row + x + radius];
      if (x > radius) v -= field[row + x - radius - 1];
      if (x >= 0) temp[row + x] = (v + radius) / n;
    }
  }
  for (let x = 0; x < width; x++) {
    let v = 0;
    for (let y = -radius; y < h; y++) {
      if (y + radius < h) v += temp[(y + radius) * width + x];
      if (y > radius) v -= temp[(y - radius - 1) * width + x];
      if (y >= 0) dest[y * width + x] = (v + radius) / n;
    }
  }
  return dest;
}

/** Frame-to-frame change at the location of active stickers. Static logos
 * elsewhere in the scene, and common skin-on-skin motion, get no vote. */
export function imageChange(a: Observation, b: Observation, roi: Region) {
  const { width: w, height: h } = a;
  if (b.width !== w || b.height !== h) return 0;
  const x0 = Math.max(0, Math.floor(roi.x - roi.size / 2)), x1 = Math.min(w, Math.ceil(roi.x + roi.size / 2));
  const y0 = Math.max(0, Math.floor(roi.y - roi.size / 2)), y1 = Math.min(h, Math.ceil(roi.y + roi.size / 2));
  let sum = 0, area = 0;
  const stride = Math.max(1, Math.round(roi.size / 88));
  for (let y = y0; y < y1; y += stride) for (let x = x0; x < x1; x += stride) {
    const i = y * w + x, c = a.ink[i] & 15, d = b.ink[i] & 15;
    if (c >= SEAM && d >= SEAM) continue;
    const change = Math.abs(a.light[i] - b.light[i]);
    sum += (c === d ? 0 : c >= SEAM || d >= SEAM ? .35 : .75) + Math.min(.45, change / 240);
    area++;
  }
  return sum / Math.max(1, area);
}
