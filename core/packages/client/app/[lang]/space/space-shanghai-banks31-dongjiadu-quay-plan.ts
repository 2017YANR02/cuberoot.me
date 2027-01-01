import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiRoad } from './space-shanghai-bridges';
import { offsetPoint } from './space-shanghai-plan-path';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

// The first points are the handover to the Bansongyuan section. Read all
// bends in the walking lane from the same survey used by the pedestrians.
export const quayKey = 'dongjiaduSouthQuay';
export const wharfKey = 'dongjiaduWarehouseQuay';
export const walkwayHeight = .106, walkwayWidth = 6.4;
export const bank: Plan = [
  [202.4, 4719], [236.8, 4646.7], [334.6, 4453], [344.8, 4426.8], [350.3, 4409.1],
  [364.8, 4375.2], [379.7, 4343.6], [383.5, 4335.3], [385.8, 4327.7], [391.3, 4315.9],
];
const stairs = [1117841022, 1117841023, 1007200352, 1117841021];
export function quayPlan(roads: readonly ShanghaiRoad[]) {
  const lane = roads.find(r => r.id === 870468703)?.points.filter(([, z]) => z <= 4720.1);
  const street = roads.find(r => r.id === 1298040473)?.points.filter(([, z]) => z < 4719 && z > 4315);
  if (!lane || !street || lane.length < 2 || street.length < 2) return;
  street.unshift([169.5, 4719]);
  street.push([367.77, 4315]);
  const openings = stairs.flatMap(id => {
    const link = roads.find(r => r.id === id);
    if (!link || link.points.length !== 2) return [];
    const [a, b] = link.points, span = Math.hypot(b[0] - a[0], b[1] - a[1]);
    // The Huiguan approach starts on a pedestrian island. The other three
    // start on the road centreline. Keep the dressed apron off the asphalt.
    const t = (id === 1007200352 ? .19 : 3.68) / span;
    const start: Point = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    return [{ id, path: [start, b] }];
  });
  const edge = street.map((_, i) => offsetPoint(street, i, 3.54));
  const subgrade = street.map((_, i) => offsetPoint(street, i, -3.368));
  return { subgrade, edge, lane, openings };
}

// Stop the low deck exactly at the foot of bridge 870468702. The second
// line passes the warehouse shops before turning back to Waima Road.
export const wharfBank: Plan = [
  [455.9, 3972.6], [457.2, 3932.9], [449.1, 3884.1], [441.2, 3852.7], [406.7, 3745.2],
  [377.3, 3666.3], [332.4, 3566.8], [293.53, 3490],
];
export function wharfPlan(roads: readonly ShanghaiRoad[]) {
  const lane = roads.find(r => r.id === 781769196)?.points.filter(([, z]) => z >= 3490);
  const inner = roads.find(r => r.id === 257425041)?.points;
  const road = roads.find(r => r.id === 57399925)?.points.filter(([, z]) => z <= 4014.5 && z >= 3490);
  if (!lane || !inner || !road || lane.length !== 23 || inner.length !== 12 || road.length !== 9) return;
  lane.push([283.043, 3490]);
  road.push([240.96, 3490]);
  return { lane, inner, road };
}

export function bindQuays(terrain: ShanghaiTerrain, authored: ReadonlySet<string>) {
  const strip = (path: Plan, width: number, y: number) => {
    const edge = (side: number) => path.map((_, i) => offsetPoint(path, i, side * width / 2));
    terrain.addPaving([...edge(-1), ...edge(1).reverse()], () => y - .65);
  };
  const south = authored.has(quayKey) && quayPlan(terrain.roads);
  if (south) {
    strip(south.lane, walkwayWidth, walkwayHeight);
    for (const { path } of south.openings) strip(path, 3.88, .083);
  }
  const wharf = authored.has(wharfKey) && wharfPlan(terrain.roads);
  if (wharf) strip(wharf.lane, walkwayWidth, walkwayHeight);
}
