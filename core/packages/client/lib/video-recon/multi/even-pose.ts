import { camera, viewpoint } from './camera-fit';
import type { Spot } from './corner-observation';
import { angleLoss, type GridPose } from './grid-fit';
import type { GridFrame } from './grid-observation';
import { nearestCubePose } from './locator-orientation';
import type { CameraPose } from './projection';

const size = 128, middle = size / 2, unit = 50, area = size * size;
const identity = { right: [1, 0, 0], up: [0, 1, 0], toward: [0, 0, 1] } as const;
const levels = [.23, .72, .99, .97, .83, .88];
const degree = Math.PI / 180;
const directions = [
  [0, 0], [0, 24], [0, -24], [0, 43], [0, -43], [38, 0], [-38, 0], [19, 0], [-19, 0],
  [28, 22], [-28, 22], [28, -22], [-28, -22],
];

/** Local image planes for three opposite-colour pairs, sticker occupancy
 * and edge response. A split centre is strong evidence of a single face
 * here, even when two opposite colours appear in equal proportions. */
function prepare(
  frame: GridFrame, seed: CameraPose | undefined, spot: Spot, side: number,
  raw: Float32Array, maps: Float32Array,
) {
  const { width: w, height: h, ink, light } = frame;
  const near = seed && Math.hypot(seed.x - spot.x, seed.y - spot.y) < .65 * side
    && Math.abs(seed.scale * 3 / side - 1) < .42;
  const cx = near ? seed.x : spot.x, cy = near ? seed.y : spot.y;
  const scale = side / unit;
  raw.fill(0);
  let sx = 0, sy = 0, sum = 0;
  for (let j = 0; j < size; j++) {
    const y = Math.floor(cy + scale * (j - middle));
    if (y < 1 || y >= h - 1) continue;
    for (let i = 0; i < size; i++) {
      const x = Math.floor(cx + scale * (i - middle));
      if (x < 1 || x >= w - 1) continue;
      const index = x + w * y, code = ink[index], color = code & 15, off = i + j * size;
      raw[off + 4 * area] = light[index];
      if (color >= 6) continue;
      const confidence = (code >> 4) / 15;
      const value = levels[color] * (color === 4 ? .56 + .44 * confidence : .21 + .79 * confidence);
      raw[off + area * (color % 3)] = raw[off + 3 * area] = value;
      raw[off + 5 * area] = color + 1;
      const dx = i - middle, dy = j - middle;
      const weight = Math.max(0, 1 - (dx * dx + dy * dy) / (unit * unit * .88)) * value * (color === 0 ? .28 : 1);
      sx += dx * weight; sy += dy * weight; sum += weight;
    }
  }
  for (let j = 1; j < size - 1; j++) for (let i = 1; i < size - 1; i++) {
    const index = i + size * j;
    for (let k = 0; k < 4; k++) {
      const b = index + k * area, a = b - size, c = b + size;
      maps[b] = (raw[a - 1] + raw[a] + raw[a + 1] + raw[b - 1] + 2 * raw[b] + raw[b + 1]
        + raw[c - 1] + raw[c] + raw[c + 1]) * .1;
    }
    const t = index + 4 * area, z = t + area;
    const dx = Math.abs(raw[t + 1] - raw[t - 1]), dy = Math.abs(raw[t + size] - raw[t - size]);
    const ridge = Math.max(raw[t + 1] + raw[t - 1], raw[t + size] + raw[t - size]) - 2 * raw[t];
    const step = raw[z - 1] !== raw[z + 1] || raw[z - size] !== raw[z + size];
    maps[t] = Math.min(1, Math.max(dx, dy, ridge) * .017 + (step ? .46 : 0));
  }
  const prior = {
    x: middle + sx / (sum || 1) * (near ? .7 : 1.25), y: middle + sy / (sum || 1) * (near ? .66 : 1.3),
    scale: unit / 3, perspective: 0,
  };
  return { cx, cy, scale, maps, prior, near };
}

/** Compare projected cells, boundary contrast and internal seams. Keep
 * several local maxima since a hand can hide an entire row of stickers. */
