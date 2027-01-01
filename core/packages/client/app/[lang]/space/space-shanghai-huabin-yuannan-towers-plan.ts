import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { grades, kerb, registerGrade, type StreetGrade } from './space-shanghai-huabin-street-grade';
import { offsetPoint } from './space-shanghai-plan-path';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

// Coordinates follow Baise Road, OSM 667543958. The north gate is the
// grey-tile one in the 2019 panorama. The east gate belongs to No. 3.
export const yuannanBearing = Math.atan2(-29.5, 227.7);
const c = Math.cos(yuannanBearing), s = Math.sin(yuannanBearing);
const originZ = 12099 + 117 * 29.5 / 227.7;
export function yuannanAt([u,v]: Point): Point {
  return [-5940 + u*c - v*s, originZ + u*s + v*c];
}
export function yuannanOffset([x,z]: Point): Point {
  return [(x+5940)*c+(z-originZ)*s, (z-originZ)*c-(x+5940)*s];
}
export const yuannanAnchor = yuannanAt([74,84]);
export const steppedWay = 1365674804;
const wingNotches: Record<number, [u:number, v:number, approachV:number]> = {
  1365674778: [18.5,34,17.13], 1365674779: [73.9,41.3,16.89],
  1365674780: [127.8,36,17.19], 1365674781: [126.4,100.2,72.73],
};
export const yuannanTowerWays = {
  huabinYuannanHigh: [...Object.keys(wingNotches).map(Number),steppedWay],
  huabinYuannanCourt: [1365674802,1365674803,1365674805,1365674806,1365674807],
};
export const towerLevels = 18, towerPitch = 2.94, towerEave = towerPitch*towerLevels + .72;
export const stairTop = towerEave + 4.23;
export const courtLevels = 6, courtEave = courtLevels*2.91 + .51, courtRise = 2.19;
export const yuannanTowerHeights: Record<number, number> = {
  ...Object.fromEntries(yuannanTowerWays.huabinYuannanHigh.map(id => [id,towerEave])),
  ...Object.fromEntries(yuannanTowerWays.huabinYuannanCourt.map(id => [id,courtEave+courtRise])),
};

// Each of the four V-shaped towers has a square lift core in its north
// notch. 3D-GloBFP records 646100, 646098, 646102, 646105.
export function wingStair(id: number): Plan {
  const [u,v] = wingNotches[id];
  return [[u-5.98,v-5.92],[u+.81,v-11.14],[u+6.42,v-5.68],[u,v+.22]].map(([x,z]) => yuannanAt([x,z]));
}
function rectangle(u: number, v: number, w: number, d: number): Plan {
  const a = w/2, b = d/2;
  return [[u-a,v-b],[u+a,v-b],[u+a,v+b],[u-a,v+b]].map(([x,z]) => yuannanAt([x,z]));
}
export const steppedStair = rectangle(105.15,140.9,8.42,8.1);
// Midpoint of the long north edge of 1365674804. The porch and its
// solid supports share this axis, including the tilt toward the kerb.
export const steppedAxis = Math.atan2(3.2,-29.4);
export const steppedEntry: Point = [(-5833.4-5804)/2,(12235+12231.8)/2];
export const porchRadius = 1.996, porchDepth = 2.52, porchSpring = 1.925;
export const porchApron = {points:rectangle(105,132.06,6.73,4.064),top:.146};
function portalFootprint(shift: number, width: number) {
  const a = Math.cos(steppedAxis), b = Math.sin(steppedAxis);
  const at = (x:number,z:number):Point => [
    steppedEntry[0]+a*(x+shift)-b*(z+porchDepth),steppedEntry[1]+b*(x+shift)+a*(z+porchDepth),
  ];
  return [at(-width/2,-.244),at(width/2,-.244),at(width/2,.244),at(-width/2,.244)];
}
export const northGate = [38.91,41.1,46.58];
export const gateV = 8.86;
export const westPanel = 140.64;
export const streetWalls = [[-7.8,38.88,7],[46.62,westPanel,14]] as const;
export const frontRails = [[-7.8,37.13],[48.3,99.17],[123.97,144.83]] as const;
export const streetTrees = [-4.35,5.47,14.84,23.53,32.45,51.77,60.62,70.1,79.68,89.2,98.64,
  109.68,117.42,125.19,133.1,139.29];
