import type { Point } from './space-shanghai-block';

// The silhouette seen in a pane changes as the observer moves. Store
// intersections with real plan edges, in four distance bands around each
// building. No per-frame cube cameras or extra draw of the entire city.
export const bins = 2048, bands = 4;
const orbit = Math.PI * 2;

export type Edge = {
  x: number; z: number; dx: number; dz: number; width: number;
  height: number; shade: number; phase: number;
};

export type SkylineInput = { walls: Edge[]; centres: Point[] };

const wave = new Float32Array(bins * 2);
for (let i = 0; i < bins; i++) {
  wave[i * 2] = Math.cos(i * orbit / bins);
  wave[i * 2 + 1] = Math.sin(i * orbit / bins);
}

export function projectGlass({ walls, centres }: SkylineInput, minDistance = 22, previous?: Float32Array<ArrayBuffer>) {
  const size = bins * bands * centres.length * 4;
  // A moving mirror can reuse its own pixels. Clear the former depth winners first.
  const data = previous?.length === size ? previous.fill(0) : new Float32Array(size);
  centres.forEach((centre, row) => project(data, row * bands * bins * 4, centre, walls, wave, minDistance));
  return data;
}

function project(data: Float32Array, offset: number, [cx, cz]: Point, walls: Edge[], wave: Float32Array, minDistance: number) {
  for (const e of walls) {
    const x = e.x - cx, z = e.z - cz, det = x * e.dz - z * e.dx;
    if (det >= 0 || Math.abs(x) > 2300 || Math.abs(z) > 2300) continue;
    // CCW edges facing the origin cover a decreasing, possibly wrapped arc.
    const last = Math.atan2(z, x) * bins / orbit;
    let first = Math.atan2(z + e.dz, x + e.dx) * bins / orbit;
    if (first > last) first -= bins;
    for (let k = Math.ceil(first); k <= last; k++) {
      const i = k & (bins - 1), ux = wave[i * 2], uz = wave[i * 2 + 1];
      const denominator = ux * e.dz - uz * e.dx;
      const distance = det / denominator;
      if (!(distance > minDistance && distance < 2200)) continue;
      const band = distance < 141 ? 0 : distance < 345 ? 1 : distance < 782 ? 2 : 3;
      const j = offset + 4 * (band * bins + i);
      // Keep a backdrop visible above the lower street wall. A small depth
      // bias favours the nearer facade of buildings with comparable height.
      if (data[j] && data[j + 1] * (distance + 330) >= e.height * (data[j] + 330)) continue;
      data[j] = distance;
      data[j + 1] = e.height;
      data[j + 2] = e.shade;
      data[j + 3] = e.phase + (x * uz - z * ux) * e.width / denominator;
    }
  }
}
