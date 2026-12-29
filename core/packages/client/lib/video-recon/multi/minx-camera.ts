import type { Observation, Region } from './pixels';
import { dot, normalize, cross, type CameraPose } from './projection';
import type { Vec3 } from './geometry';
import { puzzleGeometry } from './puzzles';
import { clamp } from './minx-observation';

// Exact physical chart and turn permutations used by the site's player.
// Render a local view with the same scale at any source resolution.
export const puzzle = puzzleGeometry('minx');
export const slots = puzzle.slots;
export const n = 128,
  mid = n / 2,
  plane = n * n,
  target = 74;
export const diameter = 3.56;
const degree = Math.PI / 180;
const faces = Array.from({ length: 12 }, (_, i) => slots[i].normal);
export const groups = faces.map((_, c) => slots.flatMap((_, i) => (puzzle.solved[i] === c ? [i] : [])));
function blur(input: Float32Array, width: number, r: number, work: Float32Array) {
  const count = r * 2 + 1,
    length = width * width;
  for (let row = 0; row < length; row += width) {
    let sum = 0;
    for (let k = -r; k < width; k++) {
      if (k + r < width) sum += input[row + k + r];
      if (k > r) sum -= input[row + k - r - 1];
      if (k >= 0) work[row + k] = sum / count;
    }
  }
  for (let x = 0; x < width; x++) {
    let sum = 0;
    for (let k = -r; k < width; k++) {
      if (k + r < width) sum += work[x + (k + r) * width];
      if (k > r) sum -= work[x + (k - r - 1) * width];
      if (k >= 0) input[x + k * width] = sum / count;
    }
  }
}

export interface Image {
  obs: Observation;
  area: Region;
  pitch: number;
  raw: Float32Array;
  edge: Float32Array;
  ink: Uint8Array;
}
/** One likelihood plane per face plus observed colour mass. Where
 * white plastic clips in the recording, gray/cream can still compete. */
export function imageAt(obs: Observation, area: Region): Image {
  const { width: w, height: h } = obs;
  const pitch = area.size / target;
  const ink = new Uint8Array(plane).fill(15),
    light = new Uint8Array(plane);
  const raw = new Float32Array(13 * plane);
  const edge = new Float32Array(plane);
  for (let y = 0, k = 0; y < n; y++) {
    const fy = Math.floor(area.y + (y + 0.5 - mid) * pitch);
    for (let x = 0; x < n; x++, k++) {
      const fx = Math.floor(area.x + (x + 0.5 - mid) * pitch);
      if (fx < 0 || fy < 0 || fx >= w || fy >= h) continue;
      const code = obs.ink[fy * w + fx],
        c = code & 15;
      ink[k] = code;
      light[k] = obs.light[fy * w + fx];
      if (c >= 12) continue;
      const mass = (code >> 4) / 15;
      raw[k + plane * c] = mass;
      raw[k + plane * 12] = mass;
      if (c === 0 || c === 11) {
        raw[k + (11 - c) * plane] = mass * 0.34;
        raw[k + 6 * plane] = mass * 0.44;
      }
      if (c === 6) {
        raw[k] = mass * 0.44;
        raw[k + plane * 3] = mass * 0.18;
      }
      if (c === 5 || c === 10) raw[k + (15 - c) * plane] = mass * 0.24;
      if (c === 3 || c === 9) raw[k + (12 - c) * plane] = mass * 0.19;
      if (c === 1 || c === 9) raw[k + (10 - c) * plane] = mass * 0.17;
      if (c === 4 || c === 7) raw[k + (11 - c) * plane] = mass * 0.19;
    }
  }
  for (let y = 1; y < n - 1; y++)
    for (let k = y * n + 1; k < y * n + n - 1; k++) {
      const a = ink[k - 1],
        b = ink[k + 1],
        c = ink[k - n],
        d = ink[k + n];
      const dp = Math.max((a ^ b) & 15 ? (a >> 4) + (b >> 4) : 0, (c ^ d) & 15 ? (c >> 4) + (d >> 4) : 0);
      const lum = Math.max(Math.abs(light[k - 1] - light[k + 1]), Math.abs(light[k - n] - light[k + n]));
      edge[k] = Math.min(1, dp / 30 + Math.max(0, lum - 9) / 96);
    }
  return { obs, area, pitch, raw, ink, edge };
}
export interface Field {
  votes: Float32Array;
  edge: Float32Array;
}
export function fieldAt(img: Image, r = 1, bias = 0.45, blurCount = 1): Field {
  const votes = img.raw.slice();
  const work = new Float32Array(plane);
  const support = votes.subarray(12 * plane);
  const edge = img.edge.slice();
  const levels = r > 0 ? blurCount : 0;
  for (let j = 0; j < levels; j++) {
    for (let p = 0; p < votes.length; p += plane) {
      blur(votes.subarray(p, p + plane), n, r, work);
    }
    blur(edge, n, r, work);
  }
  for (let p = 0; p < plane * 12; p += plane)
    for (let i = 0; i < plane; i++) {
      votes[i + p] -= bias * support[i];
    }
  return { votes, edge };
}

