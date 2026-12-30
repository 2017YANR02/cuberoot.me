import type { Plan, Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';

// Site metres. The Z-shaped planted roof is aligned to the old airport, not
// to north. Use the centre of tank 2 as the origin for both paths and meshes.
export const bearing = -.137;
const c = Math.cos(bearing), s = Math.sin(bearing);
const ox = -3837.3, oz = 9637.2;
export function world(u: number, v: number): Point {
  return [ox + c*u - s*v, oz + s*u + c*v];
}
export function local(x: number, z: number): Point {
  return [c*(x-ox) + s*(z-oz), -s*(x-ox) + c*(z-oz)];
}
export function world3(u: number, h: number, v: number): Vec3 {
  const [x,z] = world(u,v);
  return [x,h,z];
}
// Navigation is determined by the current lens, also after flying manually
// or leaving a vehicle. These bounds include both ends of Longteng Avenue.
export function onWestBund({x,z}:{x:number;z:number}) {
  const [u,v]=local(x,z);
  return Math.abs(u)<820 && v>=-1400 && v<=1000;
}
export const mix = (x:number, y:number, t:number) => x + t*(y-x);
export const clamp = (a:number, min=0, max=1) => Math.min(max, Math.max(min, a));
export function ease(a:number,b:number,t:number) {
  const u=clamp((t-a)/(b-a));
  return u*u*(3-2*u);
}
export function between(a:Point,b:Point,t:number):Point {
  return [mix(a[0],b[0],t), mix(a[1],b[1],t)];
}
export function heading(a:Point,b:Point) { return Math.atan2(b[1]-a[1],b[0]-a[0]); }
export function segmentDistance(x:number,z:number,a:Point,b:Point) {
  const dx=b[0]-a[0],dz=b[1]-a[1];
  const k=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1));
  return Math.hypot(x-a[0]-dx*k,z-a[1]-dz*k);
}
export function pathDistance(x:number,z:number,path:Plan) {
  let d=Infinity;
  for(let i=1;i<path.length;i++) d=Math.min(d,segmentDistance(x,z,path[i-1],path[i]));
  return d;
}
export function cubic(a:Point,b:Point,c:Point,d:Point,n=24):Plan {
  const result:Plan=[];
  for(let i=0;i<=n;i++) {
    const t=i/n,q=1-t;
    result.push([q*q*q*a[0]+3*q*q*t*b[0]+3*q*t*t*c[0]+t*t*t*d[0],
                 q*q*q*a[1]+3*q*q*t*b[1]+3*q*t*t*c[1]+t*t*t*d[1]]);
  }
  return result;
}

// OPEN section A-A and the published 24/28 m diameters. Retain OSM centres
// to within the tolerance of the schematic footprints. Elevations and coping
// profiles are proportional estimates, not survey heights.
export const plaza = -.34;
// The dry-deck jets and the web mist share the exact brass outlet positions.
export const fountain={x:43.5,z:55,rows:6,wetRadius:19.5};
export function nozzleRing(j:number) {
  const radius=4.92+j*1.74,count=9+j*2;
  const nozzles=Array.from({length:count},(_,i)=>{
    const angle=j*.652+i*Math.PI*2/count;
    const [x,z]=polar(fountain.x,fountain.z,radius,angle);
    return {x,z,angle};
  });
  return {radius,nozzles};
}
export const apron = 2.78;
export const roof = 4.78;
export const drums = [
  {n:1,x:-.84,z:-43.93,r:12,base:apron,eave:14.98,rise:2.6,way:725029869},
  {n:2,x:0,z:0,r:12,base:apron,eave:14.98,rise:0,way:725029871},
  {n:3,x:43.50,z:-.12,r:12,base:apron,eave:15.02,rise:2.53,way:725029870},
  {n:4,x:104.07,z:5.90,r:14,base:apron,eave:18.51,rise:0,way:725029868},
  {n:5,x:105.4,z:55.91,r:14,base:apron,eave:18.38,rise:3.18,way:725029867},
] as const;
export type Drum = typeof drums[number];
export const planWays = [745536118,745536121,863990763,1271909272];
export const tankWays = [...drums.map(d=>d.way),...planWays];
export function polar(x:number,z:number,r:number,t:number):Point {
  return [x+Math.sin(t)*r,z+Math.cos(t)*r];
}
export function polar3(x:number,z:number,r:number,t:number,h:number):Vec3 {
  return [x+Math.sin(t)*r,h,z+Math.cos(t)*r];
}
export const half = Math.PI, right = half/2, deg = half/180;

// The tower generator and the west-facing lobby glass share the same axes.
export const officeCentre:Point=[-248.078,339.047];
export const officeYaw=Math.atan2(-21.145,52.378);
export const officeRadius=(h:number)=>24.875+4.535*(1-((h-119)/157)**2);
