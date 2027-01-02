import type { Camera } from './camera';
import { bridge } from './steady';
import type { Track } from './survey';
import { center, dist, position, square } from './tracking';
import { clip, round } from './vision';

type Read = (i: number) => Uint8Array;
export type Held = Track & { hold: { lastStill: number; origin: number[] } };
export function openingPatch(view: Track) {
  const { width, height, fps } = view.source;
  const count = Math.min(view.boxes.length, round(fps * 7));
  const c = center(view.boxes.slice(0, count).map(position));
  const side = Math.min(width, height, 2 * Math.trunc(3 * view.medianWidth)),
    edge = Math.min(640, side);
  if (side < 48 || count * edge * edge * 3 > 1024 ** 3) return;
  const [x, y] = [width, height].map((limit, k) => Math.floor(clip(c[k] - side / 2, 0, limit - side) / 2) * 2);
  return { x, y, side, edge, count };
}

// Sample the six colour likelihoods at a prospective sticker centre. The
// fine pass visits only the confirmed orientation, so cache only touched cells.
function voter(hsv: Uint8Array, w: number, radius: number) {
  const hues = [0, 60, 30, 15, 110],
    spread = [7, 16, 8, 7, 17];
  const cache = new Map<number, number>();
  return (x: number, y: number, label: number) => {
    const index = (y * w + x) * 6 + label;
    const seen = cache.get(index);
    if (seen !== undefined) return seen;
    let sum = 0;
    const reflect = (v: number) => (v < 0 ? -v : v >= w ? 2 * (w - 1) - v : v);
    for (let j = y - radius; j <= y + radius; j++)
      for (let i = x - radius; i <= x + radius; i++) {
        const k = (reflect(j) * w + reflect(i)) * 3,
          h = hsv[k],
          s = hsv[k + 1],
          v = hsv[k + 2];
        const d = Math.abs(h - hues[label - 1]);
        const score = label
          ? clip(2 - Math.min(d, 180 - d) / spread[label - 1]) * clip((s - 36) / 90)
          : clip((v - 125) / 84) * (1 - clip((s - 22) / 52));
        sum += score * clip((v - 55) / 75);
      }
    const score = sum / (2 * radius + 1) ** 2;
    cache.set(index, score);
    return score;
  };
}
function grid(x: number, y: number, side: number, tilt: number) {
  const c = Math.cos(tilt) * side,
    s = Math.sin(tilt) * side;
  return Array.from({ length: 16 }, (_, i) => {
    const a = ((i % 4) + 0.5) / 4 - 0.5,
      b = ((i >> 2) + 0.5) / 4 - 0.5;
    return [round(x + c * a - s * b), round(y + s * a + c * b)];
  });
}
function detect(
  camera: Camera,
  read: Read,
  count: number,
  initial: number[],
  side: number,
  unit: number,
  fps: number,
  prior: number[],
) {
  if (count < fps * 0.55 || initial.length !== 96 || unit < 16) return;
  const { images } = camera;
  let faces = Array.from({ length: 6 }, (_, i) => initial.slice(i * 16, i * 16 + 16));
  const templates: number[][] = [];
  for (let i = 0; i < 4; i++) {
    templates.push(...faces);
    faces = faces.map((p) => p.map((_, j) => p[4 * (j % 4) + 3 - (j >> 2)]));
  }
  const ratio = 16 / unit,
    w = round(side * ratio),
    stride = Math.max(1, round(fps * 0.22));
  const [left, top] = prior.map((c) => Math.max(0, Math.trunc(c * ratio - 24.8)));
  const [right, bottom] = prior.map((c) => Math.min(w, Math.trunc(c * ratio + 24.8)));
  for (let sample = stride; sample < count - stride; sample += stride) {
    const image = read(sample),
      small = images.resize(image, side, side, w, w);
    const vote = voter(images.convert(small, w, images.cv.COLOR_BGR2HSV), w, 1);
    let score = 0,
      best: number[] = [],
      which = 0;
    for (let k = 0; k < 7; k++)
      for (let angle = -45; angle < 45; angle += 15) {
        const size = (0.52 + 0.1 * k) * unit,
          radians = (angle * Math.PI) / 180,
          points = grid(0, 0, size * ratio, radians);
        const [mx, my] = [0, 1].map((c) => Math.max(...points.map((p) => Math.abs(p[c]))));
        for (let y = top; y < bottom; y += 2)
          for (let x = left; x < right; x += 2) {
            if (x < mx || y < my || x >= w - mx || y >= w - my) continue;
            for (let t = 0; t < 24; t++) {
              let fit = 0;
              for (let i = 0; i < 16; i++) fit += vote(x + points[i][0], y + points[i][1], templates[t][i]);
              if (fit > score) {
                which = t;
                score = fit;
                best = [(x + 0.5) / ratio - 0.5, (y + 0.5) / ratio - 0.5, size, radians];
              }
            }
          }
      }
    if (score < 0.54 * 16) continue;
    const size = best[2],
      radius = Math.max(1, Math.trunc((0.29 * size) / 4));
    const fine = voter(images.convert(image, side, images.cv.COLOR_BGR2HSV), side, radius);
    function quality([x, y, length, angle]: number[]) {
      const points = grid(x, y, length, angle);
      if (points.some((p) => p.some((v) => v < radius || v >= side - radius))) return 0;
      return points.reduce((sum, [u, v], i) => sum + fine(u, v, templates[which][i]), 0) / 16;
    }
    let fit = quality(best);
    for (const f of [0.055, 0.028, 0.014])
      for (let j = 0; j < 4; j++) {
        const step = f * [size, size, size * 2, 2][j],
          base = best;
        for (const sign of [-1, 1]) {
          const trial = base.slice();
          trial[j] += sign * step;
          const q = quality(trial);
          if (q > fit) {
            best = trial;
            fit = q;
          }
        }
      }
    if (fit < 0.72) continue;
    const [x, y, length, angle] = best,
      points = grid(x, y, length, angle),
      r = Math.max(1, round((0.2 * length) / 4));
    if (points.some((p) => p.some((v) => v < r || v >= side - r))) continue;
    function altered(t: number) {
      const next = read(t);
      let changed = 0;
      for (const [u, v] of points) {
        let pixels = 0;
        for (let j = v - r; j <= v + r; j++)
          for (let i = u - r; i <= u + r; i++) {
            const k = (j * side + i) * 3;
            if (
              Math.max(
                Math.abs(next[k] - image[k]),
                Math.abs(next[k + 1] - image[k + 1]),
                Math.abs(next[k + 2] - image[k + 2]),
              ) > 31
            )
              pixels++;
          }
        if (pixels > 0.45 * (r * 2 + 1) ** 2) changed++;
      }
      return changed;
    }
    if ([sample - stride, sample - (stride >> 1), sample + (stride >> 1)].some((t) => altered(t) > 1)) continue;
    const wait = Math.max(2, Math.trunc(fps * 0.09)),
      changes: number[] = [];
    for (let t = sample; t < count - wait; t++) {
      while (changes.length < Math.min(count - sample, t - sample + 2 * wait))
        changes.push(altered(sample + changes.length));
      const k = t - sample;
      if (
        changes[k] < 4 ||
        changes.slice(k, k + wait).filter((v) => v >= 4).length < 0.8 * wait ||
        Math.max(...changes.slice(k, k + 2 * wait)) < 8
      )
        continue;
      while (t > sample && changes[t - sample - 1] > 1) t--;
      return { x, y, lastStill: t - 1 };
    }
  }
}

