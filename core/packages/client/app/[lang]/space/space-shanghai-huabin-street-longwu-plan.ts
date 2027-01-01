import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { drives, land, lane as driveLevel, lawn, width as driveWidth } from './space-shanghai-huabin-garden-paths';
import { grades, kerb, registerGrade, type GradeCorner, type StreetGrade } from './space-shanghai-huabin-street-grade';
import {
  huabinBusLevel, huabinBusPoint, huabinBusStop, huabinGateFront, huabinLane, huabinLaneProfile,
  huabinStreetLevel, huabinStreetOrigin, huabinStreetPoint,
} from './space-shanghai-huabin-street-plan';
import { offsetPoint } from './space-shanghai-plan-path';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

// Centre lines in huangpu.json. Way 47006792 runs south, ways 168556112
// and 1077019214 run north. Include the two bridge decks at the north end.
// Order both polylines by Z for cross sections.
const west: Plan = [
  [-5041.2,12071.8],[-5038.4,12114.7],[-5036.3,12146.8],[-5035.7,12154.5],
  [-5034,12178.5],[-5026.2,12248.4],[-5019.6,12304.8],[-5005,12370.1],[-4945.3,12526.7],[-4917.1,12601.4],
];
const east: Plan = [
  [-5027,11923.4],[-5021.5,12069.5],[-5020.9,12086.7],[-5018.2,12149.1],
  [-5017.3,12178.1],[-5010.6,12253.6],[-5003.6,12300.8],[-4987.7,12366.5],
  [-4942.7,12491.2],[-4918.6,12555.6],[-4901.8,12594.6],
];
const shift = (path: Plan, d: number) => path.map((_, i) => offsetPoint(path, i, d));
const outer = [shift(west, 7), shift(east, -7)];
const inner = [shift(west, -7), shift(east, 7)];
function at(path: Plan, z: number) {
  let i = 1;
  while (i < path.length - 1 && path[i][1] < z) i++;
  const [ax, az] = path[i - 1], [bx, bz] = path[i];
  return ax + (bx - ax) * (z - az) / (bz - az);
}
export type LongwuSide = -1 | 1;
export function longwuPoint(side: LongwuSide, z: number, outward: number): Point {
  return [at(outer[side < 0 ? 0 : 1], z) + side * outward, z];
}
export const longwuCentre = (z: number): Point => [(at(inner[0], z) + at(inner[1], z)) / 2, z];
export const longwuMedianWidth = (z: number) => at(inner[1],z) - at(inner[0],z);

type Run = (z: number) => number;
type Surface = { points: Plan; finish: 'grass' | 'cycle' | 'flags' | 'median'; y: number };
export const longwuSurfaces: Surface[] = [];
type Slope = { finish: 'cycle' | 'flags' | 'grass'; points: StreetGrade };
export const longwuSlopes: Slope[] = [];
export const longwuKerbs: StreetGrade[] = [];
function slope(finish: Slope['finish'], ...corners: GradeCorner[]) {
  for (const points of grades(...corners)) longwuSlopes.push({finish,points});
}
// Solve each return against the same oblique line as the two kerbs.
function axes([x,z]: Point, [xx,zz]: Point) {
  const d = Math.hypot(xx-x,zz-z), c = (xx-x)/d, s = (zz-z)/d;
  const point = (u: number,v: number): Point => [x+u*c-v*s,z+u*s+v*c];
  const station = ([u,v]: Point) => (u-x)*c + (v-z)*s;
  const depth = ([u,v]: Point) => (v-z)*c - (u-x)*s;
  const cut = (a: Point,b: Point,v: number): Point => {
    const t = (v-depth(a))/(depth(b)-depth(a));
    return [a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])];
  };
  return { point, station, depth, cut };
}
// Insert a section at every road bend. At the two side streets clip each
// band to the actual diagonal of the crossing so the tyre line stays open.
const sections = [...new Set([...outer, ...inner].flat().map(p => p[1]))].sort((a,b) => a-b);
export const longwuSections = (start: number, end: number) =>
  [start, ...sections.filter(z => z > start && z < end), end];
