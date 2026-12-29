import type { PixelFrame } from './types';
import type { Region } from './pixels';
import { createNetwork } from './locator-network';
import model from './locator-weights.generated.json';

/** One coarse hypothesis in source pixels. x and y are the projected local
 * origin. size is the longer of the two silhouette extents, not a face width.
 * confidence is an objectness score, not a likelihood of a correct solve. */
export type PuzzleLocation = Region;

const side = model.width;
const cells = side / model.stride;
const infer = createNetwork(model);

/** Only uses the current RGB frame. Multiple scales share a single dense
 * output. Nearby peaks vote on one object without averaging separate cubes. */
export function locatePuzzle(frame: PixelFrame): PuzzleLocation | undefined {
  return locatePuzzleCandidates(frame, 1, .45)[0];
}

/** Secondary locations are proposals for independent geometric verification.
 * One inference provides all peaks even if the top one is a shirt graphic. */
export function locatePuzzleCandidates(frame: PixelFrame, limit = 3, minimum = .25): PuzzleLocation[] {
  if (frame.width < 2 || frame.height < 2 || frame.data.length !== frame.width * frame.height * 4 ||
      !(limit >= 1 && minimum > 0 && minimum <= 1)) return [];
  const scale = Math.max(frame.width, frame.height) / side;
  const left = (side - frame.width / scale) / 2, top = (side - frame.height / scale) / 2;
  const values = infer(frame, scale, left, top);
  const stride = (cells + 2) * 4;
  const threshold = Math.log(minimum / (1 - minimum));
  const peaks: {row: number; col: number; peak: number}[] = [];
  for (let y = 0; y < cells; y++) for (let x = 0; x < cells; x++) {
    const at = (y + 1) * stride + (x + 1) * 4;
    const peak = values[at];
    if (peak < threshold) continue;
    let maximum = true;
    for (let j = Math.max(0, y - 1); j <= Math.min(y + 1, cells - 1); j++) {
      for (let i = Math.max(0, x - 1); i <= Math.min(x + 1, cells - 1); i++) {
        if (values[(j + 1) * stride + (i + 1) * 4] > peak) maximum = false;
      }
    }
    if (maximum) peaks.push({row: y, col: x, peak});
  }
  const proposals: PuzzleLocation[] = [];
  for (const {row, col, peak} of peaks.sort((a,b) => b.peak - a.peak)) {
    const p = vote(values, row, col, peak, left, top, scale);
    if (p.x >= 0 && p.x < frame.width && p.y >= 0 && p.y < frame.height &&
        p.size >= 4 && p.size <= Math.max(frame.width, frame.height) * 1.35 &&
        !proposals.some(q => Math.hypot(p.x - q.x, p.y - q.y) < .45 * Math.max(p.size, q.size))) {
      proposals.push(p);
    }
    if (limit === 1 || proposals.length >= Math.floor(limit)) break;
  }
  return proposals;
}

function vote(values: Float32Array, row: number, col: number, peak: number, left: number, top: number, scale: number) {
  const confidence = 1 / (1 + Math.exp(-peak));
  let sx = 0, sy = 0, extent = 0, sum = 0;
  for (let y = Math.max(row - 1, 0); y <= Math.min(row + 1, cells - 1); y++) {
    for (let x = Math.max(col - 1, 0); x <= Math.min(col + 1, cells - 1); x++) {
      const i = ((y + 1) * (cells + 2) + x + 1) * 4;
      const weight = Math.exp(values[i] - peak);
      if (weight < .15) continue;
      sum += weight;
      sx += weight * (x + .5 + values[i + 1]);
      sy += weight * (y + .5 + values[i + 2]);
      extent += weight * values[i + 3];
    }
  }
  const x = (sx / sum * model.stride - left) * scale;
  const y = (sy / sum * model.stride - top) * scale;
  const size = model.base * Math.exp(extent / sum) * scale;
  return {x, y, size, confidence};
}
