import { createColorModel } from './color-model';
import type { Vec3 } from './geometry';
import type { CubePoseEstimate } from './locator-pose-estimator';
import { polyGeometry } from './poly-geometry';
import { facing, project, type CameraPose } from './projection';
import type { PixelFrame } from './types';

export const fto = polyGeometry('fto');
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export interface FtoFrame extends PixelFrame {
  seed?: CubePoseEstimate;
}

/** Keep a bounded, downscaled copy. Decoder surfaces and native-resolution
 * frames never escape add(). */
export function sampleFto(frame: PixelFrame, edge: number, seed?: CubePoseEstimate): FtoFrame {
  const { width: w, height: h, data: source, time } = frame;
  const scale = Math.min(1, edge / Math.max(w, h));
  const width = Math.round(w * scale), height = Math.round(h * scale);
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0, p = 0; y < height; y++) {
    const row = Math.min(h-1, Math.floor((y+.5)/scale)) * w;
    for (let x = 0; x < width; x++) {
      const i = (row + Math.min(w-1, Math.floor((x+.5)/scale))) * 4;
      data[p++] = source[i]; data[p++] = source[i+1]; data[p++] = source[i+2]; data[p++] = source[i+3];
    }
  }
  return { width, height, data, time, seed: seed && {
    ...seed, x: seed.x * scale, y: seed.y * scale, scale: seed.scale * scale,
  } };
}

let model: ReturnType<typeof createColorModel> | undefined;
/** Dark green and dark blue can be classed as seams under a cast shadow.
 * Test chromaticity as well as brightness. Grey plastic and fingertips
 * overlap substantially in RGB, so neutral votes have limited weight. */
function classify(r: number, g: number, b: number, white: number) {
  const high = Math.max(r,g,b), low = Math.min(r,g,b);
  // White caps can sit below the trained grey centroid under overhead
  // shadows. The neutral face on stickerless FTOs is also often black.
  if (high-low < high*.19 && r < g*1.15) {
    if (high > white) return (high > 150 ? 225 : 142)*256;
    if (white > 118 && high > 80) return 166 * 256 + 6;
  }
  model ??= createColorModel(fto.palette);
  const value = model(r, g, b), label = value & 255;
  if (label < 8 && (value >> 8) > 145) return value;
  if (g > r + 14 && g > b + 12 && g > 33) return 200 * 256 + 2;
  if (b > g + 16 && b > r + 19 && g > r - 7 && b > 43) return 188 * 256 + 4;
  if (b > g + 16 && r > g + 14 && b > r * .9 && b > 38) return 170 * 256 + 1;
  if (high > 17 && high < 79 && high - low < 7 + high * .24) return 110 * 256 + 6;
  if (high > 148 && high - low < high * .14) return 144 * 256;
  return value;
}

const taps = fto.slots.map(({ center, vertices }) => [center, ...vertices.flatMap(v =>
  [.44, -.24].map((u): Vec3 => [
    center[0] + (v[0] - center[0]) * u,
    center[1] + (v[1] - center[1]) * u,
    center[2] + (v[2] - center[2]) * u,
  ]))]);

export interface FtoReading {
  /** Unknown and occluded slots have zero weight. */
  ink: Uint8Array;
  weight: Float32Array;
  total: number;
}

/** Read only the interior of each projected triangle and suppress mixed
 * samples. An invisible cap contributes no evidence in either direction. */
export function readFto(frame: PixelFrame, pose: CameraPose, white = 118): FtoReading {
  const { width, height, data } = frame;
  const ink = new Uint8Array(72), weight = new Float32Array(72);
  const votes = new Float32Array(8);
  let total = 0;
  for (let k = 0; k < 72; k++) {
    const { center, normal } = fto.slots[k];
    const face = facing(pose, center, normal);
    if (face < .04) continue;
    votes.fill(0);
    let sum = 0;
    for (const point of taps[k]) {
      const [x, y] = project(pose, point);
      if (x < 0 || x >= width || y < 0 || y >= height) continue;
      const i = ((y|0) * width + (x|0)) * 4;
      if (data[i+3] < 160) continue;
      const value = classify(data[i], data[i+1], data[i+2], white);
      const label = value & 255;
      if (label >= 8) continue;
      const vote = (value >> 8) / 255;
      votes[label] += vote;
      sum += vote;
    }
    let best = 0;
    for (let c = 1; c < 8; c++) if (votes[c] > votes[best]) best = c;
    const strength = Math.max(0, (1.75 * votes[best] - .75 * sum) / 7);
    if (strength < .16) continue;
    ink[k] = best;
    weight[k] = strength * Math.min(1, face * 2.4);
    total += weight[k];
  }
  return { ink, weight, total };
}
