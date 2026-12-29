import { viewpoint } from './camera-fit';
import { fixedReadout, samplingCaps } from './evidence';
import type { Vec3 } from './geometry';
import type { Observation } from './pixels';
import { dot, type CameraPose } from './projection';
import { expand, puzzle, shift, sideColors, solved } from './square-state';

export interface SquarePose {
  x: number;
  y: number;
  s: number;
  yaw: number;
  roll: number;
  /** Tilt about the non-moving slab's slice axis. */
  tilt: number;
}
export interface SquareView {
  frame: Observation;
  /** Local coordinates in the cropped observation. */
  pose: SquarePose;
  /** Cosine of relative slab angle, including the waist flip. */
  parity: number;
  /** Cosine of twice that angle. Near -1 in the middle of a slice. */
  alignment: number;
}
export interface SquareFit {
  point: SquarePose;
  score: number;
  agreement: number;
  coverage: number;
  mass: number;
}

const caps = samplingCaps(puzzle);
const slots = caps.map(({ normal, center, sample }) => ({
  normal, sample, offset: dot(center, normal), weight: 3 / (255 * sample.length),
}));
const { cos, sin, min, max } = Math;
const phase = Math.PI / 12;

/** The reference x axis is the actual slice normal, 15 degrees from +X. */
export function squareCamera({ x, y, s, yaw, tilt, roll }: SquarePose): CameraPose {
  const cr = cos(roll), sr = sin(roll), sy = sin(yaw), cy = cos(yaw), sa = sin(tilt), ca = cos(tilt);
  const axis = (a: number, b: number, c: number) => {
    const u = a * cos(phase) + c * sin(phase), v = -a * sin(phase) + c * cos(phase);
    const height = ca * b - sa * v, depth = sa * b + ca * v;
    const right = -cy * u - sy * depth;
    return [cr * right - sr * height, sr * right + cr * height, sy * u - cy * depth];
  };
  const a = axis(1, 0, 0), b = axis(0, 1, 0), c = axis(0, 0, 1);
  const basis = (i: number): Vec3 => [a[i], b[i], c[i]];
  return { x, y, scale: s, perspective: .036, right: basis(0), up: basis(1), toward: basis(2) };
}

function prior(v: SquarePose, ref: SquarePose) {
  return 2.4 * ((v.x - ref.x) ** 2 + (v.y - ref.y) ** 2) / ref.s ** 2 +
    10 * (v.s / ref.s - 1) ** 2 + 1.9 * (v.tilt - ref.tilt) ** 2 +
    2.2 * (v.yaw - ref.yaw) ** 2 + 2.3 * (v.roll - ref.roll) ** 2;
}

const parameters = ['x', 'y', 's', 'tilt', 'yaw', 'roll'] as const;
const steps = [.24, .15, .09, .05, .035];
const seeds = [[0, 0], [.47, 0]];
// Use the wider search only for the final, fixed-trajectory audit. Large
// yaw changes during a regrip can put the fast fit on the adjacent side.
const auditSeeds = [...seeds, [-.37, 0], [.25, .32], [-.17, -.32]];
const cubeShapes = Array.from({ length: 8 }, (_, phase) => {
  const state = shift(solved, phase & 1, phase & 2 ? 0 : 11);
  state[24] = phase >> 2;
  return expand(state);
});

/** Side-only test of a possible ring against a stationary table view.
 * Use the actual edge and the two different corner wall projections.
 * Positive totals correspond to at least 92% supported colour mass. */
export function stationarySides({ frame, pose }: SquareView) {
  // When the puzzle rests on the table the network can confuse the
  // slope of a foreshortened edge with roll. Prefer a level horizon.
  const camera = squareCamera({ ...pose, roll: pose.roll * .3, tilt: pose.tilt * .5 });
  const { counts, values } = fixedReadout(puzzle, caps, {
    frame, pose: camera, view: viewpoint(camera), motion: 0, fit: 0,
  });
  const scores = new Float32Array(24 * 24);
  const occupied: number[][] = [[], []];
  for (let j = 0; j < 24; j++) {
    const k = j * 5, bottom = j >= 12, previous = (bottom ? 60 : 0) + (j + 11) % 12 * 5;
    let possible = false;
    for (let code = 0; code < 24; code++) {
      const type = code & 24;
      const side = type === 8 ? k + (bottom ? 4 : 3) : type === 16 ? previous + (bottom ? 3 : 4) : k + 1;
      const score = values[side * 6 + sideColors[code & 3]] - .30 * counts[side];
      scores[j * 24 + code] = score;
      if (score > 0) possible = true;
    }
    if (possible) occupied[Number(bottom)].push(j);
  }
  return { scores, occupied };
}

/**
 * Many candidate states share a frame. Reuse the 46 occupied-slot indices
 * during a camera fit instead of allocating all 132 × 6 scores per probe.
 */
