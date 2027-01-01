import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

// The north side of the hospital was under construction when the street
// panorama was taken. Align the two completed blocks to the later aerial.
export const housingKey='huabinLongchuanHousing';
export const housingOrigin:Point=[-6301,11788];
export const housingGrade=-.544;
const pitch=3.139;
function wing([x,z]:Point,width:number,depth:number,levels:number){
  const yaw=.31,c=Math.cos(yaw),s=Math.sin(yaw);
  const p=(u:number,v:number):Point=>[x+u*c+v*s,z-u*s+v*c];
  const d=depth/2,points=[p(-width,-d),p(0,-d),p(0,d),p(-width,d)];
  return {points,width,depth,levels,pitch,top:levels*pitch+.752};
}
export const housingWings=[
  wing([-6277.12,11772.91],63.85,14.76,7),
  wing([-6346.26,11795.74],35.16,17.65,5),
];
export const eastEdge:Plan=[[-6260.33,11745.42],[-6261.12,11785.58]];
export const housingPlot:Plan=[
  [-6255.58,11739.5],[-6256.63,11790.8],[-6381.49,11833.2],[-6398.62,11787.4],
];
export const housingCourts:Plan=[
  [-6256.963,11742.1],[-6257.889,11788.36],[-6375.27,11828.42],
  [-6380.15,11820.11],[-6272.61,11784.68],[-6270.42,11746.93],
];
export const housingTrees:Plan=[
  [-6262.84,11783.26],[-6267.11,11784.33],[-6281.32,11791.57],
  [-6297.32,11796.73],[-6315.81,11801.39],[-6330.52,11805.97],[-6366.67,11820.45],
  [-6307.46,11768.84],[-6317.68,11772.4],[-6335.18,11777.85],[-6369.18,11789.28],
];
const approach=([x,z]:Point,u:number,d:number):Point=>[x+.01967*u+.99981*d,z-.99981*u+.01967*d];
export const frontCourt:Point=[(eastEdge[0][0]+eastEdge[1][0])*.5,(eastEdge[0][1]+eastEdge[1][1])*.5];
const rectangle=(a:number,b:number,d:number,e:number):Plan=>[
  approach(frontCourt,a,d),approach(frontCourt,b,d),approach(frontCourt,b,e),approach(frontCourt,a,e),
];
export const lowWing=rectangle(9.05,20.04,-8.91,.124);
export const panelWall=rectangle(-20.04,9.05,-.24,.072);
export const housingBeds:Plan[]=[rectangle(-19.92,-3.514,.072,2.136),rectangle(10.63,19.98,.13,1.592)];
export const housingLawn=-.674;
export function housingPaving(t:ShanghaiTerrain){
  t.addPaving(housingPlot,()=>housingLawn);
  t.addPaving(housingCourts,()=>housingGrade);
}
export function housingLots():ShanghaiPolygon[]{
  const part=(tag:string,points:Plan,height:number):ShanghaiPolygon=>({
    id:housingKey+'/'+tag,kind:'building',points:[...points,points[0]],height,
  });
  return [
    ...housingWings.map(({points,top},i)=>part('wing'+i,points,top)),
    part('return',lowWing,5.83),part('screen',panelWall,2.906),
    part('pier',rectangle(-5.413,-3.184,-2.785,.058),6.334),
    ...housingBeds.map((points,i)=>part('bed'+i,points,.847)),
    ...housingTrees.map(([x,z],i)=>part('tree'+i,
      [[x-.144,z-.144],[x+.144,z-.144],[x+.144,z+.144],[x-.144,z+.144]],3.83)),
  ];
}