function clip(points: Plan, keep: (p: Point) => number): Plan {
  const result: Plan = [];
  let a = points[points.length - 1], da = keep(a);
  for (const b of points) {
    const db = keep(b);
    if (da * db < 0) {
      const t = da / (da - db);
      result.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
    }
    if (db >= 0) result.push(b);
    a = b;
    da = db;
  }
  return result;
}
const central = axes(huabinStreetOrigin,huabinStreetPoint(1,0));
// The street mouth straddles the bend at 12526.7. Intersect each
// half with its own straight segment, including the outer flagstones.
function westAt(d: number, v: number) {
  const z = v < 0 ? 12514 : 12531;
  return central.cut(longwuPoint(-1,z,d),longwuPoint(-1,z+11,d),v);
}
const longruiLine: Plan = [[-4942.7,12491.2],[-4912.8,12481.5],[-4850,12464.4]];
const longrui = axes(longruiLine[0],longruiLine[1]);
const shops = axes(longruiLine[2],[-4752.2,12438.1]);
const stop = huabinBusStop;
// Longrui's asphalt is 6 m wide. Let the raised kerb cover the last
// 5 mm on each side, so rounding to mesh coordinates cannot open a seam.
const gutter = -.005, lip = huabinLane.tip-.65, roadEdge = 3 + gutter, rampHead = roadEdge + 2.5;
const cycleHead = roadEdge + 1.25, turnToe = huabinLane.half + 2.25, turnHead = turnToe + 1.55;
const sidewalk = (d: number, v: number) =>
  longrui.cut(longwuPoint(1,12456,d),longwuPoint(1,12483,d),v);
// The broad paved return south of the round planter joins the two
// sidewalks on a diagonal. Trim turf along the same edge.
const returnStart = sidewalk(7.51,-26), returnEnd = longrui.point(20.8,-6.8);
const returnEdge = axes(returnStart,returnEnd);
export const eastEdge: Plan = [
  [-4996,12190],[-4985.7,12265],[-4964.7,12335],[-4939.8,12410],[-4933,12435.8],[-4925.7,12461.9],
];
const cycle = -.601, foot = stop.walkLevel-.65, grass = -.563;
// Return the elevated roadside verge to the actual estate lawn. The
// change of level takes place inland of the trees and below the footpath.
const gardenLawn = land.slice(-4).reverse();
const northEdge: Plan = [[gardenLawn[0][0]+1.32,12210.5],
  ...gardenLawn.map(([x,z],i): Point=>[x+(i===3 ? .2 : 1.32),z])];
for(let i=1;i<gardenLawn.length;i++) slope('grass',
  [gardenLawn[i-1],lawn],[gardenLawn[i],lawn],[northEdge[i+1],grass],[northEdge[i],grass]);
