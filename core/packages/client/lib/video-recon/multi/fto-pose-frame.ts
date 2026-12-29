import type { Vec3 } from './geometry';
import { cubePoseVariants, nearestCubePose } from './locator-orientation';
import { dot, type CameraPose } from './projection';

type Basis = Pick<CameraPose, 'right' | 'up' | 'toward'>;

// The three vertices of the simulator's U triangle, measured from the
// origin, form a right-handed orthonormal frame. Opposite vertices are the
// negative axes. In this frame an octahedron has the same 24 proper signed
// permutations as a cube. In simulator coordinates the axes are tilted.
const X: Vec3 = [Math.SQRT1_2, 1 / Math.sqrt(3), -1 / Math.sqrt(6)];
const Y: Vec3 = [-Math.SQRT1_2, X[1], X[2]];
const Z: Vec3 = [0, X[1], -2 * X[2]];

export function vertexFrame<T extends Basis>(pose: T): T {
  const convert = (v: Vec3): Vec3 => [dot(v, X), dot(v, Y), dot(v, Z)];
  return { ...pose, right: convert(pose.right), up: convert(pose.up), toward: convert(pose.toward) };
}

export function simulatorFrame<T extends Basis>(pose: T): T {
  const convert = ([x, y, z]: Vec3): Vec3 => [(x - y) * X[0], (x + y + z) * X[1], (x + y - 2 * z) * X[2]];
  return { ...pose, right: convert(pose.right), up: convert(pose.up), toward: convert(pose.toward) };
}

export function ftoPoseVariants<T extends CameraPose>(pose: T): T[] {
  return cubePoseVariants(vertexFrame(pose)).map(simulatorFrame);
}

export function nearestFtoPose<T extends CameraPose>(pose: T, prior: Basis): T {
  return simulatorFrame(nearestCubePose(vertexFrame(pose), vertexFrame(prior)));
}
