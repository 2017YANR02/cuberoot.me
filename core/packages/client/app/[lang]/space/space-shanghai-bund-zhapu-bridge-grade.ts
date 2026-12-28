import { Vector3 } from 'three';
import type { ShanghaiRoad } from './space-shanghai-bridges';
import type { Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';

// West is negative X, south positive Z in the bridge frame. The centre
// of the water channel is slightly north of the two OSM end points.
export const origin:Point = [-1504.4,807.5];
export const bearing = Math.atan2(-12.4,79.8);
const c=Math.cos(bearing), s=Math.sin(bearing);
export const local = (x:number,z:number):Point => [
  (x-origin[0])*c-(z-origin[1])*s, (x-origin[0])*s+(z-origin[1])*c,
];
export const world = (x:number,y:number,z:number):Vec3 => [
  origin[0]+x*c+z*s, y-.65, origin[1]+z*c-x*s,
];

export const halfWay = Math.hypot(12.4,79.8)/2;
export const centre = -1.25;
export const halfSpan = 18.3;
export const bearingLine = (end:number) => centre+end*36;
export const limit = (end:number) => end<0 ? -46.35 : 44.68;
const approach = [local(-1497.1,757.1), local(-1511.7,853.2)];
export function axis(z:number) {
  const end = Math.sign(z);
  if (Math.abs(z)<=halfWay) return 0;
  const [x,t]=approach[end<0?0:1];
  return x*(z-end*halfWay)/(t-end*halfWay);
}
export function ease(t:number) {
  t=Math.max(0,Math.min(1,t));
  return t*t*(3-2*t);
}

// The three spans come from the Hongkou district record. The profile is
// a photo estimate, constrained by the live water and pavement heights.
// Blend the tangent into the flat streets before the two zebra crossings.
const tangent = (r:number) => 4.174-.054*(Math.hypot(12,r)-12)-.001218*r*r;
const slope = -.054*36/Math.hypot(12,36)-.002436*36;
const lead=.9, release=1.2;
export function level(z:number) {
  const r=Math.abs(z-centre);
  if (r<=36) return tangent(r);
  const d=Math.abs(limit(Math.sign(z))-centre)-36;
  // Match grades at the abutment and the street. Two short vertical
  // curves avoid a steeper pitch in the middle of each approach.
  const t=r-36;
  if(t>=d) return .01;
  const grade=(.01-tangent(36)-lead*slope/2)/(d-(lead+release)/2);
  if (t<=lead) return tangent(36)+slope*t+(grade-slope)*t*t/(2*lead);
  if (t>d-release) return .01-grade*(d-t)**2/(2*release);
  return tangent(36)+(slope+grade)*lead/2+grade*(t-lead);
}
export const walk = (z:number) => level(z)+.17+.03*ease((Math.abs(z-centre)-41)/3.7);
export const stations = [
  limit(-1), -halfWay, bearingLine(-1), centre-halfSpan, centre, centre+halfSpan,
  bearingLine(1), halfWay, limit(1),
  ...[-1,1].flatMap(end=>[bearingLine(end)+end*lead,limit(end)-end*release]),
  ...Array.from({length:91},(_,i)=>i-46).filter(z=>Math.abs(Math.abs(z-centre)-halfSpan)>.09),
].sort((a,b)=>a-b);

// Only the old flat span is retired. The short terminal slopes sit on
// top of the two through roads, whose remaining lengths stay unchanged.
const bridge=144965773, north=41890583, south=144965772;
export const zhapuBridgeDrives:ReadonlySet<number>=new Set([bridge]);

export function zhapuBridgeTrack(road:ShanghaiRoad):Vector3[] | undefined {
  const id=road.id;
  if ((id!==bridge && id!==north && id!==south) || road.points.length<2) return;
  const nodes=road.points.map(([x,z])=>new Vector3(x,-.64,z));
  const start=id===north ? limit(-1) : id===bridge ? -halfWay : halfWay;
  const stop=id===south ? limit(1) : id===bridge ? halfWay : -halfWay;
  // Motor traffic runs south only. Keep to the right of the white line
  // through the two-lane section and merge back at the original nodes.
  const points=stations.filter(z=>z>=start && z<=stop).map(z=>{
    const lane=-1.57*ease((halfWay-Math.abs(z))/13);
    return new Vector3(...world(axis(z)+lane,level(z),z));
  });
  if (id===north) points.unshift(...nodes.slice(0,-1));
  if (id===south) points.push(...nodes.slice(1));
  // Graph keys compare original XZ exactly, including fractional digits.
  points[0].x=nodes[0].x;
  points[0].z=nodes[0].z;
  points.at(-1)!.x=nodes.at(-1)!.x;
  points.at(-1)!.z=nodes.at(-1)!.z;
  return points;
}