slope('grass',[northEdge[0],grass],[gardenLawn[0],lawn],[northEdge[1],grass]);
function flank(side: LongwuSide, start: number, end: number, inland: Plan, south = false) {
  const cuts = [...longwuSections(start, end), ...inland.map(p => p[1]).filter(z => z > start && z < end)]
    .sort((a,b) => a-b);
  const edge = (d: number) => (z: number) => longwuPoint(side, z, d)[0];
  function ribbon(finish: Surface['finish'], y: number, from: Run, to: Run, gap: number) {
    const p: Plan = cuts.map(z => [from(z),z]);
    for (const z of cuts.slice().reverse()) p.push([to(z),z]);
    let points = clip(p, pt => side < 0 ? (south ? central.depth(pt) : -central.depth(pt)) - gap : -longrui.depth(pt) - gap);
    if (finish === 'grass') {
      if (side > 0) points = clip(points,p => -returnEdge.depth(p));
      else if (!south) points = clip(points,p => p[1]-northEdge[0][1]);
    }
    longwuSurfaces.push({points,y,finish});
  }
  ribbon('cycle', cycle, edge(gutter), edge(3.55), side < 0 ? turnHead : cycleHead);
  ribbon('flags', foot, edge(3.55), edge(7.51), side < 0 ? huabinLane.half : rampHead);
  ribbon('grass', grass, edge(7.51), z => at(inland, z), side < 0 ? south ? huabinLane.south : -huabinGateFront : 6.8);
}
flank(-1, 12181, 12535, northEdge);
flank(-1, 12524, 12593, [[-4982.4,12530],[-4959.7,12593]], true);
flank(1, 12181, 12492, eastEdge);
// The abutments carry the sidewalk and cycle track separately from the
// original bridge decks. Leave space against the row of flats to the east.
export const longwuRails: {side: LongwuSide; path: Plan; divider: Plan}[] = [];
for (const side of [-1,1] as const) {
  const levels = longwuSections(side < 0 ? 12121 : 12099, 12181);
  const boundary = (depth: number) => levels.map(z => {
    const d = depth === 0 ? gutter : side > 0 && z <= 12149.3 ? depth*.721 : depth;
    return longwuPoint(side,z,d);
  });
  longwuSurfaces.push({points:[...boundary(0), ...boundary(3.55).reverse()],finish:'cycle', y:cycle});
  longwuSurfaces.push({points:[...boundary(3.55), ...boundary(7.51).reverse()],finish:'flags', y:foot});
  const rail = (d: number) => longwuSections(12151,12179.8).map(z => longwuPoint(side,z,d));
  longwuRails.push({side, path:rail(7.34), divider:rail(3.6)});
}

