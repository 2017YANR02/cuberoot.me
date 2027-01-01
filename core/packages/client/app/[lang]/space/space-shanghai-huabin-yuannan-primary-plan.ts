import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { campusRing } from './space-shanghai-huabin-campus-plan';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

// NW corner and north edge of way 544051486. Use the polygon as the
// yard boundary only. The individual buildings are not in the base tile.
export const primaryAngle=-.1572248;
const c=Math.cos(primaryAngle),s=Math.sin(primaryAngle);
export function primaryAt([u,v]:Point):Point {
  return [-6005.696764+c*u-s*v,12190.975923+s*u+c*v];
}
export function primaryLocal([x,z]:Point):Point {
  const [x0,z0]=primaryAt([0,0]);
  return [c*(x-x0)+s*(z-z0),c*(z-z0)-s*(x-x0)];
}
export function primaryRect(a:number,b:number,d:number,e:number):Plan {
  return [[a,b],[d,b],[d,e],[a,e]];
}
const rect=primaryRect;
export const primaryAnchor=primaryAt([39.52,47.1]);
export const schoolKey='huabinYuannanPrimary',fieldKey='huabinYuannanField';
const campus:Plan=[[0,0],[79.058,0],[79.021,94.197],[-.037,94.197],[-.017,45.386]];

// GloBFP 646078 and 646081. The public sports-ground photograph shows
// two levels below the roof court. The rear wing's three are inferred.
export const classroomWing:Plan=[[12.1,25.66],[23,25.66],[23,27.66],[36.85,27.66],[36.85,25.84],
  [53.73,25.84],[53.73,21.45],[71.6,21.45],[71.6,26.15],[68.16,26.15],[68.16,39.41],[12.1,39.41]];
export const northWing:Plan=[[67.2,3.2],[67.2,9.6],[70.91,9.6],[70.91,17.56],[12.55,17.56],
  [12.55,6.1],[27.3,6.1],[27.3,4.55],[33.54,4.55],[33.54,8.53],[56.59,8.53],[56.59,3.2]];
export const classPitch=3.773;
export const rearWing=rect(67.2,3.2,75.12,9.6); // 646082
export const westWing=rect(2.29,47.24,8.82,61.42); // 646076
export const connections=[rect(58.68,17.56,70.58,21.45),rect(29.45,17.56,33.43,27.66)];
export const coveredPorch=rect(34.37,39.41,44.92,42.985);
export const portico:Plan=[[34.91,42.564],[44.38,42.564]];
export const signU=.352,signV=46.61;
export const gateLeaf=rect(.587,41.351,3.072,41.479);
export const roundedWing:Plan=[[.39,30.69],[6.012,30.69],
  ...Array.from({length:11},(_,i):Point=>[3.201+2.811*Math.cos(Math.PI*i/10),38.533+2.811*Math.sin(Math.PI*i/10)])];
export const schoolWalls=[
  rect(.086,.094,78.961,.36),rect(78.697,.36,78.961,94.042),rect(.086,93.773,78.697,94.042),
  rect(.086,.36,.356,30.69),rect(.086,47.011,.356,93.773),
];

// A 150 m lap, measured 30 cm in from the inner lane. The lanes
// curve around a small cross-field pitch, not a standard 400 m oval.
export const innerRadius=12.19,laneWidth=.908,runLength=(150-Math.PI*2*(innerRadius+.3))/2;
const outerRadius=innerRadius+4*laneWidth+.235;
// Keep the outside lane clear of the sills on the eastern wall of 646076.
export const trackCentre:Point=[westWing[2][0]+.482+runLength/2+outerRadius,63.16];
export function course(radius:number,half=runLength/2,steps=24):Plan {
  return campusRing(radius,half,0,0,steps).map(([u,v]):Point=>[trackCentre[0]+v,trackCentre[1]-u]);
}
export const playingField=course(innerRadius),outerTrack=course(outerRadius);
export const football=rect(trackCentre[0]-18.925,53.322,trackCentre[0]+18.925,72.998);
export const backboard:Point=[42.01,45.227];
export const trees:Plan=[[3.91,3.573],[5.798,9.137],[4.514,16.267],[6.109,23.423],[3.515,27.111],
  [9.324,4.351],[18.63,3.161],[39.729,4.457],[46.923,4.848],[51.54,4.988],
  [75.516,14.391],[74.689,20.523],[74.822,26.728],[73.929,33.28],[74.651,38.915],
  [69.171,44.907],[76.237,50.61],[75.98,75.226],[70.794,78.565],[73.703,86.145],
  [65.094,87.241],[58.074,85.967],[52.833,89.594],[45.581,85.799],[39.256,87.917],
  [31.712,86.043],[25.815,88.838],[19.858,86.365],[12.334,88.127],[6.163,84.007],
  [4.017,78.828],[6.922,72.222],[4.289,66.623],[26.377,20.874],[52.766,21.81],
  [32.317,41.665],[46.791,41.665]];
