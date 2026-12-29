import type { Vec3 } from './geometry';
import { cross, dot, normalize, rotate, type CameraPose } from './projection';

export interface PointConstraint {
  world: Vec3;
  x: number;
  y: number;
  weight: number;
}

/** Solve the 7 x 7 damped normal equations in place. Store the right-hand
 * side in column eight. The positive diagonal prior keeps a single face and
 * nearly collinear partial observations well conditioned. */
function solve(matrix: Float64Array) {
  for (let k = 0; k < 7; k++) {
    const row = k * 8, pivot = matrix[row + k];
    if (!(pivot > 1e-10)) return;
    for (let j = k + 1; j < 8; j++) matrix[row + j] /= pivot;
    for (let i = 0; i < 7; i++) {
      if (i === k) continue;
      const at = i * 8, factor = matrix[at + k];
      for (let j = k + 1; j < 8; j++) matrix[at + j] -= factor * matrix[row + j];
    }
  }
  return [matrix[7],matrix[15],matrix[23],matrix[31],matrix[39],matrix[47],matrix[55]];
}

function step(pose: CameraPose, delta: number[]): CameraPose {
  const [x, y, size, rx, ry, rz, distance] = delta;
  const amount = Math.hypot(rx, ry, rz);
  const axis = normalize([rx, ry, rz]);
  const gain = 1 / Math.max(1, amount / .22, Math.hypot(x, y) / .45, Math.abs(size) / .22);
  const row = (v: Vec3): Vec3 => {
    const [a,b,c] = rotate(v, axis, -amount * gain);
    const at = (i: number) => a * pose.right[i] + b * pose.up[i] + c * pose.toward[i];
    return normalize([at(0), at(1), at(2)]);
  };
  const right = row([1,0,0]), up = row([0,1,0]);
  return {
    x: pose.x + gain * x * pose.scale, y: pose.y + gain * y * pose.scale,
    scale: pose.scale * Math.exp(gain * size),
    perspective: Math.max(0, Math.min(.15, pose.perspective + gain * distance)),
    right, up, toward: cross(right, up),
  };
}

/** Fit the screen-space correspondences from all visible faces jointly.
 * The camera tangent parameters are translation / scale, log scale, camera
 * angular velocity and inverse distance. Huber weights limit the effect of
 * corners on a turning layer or under a fingertip. */
export function fitCubePoints(
  prior: CameraPose, points: PointConstraint[], iterations = 3, damping = 1,
): CameraPose | undefined {
  if (points.length < 4 || !(prior.scale > 0)) return;
  let pose = prior;
  const matrix = new Float64Array(56);
  const accumulate = (jac: number[], residual: number, weight: number) => {
    for (let i = 0; i < 7; i++) {
      const a = jac[i] * weight, offset = i * 8;
      for (let j = 0; j < 7; j++) matrix[offset + j] += a * jac[j];
      matrix[offset + 7] += a * residual;
    }
  };
  for (let i = 0; i < iterations; i++) {
    matrix.fill(0);
    const {x,y,scale,right,up,toward,perspective:p} = pose;
    const penalty = [.18,.18,.65,.46,.46,.3,8];
    for (let k = 0; k < 7; k++) matrix[k * 9] = penalty[k] * damping;
    for (const pin of points) {
      const depth = dot(toward, pin.world);
      const w = 1 / (1 - depth * p);
      const a = dot(right, pin.world) * w, b = dot(up, pin.world) * w, c = depth * w;
      const dx = (pin.x - x) / scale - a, dy = (pin.y - y) / scale + b;
      const weight = pin.weight / Math.max(1, Math.hypot(dx, dy) / (i ? .13 : .3));
      accumulate([1, 0, a, p*a*b, c-p*a*a, -b, a*c], dx, weight);
      accumulate([0, 1, -b, c-p*b*b, p*a*b, -a, -b*c], dy, weight);
    }
    const delta = solve(matrix);
    if (!delta) return;
    pose = step(pose, delta);
    if (Math.hypot(...delta) < 1e-5) break;
  }
  return Number.isFinite(pose.scale + pose.x + pose.y) ? pose : undefined;
}
