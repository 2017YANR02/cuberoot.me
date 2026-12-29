import type { Vec3 } from './geometry';

/** Right-handed camera in the puzzle's local frame. Dot(right × up, toward) = 1.
 * scale is pixels per unit at the origin. perspective = 1 / distance. */
export interface CameraPose {
  right: Vec3;
  up: Vec3;
  toward: Vec3;
  x: number;
  y: number;
  scale: number;
  perspective: number;
}
export function dot(a: Vec3, b: Vec3) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}
export function cross(a: Vec3, b: Vec3): Vec3 {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}
export function normalize(a: Vec3): Vec3 {
  const n = Math.hypot(...a) || 1;
  return [a[0] / n, a[1] / n, a[2] / n];
}
export function rotate(v: Vec3, axis: Vec3, radians: number): Vec3 {
  const c = Math.cos(radians), s = Math.sin(radians), d = dot(v, axis) * (1 - c), w = cross(axis, v);
  return [c * v[0] + s * w[0] + d * axis[0], c * v[1] + s * w[1] + d * axis[1], c * v[2] + s * w[2] + d * axis[2]];
}
export function project(pose: CameraPose, p: Vec3): [number, number] {
  const scale = pose.scale / (1 - pose.perspective * dot(pose.toward, p));
  return [pose.x + scale * dot(pose.right, p), pose.y - scale * dot(pose.up, p)];
}
export function facing(pose: CameraPose, center: Vec3, normal: Vec3): number {
  return dot(pose.toward, normal) - pose.perspective * dot(center, normal);
}