export const streetTreeV = 4.93;
export const waitingPost = [105.19,110.53,115.87];
export const stopV = 7.53;
export const taxiPost: Point = [119.14,4.68];
export const stopBoard: Point = [120.11,4.73];
export const courtyardTrees: Plan = [
  [-3.2,16.9],[5.3,12.3],[11.2,13.1],[27.8,12.8],[34.87,11.82],[37.1,34.75],
  [27.8,44.7],[20.1,51.6],[7.87,43.9],[-2.84,36.32],[-1.39,50.1],
  [51.1,22.08],[60.68,21.26],[61.2,46.1],[54.6,54.12],[82.75,52.67],
  [91.47,42.35],[97.31,30.28],[95.1,12.54],[109.48,21.27],[114.1,13.06],
  [136.46,13.14],[145,13.79],[131.92,55.02],[133.19,51.48],[117.94,48.73],
  [110.25,41.3],[111.83,51.62],[95.14,53.81],[16.6,66.73],[9.4,66.42],
  [24.5,66.68],[43.68,73.2],[54.27,70.88],[67.94,70.83],[76.31,71.46],
  [96.41,69],[110.74,69.87],[118.3,78.68],[142.84,76.87],[141.55,105.37],
  [114.6,109.62],[103.28,104.88],[99.71,92.87],[93.6,85.29],[91.64,117.93],
  [14.33,94.12],[21.64,95.24],[43.47,99.8],[63.81,100.33],[84.85,138.7],
  [10.7,126.51],[18.2,126.83],[41.47,128.54],[58.21,127.57],[69.2,127.4],
  [72.61,144.2],[71.16,153.3],[85.88,152.83],[119.0,151.61],[118.56,159.84],
];

// Heights here are relative to the site's -0.65 m base, shared by the
// generated surfaces and the terrain query for feet and vehicle wheels.
type Surface = { points: Plan; top: number; finish: string };
export const yuannanCourtFloor: Surface[] = [];
function lay(path: Plan,top: number,finish: string) {
  yuannanCourtFloor.push({points:path.map(yuannanAt),top,finish});
}
lay([[-8,7.7],[37.28,7.7],[37.28,9.98],[48.04,9.98],[48.04,7.7],[150.73,7.7],
  [154.24,116.51],[122.05,116.96],[122.53,165.08],[52.51,161.56],
  [6.68,159.64],[4.04,65.43],[-8,65.43]],.024,'park-grass');

export const secondDrives: Plan[] = [
  [[43.84,9.98],[43.84,23.2],[45.02,45.5],[42.16,56.61],[33.39,66.8],[29.31,77.96],
    [29.31,102.5],[28.83,133.56],[28.83,162.23]],
  [[6.42,59.88],[40.12,59.1],[78.51,61.23],[117.6,59.62],[150.15,60.03]],
  [[80.18,164.12],[80.18,129.72],[81.6,103.12],[83.04,75.16],[96.52,59.93],
    [103.87,39.71],[102.84,18.01]],
  [[44.12,17.34],[72.06,17.01],[101.64,17.79],[126.81,16.91]],
  [[80.36,128.14],[104.61,126.43],[114.69,119.76],[121.52,115.31],[144.8,113.57],
    [149.82,106.34],[150.58,71.84],[150.12,59.43]],
];
function path(line: Plan,width: number,y: number,finish: string) {
  const edge = (d: number) => line.map((_,i) => offsetPoint(line,i,d));
  lay([...edge(width/2),...edge(-width/2).reverse()],y,finish);
}
secondDrives.forEach((line,i) => path(line,4.26,.058+i*.006,'grey-stone'));
// The blue roof between the two V-shaped towers has a clipped north
// corner and a long eastern return. Leave the E-W drive at V 60 clear.
export const courtCanopy={
  plan:[[139.98,36.79],[149.63,36.79],[149.63,70.71],[145.65,70.71],
    [145.65,65.1],[136.21,65.1],[136.21,41.31]] as Plan,
  stations:[42.07,46.73,51.38,56.04,64.21],
  legs:[136.88,142.24,147.31],
  clearance:2.997,eave:3.39,ridge:3.813,
};
const posts:Plan=[[141.21,37.61],[147.31,37.61],[146.5,69.766]];
export const courtColumns:Plan=[...posts,...courtCanopy.stations.flatMap(v=>
  courtCanopy.legs.map((u):Point=>[u,v]))];