export function createSquareProjector() {
  const active = new Uint8Array(46), colors = new Uint8Array(46);
  let mass = 0, agreement = 0, coverage = 0;

  function prepare(stickers: Uint8Array, geometryOnly = false) {
    let n = 0;
    for (let i = 0; i < stickers.length; i++) {
      const color = stickers[i];
      if (color >= 6) continue;
      active[n] = i;
      colors[n++] = geometryOnly && i < 120 ? (color === 0 || color === 3 ? 6 : 7) : color;
    }
    if (n !== active.length) throw new Error('Invalid Square-1 occupancy');
  }

  function score({ width, height, ink }: Observation, point: SquarePose, statistics = false) {
    const { x, y, scale, right, up, toward, perspective } = squareCamera(point);
    let value = 0, seen = 0, correct = 0, visible = 0;
    for (let i = 0; i < active.length; i++) {
      const slot = slots[active[i]], color = colors[i];
      const direction = dot(toward, slot.normal) - perspective * slot.offset;
      if (direction <= .035) continue;
      const sample = slot.sample;
      let total = 0, match = 0;
      for (let j = 0; j < sample.length; j += 3) {
        const a = sample[j], b = sample[j + 1], c = sample[j + 2];
        const f = scale / (1 - perspective * (toward[0] * a + toward[1] * b + toward[2] * c));
        const px = Math.floor(x + f * (right[0] * a + right[1] * b + right[2] * c));
        const py = Math.floor(y - f * (up[0] * a + up[1] * b + up[2] * c));
        if (px < 0 || py < 0 || px >= width || py >= height) continue;
        const code = ink[py * width + px], label = code & 15;
        if (label >= 6) continue;
        const weight = (code & 240) + 15;
        total += weight;
        const cap = label === 0 || label === 3;
        if (label === color || (color === 6 && cap) || (color === 7 && !cap)) match += weight;
      }
      const area = min(1, direction * 2 + .15), gain = slot.weight * area;
      value += (match - .62 * total) * gain;
      if (statistics) {
        seen += total * gain;
        correct += match * gain;
        visible += area;
      }
    }
    if (statistics) {
      mass = seen;
      agreement = correct / max(.1, seen);
      coverage = seen / max(.1, visible);
    }
    return value;
  }

  function fit(
    frame: Observation, pose: SquarePose, stickers: Uint8Array, geometryOnly = false, precise = false,
  ): SquareFit {
    prepare(stickers, geometryOnly);
    let point = pose, best = -Infinity;
    for (const [tilt, yaw] of precise ? auditSeeds : seeds) {
      const v: SquarePose = { ...pose, tilt: pose.tilt + tilt, yaw: pose.yaw + yaw };
      const probe = () => score(frame, v) - .38 * prior(v, pose);
      let current = probe();
      for (let j = 0; j < (geometryOnly ? 4 : steps.length); j++) {
        for (const k of parameters) {
          const delta = (k === 'x' || k === 'y' ? pose.s : k === 's' ? pose.s * .45 : .68) * steps[j];
          const saved = v[k];
          let winner = saved;
          for (const direction of [-1, 1]) {
            v[k] = saved + direction * delta;
            const trial = probe();
            if (trial > current) { current = trial; winner = v[k]; }
          }
          v[k] = winner;
        }
      }
      if (current > best) { best = current; point = v; }
    }
    score(frame, point, true);
    return { point, score: best, mass, agreement, coverage };
  }

  function direct(frame: Observation, pose: SquarePose, state: Uint8Array) {
    prepare(expand(state));
    const value = score(frame, pose, true);
    return { score: value, mass, agreement, coverage };
  }

  /**
   * In the blind search no sticker identity is supplied. Fit square ring
   * offsets by cap/side class and waist colour, then marginalize the camera
   * before scoring any path. The raw pose remains in the mixture for shapes.
   */
  function angular({ frame, pose, parity }: SquareView) {
    const guesses: { point: SquarePose; score: number }[] = [];
    for (let k = 0; k < cubeShapes.length; k++) {
      if ((parity > .4 && k >= 4) || (parity < -.4 && k < 4)) continue;
      guesses.push(fit(frame, pose, cubeShapes[k], true));
    }
    guesses.sort((a, b) => b.score - a.score);
    const best = guesses[0].score;
    guesses.push({ score: best + .1, point: pose });
    const result = new Float32Array(24 * 24);
    let sum = 0;
    for (const guess of guesses) {
      const weight = Math.exp((guess.score - best) * 1.16);
      sum += weight;
      const camera = squareCamera(guess.point);
      const { values, counts } = fixedReadout(puzzle, caps, {
        frame, pose: camera, view: viewpoint(camera), motion: 0, fit: guess.score,
      });
      for (let j = 0; j < 24; j++) {
        const k = j * 5, bottom = j >= 12, previous = (bottom ? 60 : 0) + (j + 11) % 12 * 5;
        for (let code = 0; code < 24; code++) {
          const type = code & 24;
          const side = type === 8 ? k + (bottom ? 4 : 3) : type === 16 ? previous + (bottom ? 3 : 4) : k + 1;
          const cap = type === 8 ? k + 2 : type === 16 ? previous + 2 : k;
          const wall = values[side * 6 + sideColors[code & 3]] + .37 * counts[side];
          const face = values[cap * 6 + (code & 4 ? 3 : 0)] + .12 * counts[cap];
          result[j * 24 + code] += weight * (wall + face * (type ? .54 : .96));
        }
      }
    }
    for (let j = 0; j < result.length; j++) result[j] /= sum;
    return result;
  }

  return { fit, direct, angular };
}

export type SquareProjector = ReturnType<typeof createSquareProjector>;

