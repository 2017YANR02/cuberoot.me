import { siteAxis, siteWriter, type Axis } from './space-shanghai-banks31-nanmatou-axes';
import { bindBrickCourtGround, bindBrickCourtPaving } from './space-shanghai-banks31-nanmatou-brick-court-plan';
import { bindBrickBaysGround, bindBrickBaysPaving } from './space-shanghai-banks31-nanmatou-brick-bays-plan';
import { bindBrickPathGround, bindBrickPathPaving } from './space-shanghai-banks31-nanmatou-brick-verge-plan';
import { bindNanpuBrickGround } from './space-shanghai-banks31-nanmatou-brick-plan';
import { bindDongjiangGround, bindDongjiangPaving } from './space-shanghai-banks31-nanmatou-dongjiang-plan';
import { bindDongsanGround, bindDongsanPaving } from './space-shanghai-banks31-nanmatou-dongsan-ground';
import { bindLanyueCourtGround, bindLanyueCourtPaving } from './space-shanghai-banks31-nanmatou-lanyue-court-plan';
import { bindLanyueGarden, bindLanyueTrees } from './space-shanghai-banks31-nanmatou-lanyue-garden-plan';
import { bindLanyueGround } from './space-shanghai-banks31-nanmatou-lanyue-plan';
import { financeLots, hualinBuildings, hualinKey } from './space-shanghai-banks31-nanmatou-finance-plan';
import {
  nanpuBankAxis, nanpuCars, nanpuHall, nanpuHallKey, nanpuHallTop,
  nanpuLodge, nanpuLodgeKey, nanpuLodgeTop, nanpuParkingKey,
} from './space-shanghai-banks31-nanmatou-nanpu-plan';
import { bindEyePaving } from './space-shanghai-banks31-nanmatou-nanzhan-eye-plan';
import { bindRimGround, bindRimPaving } from './space-shanghai-banks31-nanmatou-nanzhan-rim-plan';
import { bindTerraceGround, bindTerracePaving } from './space-shanghai-banks31-nanmatou-nanzhan-terrace-plan';
import { bindNanzhanGround, bindNanzhanPaving } from './space-shanghai-banks31-nanmatou-nanzhan-plan';
import { bindLawnPaving } from './space-shanghai-banks31-nanmatou-nanpu-lawn-plan';
import type { Paving } from './space-shanghai-banks31-nanmatou-nanpu-paving';
import { bindRoofPaving, roofWall, roofWallHeight, turfRoofKey } from './space-shanghai-banks31-nanmatou-nanpu-roof-plan';
import { bindRoseArch, bindRoseSoil } from './space-shanghai-banks31-nanmatou-rose-plan';
import { bindPumingGroveGround, bindPumingGrovePaving } from './space-shanghai-banks31-nanmatou-puming-grove-plan';
import { bindSquareGround, bindSquarePaving } from './space-shanghai-banks31-nanmatou-puming-square-plan';
import { bindBayCars, bindPumingBays } from './space-shanghai-banks31-nanmatou-puming-bays-plan';
import { bindPujiangCourt, bindPujiangPots } from './space-shanghai-banks31-nanmatou-pujiang-court-plan';
import { bindPujiangGround, bindPujiangPaving } from './space-shanghai-banks31-nanmatou-pujiang-plan';
import { bindHallGround, bindHallPaving } from './space-shanghai-banks31-nanmatou-puming-hall-plan';
import { bindPumingGround, bindPumingPaving, parkingAxis } from './space-shanghai-banks31-nanmatou-runmao-apron-plan';
import { bindRunmaoPaving } from './space-shanghai-banks31-nanmatou-runmao-plan';
import { puyinBlocks, puyinLots } from './space-shanghai-banks31-nanmatou-puyin-plan';
import { bindGroveGround, bindGrovePaving } from './space-shanghai-banks31-nanmatou-weishan-garden-plan';
import { bindWeishanBays, bindWeishanPaving } from './space-shanghai-banks31-nanmatou-weishan-lanes-plan';
import { bindWeishanGround } from './space-shanghai-banks31-nanmatou-weishan-plan';
import { tianyueGroups } from './space-shanghai-banks31-nanmatou-tianyue-plan';
import {
  highAxes, highTop, highWall, jingxianAnnex, jingxianAxis, jingxianBase, jingxianKey,
  xisanBuildings, xisanHigh, xisanLaneKey, xisanLow, xisanUnits, xisanWays,
} from './space-shanghai-banks31-nanmatou-xisan-plan';
import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';