export const beds=[rect(1.604,1.641,10.66,28.357),rect(34.932,1.926,55.075,6.518),
  rect(72.847,11.977,77.534,40.947),rect(1.823,64.125,7.731,90.72),rect(7.731,82.717,76.859,90.72),
  rect(67.54,43.619,76.782,47.546),rect(13.381,40.671,33.514,43.193),rect(45.89,40.671,65.701,43.193),
  rect(20.14,19.234,27.796,24.012),rect(49.71,18.917,56.805,23.961)];
export const gardenTable:Point=[46.854,21.523];
const arcadeGarden=rect(34.771,18.445,49.71,24.973);
export function arcadePath(i:number):Point {
  return [34.771+i*.784,22.136+Math.sin(i*.548)*1.079];
}
const innerWalk=Array.from({length:18},(_,i)=>arcadePath(i));
const arcSide=(d:number)=>innerWalk.map(([u,v]):Point=>[u,v+d]);
const gravel:Plan=[...arcSide(-.689),...arcSide(.689).reverse()];
const tableCircle=campusRing(1.692,0,...gardenTable,18);
export const seats:Plan=Array.from({length:4},(_,i):Point=>[
  gardenTable[0]+Math.cos(Math.PI*i*.5)*1.183,gardenTable[1]+Math.sin(Math.PI*i*.5)*1.183]);

type Patch={plan:Plan;top:number;finish:string};
const schoolPaving:Patch[]=[
  {plan:campus,top:.023,finish:'fine-grey-pavers'},
  {plan:rect(-6.415,-3.862,-1.679,94.272),top:.047,finish:'warm-grey-asphalt'},
  {plan:rect(-1.679,-3.862,.079,94.272),top:.055,finish:'warm-grey-paving'},
  {plan:rect(.079,41.389,68.175,45.912),top:.063,finish:'grey-stone'},
];
const fieldPaving:Patch[]=[
  {plan:outerTrack,top:.082,finish:'track'},
  {plan:playingField,top:.082,finish:'turf'},
  {plan:arcadeGarden,top:.052,finish:'park-grass'},
  {plan:gravel,top:.081,finish:'gravel-stone'},
  {plan:tableCircle,top:.106,finish:'fine-grey-pavers'},
  ...beds.map(plan=>({plan,top:.117,finish:'park-grass'})),
];
const schoolSolids:ShanghaiPolygon[]=[],fieldSolids:ShanghaiPolygon[]=[];
function solid(key:string,p:Plan,height:number,minHeight=0) {
  const group=key===schoolKey?schoolSolids:fieldSolids;
  const points=p.map(primaryAt);
  group.push({id:key+'/'+group.length,points:[...points,points[0]],kind:'building',height,minHeight});
}
function post(key:string,[x,z]:Point,r:number,h:number) {
  solid(key,rect(x-r,z-r,x+r,z+r),h);
}
solid(schoolKey,classroomWing,2*classPitch+1.167);
solid(schoolKey,northWing,3*classPitch+.591);
solid(schoolKey,westWing,4.302);
solid(schoolKey,rearWing,4.261);
solid(schoolKey,roundedWing,4.382);
solid(schoolKey,coveredPorch,4.936,4.347);
for(const [i,p] of connections.entries())solid(schoolKey,p,2*classPitch+.543,i?3.427:0);
for(const p of portico)post(schoolKey,p,.221,4.42);
solid(schoolKey,rect(.086,46.041,2.29,47.24),4.93);
solid(schoolKey,gateLeaf,2.573);
for(const p of schoolWalls)solid(schoolKey,p,1.973);
for(const p of trees)post(fieldKey,p,.174,3.572);
post(fieldKey,backboard,.134,3.587);
for(const [i,x] of [football[0][0],football[2][0]].entries()) {
  const v=trackCentre[1],s=i?1:-1;
  solid(fieldKey,rect(x+s*.107,v-1.671,x+s*1.185,v+1.671),2.341);
}
post(fieldKey,gardenTable,.522,.913);
for(const p of seats)post(fieldKey,p,.207,.463);

export const primaryPlots=[
  {key:schoolKey,patches:schoolPaving,solids:schoolSolids},
  {key:fieldKey,patches:fieldPaving,solids:fieldSolids},
];
export function yuannanPrimaryExtras(keys:ReadonlySet<string>) {
  return primaryPlots.flatMap(g=>keys.has(g.key)?g.solids:[]);
}
export function yuannanPrimaryPaving(terrain:Pick<ShanghaiTerrain,'addPaving'>,keys:ReadonlySet<string>) {
  for(const {key,patches} of primaryPlots)if(keys.has(key))
    for(const {plan,top} of patches)terrain.addPaving(plan.map(primaryAt),()=>top-.65);
}
