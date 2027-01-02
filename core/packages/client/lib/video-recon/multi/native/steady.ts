import { clip, quantile, round } from './vision';
import { center, dist, square } from './tracking';
import type { Camera } from './camera';
import type { Recording } from './source';

function flowDelta(camera: Camera, prev: Uint8Array, cur: Uint8Array, width: number, p: number[], unit: number) {
  const { images, kernel } = camera,
    { cv } = images;
  const height = prev.length / width;
  const [x, y] = p.map((v, k) => round(clip(v - unit * 1.5, 0, Math.max(0, (k ? height : width) - 3 * unit))));
  const w = Math.min(width - x, round(unit * 3)),
    h = Math.min(height - y, round(unit * 3));
  if (Math.min(w, h) < 8) return;
  function patch(data: Uint8Array) {
    const out = new Uint8Array(w * h);
    for (let j = 0; j < h; j++) {
      const i = (j + y) * width + x;
      out.set(data.subarray(i, i + w), j * w);
    }
    return out;
  }
  const before = patch(prev);
  const points = kernel.run(
    'corners',
    before,
    new Float32Array(121),
    w,
    h,
    round(p[0] - x),
    round(p[1] - y),
    round(unit * 0.45),
  );
  const n = points[0];
  if (n < 4) return;
  return images.using((mat) => {
    const a = mat(before, w, h, cv.CV_8UC1),
      b = mat(patch(cur), w, h, cv.CV_8UC1);
    const key = mat(points.subarray(1, 1 + n * 2), 1, n, cv.CV_32FC2);
    const shifted = mat(),
      ok = mat(),
      err = mat(),
      reverse = mat(),
      good = mat(),
      res = mat();
    const win = { width: 21, height: 21 },
      criteria = { type: 3, maxCount: 14, epsilon: 0.04 };
    cv.calcOpticalFlowPyrLK(a, b, key, shifted, ok, err, win, 2, criteria);
    cv.calcOpticalFlowPyrLK(b, a, shifted, reverse, good, res, win, 2, criteria);
    const [q, r, e, f] = [shifted, reverse, err, res].map((v) => new Float32Array(v.data.slice().buffer));
    const shifts: number[][] = [];
    for (let j = 0; j < n; j++) {
      const k = j * 2,
        u = points[k + 1],
        v = points[k + 2];
      if (ok.data[j] && good.data[j] && e[j] < 36 && f[j] < 36 && Math.hypot(r[k] - u, r[k + 1] - v) < 1.8)
        shifts.push([q[k] - u, q[k + 1] - v]);
    }
    if (shifts.length < 4) return;
    const move = center(shifts);
    if (Math.hypot(...move) <= unit * 0.63) return move;
  });
}

// Blend independent forward and reverse predictions only inside short gaps.
export function bridge(
  camera: Camera,
  gray: Map<number, Uint8Array>,
  width: number,
  path: number[][],
  first: number,
  last: number,
  unit: number,
) {
  const forward: number[][] = [];
  let accepted = 0;
  function advance(p: number[], i: number, j: number) {
    const shift = flowDelta(camera, gray.get(i)!, gray.get(j)!, width, p, unit);
    return p.map((v, k) => v + (shift ? shift[k] : path[j][k] - path[i][k]));
  }
  forward[first] = path[first];
  for (let j = first + 1; j < last; j++) forward[j] = advance(forward[j - 1], j - 1, j);
  let back = path[last];
  for (let j = last - 1; j > first; j--) {
    back = advance(back, j + 1, j);
    const t = (j - first) / (last - first);
    const rough = back.map((v, k) => forward[j][k] * (1 - t) + v * t);
    if (dist(rough, path[j]) < 1.1 * unit) {
      path[j] = rough.map((v, k) => v * 0.86 + path[j][k] * 0.14);
      accepted++;
    }
  }
  return accepted;
}

export async function stabilize(
  camera: Camera,
  source: Recording,
  raw: { measured: number[][]; frameCount: number; fps: number },
) {
  const { width, height } = source,
    rows = raw.measured,
    frames = rows.length;
  if (
    raw.fps !== 25 ||
    frames !== raw.frameCount ||
    frames !== source.times.length ||
    rows.some((r) => r.length < 5 || !r.every(Number.isFinite))
  )
    throw Error('Invalid clip geometry');
  const good = rows.map((p) => p[4] < 2 && p[3] >= 0.16 && p[2] >= 4);
  const trusted = rows.map((_, i) => i).filter((i) => good[i]);
  if (trusted.length < frames * 0.12)
    return { skipped: 'insufficient detector support', frames, trusted: trusted.length };
  const unit = quantile(trusted.map((i) => rows[i][2])),
    side = clip(round(0.9 * unit) * 2, 8, Math.min(width, height));
  let at = 0;
  const measured = rows.map((row, i) => {
    while (at + 1 < trusted.length && trusted[at + 1] <= i) at++;
    const a = trusted[at],
      b = trusted[at + 1] ?? a,
      t = i <= a || a === b ? 0 : (i - a) / (b - a);
    return row.map((v, k) => (k >= 3 ? v : rows[a][k] + t * (rows[b][k] - rows[a][k])));
  });
  const path = measured.map((p) => p.slice(0, 2));
  const gaps = trusted
    .slice(1)
    .map((b, i) => [trusted[i], b])
    .filter(([a, b]) => b - a > 1 && b - a <= 40);
  let blended = 0,
    gap = 0,
    wanted = gaps[0]?.[0];
  if (gaps.length) {
    const gray = new Map<number, Uint8Array>();
    for await (const frame of source.frames(undefined, undefined, (i) => i === wanted)) {
      const { images } = camera;
      const bgr = images.convert(frame.data, width, images.cv.COLOR_RGBA2BGR);
      const image = images.convert(bgr, width, images.cv.COLOR_BGR2GRAY);
      gray.set(wanted, image);
      if (wanted !== gaps[gap][1]) {
        wanted++;
        continue;
      }
      blended += bridge(camera, gray, width, path, gaps[gap][0], wanted, unit);
      gray.clear();
      if (++gap === gaps.length) break;
      if (gaps[gap][0] === wanted) {
        gray.set(wanted, image);
        wanted++;
      } else wanted = gaps[gap][0];
    }
    if (gap !== gaps.length) throw Error('Missing gap frames');
  }
  const boxes = path.map(([x, y], i) => {
    measured[i][0] = round(x * 1e4) / 1e4;
    measured[i][1] = round(y * 1e4) / 1e4;
    measured[i][2] = round(measured[i][2] * 1e4) / 1e4;
    return square(x - side / 2, y - side / 2, side, width, height);
  });
  return { report: { frames, trusted: trusted.length, blended, side }, clip: { ...raw, boxes, measured, size: 256 } };
}
