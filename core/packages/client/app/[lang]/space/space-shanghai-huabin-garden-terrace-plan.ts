import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { border, courtLevel, paving } from './space-shanghai-huabin-garden-paths';
import { glassRoof, northApron, northLevel, roofPoint } from './space-shanghai-huabin-garden-plan';
import { frame } from './space-shanghai-huabin-garden-play-plan';
import { grades, kerb, registerGrade, type GradeCorner, type StreetGrade } from './space-shanghai-huabin-street-grade';
import type { ShanghaiTerrain } from './space-shanghai-terrain';
import { between } from './space-xuhui-survey';

// The October 2019 courtyard photograph looks south-east from the lower
// plaza. The width includes the turn between the two approach paths.
export const stairAngle=1.044;
export const stairPoint=frame([-5114.69,12454.77],stairAngle);
const at=stairPoint, left=-1.89,right=2.074,landing=.932;
export const terraceWalls:Plan[]=[
  [at(-8.6,-2.727),at(-2.1,-2.666),at(-.06,left),at(landing,left)],
  [at(landing,right),at(-.03,right),roofPoint(glassRoof.width/2,-glassRoof.depth/2)],
];
export const terraceBed:Plan=[...terraceWalls[0],at(1.12,-3.78),at(-3.7,-4.82),at(-8.46,-3.879)];
export const terraceFence:Plan=[
  northApron[10],northApron[11],between(northApron[11],northApron[12],.455),
];
const rowAngle=1.274;
const alongRail=frame([-5123.289,12453.354],rowAngle);
export const terraceBenches:[Point,number][]=[
  [at(-3.95,-2.046),stairAngle-Math.PI],
  [alongRail(0,0),rowAngle], [alongRail(-2.213,0),rowAngle],
];
export const plazaLevel=paving+.007;
export const lowerPlaza:Plan=[
  ...terraceWalls[0].slice(0,2),at(.074,left),at(.074,right),
  ...northApron.slice(10,14),[-5118.23,12444],
];

function tread(start:number,end:number,rise:number) {
  const a=left+.133,b=right-.133;
  return {
    points:[at(start,a),at(end,a),at(end,b),at(start,b)],
    nose:[at(start+.074,a),at(start+.074,b)],
    level:plazaLevel+rise,
  };
}
export const terraceSteps=[tread(0,.388,.096),tread(.388,landing,.192)];

// Fan the raised landing back into the existing oval. Only the two
// visible risers at the front change level abruptly. The wings taper
// to the flanking paths under the ends of the stone coping.
const l:GradeCorner=[at(landing,left+.133),terraceSteps[1].level];
const r:GradeCorner=[at(landing,right-.133),terraceSteps[1].level];
const outerL:GradeCorner=[at(landing,left-1.824),northLevel];
const outerR:GradeCorner=[at(landing,right+1.824),northLevel];
const wing:GradeCorner=[terraceWalls[1][1],northLevel];
const backL:GradeCorner=[at(4.31,-2.42),courtLevel-.009];
const backR:GradeCorner=[at(4.31,3.71),courtLevel-.009];
export const terraceLanding=[
  ...grades(l,r,backR,backL),
  ...grades(l,backL,outerL), ...grades(r,outerR,backR), ...grades(r,wing,outerR),
];
export const terraceSkirts:StreetGrade[]=[];
for(const [a,b] of [[outerL,l],[r,wing],[wing,outerR],[outerR,backR],[backR,backL],[backL,outerL]])
  kerb(terraceSkirts,northLevel-.043,a,b);

function solid(id:string,points:Plan,height:number):ShanghaiPolygon {
  return {id:'huabinGardenTerrace/'+id,kind:'building',points:[...points,points[0]],height};
}
export const huabinGardenTerraceFootprints:ShanghaiPolygon[]=[
  solid('bed',terraceBed,.786),
  ...terraceWalls.map((axis,i)=>solid('wall/'+i,border(axis,.34),.786)),
  solid('rail',border(terraceFence,.071),.508),
  ...terraceBenches.map(([pt,yaw],i)=>{
    const seat=frame(pt,yaw);
    return solid('bench/'+i,[seat(-1.04,-.282),seat(1.04,-.282),seat(1.04,.351),seat(-1.04,.351)],.973);
  }),
];
export function huabinGardenTerracePaving(terrain:Pick<ShanghaiTerrain,'addPaving'>) {
  terrain.addPaving(lowerPlaza,()=>plazaLevel);
  for(const {points,level} of terraceSteps) terrain.addPaving(points,()=>level);
  for(const triangle of terraceLanding) registerGrade(terrain,triangle);
}