// Xitai Road (235166759) joins Longwu at an acute angle. Take the
// outer edge of the two existing pavements and narrow by the west gable
// of 865171510. Both strips taper back to street grade at the north end.
const xitai = shift([[-5009.5,12034.5],[-5020.9,12086.7]],-3);
const edgeGap = (z: number) => at(outer[1],z)-at(xitai,z);
const branch = 12069.5+17.2*edgeGap(12069.5)/(edgeGap(12069.5)-edgeGap(12086.7));
const northSections = [12045.6,12049.2,12055,12064,12069.5,branch,12086.7,12099].sort((a,b) => a-b);
const outerRoad = (z: number) => Math.max(at(outer[1],z),at(xitai,z));
export function xitaiEdge(z: number,side: number): Point {
  const t = Math.max(0,Math.min(1,(z-12051)/13));
  const d = side===0 ? gutter : side===1 ? 1.59+t*(3.55*.721-1.59) : 3.087+t*(7.51*.721-3.087);
  return [outerRoad(z)+d,z];
}
for (const side of [0,1]) {
  const finish = side ? 'flags' : 'cycle', y = side ? foot : cycle;
  const base = northSections.slice(1);
  longwuSurfaces.push({finish,y,points:[
    ...base.map(z=>xitaiEdge(z,side)),...base.reverse().map(z=>xitaiEdge(z,side+1)),
  ]});
  const [bottom,top] = northSections;
  slope(finish,[xitaiEdge(top,side),y],[xitaiEdge(top,side+1),y],
    [xitaiEdge(bottom,side+1),lip],[xitaiEdge(bottom,side),lip]);
  const nose = (i: number): Point => [outerRoad(12041.4)-3.03+i*1.49,12041.4];
  longwuSurfaces.push({finish,y:lip,points:[xitaiEdge(bottom,side),xitaiEdge(bottom,side+1),nose(side+1),nose(side)]});
}
// The two aprons between the red roofs run parallel to the oblique
// building frontages. Stop at their east ends, before the next blocks.
longwuSurfaces.push({finish:'grass',y:-.642,points:[
  xitaiEdge(12090.5,2),xitaiEdge(12148.24,2),[-4965.8,12144.39],[-4965.8,12087.05],
]});
for (const z of [12096.2,12123.8]) {
  // Tuck the return under the raised pavement. A point exactly on the
  // shared edge must not fall between the two point-in-polygon tests.
  const road = (t: number): GradeCorner => {
    const [x,v] = xitaiEdge(z+t,2);
    return [[x-.009,v],foot-.007];
  };
  const edge = (t: number): Point => [-4966.22,z-3.79+t];
  slope('flags',road(-1.68),road(1.68),[edge(1.68),-.553],[edge(-1.68),-.553]);
  kerb(longwuKerbs,-.68,road(-1.68),[edge(-1.68),-.553],true);
  kerb(longwuKerbs,-.68,road(1.68),[edge(1.68),-.553]);
  kerb(longwuKerbs,-.68,[edge(-1.68),-.553],[edge(1.68),-.553],true);
}
// The last flagstones bridge the two diagonal pavement ends. Their widths
// differ by a metre because the side street is oblique to Longwu Road.
for (const v of [huabinGateFront,huabinLane.south]) {
  const curb = Math.sign(v) * huabinLane.half;
  const right = (d: number) => westAt(7.51,d);
  const from = huabinStreetLevel-.65;
  const inner: GradeCorner = [huabinStreetPoint(huabinLane.walkEnd,curb),from];
  const outer: GradeCorner = [huabinStreetPoint(huabinLane.walkEnd,v),from];
  const turn: GradeCorner = [right(curb),foot], corner: GradeCorner = [right(v),foot];
  const diagonal: GradeCorner = [right(v + Math.sign(v)*3.1),foot];
  slope('flags',inner,turn,corner,outer);
  slope('flags',outer,corner,diagonal);
  kerb(longwuKerbs,-.74,inner,turn,v>0);
  kerb(longwuKerbs,-.74,outer,diagonal,v<0);
  // The turning wheels straddle the edge of the original 14 m road.
  // Keep the lip low until the wheel track has cleared the cycle strip.
  const at = (d: number,w: number) => westAt(d,Math.sign(v)*w);
  const entry = at(3.55,huabinLane.half);
  const laneLevel = huabinLaneProfile(central.station(entry),curb)-.65;
  slope('cycle',[at(gutter,huabinLane.half),lip],[entry,laneLevel],[at(3.55,turnToe),cycle],[at(gutter,turnToe),lip]);
  slope('cycle',[at(gutter,turnToe),lip],[at(3.55,turnToe),cycle],[at(3.55,turnHead),cycle],[at(gutter,turnHead),cycle]);
}
// Footway 545850449 turns from the riverbank to the west sidewalk.
const bend: Plan = [[-5059.7,12178.9],[-5053.8,12193.6],[-5049.1,12209.5],longwuPoint(-1,12209.5,7.51)];
const river = axes(bend[0],bend[1]);
slope('flags',[river.point(0,-1),lip],[river.point(0,1),lip],[river.point(2.5,1),foot],[river.point(2.5,-1),foot]);
bend[0] = river.point(2.5,0);
const lawnEdge = shift(bend,-1), gardenEdge = shift(bend,1);
// Meet the oblique sidewalk at its true X on both sides of the return.
lawnEdge[3] = longwuPoint(-1,lawnEdge[3][1],7.51);
gardenEdge[3] = longwuPoint(-1,gardenEdge[3][1],7.51);
export const huabinRiverWest: Plan = [river.point(0,1),...gardenEdge.slice(0,3),northEdge[0]];
longwuSurfaces.push({ points:[...lawnEdge,...gardenEdge.slice().reverse()], finish:'flags', y:foot });

