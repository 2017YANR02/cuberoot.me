import { gardenFloor } from './space-shanghai-banks31-dongjiadu-haiqi-plan';
import { clears } from './space-shanghai-banks31-planting';
import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

export const courtKey = 'dongjiaduHaiqiCourt';
export const streetKey = 'dongjiaduHaiqiStreet';
export const gardenKey = 'dongjiaduHaiqiGarden';
export const gateKey = 'dongjiaduHaiqiGate';

// The garden is raised 5.4 metres above the two driveway mouths.
// https://m.focus.cn/xtopic/TURBd056STNNemc1?anchor=xiangqing
// The long lines follow the four surveyed slabs. Keep the areas under
// the projected garage canopies at street level.
export const plate: Plan = [
  [-64.95, 3434], [-5.187, 3413.79], [2.451, 3411.7],
  [23.747, 3411.7], [40.35, 3411.7], [53.57, 3448.2],
  [62.57, 3475.6], [52.09, 3488.735], [5.23, 3486.548],
  [-6.94, 3486.548], [-9.21, 3489.03], [-48.67, 3504.67],
  [-58.1, 3483.1], [-45.143, 3477.18], [-54, 3454.14], [-63.73, 3449.29],
];
export const grade = .027;
export const stairs = [
  { x: 1.021, z: 3486.548, side: 1 },
  { x: 12.351, z: 3411.7, side: -1 },
];
export type Stair = typeof stairs[number];
export const stairHalf = 2.313;
const steps = 32, run = .339, landing = 1.469;
const tread = (i: number) => i * run + Math.floor(i / 12) * landing;
export const approach = tread(steps);
export const landingLength = 4.471;
export const landingHalf = 3.126;
export const flights = Array.from({ length: steps }, (_, i) => ({
  a: tread(i), b: tread(i + 1), height: gardenFloor - i * (gardenFloor - grade) / steps,
}));
export function stairBand({ x, z, side }: Stair, a: number, b: number, l: number, r: number): Plan {
  return [[x + l, z + side * a], [x + r, z + side * a], [x + r, z + side * b], [x + l, z + side * b]];
}

const deckWalk: Plan = [
  [-64.17, 3435.48], [-4.647, 3415.44], [2.063, 3412.57], [39.71, 3412.57],
  [52.94, 3448.546], [61.71, 3475.261], [50.89, 3487.163],
  [4.584, 3484.388], [-7.611, 3484.388], [-10.168, 3487.513],
  [-48.055, 3503.153], [-56.701, 3483.648], [-42.465, 3477.823],
  [-52.71, 3452.761], [-62.953, 3448.717],
];

export function solid(host: ShanghaiPolygon, id: string, points: Plan, h: number, base = -.398): ShanghaiPolygon {
  return { id: host.id + '/haiqi/' + id, kind: 'building', points, minHeight: base - .65, height: h - .65 };
}

export function bindCourt(host: ShanghaiPolygon, terrain: ShanghaiTerrain, walls: ShanghaiPolygon[],
  overhead: ShanghaiPolygon[], obstructions: Plan[]) {
  walls.push(solid(host, 'plinth', plate, gardenFloor));
  const surface = gardenFloor - .65;
  terrain.addPaving(deckWalk, (x, z) => obstructions.every(block => clears([x, z], block, .338))
    ? surface : -Infinity);
  for (const [j, stair] of stairs.entries()) {
    terrain.addPaving(stairBand(stair, approach, approach + landingLength,
      -landingHalf, landingHalf), () => grade - .65);
    // The smaller upper walking footprint is connected across the
    // terrace edge by the last tread. Only the rails block at grade.
    for (const s of [-1, 1])
      walls.push(solid(host, 'cheek/' + j + '/' + s, stairBand(stair, 0, approach,
        s * stairHalf - .135, s * stairHalf + .135), 1.385));
    for (const [i, { a, b, height }] of flights.entries()) {
      const plan = stairBand(stair, i === 0 ? -2.713 : a, b, .417 - stairHalf, stairHalf - .417);
      terrain.addPaving(plan, () => height - .65);
      overhead.push(solid(host, 'step/' + j + '/' + i, stairBand(stair, a, b, -stairHalf, stairHalf), height));
    }
  }
}

export function square([x, z]: Point, w: number, d = w): Plan {
  return [[x - w / 2, z - d / 2], [x + w / 2, z - d / 2],
    [x + w / 2, z + d / 2], [x - w / 2, z + d / 2]];
}