lay(courtCanopy.plan,.048,'fine-granite');
lay([courtCanopy.plan[5],courtCanopy.plan[4],[145.65,70.71],[136.21,70.98]],.071,'fine-granite');
const shortLanes: Plan[] = [
  [[6.3,72.58],[32.21,72.77],[48.72,78.79],[82.75,78.17]],
  [[6.72,102.98],[27.4,103.35],[45.67,106.17],[81.67,105.39]],
  [[7.87,133.83],[27.9,134.08],[42.78,137.64],[79.66,137.1]],
  [[7.28,16.28],[17.94,17.24],[30.01,14.91],[36.43,15.18],[43.65,17.66]],
  [[84.29,77.93],[123.42,72.71],[150.96,72.27]],
];
shortLanes.forEach((line,i) => path(line,3.52,.09+i*.003,'grey-stone'));
for (const [u,v,out] of Object.values(wingNotches)) {
  path([[u-2.46,v-8.38],[u-5.72,v-12.1],[u-5.72,out]],2.59,.115,'fine-granite');
}
for (const [u,v] of [[17.03,106.87],[15.91,138.36],
  [44.1,83.55],[63.93,83.26],[42.25,111.18],[61.9,110.7],[40.84,141.98],[56.77,141.73],
  [105.13,134.34]]) {
  path([[u,v],[u,v-(u>100?8.12:5.21)]],2.21,.118,'fine-granite');
}
lay([[38.69,9.98],[41.71,9.98],[43.2,12.86],[41.72,13.71],[39.01,12.04]],.056,'fine-granite');
lay([[-8,4.012],[35.7,4.012],[35.7,7.7],[-8,7.7]],.157,'fine-granite');
lay([[49.62,4.012],[145.98,4.012],[145.98,7.7],[49.62,7.7]],.157,'fine-granite');
export const approach: StreetGrade[] = [], kerbEnds: StreetGrade[] = [];
for (const [u,x] of [[35.7,37.28],[49.62,48.04]]) {
  const a = yuannanAt([u,4.012]), b = yuannanAt([x,4.012]);
  const d = yuannanAt([x,7.7]), e = yuannanAt([u,7.7]);
  approach.push(...grades([a,-.493],[b,-.635],[d,-.612],[e,-.493]));
  kerb(kerbEnds,-.726,[a,-.493],[b,-.635],u>x);
  kerb(kerbEnds,-.726,[d,-.612],[e,-.493],u>x);
}
approach.push(...grades([yuannanAt([37.28,4.012]),-.635],[yuannanAt([48.04,4.012]),-.635],
  [yuannanAt([48.04,9.98]),-.592],[yuannanAt([37.28,9.98]),-.592]));

const high: ShanghaiPolygon[] = [], court: ShanghaiPolygon[] = [];
function solid(list: ShanghaiPolygon[],points: Plan,height: number,minHeight = 0) {
  const id = (list===high?'huabinYuannanHigh/':'huabinYuannanCourt/') + list.length;
  list.push({id,kind:'building',height,minHeight,points:[...points,points[0]]});
}
for (const id of yuannanTowerWays.huabinYuannanHigh) {
  if (id===steppedWay) solid(high,steppedStair,stairTop,towerEave);
  else solid(high,wingStair(id),stairTop);
}
for (const s of [-1,1]) solid(high,portalFootprint(s*porchRadius,.484),porchSpring+.51);
solid(high,portalFootprint(0,porchRadius*2+.484),porchSpring+porchRadius+.242,porchSpring+.51);
for (const [u,v] of courtyardTrees) solid(court,rectangle(u,v,.34,.34),3.56);
for (const u of streetTrees) solid(court,rectangle(u,streetTreeV,.4,.4),3.67);
for (const u of northGate) solid(court,rectangle(u,gateV,.81,.83),3.12);
for (const [u,x] of streetWalls) solid(court,rectangle((u+x)/2,gateV,x-u,.4),2.38);
for (const [u,x] of frontRails) solid(court,rectangle((u+x)/2,4.184,x-u,.118),1.11);
solid(court,rectangle((waitingPost[0]+waitingPost[2])/2,stopV-.146,
  waitingPost[2]-waitingPost[0]+.103,.622),2.68);
solid(court,rectangle(...taxiPost,.135,.135),3.32);
solid(court,rectangle(...stopBoard,.31,.47),2.38);
solid(court,courtCanopy.plan.map(yuannanAt),courtCanopy.ridge+.069,courtCanopy.clearance);
for(const [u,v] of courtColumns)solid(court,rectangle(u,v,.291,.291),courtCanopy.eave);
export function yuannanTowerExtras(sites: ReadonlySet<string>) {
  return [...(sites.has('huabinYuannanHigh')?high:[]),...(sites.has('huabinYuannanCourt')?court:[])];
}
export function yuannanTowerPaving(terrain: Pick<ShanghaiTerrain,'addPaving'>,sites: ReadonlySet<string>) {
  if (sites.has('huabinYuannanHigh'))terrain.addPaving(porchApron.points,()=>porchApron.top-.65);
  if (!sites.has('huabinYuannanCourt'))return;
  for (const {points,top} of yuannanCourtFloor) terrain.addPaving(points,()=>top-.65);
  for (const grade of approach) registerGrade(terrain,grade);
}