// The narrow planting strip at the bridge sits *between* the original
// paths. Join both of them to the towpath along the same sloping edge.
const riverToe: Point = [-5059.15,12177.91], riverLanding: Point = [-5056.22,12177.98];
const eastOfRamp: Point = [-5055.92,lawnEdge[0][1]];
slope('flags',[river.point(0,-1),lip],[riverToe,lip],[riverLanding,foot]);
slope('flags',[river.point(0,-1),lip],[riverLanding,foot],[eastOfRamp,foot],[lawnEdge[0],foot]);
const innerCorner: Point = [at(lawnEdge,12182.35),12182.35];
export const huabinRiverBed: Plan = [
  innerCorner,[-5055.86,12181.41],[-5049.36,12181.41],longwuPoint(-1,12182.6,7.51),
  longwuPoint(-1,12208.5,7.51),lawnEdge[2],lawnEdge[1],
];
const join = (z:number) => longwuPoint(-1,z,7.51);
longwuSurfaces.push({finish:'grass',y:grass,points:huabinRiverBed},
  {finish:'flags',y:foot,points:[riverLanding,...longwuSections(riverLanding[1],12182.6).map(join),
    ...huabinRiverBed.slice(0,3).reverse(),lawnEdge[0],eastOfRamp]});

// The light-coloured path through the trees opposite the middle tower
// reaches the east edge of the internal drive. Fit both ends to their
// own edges and descend after crossing the raised strip of grass.
export const huabinSideWalk = longwuPoint(-1,12369.13,7.51);
const walk = axes(huabinSideWalk,[huabinSideWalk[0]-1,huabinSideWalk[1]+.358]);
const drive = drives[4], driveEdge = .085-driveWidth(4)/2;
export const byWalk = (pt: Point) => Math.abs(walk.depth(pt)) < 2.42;
const walkEdge = (v: number): GradeCorner[] => [
  [walk.cut(longwuPoint(-1,12361,7.51),longwuPoint(-1,12370,7.51),v),foot],
  [walk.cut(gardenLawn[2],gardenLawn[3],v),grass+.016],
  [walk.cut(offsetPoint(drive,4,driveEdge),offsetPoint(drive,5,driveEdge),v),driveLevel+.009],
];
const left = walkEdge(-1.325), right = walkEdge(1.325);
for (let i=1;i<left.length;i++) {
  slope('flags',left[i-1],left[i],right[i],right[i-1]);
  kerb(longwuKerbs,-.74,left[i-1],left[i],true);
  kerb(longwuKerbs,-.74,right[i-1],right[i]);
}
export const walkPosts = [-1.04,1.04].map(v => walk.point(2.16,v));
export const laneGuide = longwuPoint(-1,12381.76,4.04);

// Crossing 543902380 runs diagonally across the two mapped decks. Fit
// each landing to its own kerb rather than cutting both off at one Z.
const across = axes([-4924,12601.5],[-4896.94,12589.48]);
// The centre of way 543902380 sits 2.71 m south of the painted crossing.
// Continue the low landing to the far edge of the mapped 2 m footway.
const head = -4.38, landing = -1.95, toe = 2.71+1;
const crossAt = (side: LongwuSide, d: number, v: number) =>
  across.cut(longwuPoint(side,12571,d),longwuPoint(side,12588,d),v);
