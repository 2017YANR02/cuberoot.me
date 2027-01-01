import type { Point } from './space-shanghai-block';
import { levelCorner } from './space-shanghai-huabin-garden-elbows';
import {
  bayApproach, bayPad, border, drives, lane, width, type ParkingRow,
} from './space-shanghai-huabin-garden-paths';
import { frame } from './space-shanghai-huabin-garden-play-plan';
import { offsetPoint } from './space-shanghai-plan-path';
import { contains } from './space-shanghai-sightlines';
import type { ShanghaiTerrain } from './space-shanghai-terrain';
import { between, cubic, heading, pathDistance } from './space-xuhui-survey';

// Local axes run along the lane behind the south shops. Fang's view
// across Longwu Road shows a second drive bending past the south face
// of way 544164100. The car rows are also visible in the 2025 aerial.
const [origin,headingPoint]=drives[2];
export const courtBearing=heading(origin,headingPoint);
export const courtBay=frame(origin,courtBearing);
const at=courtBay;
const gate=drives[0],east=drives[4];
const a=between(gate[1],gate[2],.511),b=between(east[7],east[8],.427);
const from=frame(a,heading(gate[1],gate[2])+Math.PI/2);
const to=frame(b,heading(east[7],east[8])-Math.PI/2);
const approach=cubic(from(7.57,0),from(13.23,0),at(17.08,-22.616),at(26.55,-24.55),10);
const departure=cubic(at(46.41,-28.62),at(55.65,-30.51),to(-16.16,0),to(-7.14,0),14);
export const bayDrive=[a,...approach,...departure,b];
const span=6.12,axis={path:bayDrive,span};
const turns=[
  levelCorner([4,7,1],[2,2,-1],3.24),
  levelCorner([4,8,1],[2,2,1],2.71),
  ...([-1,1] as const).flatMap(side=>[
    levelCorner([0,1,1],[axis,0,side],1.22),
    levelCorner([4,7,1],[axis,bayDrive.length-2,side],2.55),
  ]),
];
export const bayPaving=[
  {key:'asphalt',points:border(bayDrive,span),level:lane-.003},
  {key:'curb',points:border(bayDrive,span+.54),level:lane-.019},
  ...turns.flatMap(({road,curb})=>[
    {key:'asphalt',points:road,level:lane-.006},
    {key:'curb',points:curb,level:lane-.022},
  ]),
];

function row(start:Point,end:Point,count:number,width:number,gap:number):ParkingRow {
  const centre=(i:number)=>offsetPoint([start,end],i,-(width/2+2.55+gap));
  return [centre(0),centre(1),count,gap+.45,gap+.45];
}
const west=(t:number)=>between(drives[1][1],drives[1][0],t);
export const bayRows=[
  row(west(.191),west(.697),3,width(1),.398),
  row(approach[2],approach[9],6,span,.733),
  row(approach[10],departure[0],8,span,.41),
  row(departure[0],departure[7],4,span,1.744),
];
export const slotLevel=lane-.009;
export const turnLevel=lane+.102;
export const bayIsland=(inset=0)=>Array.from({length:32},(_,i)=>{
  const angle=i*Math.PI/16;
  return at(7.38+(3.114-inset)*Math.cos(angle),-7.51+(2.894-inset)*Math.sin(angle));
});
export const bayShade=[
  [14.83,-7.29,6.22,2.49],[19.74,-11.6,7.48,3.07],[25.55,-9.43,6.39,2.52],
  [31.29,-11.8,7.8,3.08],[34.51,-17,6.12,2.28],[47.45,-20.62,6.96,2.68],
  [56.93,-13.88,6.72,2.9],
  // The crowns visible beyond the parked cars remain in the gap between
  // the back of the bays and the south windows of the long block.
  [33.26,-38.96,7.16,2.48],[40.32,-40.25,7.92,2.73],
  [48.9,-40.56,7.42,2.71],[54.58,-38.72,7.08,2.86],
].map(([u,v,h,r])=>({pt:at(u,v),h,r}));
export function registerBays(terrain:Pick<ShanghaiTerrain,'addPaving'>) {
  for(const {points,level} of bayPaving) terrain.addPaving(points,()=>level);
  for(const line of bayRows) {
    terrain.addPaving(bayPad(line),()=>slotLevel);
    terrain.addPaving(bayApproach(line),()=>lane-.014);
  }
  terrain.addPaving(bayIsland(),()=>turnLevel);
  terrain.addPaving(bayIsland(.224),()=>turnLevel+.018);
}
const borders=bayRows.map(row=>{
  const outer=bayPad(row),inner=bayApproach(row);
  return [outer[0],outer[1],inner[2],inner[3],outer[0]];
});
export function clearOfBays([x,z]:Point,r:number) {
  if(x<-5090||x>-4975||z<12458||z>12523) return true;
  return pathDistance(x,z,bayDrive)>r+span/2+.33 &&
    borders.every(line=>!contains(line,x,z) && pathDistance(x,z,line)>r+.18) &&
    turns.every(({road})=>!contains(road,x,z) && pathDistance(x,z,road)>r+.27);
}

// Keep the established tree order, moving only the few trunks that
// would otherwise fall between painted bay dividers or in the drive.
const station=([x,z]:Point)=>(x-origin[0])*Math.cos(courtBearing)+(z-origin[1])*Math.sin(courtBearing);
export function bayTree(pt:Point):Point {
  if(clearOfBays(pt,1.08)) return pt;
  const u=station(pt);
  if(u<0) return at(u,-31.8);
  if(u<10) return at(u+.56,-7.51);
  if(u<18) return at(u+.66,-31.74);
  if(u<23) return at(u+1.65,-32.3);
  return at(u+1.38,-35.32);
}
export function bayLamp(pt:Point):Point {
  return clearOfBays(pt,.3)?pt:at(station(pt)+1.05,-7.24);
}
