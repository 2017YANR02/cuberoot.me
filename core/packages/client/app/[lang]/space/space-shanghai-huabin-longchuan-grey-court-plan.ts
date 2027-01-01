import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { along, passageNorth, passageWest } from './space-shanghai-huabin-longchuan-passage-plan';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

// The narrow gable faces the mouth of the branch. Four separate views
// place its ridge about 28.5 m above the ground. Keep its north return
// distinct from the wider, unbroken wall under the ridge.
export const greyCourtKey='huabinLongchuanGreyCourt';
export const greyCourtOrigin:Point=[-6355,11731];
export const greyCourtGrade=-.678;
function wing([x,z]:Point,degrees:number,width:number,depth:number,h:number,levels:number,gable=false){
  const yaw=degrees*Math.PI/180,c=Math.cos(yaw),s=Math.sin(yaw);
  const p=(u:number,v:number):Point=>[x+u*c+v*s,z-u*s+v*c];
  const r=depth/2,cut=r-8.79;
  const east:Plan=gable?[p(-3.735,-r),p(-3.735,cut),p(0,cut)]:[p(0,-r)];
  const ring=[p(-width,-r),...east,p(0,r),p(-width,r)];
  return {width,depth,ring,h,levels,top:gable?h+2.489:h+.494};
}
export const greyCourtWings=[
  wing([-6312.42,11732.57],18.148,40.06,12.99,26.018,8,true),
  wing([-6353.63,11747.66],21.081,33.472,14.096,21.587,6),
  wing([-6377.96,11710.88],21.034,33.678,13.915,26.751,8),
];
export type CourtWing=typeof greyCourtWings[number];
export const courtEdge:Plan=[[-6407.93,11738.76],[-6398.421,11773.22],[-6398.34,11783.886]];
export const sharedFieldEdge:Plan=[[-6418.34,11714.13],courtEdge[0],courtEdge[1]];
export const greyCourtLawn:Plan=[
  passageNorth,[-6352.51,11697.73],[-6376.9,11705.33],[-6378.15,11702.44],
  ...sharedFieldEdge,passageWest,
];
export const greyCourtTrees:Plan=[
  [-6303.69,11717.51],[-6307.61,11723.44],[-6308.03,11730.54],
  [-6322.24,11722.31],[-6333.11,11726.04],[-6340.19,11729.26],
  [-6350.61,11733.39],[-6361.41,11736.04],[-6368.53,11739.14],[-6384.29,11745.26],
  [-6356.12,11702.76],[-6367.13,11708.14],[-6369.34,11715.41],[-6361.36,11719.41],
  [-6372.71,11727.63],[-6381.24,11729.82],[-6392.41,11734.74],[-6392.65,11765.32],
];
export const greyCourtPaths:Plan[]=[
  [[-6354.17,11739.15],[-6390.52,11752.03],[-6391.31,11749.93],[-6354.96,11737.05]],
  [[-6357.93,11733.82],[-6367.63,11720.01],[-6395.78,11731.79],
    [-6396.71,11729.61],[-6366.58,11717.17],[-6355.46,11731.97]],
];
export const greyCourtPathGrade=-.602;
export const greyCourtHedge:Plan=[along(7.71,-5.274),along(43.41,-5.274),
  along(43.41,-5.716),along(7.71,-5.716)];
export const greyVestibule:Plan=[along(43.41,-5.359),along(47.11,-5.359),
  along(47.11,-8.752),along(43.41,-8.752)];

export function greyCourtPaving(t:ShanghaiTerrain){
  t.addPaving(greyCourtLawn,()=>greyCourtGrade);
  for(const points of greyCourtPaths)t.addPaving(points,()=>greyCourtPathGrade);
}
export function greyCourtLots():ShanghaiPolygon[]{
  const lot=(id:string,points:Plan,height:number):ShanghaiPolygon=>({
    id:greyCourtKey+'/'+id,kind:'building',points:[...points,points[0]],height,
  });
  return [
    ...greyCourtWings.map(({ring,top},i)=>lot('wall'+i,ring,top)),
    ...greyCourtTrees.map(([x,z],i)=>lot('tree'+i,
      [[x-.164,z-.164],[x+.164,z-.164],[x+.164,z+.164],[x-.164,z+.164]],4.238)),
    ...courtEdge.slice(1).map(([u,v],i)=>{
      const [x,z]=courtEdge[i],k=.128/Math.hypot(u-x,v-z),a=(v-z)*k,b=(x-u)*k;
      return lot('fence'+i,[[x+a,z+b],[u+a,v+b],[u-a,v-b],[x-a,z-b]],i===0?4.283:2.887);
    }),
    lot('screen',greyCourtHedge,2.233),
    lot('vestibule',greyVestibule,4.037),
  ];
}
