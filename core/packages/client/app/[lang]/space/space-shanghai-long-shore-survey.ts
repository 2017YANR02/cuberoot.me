import type { Plan, Point } from './space-shanghai-block';

// Same survey frame as Long Museum. The U axis points out along the
// coal hopper. V increases upriver, roughly parallel to the wharf.
export const origin: Point = [-3707.5, 7456.8];
export const bearing = .5805;
const c = Math.cos(bearing), s = Math.sin(bearing);
export function local(x: number, z: number): Point {
  return [c * (x - origin[0]) + s * (z - origin[1]), c * (z - origin[1]) - s * (x - origin[0])];
}

// The park includes much more than this reach. Classify its canopy
// centroids *after* triangulation to preserve the original tree indices.
export function longShoreSeedId(id: string, x: number, z: number) {
  if (id !== 'way/694647240') return id;
  const [u, v] = local(x, z);
  return u >= -95 && u <= 184 && v >= -126 && v <= 312 ? 'way/694647240:longShore' : id;
}

// Common edge of 71118319 and 694647240 in huangpu.json. Do not offset
// the vertices independently at the two bends or leave a gap over water.
const bank: Plan = [
  [-3444.5, 7384.5], [-3568.5, 7523.5], [-3609.3, 7576.7], [-3755, 7862.8],
].map(([x,z]) => local(x,z));
export function edge(v: number) {
  const i = v < bank[1][1] ? 0 : v < bank[2][1] ? 1 : 2;
  const [a,b] = bank[i], [d,e] = bank[i+1];
  return a + (d-a) * (v-b) / (e-b);
}
export const bends = [-126, bank[1][1], bank[2][1], 312];
export const grade = .21, deck = 6.61, trolleyInset = 8.44;
