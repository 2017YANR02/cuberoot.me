import type { GridFrame } from './grid-observation';
import { follow, type OpenAnchor } from './grid-open-locate';

/** Ignore the colours of a static banner, timer or second puzzle.
 * Keep the patch occupied by the puzzle in the source frame, as the user
 * may hold it there for several frames without moving every layer.
 * Use this reduced image only to propose poses. The exact sticker pass
 * always reads the original frames. */
export function movingForeground(frames: GridFrame[], anchor: OpenAnchor) {
  const reference = frames[anchor.index];
  const { x, y, scale } = anchor.pose;
  const radius = 1.8 * scale;
  const active = frames.map((frame, i) => {
    if (i <= anchor.index) return frame;
    const { width, height, light } = frame, ink = frame.ink.slice();
    for (let v = 0, p = 0; v < height; v++) for (let u = 0; u < width; u++, p++) {
      const c = ink[p] & 15;
      if (c >= 6 || (Math.abs(u - x) < radius && Math.abs(v - y) < radius)) continue;
      if (c === (reference.ink[p] & 15) && Math.abs(light[p] - reference.light[p]) < 60) ink[p] = 15;
    }
    return { ...frame, ink };
  });
  const regions = anchor.regions.slice();
  follow(active, regions, anchor.index, scale * 3);
  return { frames: active, anchor: { ...anchor, regions } };
}

interface Sample {
  x: number;
  y: number;
  label: number;
  weight: number;
}

/** Short range optical flow on visible colour patches. Sample a coarse
 * grid first, then refine the translation around the best match. Hands and
 * missing pixels neither support nor contradict a displacement. */
function displacement(
  a: GridFrame, b: GridFrame, x: number, y: number, size: number, vx: number, vy: number,
) {
  const { width, height } = a, half = .64 * size;
  const points: Sample[] = [], step = Math.max(2, Math.round(size / 20));
  for (let j = Math.max(0, Math.round(y - half)); j < Math.min(height, y + half); j += step) {
    for (let k = Math.max(0, Math.round(x - half)); k < Math.min(width, x + half); k += step) {
      const code = a.ink[k + j * width];
      if ((code & 15) >= 6 || code <= 48) continue;
      const weight = Math.max(.15, 1.3 - ((x - k) ** 2 + (y - j) ** 2) / (half * half));
      points.push({ x: k, y: j, label: code & 15, weight: weight * (code >>> 4) / 15 });
    }
  }
  const mass = 1 + points.reduce((sum, p) => sum + p.weight, 0);
  let best = -Infinity, dx = 0, dy = 0;
  function consider(ax: number, ay: number) {
    let score = 0;
    for (let t = 0; t < points.length; t++) {
      const p = points[t], i = p.x + ax, j = p.y + ay;
      if (i < 0 || i >= width || j < 0 || j >= height) continue;
      const v = b.ink[i + j * width], label = v & 15;
      if (label >= 6) continue;
      const warm = (label === 4 && p.label === 1) || (label === 1 && p.label === 4);
      score += p.weight * (v >>> 4) / 15 * (label === p.label ? 1 : warm ? .18 : -.5);
    }
    score /= mass;
    score -= .17 * ((ax - .83 * vx) ** 2 + (ay - .83 * vy) ** 2) / (size * size);
    if (score > best) { best = score; dx = ax; dy = ay; }
  }
  const stride = Math.max(2, Math.round(.055 * size));
  const ax = Math.round(.65 * vx), ay = Math.round(.65 * vy);
  consider(0, 0);
  consider(Math.round(vx), Math.round(vy));
  for (let j = -9; j <= 9; j++) for (let k = -9; k <= 9; k++) consider(ax + stride * k, ay + stride * j);
  const x0 = dx, y0 = dy;
  for (let j = -2; j <= 2; j++) for (let k = -2; k <= 2; k++) consider(x0 + k, y0 + j);
  return { dx, dy, confidence: best };
}

/** Track the translation through a pickup. Correct small cumulative
 * errors from the detector. Ignore a competing detection far from the
 * moving colours, especially when the puzzle is covered by a hand. */
export function followLift(frames: GridFrame[], anchor: OpenAnchor): OpenAnchor {
  const { pose, index } = anchor, regions = anchor.regions.slice();
  let x = pose.x, y = pose.y, vx = 0, vy = 0;
  for (let i = index + 1; i < frames.length; i++) {
    const raw = regions[i];
    const size = pose.scale * 3 * Math.max(.66, Math.min(1.1, 1 + .62 * (y - pose.y) / frames[i].height));
    const { dx, dy, confidence } = displacement(frames[i - 1], frames[i], x, y, size, vx, vy);
    const factor = confidence > .035 ? 1 : Math.max(.2, confidence * 25);
    vx = factor * dx + (1 - factor) * .72 * vx;
    vy = factor * dy + (1 - factor) * .72 * vy;
    x += vx;
    y += vy;
    const error = Math.hypot(raw.x - x, raw.y - y) / size;
    const gain = error <= .5 ? .29 : error <= .8 ? .08 : .01;
    x = Math.min(frames[i].width - 1, Math.max(0, x + gain * (raw.x - x)));
    y = Math.min(frames[i].height - 1, Math.max(0, y + gain * (raw.y - y)));
    regions[i] = { ...raw, x, y };
  }
  return { ...anchor, regions };
}