export function correctOpening(camera: Camera, view: Track, shape: string, raw: Read): Held | undefined {
  const patch = openingPatch(view);
  if (!patch) return;
  const { x, y, side, edge, count } = patch,
    offset = [x, y];
  const { images } = camera,
    { source, measurement, samples, medianWidth: unit, samplingScale: scale } = view;
  const { fps, width, height } = source;
  const read = (i: number) =>
    images.resize(images.convert(raw(i), edge, images.cv.COLOR_RGBA2BGR), edge, edge, side, side, 'linear');
  const prior = center(view.boxes.slice(0, Math.floor(count / 3)).map(position)).map((v, k) => v - offset[k]);
  const hit = detect(camera, read, count, shape.split('\n')[1].trim().split(/\s+/).map(Number), side, unit, fps, prior);
  if (!hit) return;
  const origin = [hit.x, hit.y],
    start = hit.lastStill;
  const ids = samples.map((t) => t - view.first);
  const good = ids
    .map((_, i) => i)
    .filter((i) => measurement[i][4] < 2 && measurement[i][3] >= 0.3 && ids[i] > start && ids[i] < count);
  const local = (i: number) => [0, 1].map((k) => measurement[i][k] / scale - offset[k]);
  const index = good.find(
    (i, j) =>
      j + 1 < good.length &&
      ids[good[j + 1]] - ids[i] <= fps * 0.1 &&
      dist(measurement[i], measurement[good[j + 1]]) < 0.5 * unit * scale &&
      dist(local(i), origin) < 2 * unit,
  );
  if (index === undefined || ids[index] - start > Math.min(40, fps * 0.65)) return;
  const end = ids[index],
    target = local(index);
  const gray = new Map<number, Uint8Array>();
  const path = Array.from({ length: end - start + 1 }, (_, i) => {
    gray.set(i, images.convert(read(start + i), side, images.cv.COLOR_BGR2GRAY));
    return origin.map((v, k) => v + ((target[k] - v) * i) / (end - start));
  });
  bridge(camera, gray, side, path, 0, end - start, unit);
  const pad = Math.min(round(fps * 0.2), view.boxes.length - end - 1),
    d = Math.min(width, height, round(unit * 1.8));
  const old = position(view.boxes[end]);
  const boxes = view.boxes.map((p, i) => {
    if (i > end + pad) return p;
    const t = i > end ? (i - end) / pad : 0,
      size = round(d + (p[2] - d) * t);
    const c =
      i > end
        ? position(p).map((v, k) => v + (1 - t) * (target[k] + offset[k] - old[k]))
        : path[Math.max(0, i - start)].map((v, k) => v + offset[k]);
    return square(c[0] - size / 2, c[1] - size / 2, size, width, height);
  });
  return { ...view, boxes, hold: { lastStill: start, origin: origin.map((v, k) => v + offset[k]) } };
}