export const longwuSchoolFront=[head,landing,toe].map(v=>crossAt(1,9.1,v));
export const longwuSchoolTail=[12591.72,12619.2,12623.08].map(z=>longwuPoint(1,z,9.1));
export const longwuToe=(side:LongwuSide,d:number)=>crossAt(side,d,toe);
export const longwuRoadEnds=([-1,1] as const).map(side=>{
  const i=side<0?0:1;
  return {side,outer:outer[i][outer[i].length-1],inner:inner[i][inner[i].length-1],landing:across.cut(
    inner[i][inner[i].length-2],inner[i][inner[i].length-1],toe)};
});
export const longwuCrossings: [Point,Point,number][] = [
  [crossAt(-1,3.55,0),crossAt(1,2.91,0),36],
  [longrui.point(15,-roadEdge),longrui.point(15,3.29),6],
];
// The two white margins of Longrui Road follow the same dogleg as its
// paving. Stop short of the zebra bars and the street mouth.
export const longruiMargins: Plan[] = [-2.81,2.81].map(v => [
  longrui.point(17.6,v),offsetPoint(longruiLine,1,v),shops.point(0,v),
]);
export const longwuStopBars: Plan[] = [
  [crossAt(-1,-.43,-3.11),crossAt(-1,-13.17,-3.11)],
  [longrui.point(17.6,-2.72),longrui.point(17.6,-.14)],
];
// Signal-controlled crossing, OSM nodes 5257790115 and 5257790116.
// The masts sit beyond the stripes on the far side of each approach.
export const longwuSignals = ([-1,1] as const).map(side => {
  const at = (d: number) => crossAt(side,d,side < 0 ? 3.07 : -2.89);
  return { base:at(side < 0 ? 4.04 : 3.33), end:at(-9.12) };
});
for (const side of [-1,1] as const) {
  const curb = side < 0 ? 3.55 : 2.91, limit = side < 0 ? 7.51 : 9.1;
  for (const finish of ['cycle','flags'] as const) {
    const ride = finish === 'cycle', y = ride ? cycle : foot;
    const a = ride ? gutter : curb, b = ride ? curb : limit;
    const edge = (d: number, v: number) => crossAt(side,d,v);
    if (side < 0) longwuSurfaces.push({ finish, y, points:[
      longwuPoint(side,12593,a),longwuPoint(side,12593,b),edge(b,head),edge(a,head),
    ] });
    slope(finish,[edge(a,head),y],[edge(b,head),y],[edge(b,landing),lip],[edge(a,landing),lip]);
    longwuSurfaces.push({ finish, y:lip, points:[
      edge(a,landing),edge(b,landing),edge(b,toe),edge(a,toe),
    ] });
  }
}
longwuSurfaces.push({ finish:'cycle', y:lip, points:[
  [at(inner[0],12589),12589],[at(inner[1],12589),12589],longwuRoadEnds[1].landing,longwuRoadEnds[0].landing,
] });

// The northbound cycle lane narrows between the kerb and the southern
// bend. Its outside edge is set by the actual platform, including the
// diagonal return into Longrui Road at the north end.
const north = huabinBusPoint(stop.start,stop.front), south = huabinBusPoint(stop.end,stop.front);
const busLane: Plan = longwuSections(12491,12580).map(z => longwuPoint(1,z,gutter));
busLane.push(crossAt(1,gutter,head),crossAt(1,2.91,head),south,north,longrui.point(10.54,roadEdge));
longwuSurfaces.push({ points:clip(busLane, p => longrui.depth(p)-cycleHead), finish:'cycle', y:cycle });
const busKerb = (v: number) => longrui.cut(longwuPoint(1,12492,gutter),longwuPoint(1,12525,gutter),v);
slope('cycle',[busKerb(roadEdge),lip],[longrui.point(10.54,roadEdge),lip],[north,lip],
  [longrui.cut(north,south,cycleHead),cycle],[busKerb(cycleHead),cycle]);
slope('cycle',[sidewalk(gutter,-roadEdge),lip],[sidewalk(3.55,-roadEdge),lip],
  [sidewalk(3.55,-cycleHead),cycle],[sidewalk(gutter,-cycleHead),cycle]);
longwuSurfaces.push({ points:[south,crossAt(1,2.91,head),crossAt(1,9.1,head),
  huabinBusPoint(stop.end,stop.back)], finish:'flags', y:foot });
