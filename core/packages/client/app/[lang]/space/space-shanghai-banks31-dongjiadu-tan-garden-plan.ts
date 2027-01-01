import { atSurvey, bayObstacle, bayRect, type Survey } from './space-shanghai-banks31-dongjiadu-bay-survey';
import { island, lawn, plaza, sculptureKey } from './space-shanghai-banks31-dongjiadu-tan-paths-plan';
import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

const piece = (x: number, z: number, w: number, d: number, h: number, angle = 0): Survey =>
  ({ centre: [x, z], angle, w, d, h });
const world = ([u, v]: Point) => atSurvey(plaza, u, v);
export const raise = .147;
export const upper = plaza.h + 3 * raise;

// The ring rises outside the central lawn in three steps. A second
// flight facing each approach keeps all four paths on the original grade.
function band(x: number, z: number, d: number, level: number) {
  const h = plaza.h + raise * level;
  return [-1, 1].flatMap(s => [
    piece(0, s * (z + d / 2), 2 * (x + d), d, h),
    piece(s * (x + d / 2), 0, d, z * 2, h),
  ]);
}
export const tiers = [
  ...band(5.922, 5.132, .379, 1), ...band(6.301, 5.511, .379, 2),
  ...band(6.68, 5.89, 1.813, 3),
  ...band(8.493, 7.703, .379, 2), ...band(8.872, 8.082, .379, 1),
];
export const columns = [-6.119, -3.184, -.274, 3.543, 6.38].map(z =>
  piece(-7.451, z, .754, .754, upper + 4.437));
export const back = [
  piece(7.953, -4.671, .474, 5.145, upper + 1.378), piece(7.953, 4.676, .474, 5.164, upper + 1.378),
  piece(4.872, -7.091, 5.917, .472, upper + 1.373),
];
export const piers = [-7.061, -4.567, -2.168, 2.165, 4.586, 7.064].map(z =>
  piece(7.947, z, .687, .656, upper + 2.121));
export const slide = piece(3.779, -5.338, 2.651, 2.991, upper + .689);
export const urn = piece(0, 0, .979, .979, 1.252);
export const bird = piece(3.177, 6.639, 1.236, .795, upper + 2.953, -.421);
export const flowerbeds = [
  piece(-3.974, -3.791, 2.883, 2.315, .514), piece(3.937, 3.674, 2.767, 2.418, .512),
];

type Plant = [u: number, v: number, size: number];
export const trees: Plant[] = [
  [-0.521, -0.796, 8.94], [-17.63, -0.124, 8.94], [16.128, 3.417, 8.94],
  [10.035, -4.496, 7.15], [6.215, 5.181, 5.97], [-9.342, -5.108, 6.1],
  [-9.085, 5.268, 5.83], [20.349, -5.243, 5.87],
];
export const palms: Plant[] = [
  [-18.947, -5.792, 1.487], [-13.982, 3.344, 1.466], [2.477, 4.909, 1.323],
  [16.627, -2.438, 1.447],
];
export const seats = [
  piece(-6.114, 6.845, 2.741, 0.886, .989, 0.156),
  piece(-1.536, 7.378, 2.741, 0.886, .989, 0.156),
  piece(18.599, 7.763, 2.741, 0.886, .989, -0.071),
];
export const meadow = ([x, z]: Point) => atSurvey(lawn, x, z);
export const trace: Plan = [
  [-24.445, 3.36], [-20.379, 2.856], [-16.132, 1.72], [-14.238, -1.857],
  [-9.738, -1.27], [-6.411, 1.43], [-2.347, 2.275], [1.973, 1.282],
  [4.336, -1.582], [6.173, -3.219], [11.857, -0.954], [14.152, 0.491],
  [17.463, 0.177], [20.237, -2.31], [24.469, -1.312],
];
export function islandEdge(radius: number): Plan {
  return Array.from({ length: 28 }, (_, j) => {
    const a = j * Math.PI / 14;
    return atSurvey(island, Math.cos(a) * radius, Math.sin(a) * radius);
  });
}

export function bindGarden(terrain: ShanghaiTerrain, solids: ShanghaiPolygon[], keys: ReadonlySet<string>) {
  if (!keys.has(sculptureKey)) return;
  terrain.addPaving(bayRect(plaza), () => plaza.h - .65);
  for (const b of tiers) terrain.addPaving(bayRect(b).map(world), () => b.h - .65);
  const wall = (points: Plan, h: number) => solids.push(bayObstacle('shanghaiTan/landscape/' + solids.length,
    points, Math.max(1.063, h)));
  for (const b of [...columns, ...piers, ...back, slide, bird, urn, ...flowerbeds]) wall(bayRect(b).map(world), b.h);
  for (const b of seats) wall(bayRect(b).map(meadow), b.h);
  for (const row of [trees, palms]) {
    for (const [x, z, h] of row) {
      const w = row === trees ? .044 * h : .416;
      wall(bayRect(piece(x, z, w, w, h)).map(meadow), row === trees ? h * .511 : h);
    }
  }
  wall(islandEdge(island.w / 2), 1.063);
  wall(bayRect(island, 0, 0, .633, .633), 5.674);
}
