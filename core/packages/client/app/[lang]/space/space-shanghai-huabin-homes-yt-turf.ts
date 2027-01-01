import { between, corners, length, type Plan, type Point } from './space-shanghai-block';
import { contains } from './space-shanghai-sightlines';

// The paths are flush with the lawn. At aerial distances even a few
// centimetres of height difference cause depth artefacts. Cut out the
// actual paths, including the overlapping pieces around every fork.
// This runs only while constructing the mesh, never in the walk index.
export function yingtaiBeds(outline: Plan, paved: Plan[]) {
  const xs = outline.map(p => p[0]), zs = outline.map(p => p[1]);
  const left = Math.min(...xs), right = Math.max(...xs), near = Math.min(...zs), far = Math.max(...zs);
  const cuts = paved.filter(p => p.some(([x]) => x>left) && p.some(([x]) => x<right)
    && p.some(([,z]) => z>near) && p.some(([,z]) => z<far));
  if (!cuts.length) return [{points:outline,holes:[]}];
  const edges = [outline,...cuts].flatMap(ring => ring.map((a,i) => {
    const b = ring[(i+1)%ring.length];
    return { a,b, dx:b[0]-a[0], dz:b[1]-a[1] };
  }));
  const turf = (x:number,z:number) => contains(outline,x,z) && !cuts.some(p => contains(p,x,z));
  const vertices = new Map<string,Point>(), next = new Map<Point,Point>();
  function vertex(p:Point) {
    const id = Math.round(p[0]*1e5)+'/'+Math.round(p[1]*1e5);
    const old = vertices.get(id);
    if (old) return old;
    vertices.set(id,p);
    return p;
  }
  for (const {a,b,dx,dz} of edges) {
    const stops = [0,1], n = dx*dx+dz*dz;
    for (const e of edges) {
      const u = e.a[0]-a[0], v = e.a[1]-a[1], det = dx*e.dz-dz*e.dx;
      if (Math.abs(det)<1e-8) {
        // A porch can end exactly on a longer apron edge.
        if (Math.abs(u*dz-v*dx)<1e-8) stops.push((u*dx+v*dz)/n,((u+e.dx)*dx+(v+e.dz)*dz)/n);
      } else {
        const s = (u*dz-v*dx)/det;
        if (s>=-1e-8 && s<=1+1e-8) stops.push((u*e.dz-v*e.dx)/det);
      }
    }
    let p = vertex(a);
    for (const t of stops.filter(t => t>0 && t<=1).sort((l,r) => l-r)) {
      const q = vertex(between(a,b,t));
      if (p===q) continue;
      const [x,z] = between(p,q,.5), d = 1e-5/length(a,b);
      const left = turf(x-dz*d,z+dx*d), right = turf(x+dz*d,z-dx*d);
      if (left!==right) {
        const start = left ? p : q, end = left ? q : p;
        if (next.has(start) && next.get(start)!==end) throw new Error('Yingtai planting edges touch at '+start);
        next.set(start,end);
      }
      p = q;
    }
  }
  const beds: {points:Plan; holes:Plan[]}[] = [], holes:Plan[] = [];
  for (const start of next.keys()) {
    const loop: Plan = [];
    let p = start;
    do {
      const q = next.get(p);
      if (!q) throw new Error('Open Yingtai planting edge at '+p);
      next.delete(p);
      loop.push(p);
      p = q;
    } while (p!==start);
    const points = corners(loop);
    const area = points.reduce((sum,[x,z],i) => {
      const [u,v] = points[(i+1)%points.length];
      return sum+x*v-z*u;
    },0);
    if (area>0) beds.push({points,holes:[]});
    else holes.push(points);
  }
  for (const hole of holes) {
    const bed = beds.find(b => contains(b.points,...hole[0]));
    if (!bed) throw new Error('Detached Yingtai planting cut at '+hole[0]);
    bed.holes.push(hole);
  }
  return beds;
}