function evaluator(data: ReturnType<typeof prepare>, order: number) {
  const { maps, prior } = data;
  const taps = 2 * order, inv = 1 / taps, mask = 3 * area, edges = 4 * area;
  return (pose: CameraPose, stage = 0) => {
    const { x, y, right: r, up: a, toward: t, scale } = pose;
    const side = scale * 3;
    let mass = 0, family = 0, outside = 0, edge = 0, grid = 0, total = 0, rim = 0;
    for (let d = 0; d < 3; d++) {
      const sign = t[d] < 0 ? -1 : 1, cos = sign * t[d] - .015;
      if (cos < .038) continue;
      const i = (d + 1) % 3, j = (d + 2) % 3;
      const ax = side * r[i], ay = -side * a[i], bx = side * r[j], by = -side * a[j];
      const x0 = x + side * .5 * sign * r[d] - .5 * (ax + bx), y0 = y - side * .5 * sign * a[d] - .5 * (ay + by);
      let u0 = 0, u1 = 0, u2 = 0;
      for (let k = 0; k < taps; k++) {
        const f = (k + .5) * inv;
        let xx = x0 + ax * f + .5 * inv * bx, yy = y0 + ay * f + .5 * inv * by;
        for (let m = 0; m < taps; m++, xx += bx * inv, yy += by * inv) {
          const z = ((xx + .5) | 0) + size * ((yy + .5) | 0);
          if (z < 0 || z >= area) continue;
          u0 += maps[z]; u1 += maps[z + area]; u2 += maps[z + 2 * area];
        }
        for (let m = 0; m <= order; m++) {
          const g = m / order;
          const ix = x0 + g * ax + f * bx, iy = y0 + g * ay + f * by;
          const jx = x0 + g * bx + f * ax, jy = y0 + g * by + f * ay;
          const v = ((ix + .5) | 0) + size * ((iy + .5) | 0), w = ((jx + .5) | 0) + size * ((jy + .5) | 0);
          if (v < 0 || v >= area || w < 0 || w >= area) continue;
          const contrast = cos * (maps[edges + v] + maps[edges + w]);
          if (m && m < order) { grid += contrast; continue; }
          edge += contrast;
          const sh = m === 0 ? -1 : 1, delta = .35 * sh / order;
          if (t[i] * sh <= .015) {
            const inside = ((ix + .5 - delta * ax) | 0) + size * ((iy + .5 - delta * ay) | 0);
            const beyond = ((ix + .5 + delta * ax) | 0) + size * ((iy + .5 + delta * ay) | 0);
            outside += cos * (maps[mask + inside] - 1.2 * maps[mask + beyond]);
            rim += cos;
          }
          if (t[j] * sh <= .015) {
            const inside = ((jx + .5 - delta * bx) | 0) + size * ((jy + .5 - delta * by) | 0);
            const beyond = ((jx + .5 + delta * bx) | 0) + size * ((jy + .5 + delta * by) | 0);
            outside += cos * (maps[mask + inside] - 1.2 * maps[mask + beyond]);
            rim += cos;
          }
        }
      }
      total += cos;
      mass += cos * (u0 + u1 + u2);
      family += cos * Math.max(u0, u1, u2);
    }
    const sizeErr = (side - unit) / unit;
    const dist = ((x - prior.x) ** 2 + (y - prior.y) ** 2) / (unit * unit);
    const fill = (1 / total + .12) * inv * inv;
    return (.37 * mass + 1.39 * family) * fill + .61 * outside / (rim || 1) + 1.15 * edge / (4 * taps * total)
      + (.19 + .32 * stage) * grid / (2 * taps * (order - 1) * total)
      + .05 * (total - 1) - 2 * sizeErr * sizeErr - .91 * dist;
  };
}

const params = ['x', 'y', 'yaw', 'pitch', 'roll', 'scale'] as const;

export function evenPoseEstimator(order: number) {
  const raw = new Float32Array(6 * area), maps = new Float32Array(5 * area);
  return (frame: GridFrame, spot: Spot, seed: CameraPose | undefined, side: number) => {
    const data = prepare(frame, seed, spot, side, raw, maps);
    const score = evaluator(data, order);
    const { prior, cx, cy, scale, near } = data;
    const starts: GridPose[] = [];
    const test = (p: CameraPose) => starts.push({ ...p, score: score(p) });
    if (seed && near) test(nearestCubePose({
      ...seed, scale: seed.scale / scale, x: middle, y: middle, perspective: 0,
    }, identity));
    for (const [yaw, pitch] of directions) for (const roll of [-24, -8, 8, 24]) {
      for (const dy of [-.11, 0, .11]) {
        test(camera({ ...prior, y: prior.y + dy * unit, yaw: Math.PI + yaw * degree, pitch: pitch * degree, roll: roll * degree }));
      }
    }
    starts.sort((a, b) => b.score - a.score);
    const list: CameraPose[] = [];
    for (const row of starts) {
      if (list.some(p => angleLoss(p, row) < .145 && Math.abs(p.y - row.y) < .15 * unit)) continue;
      list.push(row);
      if (list.length === 4) break;
    }
    return list.map(start => {
      const v = viewpoint(start);
      let best = start;
      for (const d of [.060, .033, .022, .012, .006]) {
        const stage = d < .03 ? 1 : 0;
        let value = score(best, stage);
        const steps = [d * unit, d * unit, d * 1.91, d * 1.91, d * 1.9, d * unit * .41];
        for (let k = 0; k < params.length; k++) {
          const name = params[k], origin = v[name];
          let chosen = origin;
          for (const dir of [-1, 1]) {
            v[name] = origin + dir * steps[k];
            const pose = camera(v), proposed = score(pose, stage);
            if (proposed > value) { value = proposed; chosen = v[name]; best = pose; }
          }
          v[name] = chosen;
        }
      }
      return {
        ...best, x: cx + (best.x - middle) * scale, y: cy + (best.y - middle) * scale,
        scale: best.scale * scale, score: .74 * score(best, 1),
      };
    }).sort((a, b) => b.score - a.score);
  };
}
