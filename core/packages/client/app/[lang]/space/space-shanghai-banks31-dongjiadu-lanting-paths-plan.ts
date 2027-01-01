import { atSurvey, bayObstacle, bayRect, spanFrame, type Survey } from './space-shanghai-banks31-dongjiadu-bay-survey';
import { footprint, hallGrade, lane, type Place, type Rect } from './space-shanghai-banks31-dongjiadu-lanting-place';
import { world } from './space-shanghai-banks31-dongjiadu-lanting-plan';
import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

export type Garden = {
  rim: Plan; gates: [edge: number, coordinate: number, gap: number][];
  routes: { width: number; points: Plan }[]; pools: Rect[];
};
export type Barrier = { b: Survey; gate: boolean; main: boolean };
const west: Garden = {
  rim: [
    [-103.944, -103.623], [-81.435, -99.329], [-15.334, -100.748],
    [-10.312, -95.274], [-10.312, -16.987], [-17.314, -9.274],
    [-109.817, -9.274], [-125.019, -14.621], [-110.663, -97.527],
  ],
  gates: [
    [3, -50.197, 9.661], [5, -76.635, 5.92], [7, -41.341, 6.269],
  ],
  routes: [
    { width: 4.764, points: [
      [-9.5, -50.197], [-25.431, -50.197], [-34.678, -50.197],
      [-64.598, -50.197], [-76.635, -43.213], [-95.361, -41.341],
      [-121, -41.341],
    ] },
    { width: 3.124, points: [
      [-76.635, -8], [-76.635, -43.213],
    ] },
    { width: 2.716, points: [
      [-101.85, -41.341], [-101.85, -32],
    ] },
    { width: 3.121, points: [
      [-64.598, -50.197], [-64.598, -67],
    ] },
  ],
  pools: [
    { x: -49.643, z: -61.137, w: 20.922, d: 6.071 },
    { x: -27.027, z: -61.991, w: 8.932, d: 5.279 },
    { x: -68.315, z: -23.137, w: 8.672, d: 7.219 },
  ],
};
const east: Garden = {
  rim: [
    [20.035, -111.551], [88.537, -116.716], [96.432, -109.481],
    [102.318, -20.32], [95.832, -12.298], [22.347, -11.482],
    [14.706, -16.344], [14.706, -105.817],
  ],
  gates: [
    [2, -49.712, 7.58], [4, 56.143, 4.687], [6, -49.712, 9.131],
  ],
  routes: [
    { width: 4.195, points: [
      [12, -49.712], [36.86, -49.712], [101, -49.712],
    ] },
    { width: 3.261, points: [
      [56.143, -10], [56.143, -49.712], [56.143, -66.801],
    ] },
    { width: 3.031, points: [
      [75.903, -49.712], [75.903, -38.545],
    ] },
    { width: 3.176, points: [
      [36.86, -35.284], [36.86, -71.543],
    ] },
  ],
  pools: [
    { x: 25.845, z: -65.227, w: 13.16, d: 8.346 },
    { x: 45.925, z: -65.227, w: 10.94, d: 8.137 },
    { x: 71.151, z: -59.268, w: 19.486, d: 5.874 },
  ],
};

export const garden = (p: Place) => p.west ? west : east;
export const wallHeight = 2.214, portal = 4.417;
export const width = .311;

// On the long east and west sides use a Z coordinate for the doors.
// On the short side the gate centre is the X of the cross-garden lane.
export function barriers({ rim, gates }: Garden): Barrier[] {
  const list: Barrier[] = [];
  const segment = (a: Point, b: Point) => list.push({
    b: spanFrame(b, a, width, wallHeight), gate: false, main: false,
  });
  for (let i = 0; i < rim.length; i++) {
    const a = rim[i], b = rim[(i + 1) % rim.length];
    const entry = gates.find(q => q[0] === i);
    if (!entry) {
      segment(a, b);
      continue;
    }
    const [, c, gap] = entry;
    const axis = Math.abs(a[0] - b[0]) > Math.abs(a[1] - b[1]) ? 0 : 1;
    const t = (c - a[axis]) / (b[axis] - a[axis]);
    const f = spanFrame(b, a, width, wallHeight);
    const u = (.5 - t) * f.w;
    const p = atSurvey(f, u + gap / 2, 0), q = atSurvey(f, u - gap / 2, 0);
    segment(a, p);
    list.push({ b: spanFrame(q, p, 1.133, portal), gate: true, main: gap > 8 });
    segment(q, b);
  }
  return list;
}

export function bindPaths(p: Place, terrain: ShanghaiTerrain, walls: ShanghaiPolygon[], overhead: ShanghaiPolygon[]) {
  const g = garden(p), id = p.pathKey + '/';
  terrain.addPaving(world(p.edge), () => lane - .65);
  for (const [i, { b, gate, main }] of barriers(g).entries()) {
    if (!gate) {
      walls.push(bayObstacle(id + i, world(bayRect(b)), b.h));
      continue;
    }
    const h = main ? portal : 3.134;
    for (const s of [-1, 1]) {
      const pier = bayRect(b, s * (b.w / 2 - .142), 0, main ? 1.085 : .736, b.d);
      walls.push(bayObstacle(id + i + '/' + s, world(pier), h));
    }
    if (!main) continue;
    const roof = world(bayRect(b, 0, -.027, b.w + 2.249, 3.788));
    overhead.push(bayObstacle(id + i + '/porch', roof, b.h + .131, b.h - .617));
    terrain.addPaving(world(bayRect(b, 0, 0, b.w + 1.088, 3.041)), () => hallGrade - .65);
  }
}

export function bindPools(p: Place, walls: ShanghaiPolygon[]) {
  for (const [i, b] of garden(p).pools.entries()) {
    const shape = world(footprint(b, .569));
    walls.push(bayObstacle(p.gardenKey + '/pool/' + i, shape, 1.083));
  }
}
