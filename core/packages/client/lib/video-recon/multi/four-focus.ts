import type { PixelFrame } from './types';
import { gridRGB } from './grid-observation';

type Spot = { time: number; x: number; y: number; size: number; q: number };
const median = (v: number[]) => v.slice().sort((a, b) => a - b)[v.length >> 1];
const limit = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const dist = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.y - b.y);

// Locate a moving cluster of several strongly coloured sticker boundaries.
// Work in the preview raster; neither the initial scramble nor a solution is used.
export function createFocusPilot() {
  let width = 0,
    height = 0,
    prior: Uint8Array | undefined;
  const paths: Spot[][] = [];
  let map: Int32Array;
  function add({ time, width: w, height: h, data }: PixelFrame, still = false) {
    if (still) prior = undefined;
    if (!width) {
      width = w;
      height = h;
      map = new Int32Array(7 * (w + 1) * (h + 1));
    }
    if (width !== w || height !== h || Math.max(w, h) > 384) throw Error('invalid preview');
    const curr = new Uint8Array(w * h);
    const step = (w + 1) * 7,
      totals = new Int32Array(7);
    for (let y = 0; y < h; y++) {
      totals.fill(0);
      for (let x = 0, i = y * w, j = (y + 1) * step + 7; x < w; x++, i++, j += 7) {
        const r = data[4 * i],
          g = data[4 * i + 1],
          b = data[4 * i + 2],
          code = gridRGB(r, g, b);
        const k = code & 15;
        const confident = k > 0 && k < 6 && code >>> 8 >= 96 && Math.min(r, g, b) < 0.75 * Math.max(r, g, b);
        curr[i] = confident ? k : 0;
        if (confident) {
          const motion = prior && k !== prior[i] ? 4 : 1;
          totals[k - 1] += motion;
          if (prior && k !== prior[i]) totals[5]++;
          const a = x > 1 && curr[i - 2],
            c = y > 1 && curr[i - 2 * w];
          if ((a && a !== k) || (c && c !== k)) totals[6] += motion;
        }
        for (let k = 0; k < 7; k++) map[j + k] = map[j - step + k] + totals[k];
      }
    }
    const first = !prior;
    prior = curr;
    const possible: Spot[] = [];
    for (const side of [12, 16, 21, 27, 35, 46, 60, 78, 102, 134, 174]) {
      if (side > Math.min(w, h)) break;
      const stride = Math.max(2, Math.round(side / 5)),
        area = side * side;
      const top = Math.round(area * 0.48),
        norm = 1 / Math.pow(side, 1.32);
      for (let y = 0; y <= h - side; y += stride) {
        for (let x = 0; x <= w - side; x += stride) {
          const a = y * step + x * 7,
            b = a + side * 7,
            c = a + side * step,
            d = c + side * 7;
          const active = map[d + 5] - map[b + 5] - map[c + 5] + map[a + 5];
          if (!first && active < area * 0.066) continue;
          const borders = map[d + 6] - map[b + 6] - map[c + 6] + map[a + 6];
          if (borders < (first ? 0.016 : 0.042) * area) continue;
          let largest = 0,
            sum = 0,
            n = 0;
          for (let k = 0; k < 5; k++) {
            const v = Math.min(top, map[d + k] - map[b + k] - map[c + k] + map[a + k]);
            if (v > area * (first ? 0.025 : 0.06)) n++;
            largest = Math.max(v, largest);
            sum += v;
          }
          if (n < 3) continue;
          const q =
            (sum - 0.78 * largest) * norm * Math.min(1.25, 0.65 + borders / (area * 0.5)) * (0.7 + 0.08 * n);
          possible.push({ time, x: x + side / 2, y: y + side / 2, size: side, q });
        }
      }
    }
    const best: Spot[] = [];
    for (const s of possible.sort((a, b) => b.q - a.q)) {
      if (best.length && s.q < 0.4 * best[0].q) break;
      if (best.every((t) => dist(t, s) > 0.79 * Math.max(t.size, s.size))) best.push(s);
      if (best.length === 3) break;
    }
    paths.push(best);
  }
  function summarize() {
    const all = paths.flat();
    if (!all.length) return;
    const modes = all
      .map((p) => {
        const near = paths
          .map((points) =>
            points.find(
              (t) => dist(t, p) < 1.65 * Math.sqrt(t.size * p.size) && Math.abs(Math.log(t.size / p.size)) < 0.77,
            ),
          )
          .filter(Boolean) as Spot[];
        const score = near.reduce((a, t) => a + Math.min(10, t.q) / (1 + (0.32 * dist(t, p)) / t.size), 0);
        return { p, near, score };
      })
      .sort((a, b) => b.score - a.score);
    const { near, score, p } = modes[0];
    const scale = median(near.map((t) => t.size));
    const runner = modes.find((m) => dist(m.p, p) > 3 * scale);
    const distractor = (runner?.score ?? 0) / score;
    const coverage = near.length / paths.length;
    const strength = median(near.map((t) => t.q));
    const center = { x: median(near.map((t) => t.x)), y: median(near.map((t) => t.y)) };
    const response = { center, scale, distractor, coverage, strength, width, height, samples: paths.length };
    return response;
  }
  return { add, summarize, paths };
}

