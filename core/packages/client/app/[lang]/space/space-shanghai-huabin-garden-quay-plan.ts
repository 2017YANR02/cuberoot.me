import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { landingPoint, quayWalk } from './space-shanghai-huabin-garden-bank-plan';
import { hydrant, pingfuLamps, pingfuPaving, pingfuPoint, pingfuWalkY } from './space-shanghai-huabin-garden-quay-bridge-plan';
import { lowBars, quayCourtGround, quayCourtTrees, schoolVergeRail } from './space-shanghai-huabin-garden-quay-courts-plan';
import {
  pingfuCanals, pingfuGround, pingfuRails, pingfuSteps, pingfuTrees,
} from './space-shanghai-huabin-garden-quay-end-plan';
import { canalPaving, canalPlanting, quayGuide } from './space-shanghai-huabin-garden-shore-plan';
import { grades, kerb, registerGradedMesh, type GradeCorner, type StreetGrade } from './space-shanghai-huabin-street-grade';
import { offsetPoint } from './space-shanghai-plan-path';
import type { ShanghaiTerrain } from './space-shanghai-terrain';
import { between } from './space-xuhui-survey';

export const huabinGardenQuayKey='huabinGardenQuay';
export { pingfuCeilings as huabinGardenQuayCeilings } from './space-shanghai-huabin-garden-quay-bridge-plan';
export const quayPoint=(u:number,v:number):Point=>[-5250+u,12400+v];
const at=quayPoint;
const verge=(i:number)=>offsetPoint(quayGuide,i,-3.4);
type Surface={key:string;points:Plan;level:number};
export const quaySurfaces:Surface[]=[];
function strip(key:string,points:Plan,level:number) {
  quaySurfaces.push({key,points,level});
}
const grass=-.716;
const turf=(points:Plan)=>strip('grass',points,grass);

// Follow the pale strip in the 2018 view. The outer corners of
// 1303420420 and 1303420418 push the walk towards the water, between
// the existing canal trees. Each pair gives the inland and riverside toes.
const rows:[Point,Point][]=[
  [landingPoint(88.48,-37.62),landingPoint(91.36,-37.62)],
  [at(7.67,146.78),at(10.96,146.78)],
  [at(9.15,144.94),at(11.31,144.94)],
  [at(9.58,142.27),at(11.44,142.27)],
  [at(9.14,139.94),at(11.18,139.94)],
  [at(8.63,136.27),at(10.59,136.27)],
  [at(8.01,134.02),at(10.08,134.02)],
  [at(7.34,128.12),at(9.48,128.12)],
  [at(6.69,120.54),at(8.83,120.54)],
  [at(6.61,115.42),at(8.75,115.42)],
  [at(6.78,112.65),at(8.84,112.65)],
  [at(7.32,108.12),at(9.26,108.12)],
  [at(7.35,106.49),at(9.24,106.49)],
  [at(6.75,104.52),at(8.47,104.52)],
  [at(5.54,102.03),at(7.62,102.03)],
  [at(4.89,96.86),at(7.02,96.86)],
  [at(4.06,89.42),at(6.19,89.42)],
  [at(3.03,81.96),at(5.15,81.96)],
  [at(2.18,74.32),at(4.32,74.32)],
  [at(1.21,65.1),at(3.36,65.1)],
  [at(.57,59.31),at(2.69,59.31)],
  [at(-.18,52.13),at(1.91,52.13)],
  [at(-.736,46.91),at(1.42,46.91)],
  [at(-1.483,39.93),at(.58,39.93)],
  [at(-2.148,34.28),at(-.09,34.28)],
  [at(-2.608,30.87),at(-.43,30.72)],
  [at(-3.18,30.42),at(-.94,29.17)],
  [at(-4.14,30.704),at(-2.034,28.03)],
  [at(-5.053,31.034),at(-5.795,28.834)],
];
const side=(t:number)=>rows.map(([left,right])=>between(left,right,t));
export const quayPath:Plan=side(.5);
const elbow=landingPoint(91.45,-34.48);
strip('flags',[...side(0),...side(1).reverse()],quayWalk);
strip('flags',[rows[0][1],elbow,rows[1][1]],quayWalk);
// Cover the common cut under both slabs. A foot can land precisely
// on the edge excluded by both polygon tests at the change of bearing.
strip('flags',[landingPoint(88.51,-37.58),landingPoint(91.37,-37.58),
  landingPoint(91.37,-37.66),landingPoint(88.51,-37.66)],quayWalk-.002);
