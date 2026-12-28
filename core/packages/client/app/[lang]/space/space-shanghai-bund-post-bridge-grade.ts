import { Vector3 } from 'three';
import type { ShanghaiRoad } from './space-shanghai-bridges';
import type { Point } from './space-shanghai-block';

// The OSM axis runs north to south. X across it is positive downstream.
// Keep the two junctions identical to the through roads: the traffic graph
// keys them by their original (unrounded) XZ and the road height.
export const origin: Point = [-1695.5,828.8];
export const bearing = Math.atan2(10,72.8);
const co = Math.cos(bearing), si = Math.sin(bearing);
const project = (x:number,z:number):Point => [
  (x-origin[0])*co-(z-origin[1])*si, (x-origin[0])*si+(z-origin[1])*co,
];
const plan = [
  project(-1701.3,783), project(-1700.5,792.4), project(-1696.1,828.1),
  project(-1690.5,865.2), project(-1685.2,889.9), project(-1683.7,896.9),
];
export const north = plan[0][1], south = plan[5][1];
export const skew = Math.tan(Math.PI/12);
export const pier = 18.3, abutment = 36, joint = 8.35;
export const width = (z:number) => 6.4-.9*Math.min(1,Math.max(0,
  (-39-z)/(-39-north), (z-39)/(plan[4][1]-39)));

export function offset(z:number) {
  for (let i=1; i<plan.length; ++i) {
    const [b,r]=plan[i];
    if (z<=r) {
      const [a,l]=plan[i-1];
      return a+(b-a)*Math.max(0,(z-l)/(r-l));
    }
  }
  return plan[5][0];
}
export function local(x:number,z:number):Point {
  const [u,t]=project(x,z);
  return [u-offset(t),t];
}

// Mean of the paired kerb readings SC-1..9 and SC-10..18 in table 3.2-6
// of the 2022 inspection, recentered on the 17.7/36.6/17.7 m spans. The
// absolute datum and the short approaches are fitted to the city's flat
// ground. These ramps are steeper than the measured bridge itself.
const shift = 2.515;
const northSill=4.9555-shift;
// Distribute the climb evenly between short vertical curves. A single
// Hermite spline between these two levels would overshoot the grade at
// the pedestrian crossing and pitch cars sharply at the junction.
const entry=.582,exit=1.285,first=.019,last=.084;
const climb=(northSill-.01-(entry*first+exit*last)/2)/(-abutment-north-(entry+exit)/2);
const profile = [
  [north,.01,first],[north+entry,.01+entry*(first+climb)/2,climb],
  [-abutment-exit,northSill-exit*(climb+last)/2,climb],
  [-abutment,northSill,last], [-27.15,5.6455-shift,.074],
  [-pier,6.2645-shift,.068], [-8,6.945-shift,.051], [0,7.103-shift,0],
  [8.15,6.825-shift,-.058], [pier,6.1745-shift,-.07],
  [27.15,5.5215-shift,-.077], [abutment,4.819-shift,-.068],
  [53,.522,-.078], [60,.051,-.027], [62,.01,0], [south,.01,0],
];
export function level(z:number) {
  if (z<=north || z>=south) return .01;
  for (let i=1; i<profile.length; ++i) {
    const [r,b,q]=profile[i];
    if (z<=r) {
      const [l,a,p]=profile[i-1], h=r-l, t=(z-l)/h;
      return a+(b-a)*t*t*(3-2*t)+h*t*(1-t)*(p*(1-t)-q*t);
    }
  }
  return .01;
}

// Every cut in the wearing course also exists in the track. Densifying
// only the mesh would leave vehicles on the old three-point broken line.
export const stations = Array.from(new Set([
  ...plan.map(p=>p[1]), ...profile.map(p=>p[0]), north+.476,
  ...[plan[1],plan[3]].flatMap(([,z])=>[z-.48,z+.48]),
  ...Array.from({length:115},(_,i)=>i-46),
])).sort((a,b)=>a-b);

// Original way directions, from the southern point to the northern one.
// The same keys select the exact old carriageway triangles at transfer.
export const postBridgeDrives:ReadonlyMap<number,readonly [number,number]> = new Map([
  [177594560,[3,1]], [177594558,[1,0]], [24474697,[5,3]],
]);

export function postBridgeTrack(road:ShanghaiRoad):Vector3[] | undefined {
  const bounds=road.id===undefined?undefined:postBridgeDrives.get(road.id);
  if (!bounds || road.points.length<2) return;
  const a=plan[bounds[0]][1], b=plan[bounds[1]][1];
  const points=stations.filter(z=>z>=b && z<=a).reverse().map(z=>{
    const x=offset(z);
    return new Vector3(origin[0]+x*co+z*si,level(z)-.65,origin[1]+z*co-x*si);
  });
  for (const [vertex,point] of [[points[0],road.points[0]],[points.at(-1)!,road.points.at(-1)!]] as const) {
    vertex.x=point[0];
    vertex.z=point[1];
  }
  return points;
}