export function bindNanmatouPaving(terrain: Paving, keys: ReadonlySet<string>) {
  bindLawnPaving(terrain,keys);
  bindDongsanPaving(terrain,keys);
  bindNanzhanPaving(terrain,keys);
  bindRimPaving(terrain,keys);
  bindTerracePaving(terrain,keys);
  bindBrickCourtPaving(terrain,keys);
  bindBrickBaysPaving(terrain,keys);
  bindBrickPathPaving(terrain,keys);
  bindDongjiangPaving(terrain,keys);
  bindWeishanPaving(terrain,keys);
  bindGrovePaving(terrain,keys);
  bindRunmaoPaving(terrain,keys);
  bindRoseSoil(terrain,keys);
  bindPumingPaving(terrain,keys,parkingAxis);
  bindHallPaving(terrain,keys);
  bindPujiangPaving(terrain,keys);
  bindPujiangCourt(terrain,keys);
  bindPumingBays(terrain,keys);
  bindSquarePaving(terrain,keys);
  bindPumingGrovePaving(terrain,keys);
  bindEyePaving(terrain,keys);
  bindLanyueCourtPaving(terrain,keys);
  bindLanyueGarden(terrain,keys);
  if (keys.has(turfRoofKey)) bindRoofPaving(terrain,siteAxis(shiboAxis));
}

export { nanmatouNanzhanRails } from './space-shanghai-banks31-nanmatou-nanzhan-rim-plan';
export { pavementBottom, plinthBottom, siteAxis, type Axis } from './space-shanghai-banks31-nanmatou-axes';

export const nanmatouWalkKey = 'nanmatouQuayWalk';
export const nanmatouWalkWay = 979459679;
export const shiboCourtKey = 'nanmatouShiboCourt';
export const shiboCourtWay = 979459676;
export const shiboAxis: Axis = [[321.5,5374.9],[416,5331.6]];
// The large survey polygon encloses the whole open courtyard. The two
// pitched wings and a low rear block leave room for the pale stair tower
// and the dark-glazed L visible from the elevated running path.
export const shiboWings = [
  [7.81,8.23,47.78,23.44,14.49,4],
  [7.71,57.61,59.25,76.43,15.04,4],
  [76.37,53.21,89.04,75.93,9.47,2],
] as const;
export const shiboGallery: Plan = [
  [64.29,6.341],[78.96,6.341],[78.96,5.856],[94.067,5.856],
  [94.067,39.078],[78.781,39.078],[78.781,20.263],[64.29,20.263],
];
export const shiboGalleryHeight = 17.61;
export const shiboStair = [52.167,7.138,58.61,14.911,19.342] as const;

export const ferryShore: Axis = [[215.1,5434],[222.8,5418.5]];
export const m2Shore: Axis = [[-733.3,6702.6],[-538.3,6549.2]];
export const crane: Axis = [[-131,6109],[-104,6061]];
export const serviceBank: Axis = [[141.4,5561.7],[183.5,5486]];
export const serviceOuter = (u: number) => u < 45.8 ? -12.698 - .0632 * (u - 6.3) : -15.19 + .0081 * (u - 45.8);
export const serviceInner = (u: number) => -4.923 - .0246 * (u - 6.2);
export const serviceCabins = [[10.65,33.24,3.86],[36.4,43.69,3.19],[53.32,64.35,3.11]].map(([a,b,h]) => {
  const u = (a + b) / 2, v = (serviceOuter(u) + serviceInner(u)) / 2 + .19;
  return { a, b, h, u, v, width: b - a, depth: 4.41 };
});
export const timberSteps = Array.from({length: 5}, (_,j) => ({
  a: 18.13, b: 65.82, v: -18.41 + j * 1.53, y: 1.407 - j * .389, d: 1.526,
}));
export const nanmenBank: Axis = [[28.5,5840],[6.1,5880.8]];
export const nanmenWall: Plan = [[.54,.41],[22.45,.41],[22.45,3.92],[31.17,3.92],
  [31.17,.41],[43.78,.41],[41.62,16.94],[.53,17.72]];
