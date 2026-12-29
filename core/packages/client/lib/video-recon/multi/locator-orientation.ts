import type { Vec3 } from './geometry';
import { cross, dot, normalize, rotate, type CameraPose } from './projection';

type Basis = Pick<CameraPose, 'right' | 'up' | 'toward'>;

/** The fourth moment of a cube's three axes is continuous across all 24
 * equivalent views. A symmetric rank-four tensor in 3D has 15 distinct terms.
 * Square-root multiplicities keep its Euclidean inner product unchanged. */
const terms: number[][] = [];
for (let i = 0; i < 3; i++) for (let j = i; j < 3; j++) {
  for (let k = j; k < 3; k++) for (let l = k; l < 3; l++) {
    const pairs = i === j && k === l;
    const count = i === l ? 1 : i === k || j === l ? 4 : pairs ? 6 : 12;
    terms.push([i, j, k, l, Math.sqrt(count), i === l ? .6 : pairs ? .2 : 0]);
  }
}

export function cubeMoment({right, up, toward}: Basis) {
  const r = [right, up, toward];
  return terms.map(([i, j, k, l, factor, mean]) => {
    let value = -mean;
    for (let a = 0; a < 3; a++) value += r[i][a] * r[j][a] * r[k][a] * r[l][a];
    return factor * value;
  });
}

function similarity(a: ArrayLike<number>, b: number[]) {
  let sum = 0;
  for (let k = 0; k < b.length; k++) sum += a[k] * b[k];
  return sum;
}

// Symmetry lets us choose +Z as the most visible face, then put camera
// direction in the first quadrant. Roll around this direction remains free.
function templates() {
  const samples: {basis: Basis; moment: number[]}[] = [];
  for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) {
    const toward = normalize([a, b, 3]);
    const axis = normalize(cross([0, 1, 0], toward));
    for (let i = 0; i < 16; i++) {
      const right = rotate(axis, toward, i * Math.PI / 8);
      const basis = {right, up: cross(toward, right), toward};
      samples.push({basis, moment: cubeMoment(basis)});
    }
  }
  return samples;
}
let bank: ReturnType<typeof templates> | undefined;

/** Recover a representative camera frame and the concentration of the
 * prediction. The isotropic component is zero and an exact match scores 6/5.
 * Around a local axis the objective is a fourth-degree trigonometric polynomial
 * of period pi/2, hence exactly c + a cos(4t) + b sin(4t). Three evaluations
 * give the continuous optimum, avoiding a large table of discretized poses. */
export function recoverCubeBasis(value: ArrayLike<number>) {
  bank ??= templates();
  let best = bank[0].basis, peak = -Infinity;
  for (const sample of bank) {
    const score = similarity(value, sample.moment);
    if (score > peak) { best = sample.basis; peak = score; }
  }
  for (let sweep = 0; sweep < 3; sweep++) for (let j = 0; j < 3; j++) {
    const axis: Vec3 = j === 0 ? [1, 0, 0] : j === 1 ? [0, 1, 0] : [0, 0, 1];
    const at = (t: number) => ({
      right: rotate(best.right, axis, t), up: rotate(best.up, axis, t), toward: rotate(best.toward, axis, t),
    });
    const mid = similarity(value, cubeMoment(at(Math.PI / 8)));
    const low = similarity(value, cubeMoment(at(Math.PI / 4)));
    const angle = Math.atan2(2 * mid - peak - low, peak - low) / 4;
    best = at(angle);
    peak = similarity(value, cubeMoment(best));
  }
  return {...best, concentration: Math.min(1, Math.max(0, peak / 1.2))};
}

/** Signed permutations with determinant +1. Sticker colours or a temporal
 * prior must resolve the remaining ambiguity. A reflection is never legal. */
export function cubePoseVariants<T extends CameraPose>(pose: T): T[] {
  const result: T[] = [];
  for (let i = 0; i < 3; i++) for (const step of [1, -1]) {
    const j = (i + 3 + step) % 3, k = 3 - i - j;
    for (const a of [1, -1]) for (const b of [1, -1]) {
      const transform = (v: Vec3): Vec3 => [a * v[i], b * v[j], step * a * b * v[k]];
      result.push({...pose, right: transform(pose.right), up: transform(pose.up), toward: transform(pose.toward)});
    }
  }
  return result;
}

export function nearestCubePose<T extends CameraPose>(pose: T, prior: Basis): T {
  let best = pose, bestScore = -Infinity;
  for (const candidate of cubePoseVariants(pose)) {
    const score = dot(candidate.right, prior.right) + dot(candidate.up, prior.up) + dot(candidate.toward, prior.toward);
    if (score > bestScore) { best = candidate; bestScore = score; }
  }
  return best;
}
