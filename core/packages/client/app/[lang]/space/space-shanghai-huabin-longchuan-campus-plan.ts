import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

// Public street elevation. Station runs south from the north-east corner.
// Depth is positive towards the west. The survey rings refer to the three
// towers, not to the continuous lower building that carries all of them.
export const hospitalOrigin:Point=[-6271.88,11819.18];
const s=.027,c=Math.sqrt(1-s*s);
export const clinicPoint=([d,t]:Point):Point=>[hospitalOrigin[0]-d*c-t*s,hospitalOrigin[1]-d*s+t*c];
export const portal={north:63.62,south:85.94,depth:12.83,soffit:14.51,head:19.713};
const a=portal.north,b=portal.south,d=portal.depth;
export const vestibule={centre:(a+b)/2+1.548,width:11.31,projection:1.868};
const l=vestibule.centre-vestibule.width/2,r=vestibule.centre+vestibule.width/2;
const glazing:Plan=[
  [d,l-.341],[d-2.23,l-.341],[d-2.23,l+.341],[d-vestibule.projection,l+.341],
  [d-vestibule.projection,r-.341],[d-2.23,r-.341],[d-2.23,r+.341],[d,r+.341],
];
const jamb=(t:number):Plan=>[[-.96,t-.559],[-.96,t+.559],[.24,t+.559],[.24,t-.559]];
export const entrancePlate:Plan=[[0,a],[d,a],[d,b],[0,b]];
export const clinicLength=202.44;
// First-storey cutback below the elevated link to the research building.
export const clinicLink:Plan=[[110.125,158.186],[109.44,131.008]];
export const clinicPlate:Plan=[
  [0,0],...entrancePlate,[0,clinicLength],[104.3,241.49],[104.3,213.3],
  [36.39,187.62],[36.39,135.71],...clinicLink,[114.87,98.03],[110.2,41.16],
];
export const towerPitch=3.818;
function tower(depth:number,start:number,levels:number){
  // The east-facing perpendicular end window is framed by a white pier
  // which carries the vertical lettering on the southernmost tower.
  const local:Plan=[
    [0,0],[81.47,30.41],[84.32,49.02],[1.89,18.26],
    [1.251,11.21],[-10.487,11.21],[-10.487,-1.037],[0,-1.037],
  ];
  const points=local.map(([x,z]):Point=>[x+depth,z+start]);
  return {points,levels,top:portal.head+towerPitch*(levels-4)};
}
export const clinicTowers=[tower(20.04,14.17,16),tower(22.25,103.06,16),tower(14.21,185.57,17)];
export const plazaLevel=-.527;
export const clinicApron:Plan=[
  [-15.013,-3.88],[-15.801,111.72],[-16.613,134.82],[-18.216,156.29],
  [-20.643,174.63],[-23.767,191.25],[-26.947,204.59],[-1.627,210.61],
  [95.8,247.79],[104.3,241.49],[0,clinicLength],...entrancePlate.slice().reverse(),[0,0],
];
export const forecourtBeds:Plan[]=[
  [[-12.3,4.3],[-12.3,58.33],[-10.179,58.33],[-10.179,4.3]],
  [[-12.65,91.31],[-12.65,148.61],[-10.382,148.61],[-10.382,91.31]],
  [[-16.86,150.11],[-22.73,194.8],[-10.92,194.8],[-10.61,150.11]],
];
export const hospitalTrees:Plan=[[-13.59,157.63],[-14.28,169.26],[-16.41,178.97],[-17.89,190.31]];

export function hospitalPaving(t:ShanghaiTerrain){
  t.addPaving(clinicApron.map(clinicPoint),()=>plazaLevel);
}
export function hospitalLots(key:string):ShanghaiPolygon[]{
  const item=(id:string,ring:Plan,height:number,minHeight=0):ShanghaiPolygon=>({
    id:key+'/'+id,kind:'building',points:[...ring,ring[0]].map(clinicPoint),height,minHeight,
  });
  return [
    item('podium',clinicPlate,portal.head),
    item('canopy',entrancePlate,portal.head,portal.soffit),
    item('vestibule',glazing,4.716),
    item('northReturn',jamb(a-.267),portal.soffit),
    item('southReturn',jamb(b+.267),portal.soffit),
    ...clinicTowers.map(({points,top},i)=>item('wing'+i,points,top+1.124,portal.head)),
    ...forecourtBeds.map((points,i)=>item('planter'+i,points,.69)),
    ...hospitalTrees.map(([x,z],i)=>item('tree'+i,
      [[x-.171,z-.171],[x+.171,z-.171],[x+.171,z+.171],[x-.171,z+.171]],4.27)),
  ];
}
