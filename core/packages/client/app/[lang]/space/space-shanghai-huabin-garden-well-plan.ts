import type { Plan, Point } from './space-shanghai-block';
import { border, drives, paving, walks, type ParkingRow } from './space-shanghai-huabin-garden-paths';
import { frame } from './space-shanghai-huabin-garden-play-plan';
import { cubic, heading, pathDistance } from './space-xuhui-survey';

// The Fang nadir shows a low circular bed at one end of a longer paved
// clearing. Two pairs of short grey bands project out towards the lawn.
export const northernWell:Point=[-5086,12313];
export const wellYaw=-.213;
export const wellPoint=frame(northernWell,wellYaw);
export const wellShade=wellPoint(-6.83,.922);
export const wellFloor=paving+.018;
const at=wellPoint;
function outline(inset:number) {
  const r=5.04-inset;
  const arc=(side:number):Plan=>Array.from({length:17},(_,i)=>{
    const t=Math.PI*i/16;
    const x=side*Math.cos(t);
    return at((r+.55*Math.max(0,-x))*x,side*(r-.24)*Math.sin(t)+(side<0?-3.17:0));
  });
  return [...arc(1),...arc(-1)];
}
export const wellSquare=outline(0),wellInset=outline(.186);
export const wellBands=[
  [3.94,6.91,1.053],[3.773,7.005,-.741],
  [1.793,5.97,-6.145],[.18,4.308,-7.137],
].map(([start,end,v])=>[
  at(start,v-.258),at(end,v-.258),at(end,v+.258),at(start,v+.258),
]);
export const wellLink=cubic(at(-2.42,1.81),[-5088.72,12320.08],
  [-5089.53,12322.71],walks[9].at(-8)!,12);
// Carry the sprays that used to line the continuous verge around the
// west corner of the new opening. Leave the light on the east visible.
export function wellVerge(pt:Point):Point {
  const [x,z]=pt;
  const [a,b]=wellLink.at(-1)!;
  if(z>b || Math.abs(x-a)>5 || pathDistance(x,z,wellLink)>2.62) return pt;
  const [u,v]=walks[9].at(-9)!;
  return [x+(u-a)*.897,z+(v-b)*.897];
}
export const wellSurfaces=[
  {key:'curb',points:border(wellLink,2.264),level:paving-.037},
  {key:'brick',points:border(wellLink,1.932),level:paving-.018},
  {key:'seat',points:wellSquare,level:wellFloor-.008},
  {key:'flags',points:wellInset,level:wellFloor},
  ...wellBands.map(points=>({key:'seat',points,level:wellFloor+.043})),
];

// Only three full bays fit between the western footpath and the
// established tree row. Their aprons overlap the drive by a few cm.
const [end,origin]=drives[7];
const bearing=heading(origin,end),row=frame(origin,bearing);
export const wellParking:ParkingRow[]=[
  [row(22.012,5.084),row(14.902,5.084),3,.12,.12],
];
export const wellTrees=[
  {pt:row(11.31,4.56),h:6.68,r:2.45},
  {pt:[-5081.96,12318.41],h:7.56,r:2.69},
  {pt:[-5079.04,12314.78],h:6.68,r:2.48},
  {pt:[-5075.25,12317.77],h:7.22,r:2.59},
  {pt:[-5069.99,12318.46],h:5.93,r:2.21},
  {pt:[-5097.62,12315.56],h:6.44,r:2.78},
] satisfies {pt:Point;h:number;r:number}[];

export function wellParkingVerge(pt:Point):Point {
  const dx=pt[0]-origin[0],dz=pt[1]-origin[1];
  const u=dx*Math.cos(bearing)+dz*Math.sin(bearing),v=dz*Math.cos(bearing)-dx*Math.sin(bearing);
  if(u<13.14 || u>23.76 || v<2.72 || v>9.48) return pt;
  return u<18.1
    ? row(12.08+(u-14)*.32,4.94+(v-5)*.43)
    : row(23.68+(u-22)*.224,6.89+(v-5)*.487);
}
