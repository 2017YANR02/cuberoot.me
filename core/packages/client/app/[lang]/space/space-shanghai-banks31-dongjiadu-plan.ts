import type { Plan, Point } from './space-shanghai-block';
import { bindBay } from './space-shanghai-banks31-dongjiadu-bay-plan';
import { bindWharfLanes } from './space-shanghai-banks31-dongjiadu-fuxing-lanes';
import { alleyKey, bindFuxing, depotKey, hallKey, officeKey, southKey } from './space-shanghai-banks31-dongjiadu-fuxing-plan';
import { bindGutaiEntry, eastWay } from './space-shanghai-banks31-dongjiadu-gutai-plan';
import { housingKeys } from './space-shanghai-banks31-dongjiadu-haiqi-plan';
import { bindHaiqi } from './space-shanghai-banks31-dongjiadu-haiqi-world';
import { bindJiuliGarden, jiuliHost, jiuliKey } from './space-shanghai-banks31-dongjiadu-jiuli-plan';
import { bindShangwen, schoolKey, schoolWay } from './space-shanghai-banks31-dongjiadu-shangwen-plan';
import { apartmentKey } from './space-shanghai-banks31-dongjiadu-shenjiang-plan';
import { bindShenjiang } from './space-shanghai-banks31-dongjiadu-shenjiang-world';
import { bindFuxin, fuxinKeys } from './space-shanghai-banks31-dongjiadu-fuxin-plan';
import { bindShanghaiTan, hasShanghaiTan } from './space-shanghai-banks31-dongjiadu-tan-world';
import { bindSino, hasSino } from './space-shanghai-banks31-dongjiadu-sino-world';
import { bindYuelai, yuelaiKeys } from './space-shanghai-banks31-dongjiadu-yuelai-plan';
import {
  bindNorthStair, bindOilLanes, bindWestCourt, northWay, oilKey, oilLots, plazaKey, poolLaneKey, poolLots, westWay,
} from './space-shanghai-banks31-dongjiadu-oil-plan';
import { bindQuays } from './space-shanghai-banks31-dongjiadu-quay-plan';
import { bindWaima, lundaWay, waimaKey } from './space-shanghai-banks31-dongjiadu-waima-plan';
import { bindWangjiazui, cornerKey } from './space-shanghai-banks31-dongjiadu-wangjiazui-plan';
import { bindPrimary } from './space-shanghai-banks31-dongjiadu-yizhong-world';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

// The renderers and the foot-level survey share these axes. Keep this module
// independent of Three.js so both scene loaders can open exactly the same lots.
export type Shed = {
  way: number; no: number; centre: Point; angle: number; rows: number; pitch: number;
  coreWidth: number; coreOffset: number; service: number;
};
export const sheds: Shed[] = [
  { way: 859488816, no: 1, centre: [292.6, 3576.7], angle: -.396, rows: 4, pitch: 3.83, coreWidth: 5.45, coreOffset: 20, service: 1.54 },
  { way: 859488823, no: 2, centre: [336, 3682.6], angle: -.269, rows: 4, pitch: 4.57, coreWidth: 13, coreOffset: 13, service: 3.35 },
  { way: 859488824, no: 3, centre: [357.7, 3750.2], angle: -.316, rows: 2, pitch: 5.33, coreWidth: 14, coreOffset: 23, service: 5.55 },
  { way: 859488825, no: 4, centre: [385, 3847], angle: -.303, rows: 3, pitch: 4.44, coreWidth: 13, coreOffset: 20, service: 3.64 },
  { way: 859488826, no: 5, centre: [410, 3944], angle: -.204, rows: 4, pitch: 4.28, coreWidth: 8.4, coreOffset: 22, service: 3.43 },
];
export const head = 4.55;
export const gateWay = 859488812, gateCentre = 5.72, gateSpan = 7.329;
export const shopWay = 1286965541, shopRetreat = .277;
const datum = -.65;
type Axis = (x: number, z: number) => number;

// Cut a solid plan at a signed distance from its local cross street. The
// remaining solids constrain camera booms too, even while details are hidden.
function halfPlane(p: Plan, distance: Axis): Plan {
  const out: Plan = [];
  let a = p[p.length - 1], da = distance(...a);
  for (const b of p) {
    const db = distance(...b);
    if (da * db < 0) {
      const t = da / (da - db);
      out.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
    }
    if (db >= 0) out.push(b);
    a = b;
    da = db;
  }
  return out;
}

function open(terrain: ShanghaiTerrain, host: ShanghaiPolygon, axis: Axis, ranges: [number, number][],
  soffit: number, roof: number) {
  const walls: ShanghaiPolygon[] = [];
  for (const [lo, hi] of ranges) {
    const low = halfPlane(host.points, (x, z) => axis(x, z) - lo);
    if (low.length < 3) return;
    const points = halfPlane(low, (x, z) => hi - axis(x, z));
    if (points.length < 3) return;
    walls.push({ id: host.id + '/pier/' + walls.length, kind: 'building', points,
      minHeight: datum - .3, height: datum + soffit });
  }
  const allowed = (x: number, z: number) => {
    const v = axis(x, z);
    return ranges.every(([lo, hi]) => v < lo || v > hi);
  };
  terrain.openArcade(host, allowed, walls, [
    { ...host, id: host.id + '/overhead', minHeight: datum + soffit, height: datum + roof },
  ]);
}

