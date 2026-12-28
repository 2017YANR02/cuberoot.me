import { between, length, offsetPoint, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiRoad } from './space-shanghai-bridges';
import { shanghaiRoadWidth } from './space-shanghai-streets';

// The two one-way traces are also the paths of moving traffic. The northern
// pair overlaps. South of Beijing Road there is instead a variable gap. A
// single centreline is needed for the double yellow, even at the width change.
const west = [11620131,1298040464,1298040482,1068447135,448931481,1298040469,448931482,1201643770];
const east = [1298040466,1298040465,40301368];
export const anchor: Point = [-1250,1560];
export const roadLevel=.013; // local, 3 mm above the old road at world Y=-0.64
export const local = ([x,z]: Point): Point => [x-anchor[0], z-anchor[1]];
export const move = ([x,z]: Point, [u,v]: Point, d: number): Point => [x+u*d,z+v*d];
export function unit([x,z]: Point, [u,v]: Point): Point {
  const span = Math.hypot(u-x,v-z);
  return [(u-x)/span,(v-z)/span];
}

// Local estimates adapted to the four through lanes in the existing model.
// IDs on the two sides of Nanjing Road are distinct, as at Jiujiang and
// Guangdong. The pedestrianised street between them has no turn pocket.
const widths = new Map([
  [178412508,5], [178412509,7.2], [226657312,7.2],
  [745201529,4.5], [745201528,4.5], [745201530,4.8], [745201536,4.8],
  [745201535,4.5], [745201534,4.5], [745201531,5.6],
]);
export const bundRoadwayWalks = [...widths.keys()];
export type Crossing = { a: Point; b: Point; width: number };

// Toe centres of the ramps on the west pavement. Lane 8 and Yuanfang
// Lane need a level bed too, without a painted crossing.
export const sideStreets: (Crossing & { id: number; unmarked?: boolean })[] = [
  {id:226657313, a:[-1276.12035,1189.57865], b:[-1277.27158,1200.54268], width:3},
  {id:11624193, a:[-1299.70187,1342.01962], b:[-1300.69628,1349.95836], width:2.8},
  {id:448931479, a:[-1292.11234,1506.463], b:[-1291.49806,1512.53696], width:2.9},
  {id:900279894, a:[-1280.30379,1609.55262], b:[-1279.769,1615.53083], width:3},
  {id:900279890, a:[-1259.46734,1756.87773], b:[-1257.0529,1764.52233], width:3},
  {id:1205503008, a:[-1243.94255,1794.60266], b:[-1242.14829,1798.18983], width:2.3, unmarked:true},
  {id:116783814, a:[-1227.38554,1826.61517], b:[-1224.49609,1831.8854], width:2.3, unmarked:true},
  {id:178441747, a:[-1189.55164,1892.11555], b:[-1187.27141,1896.04259], width:2.8},
];

// Each carriageway and curb is monotonic in world Z. The curve parameter
// below is cumulative distance in metres, independent of OSM node density.
function sample(points: Plan, z: number) {
  let i = 1;
  while (i < points.length-1 && points[i][1] < z) i++;
  const [x,a] = points[i-1], [u,b] = points[i];
  return x + (u-x)*(z-a)/(b-a);
}

// Intersect the actual offset alignment with this transverse section.
// Sampling the two tracks at the median's Z incurs a visible error
// where the east and west carriageways bend at different stations.
function intersect(points: Plan, [x,z]: Point, [u,v]: Point) {
  for (let i=1;i<points.length;i++) {
    const [a,b]=points[i-1], [c,d]=points[i];
    const slope=(c-a)/(d-b);
    const s=(a-x+(z-b)*slope)/(u-v*slope);
    const station=z+v*s;
    if ((i===1 || station>=b) && (i===points.length-1 || station<=d)) return s;
  }
  throw Error('Missing transverse Bund alignment');
}

