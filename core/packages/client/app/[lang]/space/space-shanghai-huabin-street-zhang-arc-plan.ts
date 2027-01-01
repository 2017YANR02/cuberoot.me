import type { Plan, Point } from './space-shanghai-block';

export const zhangArcKey='huabinZhangjiatangArc';
export const zhangArcPitch=3.3;
export const zhangArcFloors=12;
export const zhangArcRoof=.214+zhangArcPitch*zhangArcFloors;
export const zhangArcTop=zhangArcRoof+2.142;

// The river towers have matching round ends. The street survey shows
// a continuous bowed slab across the three steps in the map outline.
// Follow its outside edge for the podium, glass and ground collision.
const half:Plan=[
  [0,-8.082],[4.24,-8.082],[8.734,-8.082],[12.576,-7.493],[15.31,-6.637],
  [17.396,-5.166],[18.878,-3.184],[19.37,-.862],[19.017,1.395],
  [17.93,3.304],[16.262,4.897],[13.622,6.256],[10.411,7.335],
  [7.735,7.966],[4.63,8.371],[1.637,8.615],[0,8.623],
];
const outline:Plan=[...half,...half.slice(1,-1).reverse().map(([u,v]):Point=>[-u,v])];
const angle=-1.00255,c=Math.cos(angle),s=Math.sin(angle);
export const zhangArcs=[
  {way:1194270018,x:-4536.72,z:11333.26},
  {way:1194270017,x:-4495.56,z:11281.39},
].map(({way,x,z})=>{
  const at=(u:number,v:number):Point=>[x+c*u-s*v,z+s*u+c*v];
  return {way,x,z,at,ring:outline.map(([u,v])=>at(u,v)),key:zhangArcKey,top:zhangArcTop};
});
