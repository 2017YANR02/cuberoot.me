import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { bankRamps, returnBank, returnSurfaces, returnTrees } from './space-shanghai-huabin-garden-bank-plan';
import { postHead, roundApron, roundOrigin, roundPad, roundShoe, roundTop } from './space-shanghai-huabin-garden-fitness-plan';
import { rearLane, rearSpan } from './space-shanghai-huabin-garden-garage-plan';
import { pocketBays, pocketPaths, pocketSeatLevel, pocketSeats } from './space-shanghai-huabin-garden-leaf-plan';
import { aprons, border, lane, lawn, parking, paving } from './space-shanghai-huabin-garden-paths';
import { frame } from './space-shanghai-huabin-garden-play-plan';
import { pavilionCourses } from './space-shanghai-huabin-garden-plan';
import { canalPaving } from './space-shanghai-huabin-garden-shore-plan';
import { westBays, westCourtPoint, westPaths, westShelter, westSquare } from './space-shanghai-huabin-garden-west-court-plan';
import { huabinFootprints } from './space-shanghai-huabin-homes-plan';
import { registerGrade } from './space-shanghai-huabin-street-grade';
import { offsetPoint } from './space-shanghai-plan-path';
import type { ShanghaiTerrain } from './space-shanghai-terrain';
import { between, heading } from './space-xuhui-survey';

// The two parallel runs on the west side of the twin tower are just
// visible in the 2018 nadir. Tie the short approach to the paved edge
// of the north lane. The lower end is only a shallow surface recess.
const way=544164099;
const [corner,end]=huabinFootprints[way];
export const westYaw=heading(corner,end);
const wall=frame(corner,westYaw);
export const westPoint=frame(wall(-2.67,0),westYaw);
export const runDepth=14.61, runHalf=1.176;
const at=westPoint;
export const runEdge=runHalf+.106;
export const westApron:Plan=[
  ...[5,6,7,8].map(i=>offsetPoint(rearLane,i,rearSpan/2-.032)),
  at(2.142,-2.67),at(runEdge,-.85),at(runEdge,.036),at(-runEdge,.036),
];
export const westApronLevel=lane-.009;
const apron=aprons.find(a=>a.way===way)!;
const foot=apron.points.at(-1)!;
const seam=[foot,between(foot,apron.points[0],.63)];
export const westLip={
  points:[...seam,offsetPoint(seam,1,-.591),offsetPoint(seam,0,-.591)],level:apron.level,
};
export const westRun:Plan=[
  at(-runEdge,0),at(runEdge,0),at(runEdge,runDepth),at(-runEdge,runDepth),
];
export const westGrade=(v:number)=>lane-.003-.034*v/runDepth;
export const westRailTop=westApronLevel+1.083;
export const westRails:Plan[]=[
  [at(-runHalf,0),at(-runHalf,runDepth),at(runHalf,runDepth)],
  [at(runHalf,0),at(runHalf,runDepth-2.32)],
];

