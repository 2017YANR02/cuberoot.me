import type { Plan, Point } from './space-shanghai-block';
import type { BridgeRoadSegment } from './space-shanghai-bridge-roam';
import type { ShanghaiPolygon } from './space-shanghai-geometry';

// The western boundary of the hospital amenity 981198286 is the
// centreline of 116884338. The original adjacent shop also runs to
// that centreline. Stream them together to maintain the whole passage.
export const laoqingyunKey = 'shiliupuLaoqingyun', sideShop = 981198287;
export const silverPin: Point = [-723.6, 2892.3];
export const oldShop: Plan = [
  [-739.384, 2886.1], [-729.563, 2886.1], [-729.192, 2897.183], [-739.295, 2895.572],
];
export const jinglaoAxis: [number, number, number] = [-726.5, 2897.8, Math.atan2(-.4, 11.7)];
const [x, z, a] = jinglaoAxis, c = Math.cos(a), s = Math.sin(a);
export function jinglaoPoint(u: number, d: number): Point {
  return [x + c * u - s * d, z + s * u + c * d];
}

// Positive D faces Fangbang. The south frontage has its own skew,
// unlike the deep courtyard and the passage behind it.
const lip = (u: number) => .19 * u - .202;
const west = -2.68, east = 2.674, end = -10.993;
export const hallPlan: Plan = [
  jinglaoPoint(east, -14.799), jinglaoPoint(4.214, -14.799), jinglaoPoint(4.214, -20.347),
  jinglaoPoint(15.138, -16.844), jinglaoPoint(14.512, lip(14.512)), jinglaoPoint(east, lip(east)),
];
export const roomPlan: Plan = [
  jinglaoPoint(west, end), jinglaoPoint(east, end), hallPlan[5], oldShop[2],
];
export const hallTop = 13.069, roomsTop = 12.123, shopTop = 10.346;
export const passageHead = 3.762;
export const jinglaoCeilings: BridgeRoadSegment[] = [];
const divisions = 12, width = (east - west) / divisions;
for (let i = 0; i < divisions; i++) {
  const u = west + width * (i + .5);
  const depth = roomsTop - passageHead;
  jinglaoCeilings.push({
    id: 'jinglao-overhead-' + i, a: jinglaoPoint(u, end - .287),
    b: jinglaoPoint(u, lip(u + width / 2) + .464), width: width + .002, depth,
    from: roomsTop - .65, to: roomsTop - .65, access: 'ceiling',
  });
}

function foot(id: string, p: Plan, top: number): ShanghaiPolygon {
  return { kind: 'building', id, points: [...p, p[0]], height: top - .65, minHeight: -1.074 };
}

export function bindJinglaoGround(ground: ShanghaiPolygon[], keys: ReadonlySet<string>) {
  if (!keys.has(laoqingyunKey)) return;
  const i = ground.findIndex(p => p.id === 'way/' + sideShop && p.kind === 'building');
  if (i < 0) return;
  ground.splice(i, 1, foot('jinglao-west-shop', oldShop, shopTop), foot('jinglao-silver', hallPlan, hallTop));
}
