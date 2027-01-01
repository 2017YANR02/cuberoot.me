import type { Plan, Point } from './space-shanghai-block';
import {
  bayApproach, bayPad, border, drives, lane, lawn, type ParkingRow, walks, width,
} from './space-shanghai-huabin-garden-paths';
import { frame } from './space-shanghai-huabin-garden-play-plan';
import { offsetPoint } from './space-shanghai-plan-path';
import { contains } from './space-shanghai-sightlines';
import { between, pathDistance } from './space-xuhui-survey';

// Register the peak and eaves separately. Projecting the roof straight
// down would place the base more than two metres into the planted bed.
export const westShelter:[Point,number]=[[-5161.56,12425.46],-.063];
export const westCourtPoint=frame(...westShelter);
const at=westCourtPoint;
export const westLamp=at(8.53,5.76);

export function westSquare(span:number):Plan {
  const r=span/2;
  return [at(-r,-r),at(r,-r),at(r,r),at(-r,r)];
}
const north=walks[7], laneLine=drives[10].slice(1);
const road=between(laneLine[0],laneLine[1],.565);
const join=offsetPoint([road,laneLine[1]],0,width(10)/2-.123);
// Turn through the small T at the south edge of the lawn. At the
// opposite corner the paving widens out towards the row of flat stones.
export const southLink:Plan=[
  at(0,2.734),at(-2.207,5.27),at(-2.207,10.57),at(-8.72,10.71),
  at(-12.93,11.66),at(-14.68,13.54),join,
];
export const westStones:Plan[]=[];
const steps=[at(-9.693,-2.202),at(-13.77,2.31)] satisfies [Point,Point];
for(let i=0;i<14;i++) {
  const a=between(...steps,(i+.11)/14),b=between(...steps,(i+.89)/14);
  westStones.push(border([a,b],1.184));
}
const apron:Plan=[
  at(-3.436,.882),at(-4.91,.882),at(-6.624,-1.524),
  offsetPoint(steps,0,-.678),offsetPoint(steps,0,.678),
  north[9],north[8],north[7],
  at(-3.836,-5.711),at(-2.291,-3.53),
];
export const southWalk=[at(-1.013,10.555),...southLink.slice(3)];
export const southWidth=2.817, southLevel=lawn+.056;
// Slight overlaps keep both edges supported at the bend. Use a separate
// elevation at each adjoining surface so the top coat remains visible.
export const westPaths=[
  {key:'flags',points:westSquare(7.481),level:lawn+.056},
  {key:'flags',points:apron,level:lawn+.049},
  {key:'flags',points:border(southLink.slice(0,3),2.122),level:lawn+.05},
  {key:'parking',points:border(southWalk,southWidth),level:southLevel},
  ...westStones.map(points=>({key:'curb',points,level:lawn+.029})),
];

// Three cars stand on the west side of the angled main drive on the
// nadir photograph. Keep the tyre contacts and lighting off the road.
const run=drives[3],a=run[7],b=run[6],span=Math.hypot(b[0]-a[0],b[1]-a[1]);
const line:Plan=[between(a,b,.288),between(a,b,.288-7.68/span)];
const gap=.358, station=(i:number)=>offsetPoint(line,i,-width(3)/2-2.55-gap);
export const westParking:ParkingRow=[station(0),station(1),3,gap+.38,gap+.57];
const back=bayPad(westParking).slice(0,2);
const lip=back.map((_,i)=>offsetPoint(back,i,-.094));
export const parkingLip={points:border(lip,.161),level:lane+.072};
export const westBays=[
  {points:bayPad(westParking),level:lane-.009},
  {points:bayApproach(westParking),level:lane-.014},parkingLip,
];

const edges=[...westPaths,...westBays].map(({points})=>[...points,points[0]]);
const [origin]=westShelter;
function clear([x,z]:Point,r:number) {
  if (Math.abs(x-origin[0])>22 || Math.abs(z-origin[1])>25) return true;
  return edges.every(e=>!contains(e,x,z) && pathDistance(x,z,e)>r);
}
const anchors=[
  [5.44,3.86],[-2.152,-6.376],[-6.965,6.676],[6.678,-.873],[-15.57,-.207],
].map(([u,v])=>at(u,v));
function nearest([x,z]:Point,points:Plan) {
  const distance=([a,b]:Point)=>(a-x)**2+(b-z)**2;
  return points.reduce((best,q)=>distance(q)<distance(best)?q:best);
}
export function westCourtTree(pt:Point):Point {
  return clear(pt,1.122)?pt:nearest(pt,anchors);
}
const beds:Plan=[
  ...anchors,at(5.637,-2.607),at(.448,6.922),at(-7.677,.263),at(-17.919,9.047),
  at(-10.032,7.736),at(-8.864,14.072),at(-1.443,13.511),at(7.678,6.383),
  at(-8.274,1.228),at(-3.027,-6.392),at(8.825,-3.728),
];
export function westCourtCover(pt:Point):Point {
  if(clear(pt,1.253)) return pt;
  const centre=nearest(pt,beds);
  const p=between(centre,pt,.165);
  return clear(p,1.079)?p:centre;
}
