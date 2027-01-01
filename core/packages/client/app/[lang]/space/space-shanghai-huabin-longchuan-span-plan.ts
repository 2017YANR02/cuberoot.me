import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import type { ShanghaiTerrain } from './space-shanghai-terrain';
import { longchuanRoads } from './space-shanghai-huabin-longchuan-roads';

// Derived from the four road-bridge end nodes. Both footpaths are skew
// to the lane axes. The eastern walk follows OSM 954622165 with a small
// flare to meet its southern continuation. West width is estimated.
const ends=longchuanRoads.filter(r=>r.bridge).map(r=>[...r.points].sort((a,b)=>a[1]-b[1]));
const mid=([a,b]:Point[]):Point=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
const start=mid(ends.map(q=>q[0])),end=mid(ends.map(q=>q[1]));
export const longchuanSpanKey='huabinLongchuanSpan';
export const longchuanSpanOrigin=mid([start,end]);
const [ox,oz]=longchuanSpanOrigin;
export const longchuanSpanYaw=Math.atan2(end[0]-start[0],end[1]-start[1]);
const c=Math.cos(longchuanSpanYaw),s=Math.sin(longchuanSpanYaw);
export type Bank=-1|1;
export const bridgeBanks:Bank[]=[-1,1];
export const longchuanSection={
  shoulder:6.71, fence:7.124, curb:10.321, post:13.064, rim:13.456,
  length:24.084, end:17.302, top:.172, road:.01, skew:.1455,
};
const q=longchuanSection,half=q.length/2;
export function bridgeTop(v:number){
  return q.road+(q.top-q.road)*Math.max(0,Math.min(1,(q.end-Math.abs(v))/(q.end-half-.48)));
}
export function bridgeWorld(x:number,v:number):Point {
  const z=v+x*q.skew;
  return [ox+x*c+z*s,oz-x*s+z*c];
}
export function bridgeLocal(x:number,z:number):Point {
  const u=(x-ox)*c-(z-oz)*s;
  return [u,(z-oz)*c+(x-ox)*s-u*q.skew];
}
function patch(l:number,r:number,a:number,b:number):Plan {
  return [bridgeWorld(l,a),bridgeWorld(r,a),bridgeWorld(r,b),bridgeWorld(l,b)];
}
export const spanBarriers:ShanghaiPolygon[]=[];
for(const dir of bridgeBanks){
  for(const [i,[x,r,height]]of [[q.fence,.126,.529],[q.post,.152,1.426]].entries()){
    const points=patch(dir*x-r,dir*x+r,-half-r,half+r);
    spanBarriers.push({id:'longchuanSpan/'+dir+'/'+i,kind:'building',points:[...points,points[0]],height});
  }
}
export function paveLongchuanWalks(t:Pick<ShanghaiTerrain,'addPaving'>) {
  t.addPaving(patch(-q.curb,q.curb,-q.end,q.end),()=>-.65+q.road);
  for(const dir of bridgeBanks)t.addPaving(patch(dir*q.curb,dir*q.rim,-q.end,q.end),
    (x,z)=>-.65+bridgeTop(bridgeLocal(x,z)[1]));
}