// Use the actual dogleg in way 168556207. The opening between the
// footways remains the full mapped width of Longrui Road.
const back = huabinBusPoint(stop.start,stop.back);
const platform = huabinBusPoint(stop.start+stop.northRun,stop.back);
const northLip = longrui.point(17.4,-roadEdge), northTop = longrui.point(17.4,-rampHead);
const northJoin = longrui.point(19.8,-roadEdge), southJoin = longrui.point(19.8,roadEdge);
const southTop = longrui.point(19.8,rampHead);
slope('flags',[sidewalk(3.55,-roadEdge),lip],[northLip,lip],[northTop,foot],[sidewalk(3.55,-rampHead),foot]);
slope('flags',[northLip,lip],[northJoin,foot],[northTop,foot]);
slope('flags',[back,lip],[longrui.point(17.3,roadEdge),lip],[southJoin,foot]);
slope('flags',[back,lip],[southJoin,foot],[southTop,foot],[platform,huabinBusLevel(stop.start+stop.northRun)-.65]);
longwuSurfaces.push({ finish:'cycle',y:lip, points:[north,back,longrui.point(17.3,roadEdge),longrui.point(10.54,roadEdge)] });
const southEnd = longrui.cut(back,platform,6.8);
slope('flags',[platform,huabinBusLevel(stop.start+stop.northRun)-.65],[southTop,foot],
  [longrui.point(19.8,6.8),foot],[southEnd,huabinBusLevel(stop.start+stop.northRun)-.65]);
for (const side of [-1,1]) {
  const line = (distance: number) => {
    const mid = offsetPoint(longruiLine,1,side*distance);
    const start = side < 0 ? returnEnd : longrui.point(19.8,6.8);
    return [distance === roadEdge ? side < 0 ? northJoin : southJoin : start,
      mid,shops.point(0,side*distance)] as Plan;
  };
  const outerWalk = line(6.8);
  const points = [...line(roadEdge),...outerWalk.slice().reverse()];
  if (side < 0) points.push(returnStart,sidewalk(7.51,-rampHead),northTop);
  longwuSurfaces.push({ points,finish:'flags',y:foot });
  if (side > 0) outerWalk.unshift(southEnd);
  else outerWalk[0] = longrui.cut(eastEdge[eastEdge.length-2],eastEdge[eastEdge.length-1],-6.8);
  const edge: Plan = side > 0 ? [huabinBusPoint(stop.grassStart,stop.back),[-4902.4,12491.3],[-4848.2,12477.1]]
    : [[-4925.7,12461.9],[-4908.7,12470.7],[-4856.5,12456.3]];
  longwuSurfaces.push({ points:[...outerWalk,...edge.reverse()], finish:'grass', y:grass });
}
export const longwuMedians = [[12105,12143],[12143,12181],[12181,12378],[12378,12384],[12384,12589]];
// A single continuous base avoids duplicate end caps where the rail takes
// over from the hedge. Keep the southern pedestrian crossing open.
const median = longwuSections(12105,12589);
longwuSurfaces.push({ finish:'median', y:-.397, points:[
  ...median.map((z): Point => [at(inner[0],z),z]),
  ...median.slice().reverse().map((z): Point => [at(inner[1],z),z]),
] });
// The opposing kerb has a different chainage at bends. Remove samples
// that fall exactly along this side before triangulating the slab caps.
for (const band of longwuSurfaces) {
  band.points = band.points.filter(([x,z], i, pts) => {
    const [a,b] = pts[(i+pts.length-1)%pts.length], [c,d] = pts[(i+1)%pts.length];
    return Math.abs((x-a)*(d-b) - (z-b)*(c-a)) > 1e-5;
  });
}

