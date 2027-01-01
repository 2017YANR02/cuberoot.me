import { atSurvey, bayObstacle, bayRect, type Survey } from './space-shanghai-banks31-dongjiadu-bay-survey';
import { poolKey, swim } from './space-shanghai-banks31-dongjiadu-tan-paths-plan';
import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

// Pool-local metres for the continuous waterline and terrace fittings.
// The narrow eastern channel connects the two lobes below the palms.
// https://p7.itc.cn/images01/20220403/227466116b8647778107bd671a6dd8a1.jpeg
export const surface = -.012;
export const pool: Plan = [
  [-3.94, -7.84], [1.892, -9.527], [2.518, -9.527], [2.518, -6.123],
  [9.914, -6.123], [9.914, 3.89], [5.343, 3.89], [5.343, 7.956],
  [4.481, 8.253], [5.105, 13.995], [2.961, 14.211], [2.961, 12.783],
  [-6.312, 12.783], [-6.312, 8.256], [-1.085, 8.256], [-1.085, 7.367],
  [3.326, 7.367], [3.326, 4.434], [2.039, 4.434], [2.039, 3.772],
  [3.321, 2.694], [3.321, -0.296], [-3.477, -0.296], [-3.477, -5.018],
  [-3.94, -5.018],
];
export const world = ([x, z]: Point) => atSurvey(swim, x, z);
const item = (x: number, z: number, w: number, d: number, h: number, angle = 0): Survey =>
  ({ centre: [x, z], angle, w, d, h });

export const deck = item(0, 0, swim.w, swim.d, swim.h);
export const link = item(16.027, .358, 2.942, 3.256, .061, -.063);
export const loungers = [
  item(-5.326, -9.853, .754, 2.009, .986, -0.29),
  item(-3.599, -10.455, .754, 2.009, .986, -0.29),
  item(-1.839, -10.992, .754, 2.009, .986, -0.29),
  item(-0.073, -11.516, .754, 2.009, .986, -0.29),
  item(-4.985, 14.868, .754, 2.009, .986, Math.PI),
  item(-3.296, 14.868, .754, 2.009, .986, Math.PI),
  item(-1.611, 14.868, .754, 2.009, .986, Math.PI),
  item(11.398, 5.762, .754, 2.009, .986, 0.016),
  item(9.672, 5.762, .754, 2.009, .986, 0.016),
];
export const ladders = [
  item(10.06, -2.585, .813, .841, .983, Math.PI / 2),
  item(-3.691, -3.862, .813, .841, .983, -Math.PI / 2),
  item(.934, 12.951, .813, .841, .983, Math.PI),
];

export const beds = [
  item(-2.336, 1.624, 10.381, 3.567, 0.683),
  item(-4.517, 5.582, 8.734, 3.568, 0.745),
  item(1.529, 6.364, 2.711, 1.718, 0.659),
  item(-12.579, -11.405, 2.669, 8.107, 0.643),
  item(-9.871, -15.632, 3.517, 2.047, 0.731),
  item(-12.013, -2.614, 4.251, 4.165, 0.862),
  item(11.905, 11.641, 4.289, 5.713, 0.712),
  item(13.307, -11.505, 2.011, 4.718, 0.626),
];

// The low enclosure returns at the two landings only.
export const kerbs = [
  item(-14.519, 0, .453, 35.689, .837), item(0, -17.619, 28.614, .447, .831),
  item(-7.887, 17.648, 12.954, .386, .816), item(8.702, 17.648, 11.311, .386, .816),
  item(14.518, -9.604, .448, 16.043, .931), item(14.518, 9.938, .448, 15.35, .916),
];

export const northShelter = item(6.216, -9.398, 7.396, 6.55, 3.397);
export const playShelter = item(-9.998, 10.455, 6.178, 7.372, 4.659, -Math.PI / 2);
export const benches = [-1, 1].map(s => item(northShelter.centre[0] + s * 2.529, -9.313, .731, 4.121, .559));
export function pillars(shelter: Survey) {
  const w = shelter.w / 2 - .48, d = shelter.d / 2 - .525;
  return [[w, d], [w, -d], [-w, d], [-w, -d]].map(([x, z]) =>
    item(...atSurvey(shelter, x, z), .331, .331, shelter.h));
}

export const stairX = -10.549, stairFront = 5.175, riser = .174, run = .364;
export const playHeight = swim.h + riser * 8;
export const stairs = Array.from({ length: 8 }, (_, j) =>
  item(stairX, stairFront + run * (j + .5), 2.148, run, swim.h + (j + 1) * riser));
export const terrace = item(-9.998, 10.8155, 7.372, 5.457, playHeight);
export const chute = item(-5.373, 10.455, 1.622, 3.126, 1.862, -Math.PI / 2);
export const rails = [
  item(stairX - 1.129, 6.628, .129, 2.969, 2.418), item(stairX + 1.129, 6.628, .129, 2.969, 2.418),
];
export const walls = [
  item(-13.427, 10.493, .514, 6.07, 2.431), item(-9.672, 13.306, 7.126, .476, 2.464),
  item(-12.505, 7.862, 1.644, .477, 2.464), item(-7.859, 7.862, 3.05, .477, 2.465),
  item(-6.686, 8.674, .745, 1.944, 2.321), item(-6.686, 12.224, .745, 1.913, 2.321),
  item(2.903, -8.615, .476, 4.975, 1.187), item(6.388, -6.38, 6.993, .479, 1.186),
  item(9.582, -8.631, .56, 4.974, 1.19),
];

export function bindSwim(terrain: ShanghaiTerrain, solids: ShanghaiPolygon[], overhead: ShanghaiPolygon[],
  keys: ReadonlySet<string>) {
  if (!keys.has(poolKey)) return;
  solids.push(bayObstacle('shanghaiTan/swim', pool.map(world), 1.063));
  for (const piece of [deck, link, terrace, ...stairs]) {
    terrain.addPaving(bayRect(piece).map(world), () => piece.h - .65);
  }
  const surfaces = [...beds, ...kerbs, ...walls, ...rails, chute, ...loungers, ...ladders, ...benches];
  for (const roof of [playShelter, northShelter]) {
    surfaces.push(...pillars(roof));
    overhead.push(bayObstacle('shanghaiTan/eave/' + roof.h, bayRect(roof, 0, 0, roof.w + .919, roof.d + .913)
      .map(world), roof.h + 2.681, roof.h - .29));
  }
  for (const piece of surfaces) {
    solids.push(bayObstacle('shanghaiTan/edge/' + solids.length, bayRect(piece).map(world),
      Math.max(1.063, piece.h)));
  }
}