export function bindDongjiaduPassages(terrain: ShanghaiTerrain, polygons: readonly ShanghaiPolygon[],
  authored: ReadonlySet<string>) {
  bindQuays(terrain, authored);
  bindPrimary(terrain, polygons, authored);
  if (authored.has(alleyKey)) bindWharfLanes(terrain);
  const docks = authored.has('dongjiaduDocks'), gate = authored.has('dongjiaduShikumen');
  const shops = authored.has('dongjiaduMarket');
  const gutai = authored.has('dongjiaduGutai');
  const haiqi = housingKeys.some(key => authored.has(key));
  const garden = authored.has(jiuliKey) && authored.has('dongjiaduJiuliEast');
  const school = authored.has(schoolKey);
  const shenjiang = authored.has(apartmentKey);
  const fuxin = fuxinKeys.some(key => authored.has(key));
  const shanghaiTan = hasShanghaiTan(authored);
  const sino = hasSino(authored);
  const yuelai = yuelaiKeys.some(key => authored.has(key));
  const corner = authored.has(cornerKey);
  const bay = ['North', 'West', 'South', 'Lodges'].some(s => authored.has('dongjiaduBay' + s));
  const fuxing = [officeKey, southKey, depotKey, hallKey].some(key => authored.has(key));
  const lunda = authored.has('dongjiaduLunda');
  const annex = new Map<string, number>();
  if (authored.has(oilKey)) for (const way of oilLots) annex.set('way/' + way, way);
  if (authored.has(poolLaneKey)) for (const way of poolLots) annex.set('way/' + way, way);
  if (!docks && !gate && !shops && !gutai && !garden && !lunda && !bay && !school &&
      !corner && !fuxing && !fuxin && !haiqi && !shenjiang && !shanghaiTan && !sino && !yuelai && !annex.size)
    return;
  const lots = new Map(sheds.map(s => ['way/' + s.way, s]));
  for (const host of polygons) {
    if (host.kind !== 'building' || host.holes?.length || host.points.length < 4) continue;
    if (bay) bindBay(terrain, host, authored);
    if (sino) bindSino(terrain, host, authored);
    if (fuxing) bindFuxing(terrain, host, authored);
    if (fuxin) bindFuxin(terrain, host, authored);
    if (haiqi) bindHaiqi(terrain, host, authored);
    if (shenjiang) bindShenjiang(terrain, host, authored);
    if (shanghaiTan) bindShanghaiTan(terrain, host, authored);
    if (yuelai) bindYuelai(terrain, host, authored);
    if (school && host.id === 'way/' + schoolWay) bindShangwen(terrain, host, authored);
    if (corner) bindWangjiazui(terrain, host);
    const s = docks && lots.get(host.id), oil = annex.get(host.id);
    if (s) {
      const [cx, cz] = s.centre, sn = Math.sin(s.angle), cs = Math.cos(s.angle);
      const along = (x: number, z: number) => (cx - x) * sn + (z - cz) * cs;
      // Columns start 5.04 m from the axis. Keep clearance for their wider
      // bases. The first warehouse also projects over pedestrian way 257425041.
      const north = s.no === 1 ? -38.88 : -Infinity;
      open(terrain, host, along, [[north, -3.99], [3.99, Infinity]],
        head - .394, head + s.rows * s.pitch + s.service + 1.14);
    } else if (oil) {
      bindOilLanes(terrain, host, oil, authored.has(plazaKey));
    } else if (gate && host.id === 'way/' + northWay) {
      bindNorthStair(terrain, host);
    } else if (gate && host.id === 'way/' + westWay) {
      bindWestCourt(terrain, host, authored.has(plazaKey));
    } else if (garden && host.id === 'way/' + jiuliHost) {
      bindJiuliGarden(terrain, host);
    } else if (gutai && host.id === 'way/' + eastWay) {
      bindGutaiEntry(terrain, host);
    } else if (lunda && host.id === 'way/' + lundaWay) {
      bindWaima(terrain, host, authored.has(waimaKey));
    } else if (gate && host.id === 'way/' + gateWay) {
      const [[ax, az], [bx, bz]] = host.points, length = Math.hypot(ax - bx, az - bz);
      const across = (x: number, z: number) =>
        ((x - ax) * (ax - bx) + (z - az) * (az - bz)) / length + length / 2 - gateCentre;
      const gap = gateSpan / 2 - .453;
      open(terrain, host, across, [[-Infinity, -gap], [gap, Infinity]], 4.343, 13.618);
    } else if (shops && host.id === 'way/' + shopWay) {
      const [a, b, c, d] = host.points;
      const x0 = c[0] + shopRetreat * (b[0] - c[0]), z0 = c[1] + shopRetreat * (b[1] - c[1]);
      const dx = d[0] + shopRetreat * (a[0] - d[0]) - x0, dz = d[1] + shopRetreat * (a[1] - d[1]) - z0;
      const span = Math.hypot(dx, dz);
      const south = (x: number, z: number) => ((x - x0) * dz - (z - z0) * dx) / span;
      open(terrain, host, south, [[-Infinity, .796]], 4.384, 18.184);
    }
  }
}