export const longwuTrees: { point: Point; h: number; radius: number; braced?: boolean }[] = [];
export const longwuLamps: { point: Point; side: LongwuSide }[] = [];
for (const side of [-1,1] as const) {
  const end = side < 0 ? 12590 : 12467;
  for (let z = side < 0 ? 12216 : 12196; z < end; z += 8.75) {
    // The two tree rows stop short of shop aprons, front doors, road
    // openings and the open lawn opposite the central Huabin hall.
    if (side < 0 && ((z > 12513 && z < 12547) || (z > 12449 && z < 12469))) continue;
    const h = 7.4 + .89 * Math.cos(z), r = 2.96 + .42 * Math.sin(z);
    longwuTrees.push({ point: longwuPoint(side,z,8.98), h, radius:r });
    if (side > 0 || z > 12245) {
      const d = side > 0 && z > 12288 && z < 12429 ? 19.22 : 13.46;
      longwuTrees.push({ point: longwuPoint(side,z + 3.64,d), h:h + 1.02, radius:r + .53 });
    }
  }
  for (let z = side < 0 ? 12222 : 12207; z < end; z += 34) {
    if (side < 0 && ((z > 12513 && z < 12547) || (z > 12449 && z < 12469))) continue;
    longwuLamps.push({ point: longwuPoint(side,z,4.05), side });
  }
  // Smaller staked trees beside the stone returns at the lane mouth.
  for (const u of [15.85,22.6])
    longwuTrees.push({ point:huabinStreetPoint(u,side*10.18), h:5.68, radius:2.21, braced:true });
}
function post(key: string, [x,z]: Point, radius: number, height: number): ShanghaiPolygon {
  const a = x-radius, b = x+radius, c = z-radius, d = z+radius;
  return {id:'huabinLongwuRoad/'+key, kind:'building', height, points:[[a,c],[b,c],[b,d],[a,d],[a,c]]};
}
export const huabinLongwuFootprints: ShanghaiPolygon[] = [
  ...longwuTrees.map(({point}, i) => post('tree/'+i, point, .159, 3.4)),
  ...longwuLamps.map(({point}, i) => post('light/'+i, point, .123, 8.6)),
  ...walkPosts.map((point,i) => post('path/'+i,point,.077,.77)),
  post('guide',laneGuide,.146,6.3),
  ...longwuSignals.map(({base},i) => post('signal/'+i,base,.172,6.7)),
];
// The concrete separators occupy the edge of the cycle strip, leaving
// the marked crossing to the north and the bus boarding area open.
export const longwuSeparators = { start:12496.52, end:12521.86, inner:.358, outer:.832, count:12 };
const { start, end, inner: near, outer: far } = longwuSeparators;
const strip = [longwuPoint(1,start,near),longwuPoint(1,end,near),longwuPoint(1,end,far),longwuPoint(1,start,far)];
huabinLongwuFootprints.push({ id:'huabinLongwuRoad/separators',kind:'building',height:.49,points:[...strip,strip[0]] });
// A break between the two runs preserves the path to the north bank.
export const southboundBarriers = [[12122,12146.53],[12151.27,12408.45]].map(([a,b]) =>
  [a,...outer[0].map(p=>p[1]).filter(z=>z>a && z<b),b]);
for (const section of southboundBarriers) {
  const a = section.map(z=>longwuPoint(-1,z,near)), b = section.map(z=>longwuPoint(-1,z,far));
  huabinLongwuFootprints.push({ id:'huabinLongwuRoad/westBarrier/'+section[0],kind:'building',
    height:.473,points:[...a,...b.reverse(),a[0]] });
}
for (const {side,path,divider} of longwuRails) {
  for (const [key, line, r, height] of [['rail',path,.127,1.33],['divider',divider,.052,.92]] as const) {
    const points = [...shift(line,-r),...shift(line,r).reverse()];
    huabinLongwuFootprints.push({
      id:'huabinLongwuRoad/'+key+'/'+side,kind:'building',height,points:[...points,points[0]],
    });
  }
}

export function huabinLongwuPaving(terrain: Pick<ShanghaiTerrain, 'addPaving'>) {
  for (const {points,y} of longwuSurfaces) terrain.addPaving(points, () => y);
  for (const {points} of longwuSlopes) registerGrade(terrain,points);
}
