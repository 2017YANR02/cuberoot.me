import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { bayShade, registerBays } from './space-shanghai-huabin-garden-bays-plan';
import { courtLevel, drives, land, lane, width } from './space-shanghai-huabin-garden-paths';
import { lipHeight, lipScale, sideRun } from './space-shanghai-huabin-garden-play-plan';
import { byWalk, huabinSideWalk } from './space-shanghai-huabin-street-longwu-plan';
import { huabinForecourts, huabinStreetPoint } from './space-shanghai-huabin-street-plan';
import { offsetPoint } from './space-shanghai-plan-path';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

// OSM 1431475998, checked against the 2018 nadir and the 2020 Longwu
// Road views. Follow the foot of the berm. At the southern end the
// stonework stands above the shoulder, just outside the turning lane.
const edge=land.slice(-4).reverse();
function station(a:Point,b:Point,z:number,d=0): Point {
  return [a[0]+(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+d,z];
}
const south=(z:number,d:number)=>station(edge[2],edge[3],z,d);
const before=south(12365,.18),after=south(12392,.83);
// Intersect the actual 2.65 m path axis, leaving room on both sides
// for the projecting stone caps of the two masonry gateposts.
function opening(distance:number) {
  const [x,z]=huabinSideWalk;
  const u=(after[0]-before[0])/(after[1]-before[1]);
  const t=(z-before[1]+.358*(x-before[0]))/(1+.358*u);
  return station(before,after,before[1]+t+distance/Math.hypot(1,u));
}
export const eastGate=opening(0);
const [shop,verge,rear]=huabinForecourts[0];
export const eastWall: Plan[]=[
  [station(land[0],edge[0],12187.5,.16),edge[0],edge[1],edge[2],before,opening(-2.17)],
  [opening(2.17),after,south(12462,.84),huabinStreetPoint(verge,rear-.32),huabinStreetPoint(shop-.26,rear-.32)],
];
export const wallWidth=.448;
export const gatePierWidth=.62;
export const wallTop=1.468;
export const gatePierHeight=.19;

// The dark little flat roof stands east of the internal drive. Its long
// elevation is parallel to the fence. Two vans are visible on the inner
// side in Fang's aerial. Keep the adjacent running lane clear.
const centreZ=12311.44;
const slope=(edge[2][0]-edge[1][0])/(edge[2][1]-edge[1][1]);
const yaw=-Math.atan(slope);
const origin=station(edge[1],edge[2],centreZ,-4.22);
export const eastHouse={origin,yaw,width:6.26,depth:10.48,base:lane+.015,height:4.15};
export function eastPoint(u:number,v:number):Point {
  const c=Math.cos(yaw),s=Math.sin(yaw);
  return [origin[0]+u*c-v*s,origin[1]+u*s+v*c];
}
const corners=(w:number,d:number):Plan=>[
  eastPoint(-w/2,-d/2),eastPoint(w/2,-d/2),eastPoint(w/2,d/2),eastPoint(-w/2,d/2),
];
const drive=drives[4],left=offsetPoint(drive,2,-width(4)/2+.085),right=offsetPoint(drive,3,-width(4)/2+.085);
const lip=(v:number)=>station(left,right,eastPoint(-6,v)[1]);
export const eastPullIn:Plan=[lip(-6.46),eastPoint(-3.16,-6.46),eastPoint(-3.16,6.46),lip(6.46)];
export const eastPlinth=corners(eastHouse.width+.86,eastHouse.depth+1.03);
export const bayLevel=lane+.005;

// Keep the original ordering of the established roadside trees. Move
// only trunks in the way of the small building and its hardstanding.
export function eastTree([x,z]:Point):Point {
  if (x<-5052 || x>-5041 || z<12303 || z>12321) return [x,z];
  if (z<12308) return [-5053.22,12301.24];
  return z<12316 ? [-5048.4,12322.6] : [-5041.46,12323.54];
}
// Bring the tufts into the two flanking beds. Preserve the number of
// sprays, so this local edit does not regenerate distant tree crowns.
export function eastGroundCover(x:number,z:number):Point {
  if (x<=eastGate[0]-11 || x>=huabinSideWalk[0] || !byWalk([x,z])) return [x,z];
  const axis=huabinSideWalk[1]+.358*(huabinSideWalk[0]-x);
  return [x,axis+(z<axis ? -3.03 : 3.03)];
}
export function clearOfEastHouse([x,z]:Point,r:number) {
  const dx=x-origin[0],dz=z-origin[1],c=Math.cos(yaw),s=Math.sin(yaw);
  const u=dx*c+dz*s,v=dz*c-dx*s;
  return u < -6.9-r || u > 3.61+r || Math.abs(v)>6.49+r;
}

function block(id:string,points:Plan,height:number):ShanghaiPolygon {
  return {id:'huabinGardenEast/'+id,kind:'building',height,points:[...points,points[0]]};
}
// The optional return is much lower at its end. Follow both of its
// curved edges, keeping the open inside of the bend out of this volume.
function slideSpan(i:number) {
  const third=(sideRun.stations.length-1)/3;
  const start=Math.round(third*i),end=Math.round(third*(i+1));
  const stations=sideRun.stations.slice(start,end+1);
  const edge=(sign:number)=>stations.map(({at})=>at(0,sign*sideRun.half));
  const high=courtLevel+stations[0].top+lipHeight*lipScale(start/(sideRun.stations.length-1));
  return block('sideSlide/'+i,[...edge(-1),...edge(1).reverse()],high+.65);
}
export const huabinGardenEastFootprints: ShanghaiPolygon[]=[
  ...bayShade.map(({pt:[x,z],h},i)=>{
    const trunk=Array.from({length:8},(_,j):Point=>[x+.021*h*Math.cos(j*Math.PI/4),z+.021*h*Math.sin(j*Math.PI/4)]);
    return block('shade/'+i,trunk,h*.32);
  }),
  block('house',corners(eastHouse.width,eastHouse.depth),eastHouse.height),
  ...[0,1,2].map(slideSpan),
  ...eastWall.map((axis,i)=>{
    const offset=(d:number)=>axis.map((_,k)=>offsetPoint(axis,k,d));
    return block('wall/'+i,[...offset(-wallWidth/2),...offset(wallWidth/2).reverse()],wallTop+.65);
  }),
  ...eastWall.map((axis,i)=>{
    const end=i ? 0 : axis.length-1;
    const [x,z]=axis[end], [u,v]=axis[end+(i ? 1 : -1)];
    const t=gatePierWidth/(2*Math.hypot(u-x,v-z));
    const a=(u-x)*t,b=(v-z)*t;
    return block('entryPier/'+i,[[x-a+b,z-b-a],[x+a+b,z+b-a],
      [x+a-b,z+b+a],[x-a-b,z-b+a]],wallTop+gatePierHeight+.65);
  }),
];
export function huabinGardenEastPaving(terrain: Pick<ShanghaiTerrain,'addPaving'>) {
  registerBays(terrain);
  terrain.addPaving(eastPlinth,()=>eastHouse.base);
  terrain.addPaving(eastPullIn,()=>bayLevel);
}