// The grey divided covers sit behind the parked cars, off the driving
// surface. Their heights and cross-sections are estimates from the image.
const rowHeading=(i:number)=>heading(parking[i][0],parking[i][1]);
export const coverSill=lawn+.678,coverRidge=coverSill+.421;
type Cover={centre:Point;yaw:number;width:number;depth:number};
export const westCovers:Cover[]=[
  {centre:[-5137.51,12377.88],yaw:rowHeading(0)-Math.PI/2,width:5.02,depth:2.36},
  {centre:[-5135.04,12392.66],yaw:rowHeading(0),width:5.46,depth:2.65},
  {centre:[-5158.78,12407.34],yaw:rowHeading(1),width:5.69,depth:2.72},
];
export const westTrees:[number,number,number,number][]=[
  [-5138.41,12373.97,6.65,2.06],[-5136.61,12381.96,7.78,2.68],
  [-5134.81,12387.45,6.36,2.4],[-5131.13,12394.34,7.92,2.71],
  [-5126.67,12369.32,7.48,2.35],[-5122.34,12368.56,6.46,2.17],
  [-5160.28,12402.84,6.35,2.32],
  [...westCourtPoint(6.87,7.68),7.93,2.64],
  [...westCourtPoint(-10.86,6.55),7.49,2.48],
  [...westCourtPoint(-6.57,15.61),6.39,2.46],
  [...westCourtPoint(-16.72,7.39),7.16,2.69],
];
// The original verge tree already stands on the lawn. Move the two
// outermost sprays with its root, without changing any later crowns.
export function westGroundCover(pt:Point):Point {
  const [x,z]=pt,[x0,z0]=at(0,0);
  // Two neighbouring trees have sprays on the outer ring. Pull them
  // back onto the lawn without reseeding the trees farther down the road.
  const radius=Math.hypot(x-roundOrigin[0],z-roundOrigin[1]);
  if(radius>0 && radius<7.22) return between(roundOrigin,pt,7.22/radius);
  if(Math.abs(x-x0)>6 || z<z0-9 || z>z0) return pt;
  const c=Math.cos(westYaw),s=Math.sin(westYaw);
  const u=(x-x0)*c+(z-z0)*s,v=(z-z0)*c-(x-x0)*s;
  return v> -6 && v< -1 && u> -2.97 && u<1 ? at(-3.09+.162*u,v) : pt;
}
function solid(id:string,points:Plan,height:number):ShanghaiPolygon {
  return {id:'huabinGardenWest/'+id,kind:'building',points:[...points,points[0]],minHeight:lawn-.02,height};
}
export const huabinGardenWestFootprints:ShanghaiPolygon[]=[
  solid('roundPost',roundShoe,postHead),
  ...pocketSeats.map(({footprint},i)=>solid('bench/'+i,footprint,pocketSeatLevel+.933+.65)),
  ...westRails.map((p,i)=>solid('rail/'+i,border(p,.201),westRailTop)),
  ...westCovers.map(({centre,yaw,width,depth},i)=>{
    const e=frame(centre,yaw);
    return solid('cover/'+i,border([e(-width/2,0),e(width/2,0)],depth),coverRidge+.041);
  }),
  ...[...westTrees,...returnTrees].map(([x,z,h],i)=>{
    const e=frame([x,z],0);
    return solid('tree/'+i,Array.from({length:8},(_,k)=>
      e(.021*h*Math.cos(k*Math.PI/4),.021*h*Math.sin(k*Math.PI/4))),lawn+h*.31);
  }),
];
for (const u of [-1.9,1.9]) for(const v of [-1.9,1.9]) {
  const centre=frame(westCourtPoint(u,v),westShelter[1]);
  huabinGardenWestFootprints.push(solid('post/'+u+'/'+v,border([centre(-.158,0),centre(.158,0)],.316),2.88));
}
export function huabinGardenWestPaving(terrain:Pick<ShanghaiTerrain,'addPaving'|'addLowRails'>) {
  canalPaving(terrain,returnBank);
  for(const face of bankRamps) registerGrade(terrain,face);
  for(const {points,level} of [...westBays,...westPaths,...pocketBays,...pocketPaths,...returnSurfaces])
    terrain.addPaving(points,()=>level);
  for(const {span,level} of pavilionCourses) terrain.addPaving(westSquare(span),()=>level);
  terrain.addPaving(roundApron,()=>paving);
  terrain.addPaving(roundPad,()=>roundTop);
  terrain.addPaving(westApron,()=>westApronLevel);
  terrain.addPaving(westLip.points,()=>westLip.level);
  const c=Math.cos(westYaw),s=Math.sin(westYaw),[x0,z0]=at(0,0);
  terrain.addPaving(westRun,(x,z)=>westGrade((z-z0)*c-(x-x0)*s));
}
