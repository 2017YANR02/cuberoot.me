import type { ShanghaiPolygon } from './space-shanghai-geometry';

type Point = [number, number];
type Bed = [u: number, v: number, width: number, depth: number];
const key = 'laobaiduPudianCourtyard';
const requires = [1429938705, 1429938706];
const anchor: Point = [1107.327, 3996.514], heading = -.233;

// Low L-shaped court on the east side of the bridge. The west wing
// and two short returns are separately visible under the tree canopy.
const west = -9.921, east = 20.917, turn = 14.268, north = -5.723, south = 24.296;
const back = 13.171, front = 4.673, left = -4.87, right = 6.624, porch = .771;
const footprint: Point[] = [[west, porch], [west, back], [turn, back], [turn, south],
  [east, south], [east, north], [turn, north], [turn, porch], [right, porch],
  [right, front], [left, front], [left, porch]];
const edge: Point[] = [[-19.476, -24.248], [-19.476, -17.926], [-19.476, -11.586],
  [-19.476, 11.572], [-14.672, 17.156], [20.911, 28.668]];
const beds: Bed[] = [
  [-15.736, -21.536, 5.766, 5.041], [-15.866, .508, 5.823, 20.784],
  [-8.407, -6.454, 6.147, 6.558], [6.428, -6.051, 8.571, 6.213],
  [-6.117, 17.274, 10.921, 3.872], [5.913, 19.539, 9.927, 5.186],
];
const trees: Point[] = [
  [-15.913, -21.823], [-17.221, -7.141], [-14.621, -2.386], [-17.268, 3.734], [-15.441, 8.891],
  [-9.593, -7.948], [-6.695, -4.637], [4.092, -6.882], [8.642, -5.882],
  [-9.968, 16.771], [-4.468, 17.883], [2.916, 18.612], [8.722, 20.412],
];
const parking = [-9.791, -7.022, 6.297, 9.116, 11.869].map((u, i) => ({
  u, v: -20.726, w: 1.824, d: i === 3 ? 4.869 : 4.412, h: i < 2 ? 1.447 : 1.632, face: i % 3 ? -1 : 1,
}));
const columns: Point[] = [[left + .535, .836], [right - .528, .836]];
export const court = { key, anchor, heading, requires, west, east, turn, north, south, back, front,
  left, right, porch, footprint, edge, beds, trees, parking, columns };

export function pudianCourtGround(ground: ShanghaiPolygon[], keys: ReadonlySet<string>) {
  if (!keys.has(key) || !requires.every(way => ground.some(p => p.id === 'way/' + way))) return;
  const c = Math.cos(heading), s = Math.sin(heading);
  function wall(name: string, plan: Point[], height: number) {
    const points = plan.map(([u, v]): Point => [anchor[0] + u * c - v * s, anchor[1] + u * s + v * c]);
    ground.push({ id: key + name, kind: 'building', height, points: [...points, points[0]] });
  }
  function rect(name: string, x: number, z: number, width: number, depth: number, h: number) {
    const w = width / 2, t = depth / 2;
    wall(name, [[x - w, z - t], [x - w, z + t], [x + w, z + t], [x + w, z - t]], h);
  }
  wall('Hall', footprint, 6.826);
  columns.forEach(([u, d], i) => rect('Post' + i, u, d, .358, .358, 3.436));
  beds.forEach(([u, d, w, t], i) => rect('Garden' + i, u, d, w, t, .612));
  parking.forEach(({ u, v, w, d, h }, i) => rect('Parked' + i, u, v, w, d, h));
  for (let j = 0; j < edge.length - 1; j++) {
    if (j === 1) continue;
    const [u, v] = edge[j], [x, z] = edge[j + 1], h = .155 / Math.hypot(x - u, z - v);
    const a = (x - u) * h, b = (z - v) * h;
    wall('Fence' + j, [[u + b, v - a], [u - b, v + a], [x - b, z + a], [x + b, z - a]], 1.522);
  }
}