strip('curb',[...side(-.042),...side(.028).reverse()],quayWalk+.005);
strip('curb',[...side(.974),...side(1.039).reverse()],quayWalk+.005);
const lawnJoin=between(verge(7),verge(6),(12459.18-verge(7)[1])/(verge(6)[1]-verge(7)[1]));
turf([landingPoint(89.36,-38.23),at(8.17,147.16),at(9.27,142.06),at(3.46,123.98),
  at(-.16,122.15),at(-.34,113.22),at(5.64,111.34),at(6.86,106.29),at(2.77,93.38),
  at(-1.13,90.01),at(-3.83,82.62),at(1.05,81.35),at(-.32,77.05),at(-4.43,64.16),
  at(-5.72,59.92),lawnJoin,verge(6),verge(5),verge(4),at(10.29,146.83)]);
const riverside=between(verge(7),verge(6),.286);
turf([at(-5.72,59.92),at(-8.63,53.28),at(-1.43,51.08),at(-2.78,46.82),
  at(-7.03,32.88),at(-8.39,28.74),at(-7.32,25.9),riverside,lawnJoin]);

// Westward links to the lower aprons of 420, 418, 415 and 423. The 2018
// view shows the last path bending to the west before the blue court.
export const quayLinks:StreetGrade[]=[],quaySides:StreetGrade[]=[];
const threshold=-.683;
function join(a:Point,b:Point,c:Point,d:Point,y=quayWalk-.002) {
  const A:GradeCorner=[a,y],B:GradeCorner=[b,y],C:GradeCorner=[c,threshold],D:GradeCorner=[d,threshold];
  quayLinks.push(...grades(A,B,D,C));
  kerb(quaySides,grass-.009,A,C);
  kerb(quaySides,grass-.009,D,B);
}
join(at(7.125,120.48),at(7.34,122.15),at(.018,122.55),at(.61,124.27));
join(at(4.31,89.03),at(4.506,90.949),at(-.91,91.02),at(-.242,93.125));
join(at(.735,58.57),at(.954,60.512),at(-5.539,60.568),at(-4.928,62.67));
const [lastSouth,lastNorth]=rows[rows.length-1];
join(lastNorth,lastSouth,at(-8.36,29.44),at(-7.65,31.696),quayWalk);
join(at(-27.66,35.197),at(-26.611,38.594),at(-31.637,35.85),at(-30.564,39.186),threshold);

export const quayTrees:[number,number,number,number][]=[
  [...at(3.69,116.74),6.21,2.19],[...at(1.32,86.01),6.79,2.26],
  [...at(-.81,70.86),6.1,2.06],
  ...pingfuTrees,
  [...at(-2.14,55.517),6.63,2.19],[...at(-2.795,40.977),5.54,1.78],
  [...at(-4.562,34.84),5.61,1.84],
  ...quayCourtTrees,
];
function shaft(id:string,x:number,z:number,r:number,y:number,h:number):ShanghaiPolygon {
  const points:Plan=Array.from({length:8},(_,k)=>[x+r*Math.cos(k*Math.PI/4),z+r*Math.sin(k*Math.PI/4)]);
  return {id:huabinGardenQuayKey+'/'+id,kind:'building',points:[...points,points[0]],
    minHeight:y-.03,height:y+h};
}
function trunk(id:string,x:number,z:number,h:number) {
  return shaft(id,x,z,.021*h,grass,h*.31);
}
function streetPost(id:string,[u,v]:Point,width:number,h:number) {
  return shaft(id,...pingfuPoint(u,v),width/2,pingfuWalkY(u,v),h);
}
export const huabinGardenQuayFootprints=[
  ...quayTrees.map(([x,z,h],i)=>trunk('tree/'+i,x,z,h)),
  ...pingfuLamps.map((pos,i)=>streetPost('lamp/'+i,pos,.264,7.8)),
  streetPost('hydrant',hydrant,.316,.806),
];
const canalTrunks=canalPlanting.flatMap(({tree},i)=>tree?[trunk('canal/'+i,...tree,8.46)]:[]);
export function huabinGardenQuayObstacles(canal:boolean) {
  return canal ? [...huabinGardenQuayFootprints,...canalTrunks] : huabinGardenQuayFootprints;
}

export function huabinGardenQuayPaving(terrain:Pick<ShanghaiTerrain,'addPaving'|'addLowRails'>,canal=false) {
  const paving=[...quaySurfaces,...pingfuGround,...quayCourtGround,...lowBars];
  for(const {points,level} of paving) terrain.addPaving(points,()=>level);
  for(const {tread} of pingfuSteps) terrain.addPaving(tread.points,()=>tread.level);
  registerGradedMesh(terrain,quayLinks);
  terrain.addLowRails([...pingfuRails,schoolVergeRail]);
  pingfuPaving(terrain);
  for(const section of pingfuCanals)canalPaving(terrain,section);
  if(canal) canalPaving(terrain);
}