export function roadwayPlan(roads: ShanghaiRoad[]) {
  const map = new Map(roads.map(r => [r.id,r]));
  const road = (id: number) => {
    const r = map.get(id);
    if (!r || r.bridge || r.points.length < 2) throw Error('Missing Bund road '+id);
    return r;
  };
  function carriageway(ids: number[], side: number) {
    const join = (ways: number[]) => ways.flatMap((id,i) => {
      const pts = road(id).points;
      return (side > 0 ? pts : pts.slice().reverse()).slice(i ? 1 : 0);
    });
    // The mapped road narrows across the Beijing intersection itself.
    const curb = (ways: number[]) => {
      const pts = join(ways), half = shanghaiRoadWidth(road(ways[0]))/2;
      return pts.map((_,i) => offsetPoint(pts,i,side*half));
    };
    const line = join(ids), upper = curb(ids.slice(0,1)), lower = curb(ids.slice(1));
    // The two offset endpoints can reverse order on a bend. Join them
    // within the junction rather than tapering over the approach crossing.
    const z = (upper.at(-1)![1]+lower[0][1])/2;
    const edge: Plan = [...upper.slice(0,-1), [sample(upper,z-.35),z-.35],
      [sample(lower,z+.35),z+.35], ...lower.slice(1)];
    // Leave the traffic mirrors (1.088 m), both the paint and its
    // antialias fringe clear on the inside of each one-way trace.
    const divider=line.map((_,i)=>offsetPoint(line,i,-side*1.255));
    return {line, edge, divider, half: [ids[0],ids[1]].map(id => shanghaiRoadWidth(road(id))/2)};
  }
  const w = carriageway(west,1), e = carriageway(east,-1);
  const curb = (side: number,z: number): Point => [sample(side>0?w.edge:e.edge,z),z];
  const centre = (z: number) => (sample(e.line,z)+sample(w.line,z))/2;
  const levels = [1100,2020,...w.line.map(p => p[1]),...e.line.map(p => p[1])].sort((a,b) => a-b);
  const median: Plan = [];
  for (const z of levels) {
    if (z<1100 || z>2020 || (median.length && z-median.at(-1)![1]<1.5)) continue;
    median.push([(centre(z-2)+centre(z)*2+centre(z+2))/4,z]);
  }
  const distances: number[] = [0];
  for (let i=1;i<median.length;i++) distances.push(distances[i-1]+length(median[i-1],median[i]));
  const arc: Plan = median.map((p,i) => [distances[i],p[1]]);
  const station = (z: number) => sample(arc,z);
  const normals = median.map((p,i): Point => {
    const [x,z] = offsetPoint(median,i,1);
    return [x-p[0],z-p[1]];
  });
  function section(s: number) {
    let i=1;
    while (i<distances.length-1 && distances[i]<s) i++;
    const t=(s-distances[i-1])/(distances[i]-distances[i-1]);
    const origin=between(median[i-1],median[i],t), n=between(normals[i-1],normals[i],t);
    const at=(d:number) => move(origin,n,d);
    const z=origin[1], track=(sample(e.line,z)-sample(w.line,z))*(-n[0])/2;
    const half=w.half[z<1195.8?0:1];
    const divider=(side:number)=>Math.min(3.19,side*intersect(side>0?w.divider:e.divider,origin,n));
    return {at, origin, track, divider, edge:track+half};
  }
  function crossing(id: number): Crossing {
    const pts=road(id).points.slice().sort((a,b) => a[0]-b[0]);
    function corner(side: number) {
      const [p,q]=side>0 ? pts : pts.slice().reverse();
      const edge=side>0 ? w.edge : e.edge;
      for (let i=1;i<edge.length;i++) {
        const [x,z]=edge[i-1], [u,v]=edge[i];
        if (Math.max(p[1],q[1])<z || Math.min(p[1],q[1])>v) continue;
        const dx=q[0]-p[0], dz=q[1]-p[1];
        const t=((x-p[0])*(v-z)-(z-p[1])*(u-x))/(dx*(v-z)-dz*(u-x));
        const y=p[1]+dz*t;
        if (t>=0 && t<=1 && y>=z && y<=v) return between(p,q,t);
      }
      throw Error('Footway does not meet the Bund curb '+id);
    }
    return {a:corner(1),b:corner(-1),width:widths.get(id)!};
  }
  const margins = [...new Set([1100,2020,...w.edge.map(p=>p[1]),...e.edge.map(p=>p[1])])]
    .filter(z=>z>=1100 && z<=2020).sort((a,b)=>a-b);
  return {station,section,distances,curb,margins,crossing,road};
}
export type RoadwayPlan = ReturnType<typeof roadwayPlan>;