export const ferryRooms = [
  [-8.17,11.03,5.56,8.71,4.95], [-13.43,11.14,5.44,8.43,3.53],
  [7.27,11.59,4.93,9.87,4.95], [17.66,9.63,15.46,6.83,6.78],
] as const;
export const m2Pavilions = [[10.91,58.36,6.92],[203.57,242.68,12.46]];
export const m2Slopes = [[58.5,127.2,79.02],[140.15,174.6,72.1]];
// The 2010 TOA catalogue identifies three 16F, three 20F and one 24F
// blocks. Retain three survey heights and estimate the remaining four.
export const villageD = [
  { key:'nanmatouVillageDNorth', towers: [[1333164896,24],[1333164897,20]] },
  { key:'nanmatouVillageDSouth', towers: [[1333164898,20],[1333164899,16],[1333164900,20],
    [1333164901,16],[1333164902,16]] },
];
export function villageHall(lot: ShanghaiPolygon, floors: number) {
  const [a,d,,b] = lot.points;
  const depth = Math.hypot(d[0]-a[0],d[1]-a[1]), width = Math.hypot(b[0]-a[0],b[1]-a[1]);
  const h = lot.height && lot.height>15 ? lot.height : 2.17+floors*3.38;
  const hall: Plan = [[1.31,1.68],[width-1.31,1.68],[width-1.31,depth-2.82],[1.31,depth-2.82]];
  const piers: Point[] = [1.77,6.18,width-6.18,width-1.77].map(u => [u,depth-1.04]);
  return { h, hall, piers, a, b };
}
export const unionpayLine: Axis = [[-323.6,6735.7],[-461.2,6623.4]];
export const unionpayCentre = [85.86,53.54,11 * 4.2 / 2];
export const unionpayWings = [[20.23,40.55,20.64],[143.37,39.42,19.74]];
export const spdbLine: Axis = [[-461.2,6623.4],[-396.9,6675.8]];
export const spdbEdges = { start: 9.08, end: 69.97, west: 35.88, east: 47.08 };
export const cetcLine: Axis = [[-413.6,6777],[-357.8,6707.7]];
export const cetcTowers = [[12.1,43.2,-1],[20.2,69.3,1]];
export const cetcWings = [[8.72,10.93,-1],[42.13,85.37,1]];

export const parkingKey = 'nanmatouParking';
export const parkingWay = 1005505130;
export { parkingAxis };
export const atourWay = 1005505131;
export const atourAxis: Axis = [[559,4805.7],[581.4,4816.7]];
export const atourBase: Plan = [[.83,1.28],[22.79,1.28],[22.79,2.94],[40.43,2.94],
  [40.43,1.28],[66.41,1.28],[66.41,21.92],[40.43,21.92],[40.43,20.15],
  [22.79,20.15],[22.79,21.92],[.83,21.92]];
export const yitelWay = 1005505133;
export const yitelAxis: Axis = [[627.4,4859.6],[658.6,4874.5]];
export const yitelBase: Plan = [[.43,.55],[33.48,.55],[33.42,7.88],[27.98,7.96],
  [27.94,16.04],[9.47,15.68],[5.21,14.7],[2.53,15.6],[1.8,15.56],[-.86,12.99],
  [-.86,11.3],[.45,9.38]];
export const parkingRows = [
  { u: -27.81, v: 10.66, count: 14, occupied: [0,1,3,4,7,10,11,12] },
  { u: -27.81, v: 21.23, count: 14, occupied: [0,1,2,3,5,7,8,10] },
];
export const pitch = 2.618;
export const parked = parkingRows.flatMap(({u,v,occupied}, row) => occupied.map((i) => ({
  u: u + i * pitch, v, width: 1.81 + .045 * (i % 3), length: 4.42 + .147 * (i % 4),
  height: (i + row) % 3 ? 1.52 : 1.734, facing: row === 0 ? 1 : -1,
})));

export function pavilionCurve(a: number, b: number, v: number, n = 12): Plan {
  return Array.from({ length: n + 1 }, (_, i) => {
    const u = a + (b - a) * i / n;
    return [u, v + .00647 * (u - 20) ** 2];
  });
}

