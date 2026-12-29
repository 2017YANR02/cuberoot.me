import type { Viewpoint } from './camera-fit';

export function solve(system: Float64Array, out: Float64Array) {
  // Damped, positive definite 6 by 6 normal equations with a final RHS.
  for (let i = 0; i < 6; i++) {
    const q = 7 * i;
    for (let j = i + 1; j < 6; j++) {
      const r = 7 * j, c = system[r + i] / system[q + i];
      for (let k = i + 1; k <= 6; k++) system[r + k] -= c * system[q + k];
    }
  }
  for (let i = 5; i >= 0; i--) {
    let z = system[i * 7 + 6];
    for (let j = i + 1; j < 6; j++) z -= system[i * 7 + j] * out[j];
    out[i] = z / system[i * 8];
  }
}
export const fields = ['x', 'y', 'scale', 'yaw', 'pitch', 'roll'] as const;
export function add(view: Viewpoint, delta: ArrayLike<number>) {
  const next = { ...view };
  for (let i = 0; i < 6; i++) next[fields[i]] += delta[i] / (i < 3 ? 1 : view.scale);
  return next;
}