export function toImage(p: CameraPose, img: Image): CameraPose {
  const { area, pitch } = img;
  return { ...p, x: (p.x - area.x) / pitch + mid, y: (p.y - area.y) / pitch + mid, scale: p.scale / pitch };
}
export function fromImage(p: CameraPose, img: Image): CameraPose {
  const { area, pitch } = img;
  return { ...p, x: (p.x - mid) * pitch + area.x, y: (p.y - mid) * pitch + area.y, scale: p.scale * pitch };
}

function rotateInPlane(p: CameraPose, a: number, b: number, theta: number): CameraPose {
  const ci = Math.cos(theta),
    si = Math.sin(theta);
  const names = ['right', 'up', 'toward'] as const;
  const i = names[a],
    j = names[b],
    u = p[i],
    v = p[j];
  const first: Vec3 = [ci * u[0] + si * v[0], ci * u[1] + si * v[1], ci * u[2] + si * v[2]];
  const second: Vec3 = [ci * v[0] - si * u[0], ci * v[1] - si * u[1], ci * v[2] - si * u[2]];
  return { ...p, [i]: first, [j]: second };
}
export function change(p: CameraPose, axis: number, step: number): CameraPose {
  if (axis === 0) return { ...p, x: p.x + step };
  if (axis === 1) return { ...p, y: p.y + step };
  if (axis === 2) return { ...p, scale: p.scale + step };
  if (axis === 3) return rotateInPlane(p, 0, 2, step);
  if (axis === 4) return rotateInPlane(p, 1, 2, step);
  if (axis === 5) return rotateInPlane(p, 0, 1, step);
  return { ...p, perspective: p.perspective + step };
}
export function angleBetween(a: CameraPose, b: CameraPose) {
  return Math.acos(clamp((dot(a.right, b.right) + dot(a.up, b.up) + dot(a.toward, b.toward) - 1) / 2, -1, 1));
}

export function stateScore(pose: CameraPose, field: Field, state: Uint8Array, edgeWeight = 0) {
  const { x, y, scale, perspective: p, right: r, up: u, toward: z } = pose;
  const { votes, edge } = field;
  let score = 0,
    mass = 0;
  for (let f = 0; f < 12; f++) {
    const facing = dot(faces[f], z) - p * 1.44;
    if (facing < 0.04) continue;
    const group = groups[f],
      weight = Math.min(1, 0.1 + 1.15 * facing);
    let hit = 0;
    for (let i = 0; i < 11; i++) {
      const id = group[i],
        c = slots[id].center;
      const k = scale / (1 - p * dot(c, z));
      const px = Math.floor(x + k * dot(c, r)),
        py = Math.floor(y - k * dot(c, u));
      hit +=
        (px >= 0 && px < n && py >= 0 && py < n
          ? votes[state[id] * plane + py * n + px] - edgeWeight * edge[py * n + px]
          : -0.22) * (i ? 1 : 1.5);
    }
    score += hit * weight;
    mass += weight;
  }
  return (score * 3) / Math.max(1, mass);
}

function combined(base: CameraPose, axis: number, d: number) {
  if (axis >= 7) {
    const turn = change(base, axis - 4, d);
    if (axis === 7) turn.x -= base.scale * 1.1 * d;
    else turn.y += base.scale * 1.1 * d;
    return turn;
  }
  return change(base, axis, d);
}
/** Coordinate descent in the camera basis avoids a singularity as
 * the puzzle tumbles over a pole. The last two axes couple tilt and
 * image translation to keep a visible row under the same pixels. */