// Called on a copy of terrain polygons after the loader accepts the model.
// Unloaded groups retain their fallback walls. Only occupied bays get solids.
// The two river terminals have open arcades, so only block actual rooms,
// piers and service equipment, never the outline of an overhead roof.
export function bindNanmatouGround(ground: ShanghaiPolygon[], keys: ReadonlySet<string>) {
  function open(way: number) {
    const i = ground.findIndex(p => p.id === 'way/' + way && p.kind === 'building');
    return i >= 0 ? ground.splice(i, 1)[0] : undefined;
  }
  const site=siteWriter(ground);
  // OSM 730934057 crosses the quayside outline. Its walk remains open.
  if (keys.has(nanmatouWalkKey)) open(nanmatouWalkWay);
  if (keys.has(shiboCourtKey)) {
    open(shiboCourtWay);
    const { block,wall } = site(shiboCourtKey,shiboAxis);
    for (const [a,b,c,d,h] of shiboWings) block(a,b,c,d,h);
    block(...shiboStair);
    wall(shiboGalleryHeight,shiboGallery);
  }
  if (keys.has(turfRoofKey)) site(turfRoofKey,shiboAxis).wall(roofWallHeight,roofWall);
  if (keys.has(nanpuHallKey)) site(nanpuHallKey,nanpuBankAxis).wall(nanpuHallTop,nanpuHall);
  if (keys.has(nanpuLodgeKey)) site(nanpuLodgeKey,nanpuBankAxis).wall(nanpuLodgeTop,nanpuLodge);
  if (keys.has(nanpuParkingKey)) {
    const {box} = site(nanpuParkingKey,nanpuBankAxis);
    for (const {u,v,width,length,height} of nanpuCars) box(u,v,width,length,height);
  }
  bindDongsanGround(site,keys);
  bindNanzhanGround(site,keys);
  bindRimGround(site,keys);
  bindTerraceGround(site,keys);
  bindNanpuBrickGround(site,keys);
  bindBrickCourtGround(site,keys);
  bindBrickBaysGround(site,keys);
  bindBrickPathGround(site,keys);
  bindDongjiangGround(site,keys);
  bindWeishanGround(ground,keys);
  bindWeishanBays(site,keys);
  bindGroveGround(site,keys);
  bindLanyueGround(site,keys);
  bindLanyueCourtGround(site,keys);
  bindPumingGround(site,keys,parkingAxis);
  bindHallGround(site,keys);
  bindPujiangGround(site,keys);
  bindPujiangPots(site,keys);
  bindBayCars(site,keys);
  bindSquareGround(site,keys);
  bindPumingGroveGround(site,keys);
  bindRoseArch(site,keys);
  bindLanyueTrees(site,keys);
  if (keys.has(jingxianKey)) {
    const { wall } = site(jingxianKey,jingxianAxis);
    wall(40,jingxianBase);
    wall(3.9,jingxianAnnex);
  }
  if (keys.has(xisanHigh)) {
    highAxes.forEach((axis,i)=>site(xisanHigh+'/'+i,axis).wall(highTop,highWall));
  }
  if (keys.has(xisanLaneKey)) {
    for (const [i,{axis,wall,height}] of xisanBuildings.entries())
      site(xisanLaneKey+'/'+i,axis).wall(height,wall);
  }
  if (keys.has(xisanLow)) {
    for (const way of xisanWays) {
      const old = open(way);
      if (!old) continue;
      const short = old.points.length===5, i = short ? 1 : 2;
      site(xisanLow+'/'+way,[old.points[i],old.points[i+1]]).wall(19.33,xisanUnits(short).hall);
    }
  }
  if (keys.has(hualinKey)) {
    for (const {way,h,axis,hall} of hualinBuildings) {
      open(way);
      site(hualinKey+'/'+way,axis).wall(h,hall);
    }
  }
  for (const {key,way,bodies} of financeLots) {
    if (!keys.has(key)) continue;
    const old = open(way);
    if (!old) continue;
    const ring = old.points;
    const {box,wall} = site(key,[ring[ring.length-2],ring[ring.length-3]]);
    for (const {footprint,h,base,posts} of bodies) {
      wall(h,footprint);
      for (const [u,v] of posts) box(u,v,.739,.739,base);
    }
  }
  for (const {key,ways,homes} of tianyueGroups) {
    if (!keys.has(key)) continue;
    ways.forEach(open);
    for (const [i,{axis,hall,piers,height}] of homes.entries()) {
      const { box, wall } = site(key+'/'+i,axis);
      wall(height,hall);
      for (const [u,v] of piers) box(u,v,.445,.445,5.11);
    }
  }
  for (const {key,towers} of villageD) {
    if (!keys.has(key)) continue;
    for (const [way,floors] of towers) {
      const old = open(way);
      if (!old) continue;
      const {a,b,h,hall,piers} = villageHall(old,floors);
      const { box, wall } = site(key+'/'+way,[a,b]);
      wall(h,hall);
      for (const [u,v] of piers) box(u,v,.494,.494,4.74);
    }
  }
  for (const lot of puyinLots) {
    if (!keys.has(lot.key)) continue;
    const old = open(lot.way);
    if (!old) continue;
    // These six surveyed outlines run clockwise, from their SE corner.
    const [d,,b,a] = old.points, depth = Math.hypot(d[0]-a[0], d[1]-a[1]);
    const { box, wall } = site(lot.key,[a,b]);
    for (const {h,hall,piers,radius,height} of puyinBlocks(lot,depth)) {
      wall(h,hall);
      for (const [u,v] of piers) box(u,v,2*radius,2*radius,height);
    }
  }
  if (keys.has(parkingKey)) {
    open(parkingWay);
    const { box } = site(parkingKey, parkingAxis);
    for (const car of parked) box(car.u,car.v,car.width,car.length,car.height);
  }
  if (keys.has('nanmatouYitel')) {
    open(yitelWay);
    site('nanmatouYitel',yitelAxis).wall(16.3,yitelBase);
  }
  if (keys.has('nanmatouAtour')) {
    open(atourWay);
    const { box, wall } = site('nanmatouAtour',atourAxis);
    wall(17.69, atourBase);
    for (const u of [27.23,35.99])
      for (const v of [1.36,21.73]) box(u,v,.771,.749,4.28);
  }
  if (keys.has('nanmatouFerry')) {
    const { box } = site('nanmatouFerry',ferryShore);
    for (const [u,v,w,d,h] of ferryRooms) box(u,v,w,d,h);
    for (const u of [-4.36,-2.29,3.01,4.12]) box(u,13.23,.368,1.69,1.76);
    for (const u of [-10.39,-5.23,4.73,9.46])
      for (const v of [1.21,16.34]) box(u,v,.513,.601,4.95);
  }
  if (keys.has('nanmatouBailianjing')) {
    open(441881207);
    open(441881211);
    const { block, box } = site('nanmatouBailianjing',m2Shore);
    for (const [a,b,z] of m2Pavilions) box((a+b)/2,z+7.93,b-a-2.41,12.7,4.54);
    for (let j = 0; j < 16; j++) {
      const u = 63.59 + 8.98 * j;
      if (j % 4 !== 1) box(u,7.24,8.98,.096,4.47);
      if (j % 3 === 0) box(u,19.02,5.95,.57,.91);
    }
    for (const [a,b,v] of m2Slopes) block(a,57.4,b,v-.81,6.11);
  }
  if (keys.has('nanmatouUnionpay')) {
    const { box } = site('nanmatouUnionpay',unionpayLine);
    const [x,z,r] = unionpayCentre;
    box(x,z,2*(r-2.56),2*(r-2.56),150);
    for (const [u,v,a] of unionpayWings) box(u,v,2*(a-1.42),2*(a-1.42),24);
  }
  if (keys.has('nanmatouSpdb')) {
    const { block } = site('nanmatouSpdb',spdbLine);
    const { start, end, west, east } = spdbEdges;
    block(start+2.29,1.68,end-2.24,west,80);
    block(start+2.11,west,end-2.11,east,29.34);
    block(start+2.29,east,end-2.24,71.32,29.34);
    for (const [v,w,h] of [[1.68,2.13,80],[west-2.13,2.13,80],[east,1.69,29.34],[69.63,1.69,29.34]]) {
      block(start,v,start+2.29,v+w,h);
      block(end-2.24,v,end,v+w,h);
    }
  }
  if (keys.has('nanmatouCetc')) {
    const { block } = site('nanmatouCetc',cetcLine);
    for (const [x,z] of cetcTowers) block(x+.54,z+.54,x+58.86,z+15.66,120);
    for (const [x,z] of cetcWings) block(x+1.84,z+.99,x+35.96,z+31.41,26.6);
    block(18.63,59.4,73.04,69.3,120);
  }
  if (keys.has('nanmatouServicePier')) {
    const { box } = site('nanmatouServicePier',serviceBank);
    for (const {u,v,width,depth,h} of serviceCabins) box(u,v,width,depth,h);
  }
  if (keys.has('nanmatouNanmen')) {
    open(980157906);
    site('nanmatouNanmen',nanmenBank).wall(9.63,nanmenWall);
  }
  if (keys.has('nanmatouTimber')) {
    const { wall, box } = site('nanmatouTimber',crane);
    const arc = (v: number) => pavilionCurve(24.8,80.83,v);
    wall(3.99,[...arc(-30.18), ...arc(-20.96).reverse()]);
    for (const {a,b,v,y,d} of timberSteps) {
      if (y > 0) wall(y+.778,[...pavilionCurve(a,b,v), ...pavilionCurve(a,b,v+d).reverse()]);
    }
    for (const u of [-5.91,5.91]) for (const v of [-5.11,5.11]) box(u,v,3.86,1.61,2.26);
    box(5.81,-.5,2.71,6.96,6.4);
  }
}
