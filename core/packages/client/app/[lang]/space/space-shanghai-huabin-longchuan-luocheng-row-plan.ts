import type { Plan, Point } from './space-shanghai-block';
import { luochengPoint } from './space-shanghai-huabin-longchuan-luocheng-plan';

export const luochengBend='huabinLongchuanBendNorth';
export const bendStorey=2.976,bendShop=4.052;
export const bendEave=bendShop+bendStorey*6+.12;
export const streetWings=[
  {east:20.178,west:33.294,front:18.137,back:31.882,groups:1},
  {east:33.294,west:47.341,front:14.033,back:27.818,groups:1},
  {east:47.341,west:81.511,front:14.628,back:25.949,groups:2},
];
export const bayRecess={east:46.094,west:48.731,inside:18.27};
const a=streetWings[0],b=streetWings[1],c=streetWings[2],r=bayRecess;
const corner=(s:number,d:number,radius:number,angle:number):Plan=>
  Array.from({length:6},(_,j):Point=>[s+radius*Math.cos(angle+j*Math.PI/10),d+radius*Math.sin(angle+j*Math.PI/10)]);
// The stepped roof belongs to one block. Follow the shared edges of
// its three returns, including the deep recess between the upper wings.
export const bendFront:Plan=[
  ...corner(a.east+.911,a.front+.911,.911,Math.PI),
  [a.west,a.front],...corner(b.east+.846,b.front+.846,.846,Math.PI),
  [r.east,b.front],[r.east,r.inside],[r.west,r.inside],[r.west,c.front],
  ...corner(c.west-.979,c.front+.979,.979,1.5*Math.PI),
];
export const bendRing:Plan=[
  ...bendFront,[c.west,c.back],[c.east,c.back],[b.west,b.back],[b.east,b.back],
  [a.west,a.back],...corner(a.east+.758,a.back-.758,.758,.5*Math.PI),
];
export const worldBend=([u,v]:Point)=>luochengPoint(u,v);
export const bendWall=bendRing.map(worldBend);