export function improve(
  pose: CameraPose,
  score: (p: CameraPose) => number,
  steps: number[],
  perspective = false,
) {
  let value = score(pose);
  for (const step of steps) {
    const deltas = [
      step,
      step,
      step * 0.48,
      step * 0.043,
      step * 0.043,
      step * 0.039,
      step * 0.009,
      step * 0.069,
      step * 0.069,
    ];
    for (let k = 0; k < 9; k++) {
      if (k === 6 && !perspective) continue;
      const base = pose;
      for (let side = -1; side <= 1; side += 2) {
        const next = combined(base, k, side * deltas[k]);
        if (next.scale < 10 || next.scale > 39 || next.perspective < 0 || next.perspective > 0.14) continue;
        const now = score(next);
        if (now > value) {
          pose = next;
          value = now;
        }
      }
    }
  }
  return { pose, score: value };
}

function orientations(count: number, roll: number) {
  const poses: CameraPose[] = [];
  const phi = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i++) {
    const y = (2 * (i + 0.5)) / count - 1,
      xz = Math.sqrt(1 - y * y);
    const toward: Vec3 = [Math.sin(i * phi) * xz, y, Math.cos(i * phi) * xz];
    const r = normalize(cross([0, 1, 0], toward)),
      u = cross(toward, r);
    for (let j = 0; j < 360; j += roll) {
      poses.push(
        rotateInPlane(
          { x: mid, y: mid, scale: target / diameter, perspective: 0.05, toward, right: r, up: u },
          0,
          1,
          j * degree,
        ),
      );
    }
  }
  return poses;
}

let bank: CameraPose[] | undefined;
/** Global anchor search over an approximately uniform sphere of viewing
 * directions and in-plane rolls. Only used on potential solved frames. */
export function locateState(img: Image, state: Uint8Array) {
  const coarse = fieldAt(img, 4, 0.28, 2),
    soft = fieldAt(img, 2, 0.41, 2),
    fine = fieldAt(img, 1, 0.5, 1);
  bank ??= orientations(224, 12);
  const camera = bank;
  const poses: { pose: CameraPose; score: number }[] = [];
  const prior = (p: CameraPose) =>
    -0.0019 * ((p.x - mid) ** 2 + (p.y - mid) ** 2) - 0.032 * (p.scale - target / diameter) ** 2;
  const perspective = clamp((img.area.size * 0.17) / Math.max(img.obs.width, img.obs.height), 0.023, 0.1);
  for (const basis of camera) {
    let best = -Infinity,
      result = basis;
    const p = { ...basis, perspective };
    for (const scale of [20, 24]) {
      p.scale = scale;
      for (let y = -7; y <= 7; y += 7)
        for (let x = -7; x <= 7; x += 7) {
          p.x = mid + x;
          p.y = mid + y;
          const score = stateScore(p, coarse, state) + prior(p);
          if (score > best) {
            best = score;
            result = { ...p };
          }
        }
    }
    poses.push({ pose: result, score: best });
  }
  poses.sort((a, b) => b.score - a.score);
  const distinct: { pose: CameraPose; score: number }[] = [];
  for (const entry of poses) {
    const p = entry.pose;
    if (
      distinct.some(({ pose: q }) => Math.abs(p.x - q.x) + Math.abs(p.y - q.y) < 9 && angleBetween(p, q) < 0.24)
    )
      continue;
    distinct.push(entry);
    if (distinct.length >= 40) break;
  }
  const candidates = distinct.map(({ pose: p }) => {
    const first = improve(p, (q) => stateScore(q, coarse, state) + prior(q) * 0.55, [3, 2, 1.5, 1], false);
    const next = improve(
      first.pose,
      (q) => stateScore(q, soft, state) + prior(q) * 0.67,
      [2, 1.5, 1, 1, 0.6],
      false,
    );
    const last = improve(
      next.pose,
      (q) => stateScore(q, fine, state, 0.115) + prior(q) * 0.6,
      [1, 0.7, 0.5, 0.45, 0.3],
      true,
    );
    return last;
  });
  candidates.sort((a, b) => b.score - a.score);
  return candidates.map(({ pose, score }) => ({ pose: fromImage(pose, img), score }));
}
