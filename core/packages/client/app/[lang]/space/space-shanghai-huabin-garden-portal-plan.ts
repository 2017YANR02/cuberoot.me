import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

function frame(x:number,z:number,angle:number) {
  const yaw=angle*Math.PI/180,c=Math.cos(yaw),s=Math.sin(yaw);
  const at=(u:number,v:number):Point=>[x+u*c-v*s,z+u*s+v*c];
  const rect=(a:number,b:number,d:number,e:number):Plan=>[at(a,d),at(b,d),at(b,e),at(a,e)];
  return {yaw,at,rect};
}

// Local u runs northeast along each set of louvers. Both screens sit on
// existing shoulders. On the east ramp the projected ways 70988428 and
// 667543956 overlap, so retain the divider rather than fencing either way.
function portal(x:number,z:number,angle:number,start:number,end:number,north:number,south:number,
  flank:number) {
  const {yaw,at,rect}=frame(x,z,angle);
  const roof=rect(start,end,north,south);
  const walls=[north,south].map(v=>rect(flank,end,v-.174,v+.174));
  return {yaw,at,rect,flank,start,end,north,south,roof,walls};
}

const west=portal(-5427.55,12255.9,-28.51,-39.8,8.31,-9.46,9.54,-64);
const east=portal(-5332.8,12233.95,-27.2,-11.1,30.44,-19.65,-.07,-79);
export const portals=[west,east];
export type Portal=typeof west;
export const refugeWest:Plan=[[-5317.7,12191.04],[-5312.43,12199.36],[-5301.45,12219.5]];
export const plantedRail=west.rect(west.flank,west.start-.5,-.278,.278);

// Bearings from the three south-side panoramas give the upper volume.
// Keep the low, projecting west grille separate for camera clearance.
export const ventTower={
  ...frame(-5177.3,12146.1,-24.3),half:4.61,depth:3.64,toe:-7.42,top:26.74,
};
const {rect,half,depth,toe,top}=ventTower;
export const towerPlanting=rect(toe-2.3,half+1.89,-depth-1.15,depth+1.15);

// Leave the actual asphalt and road elevations in place. A closed backing
// slab carries the last metres past each mapped end, without a cut in the
// base map or a second carriageway underneath.
export const portalDecks=portals.map(p=>p.rect(p.flank,p.end,p.north,p.south));
export const portalLawns:Plan[]=[
  [west.at(west.end,west.north),east.at(-84.7,-33.44),east.at(23.5,-33.49),east.at(31.74,-32.86),
    ...refugeWest,east.at(east.end,east.south),east.at(east.end,-19.82),east.at(east.flank,-19.82),
    east.at(east.flank,-15.16),west.at(west.end,west.south)],
  [east.at(-79,-19.48),east.at(-11.4,-19.48),east.at(-18.35,-14.13),
    east.at(-76,-12.95),east.at(-79,-15.16)],
  west.rect(-63.98,west.end,9.71,12.49),
];
function solid(id:string,points:Plan,height:number,minHeight=-.85):ShanghaiPolygon {
  return {id:'huabinShangzhongTower/'+id,kind:'building',points:[...points,points[0]],height,minHeight};
}
export const huabinShangzhongTowerFootprints=[
  solid('tower',rect(-half-.137,half+.137,-depth,depth),top+.13),
  solid('towerBase',rect(toe,-half-.137,-depth,depth),5.41),
  solid('rail',plantedRail,.59),
  ...portals.flatMap((p,i)=>[
    solid(i+'/roof',p.roof,5.76,4.33),
    solid(i+'/back',p.rect(p.end-.244,p.end,p.north,p.south),5.59),
    solid(i+'/pier',p.rect(p.end-4.31,p.end-.244,(p.north+p.south)/2-.234,(p.north+p.south)/2+.234),4.43),
    ...p.walls.map((points,j)=>solid(i+'/side/'+j,points,5.12)),
  ]),
];
export function huabinShangzhongTowerPaving(terrain:Pick<ShanghaiTerrain,'addPaving'>) {
  for(const deck of portalDecks) terrain.addPaving(deck,()=>-.64);
}