// Keep a constant viewport. A rapidly moving crop can turn the background
// into a second source of motion. Include a small safety margin around
// outlying positions when moves begin or the puzzle lands on the table.
export function focusBox(pilot: ReturnType<typeof createFocusPilot>) {
  const info = pilot.summarize();
  if (!info) return;
  const { scale, center, coverage, samples, strength, distractor, width, height } = info;
  const edge = Math.max(width, height);
  if (samples < 12 || coverage < 0.46 || distractor > 0.6 || strength < 3.8 || scale > edge * 0.142 || scale < 10)
    return;
  const radius = scale * 1.35;
  const reliable = pilot.paths.map((list) =>
    list.find(
      (t) =>
        Math.abs(Math.log(t.size / scale)) < 0.82 &&
        Math.hypot(t.x - center.x, t.y - center.y) < 4.1 * radius &&
        t.q >= strength * 0.37,
    ),
  );
  const active = reliable.filter(
    (v, i, a) => v && a.some((w, j) => w && j !== i && Math.abs(j - i) <= 3 && dist(v, w) < 1.7 * radius),
  ) as Spot[];
  if (!active.length) return;
  function axis(key: 'x' | 'y', limitValue: number) {
    const v = active.map((s) => s[key]);
    const min = Math.min(...v),
      max = Math.max(...v);
    const margin = radius * 0.77;
    return {
      size: Math.min(limitValue, Math.max(4.1 * radius, max - min + 2 * margin)),
      min: min - margin,
      max: max + margin,
    };
  }
  const sx = axis('x', width),
    sy = axis('y', height);
  const extent = Math.min(edge, Math.max(sx.size, sy.size));
  if (extent > edge * 0.76) return;
  function span(c: number, s: typeof sx, full: number) {
    const size = Math.min(extent, full),
      near = limit(c - size / 2, s.max - size, s.min);
    return [limit(near, 0, full - size) / full, size / full];
  }
  const [x, w] = span(center.x, sx, width),
    [y, h] = span(center.y, sy, height);
  return { x, y, width: w, height: h };
}

/** Strictly causal preview. Unlike the optional second pass over a saved
 * clip, this takes exactly one small raster at a time. The source recording
 * stays intact so an uncertain window never throws away pixels. */
export function createLiveFourFocus() {
  let pilot = createFocusPilot();
  let last: Spot | undefined, missingSince: number | undefined;
  let vx = 0,
    vy = 0,
    lastFrame = -Infinity,
    width = 0,
    height = 0;
  let suspect: Spot | undefined;
  const release = () => {
    last = undefined;
    missingSince = undefined;
    vx = vy = 0;
    suspect = undefined;
  };
  return function follow(frame: PixelFrame) {
    const { time } = frame;
    if (frame.width !== width || frame.height !== height || time < lastFrame || time - lastFrame > 0.55) {
      release();
      pilot = createFocusPilot();
      width = frame.width;
      height = frame.height;
    }
    const dt = limit(time - lastFrame, 0.012, 0.12);
    lastFrame = time;
    // During inspection there may be no movement for several seconds.
    // Reacquire from color edges alone before declaring a stationary cube lost.
    const idle = missingSince === undefined ? 0 : time - missingSince;
    pilot.add(frame, idle > .10 || !last);
    const options = pilot.paths.pop()!;
    const old = last;
    const predicted = old && { ...old, x: old.x + vx * dt, y: old.y + vy * dt };
    const score = (s: Spot) =>
      s.q /
      (predicted ? 1 + (1.6 * dist(predicted, s)) / old!.size + 0.67 * Math.abs(Math.log(s.size / old!.size)) : 1);
    const hit = options.sort((a, b) => score(b) - score(a))[0];
    const nearby =
      hit &&
      predicted &&
      dist(hit, predicted) < (1.38 + idle * 2) * old!.size &&
      Math.abs(Math.log(hit.size / old!.size)) < 0.88;
    const repeated = hit && suspect && dist(hit, suspect) < 0.78 * hit.size && time - suspect.time < 0.13;
    const confident = hit && hit.q >= (nearby ? 3.25 : 4.25);
    const found = confident && (!old || nearby || (idle > 0.09 && repeated));
    if (found) {
      if (old && predicted && nearby) {
        const speed = dist(hit, old) / old.size;
        const alpha = limit(0.38 + speed * 0.8, 0.38, 0.94);
        const x = predicted.x + (hit.x - predicted.x) * alpha,
          y = predicted.y + (hit.y - predicted.y) * alpha;
        vx = 0.58 * vx + (0.42 * (x - old.x)) / dt;
        vy = 0.58 * vy + (0.42 * (y - old.y)) / dt;
        last = { ...hit, x, y, size: old.size + 0.13 * (hit.size - old.size) };
      } else {
        last = hit;
        vx = vy = 0;
      }
      suspect = undefined;
      missingSince = undefined;
    } else {
      if (confident) suspect = hit;
      if (!old || !predicted || idle > 0.38) {
        release();
        return;
      }
      missingSince ??= time;
      vx *= 0.6;
      vy *= 0.6;
      last = predicted;
    }
    // Leave room for the fingers and for a fast release. At low confidence
    // widen the field briefly, then release the lock rather than crop blindly.
    const side =
      last.size *
      (2.62 + limit((0.32 * Math.hypot(vx, vy) * dt) / last.size, 0, 0.65) + (found ? 0 : 0.25 + idle * 4));
    const w = Math.min(width, side),
      h = Math.min(height, side);
    const crop = {
      x: limit(last.x - w / 2, 0, width - w) / width,
      y: limit(last.y - h / 2, 0, height - h) / height,
      width: w / width,
      height: h / height,
    };
    return { crop, held: !found };
  };
}
