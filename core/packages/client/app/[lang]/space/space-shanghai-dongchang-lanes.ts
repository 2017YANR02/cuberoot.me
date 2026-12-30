import type { ShanghaiRoad } from './space-shanghai-bridges';
import promenade from './space-shanghai-promenade-plan.json';

type Point = [number,number];
type Strip = [string,number,number[],number[]];

// The bridge model replaces three map cycleways. Trace the two edges of
// its asphalt ribbons, in the local datum used by block(). The final ramp
// has solid fill instead of a separate steel girder and wearing course.
const asphalt: {a:number[]; b:number[]; depth:number}[]=[];
let girder=0;
for (const [finish,depth,a,b] of promenade.decks as Strip[]) {
  if (finish==='white-steel-girder') girder=depth;
  if (finish==='graphite-asphalt') asphalt.push({a,b,depth:depth>.1 ? depth : girder+.014});
}
const point=(side:number[], i:number):Point=>[promenade.anchor[0]+side[i],promenade.anchor[1]+side[i+2]];
const centre=(a:Point,b:Point):Point=>[(a[0]+b[0])/2,(a[1]+b[1])/2];

export function promenadeLane(road:ShanghaiRoad) {
  if (!road.bridge || road.kind!=='cycleway' || !road.id || !promenade.walks.includes(road.id)) return;
  const [north,turn]=promenade.walks;
  const span=road.id===north ? asphalt.slice(0,1) : road.id===turn ? asphalt.slice(1,2) : asphalt.slice(2);
  const points:Point[]=[], levels:number[]=[], left:Point[]=[], right:Point[]=[], widths:number[]=[], depths:number[]=[];
  for (const {a,b,depth} of span) {
    for (let i=0;i<a.length;i+=3) {
      const l=point(a,i), r=point(b,i), p=centre(l,r);
      const last=points.at(-1);
      if (last && Math.hypot(p[0]-last[0],p[1]-last[1])<.01) continue;
      if (last) depths.push(depth); // Segment from the preceding station.
      points.push(p);
      levels.push((a[i+1]+b[i+1])/2-.65);
      left.push(l);
      right.push(r);
      widths.push(Math.hypot(l[0]-r[0],l[1]-r[1]));
    }
  }
  return points.length>1 ? {points,levels,left,right,widths,depths} : undefined;
}

// The south ramp overlaps the start of the next map way. Keep downstream
// signal indices by replacing its last covered point with the actual exit.
export function promenadeExit(road:ShanghaiRoad) {
  if (road.id!==495006337 || road.kind!=='cycleway') return;
  const {a,b}=asphalt.at(-1)!;
  const [x,z]=centre(point(a,0),point(b,0)), end=centre(point(a,a.length-3),point(b,b.length-3));
  if (Math.hypot(road.points[0][0]-x,road.points[0][1]-z)>.02) return;
  const first=road.points.findIndex(([u,v])=>(u-end[0])*(end[0]-x)+(v-end[1])*(end[1]-z)>0);
  if (first>0) return {i:first-1,end,y:(a.at(-2)!+b.at(-2)!)/2-.65};
}
