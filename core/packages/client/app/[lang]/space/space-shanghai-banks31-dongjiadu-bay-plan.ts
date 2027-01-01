import { bindBayGarden } from './space-shanghai-banks31-dongjiadu-bay-garden-plan';
import { atSurvey, bayObstacle, bayRect, type Survey } from './space-shanghai-banks31-dongjiadu-bay-survey';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

// The rendering and the sight-line index must use the same height. This
// matters here in both directions. Several towers are recorded as 12 m
// and the small east garden lodge came with the tower height of 72.8 m.
export type Tower = {
  way: number; rows: number; roof: number; screen: number;
  entrance: number; order: number[];
};
export const bayPair: Tower[] = [
  { way: 293563955, rows: 23, roof: 80.34, screen: 6.286, entrance: 6, order: [0, 1, 2, 3, 4, 5, 6, 7] },
  { way: 293563954, rows: 23, roof: 80.34, screen: 6.411, entrance: 2, order: [1, 0, 7, 6, 5, 4, 3, 2] },
];
export type Wing = {
  way: number; order: number[]; entry: number; roof: number; rows: number;
  loggia: number; screen: number; plant: number;
};
export const west: Wing[] = [
  { way: 501429424, order: [3, 0, 1, 2], entry: 3, roof: 76.793, rows: 21, loggia: 5.529, screen: 4.572, plant: 3.343 },
  { way: 501429425, order: [0, 1, 2, 3], entry: 1, roof: 73.272, rows: 20, loggia: 5.018, screen: 4.142, plant: 3.538 },
];
export const south: Wing[] = [
  { way: 501429428, order: [0, 1, 2, 3], entry: 3, roof: 80.168, rows: 21, loggia: 4.714, screen: 3.364, plant: 3.071 },
  { way: 501429422, order: [0, 3, 2, 1], entry: 3, roof: 80.168, rows: 21, loggia: 4.944, screen: 3.364, plant: 3.071 },
  { way: 501429427, order: [0, 1, 2, 3, 4, 5], entry: 2, roof: 95.294, rows: 28, loggia: 5.967, screen: 5.181, plant: 3.689 },
];

export const bayLodges = [
  { way: 1318376926, height: 12.704 },
  { way: 1318376927, height: 12.494 },
  { way: 1318376928, height: 10.784 },
];
type BayBlock = { key: string; height: number; entry?: [number, number] };
function buildings() {
  const map = new Map<string, BayBlock>();
  const tower = (key: string, b: Wing | Tower) => {
    const i = 'entry' in b ? b.entry : b.entrance;
    const height = b.roof + ('plant' in b ? b.plant : b.screen);
    map.set('way/' + b.way, { key, height, entry: [b.order[i], b.order[(i + 1) % b.order.length]] });
  };
  for (const b of bayPair) tower('dongjiaduBayNorth', b);
  for (const b of west) tower('dongjiaduBayWest', b);
  for (const b of south) tower('dongjiaduBaySouth', b);
  for (const b of bayLodges) map.set('way/' + b.way, { key: 'dongjiaduBayLodges', height: b.height });
  return map;
}
const bayBlocks = buildings();

// The original survey has no lot at the restored courtyards. Orient
// their ridges on the orthophoto and leave the existing school lane clear.
export const courtKey = 'dongjiaduBayCourt';
// 242.52 m² ground plan and 12.70 m envelope in the conservation record.
export const lu: Survey = { centre: [-95.614, 3777.983], angle: -.016, w: 19.82, d: 12.236, h: 12.7 };
export const shen: Survey = { centre: [-38.525, 3815.115], angle: -.013, w: 23.494, d: 24.281, h: 12.913 };
export const laneRows: Survey[] = [
  { centre: [-118.242, 3777.153], angle: -.009, w: 13.602, d: 10.842, h: 12.176 },
  { centre: [-53.801, 3776.766], angle: -.016, w: 50.178, d: 11.951, h: 12.506 },
  { centre: [-61.783, 3793.024], angle: -.015, w: 33.478, d: 11.237, h: 12.128 },
  { centre: [-118.486, 3794.023], angle: -.006, w: 13.107, d: 12.356, h: 10.297 },
  { centre: [-90.193, 3810.236], angle: -.007, w: 69.734, d: 11.981, h: 11.791 },
];
export const northernVilla: Survey = { centre: [124.456, 3699.413], angle: -.226, w: 12.613, d: 20.086, h: 12.702 };

export const oval: Survey = { centre: [124.96, 3866.285], angle: -.263, w: 13.411, d: 26.817, h: 6.527 };
export const ovalOutline = Array.from({ length: 32 }, (_, i) => {
  const t = i * Math.PI / 16;
  return atSurvey(oval, oval.w / 2 * Math.cos(t), oval.d / 2 * Math.sin(t));
});
export const ovalLegs = [-1, 1].flatMap(s => [-8.621, 0, 8.621].map(v => {
  const u = s * (v === 0 ? 5.933 : 4.292);
  return { u, v, plan: bayRect(oval, u, v, .389, .437) };
}));
export const booth = bayRect(oval, -3.433, 0, 4.292, 10.682);

export function bindBay(terrain: ShanghaiTerrain, host: ShanghaiPolygon, keys: ReadonlySet<string>) {
  const b = bayBlocks.get(host.id);
  if (!b || !keys.has(b.key)) return;
  const walls: ShanghaiPolygon[] = [];
  const overhead: ShanghaiPolygon[] = [{ ...host, height: b.height - .65 }];
  if (b.entry) {
    // bayBase's portico projects 3.78 m beyond the old footprint. Keep the
    // stone step walkable between the steel posts and the canopy above eye level.
    const [[x, z], [u, v]] = b.entry.map(i => host.points[i]);
    const frame: Survey = { centre: [(x + u) / 2, (z + v) / 2], angle: Math.atan2(z - v, x - u),
      w: 8.929, d: 3.956, h: 3.897 };
    overhead.push(bayObstacle(host.id + '/canopy', bayRect(frame, 0, 1.801), frame.h, 3.49));
    for (const s of [-1, 1]) walls.push(bayObstacle(host.id + '/post/' + s,
      bayRect(frame, s * 3.747, 3.094, .483, .519), 3.619));
    terrain.addPaving(bayRect(frame, 0, 1.697, 6.296, 3.317), () => -.56);
  }
  if (host.id === 'way/' + south[0].way) {
    if (keys.has(courtKey)) {
      for (const [i, site] of [lu, shen, ...laneRows, northernVilla].entries())
        walls.push(bayObstacle('court/' + i, bayRect(site), site.h));
    }
    bindBayGarden(terrain, walls, overhead, keys);
  }
  if (host.id === 'way/' + bayLodges[0].way) {
    overhead.push(bayObstacle('porte-cochere', ovalOutline, oval.h, 5.769));
    for (const [i, leg] of ovalLegs.entries()) walls.push(bayObstacle('post/' + i, leg.plan, 6.127));
    walls.push(bayObstacle('lobby', booth, 6.127));
    terrain.addPaving(ovalOutline, () => -.574);
  }
  terrain.openArcade(host, () => false, walls, overhead);
}
