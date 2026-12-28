import { between, length, offsetPoint, type Plan, type Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { seam } from './space-shanghai-west-grove-seeds';

// Local origin at the middle of the park. S follows the river upstream,
// D is the offset towards Longteng Avenue. All Y values are above -0.65 m.
export const anchor: Point = [-3820, 7955];
export const level = .21;
export const local = (x: number, z: number): Point => [x-anchor[0], z-anchor[1]];
export const up = ([x,z]: Point, h: number): Vec3 => [x,h,z];

const c = Math.cos(seam), s = Math.sin(seam);

// The first point is the intersection of the common OSM 71118319 /
// 694647240 edge and station V=312 in the Long Museum's rotated frame.
export const bank: Plan = [
  local(-3730.555378727,7814.799957816), local(-3755,7862.8),
  local(-3796.2,7968.2), local(-3817.7,8021.9), local(-3846,8101.5),
];
export const back: Plan = [local(-3870.1,8091),local(-3882.2,8093),local(-3906.8,8080.6)];
export const stations = [0];
for (let i=1; i<bank.length; i++) stations.push(stations[i-1]+length(bank[i-1],bank[i]));
export const end = stations[stations.length-1];

export function point(along: number, inset: number): Point {
  let i=0;
  while (i+2<stations.length && along>stations[i+1]) i++;
  const t=(along-stations[i])/(stations[i+1]-stations[i]);
  return between(offsetPoint(bank,i,inset),offsetPoint(bank,i+1,inset),t);
}

// The railing and large paving slab meet the skew cut. Convert the
// perpendicular lane widths to distances along that same cut.
export const join = (d: number): Point => [bank[0][0]-c*d, bank[0][1]-s*d];
const crossScale=1/Math.cos(seam-Math.atan2(bank[0][0]-bank[1][0],bank[1][1]-bank[0][1]));
export const laneJoin = (d:number) => join(d*crossScale);
export const line = (points:Plan) => points.map(([v,d])=>point(v,d));
export const direction = (v:number) => {
  const a=point(v-.5,0), b=point(v+.5,0);
  return Math.atan2(b[1]-a[1],b[0]-a[0]);
};
const inlandCorner=73.7036051954;
export const cycleStart=(d:number)=>join(inlandCorner+1.36+d);
export const cycleCrest=(d:number):Point=>{
  const [x,z]=join(73.43+d);
  return [x-s*7.73,z+c*7.73];
};
export const west:Plan=[
  join(inlandCorner), cycleCrest(-1.36), cycleCrest(1.36),
  local(-3803.7,7793.2),local(-3823.9,7844.6),
  local(-3891.7,8037),back[2],
];

// Skew cuts through the park edge at the two mapped approaches to
// 793718852. Both ramps terminate at the existing path nodes.
export function southRamp(from:Point,to:Point) {
  const a=west[west.length-2],b=west[west.length-1];
  const dx=to[0]-from[0],dz=to[1]-from[1],span=length(from,to);
  const cross=([x,z]:Point)=>(x-from[0])*dz-(z-from[1])*dx;
  const difference=cross(b)-cross(a);
  const high=(d:number)=>between(a,b,(-cross(a)-d*span)/difference);
  const low=(d:number):Point=>[to[0]-d*dz/span,to[1]+d*dx/span];
  return {high,low};
}
