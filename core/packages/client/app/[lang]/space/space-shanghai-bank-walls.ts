import type { BufferGeometry } from 'three';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { contains } from './space-shanghai-sightlines';
import areas from './atlas/progress-areas.json';

type Plan = ShanghaiPolygon & { use?: string };
type Point = [number, number];

// Use the same polygons as the atlas. Streets just outside the project and
// separately modelled landmarks retain their existing finishes.
const banks = [areas.shiliupu, areas.dongjiadu, areas.bansongyuan, areas.jiangnan,
  areas.laobaidu, areas.tangqiao, areas.nanmatou, areas.huabin].flatMap(area =>
  area.polygons.map(([outline, ...holes]) => {
    const x = outline.map(p => p[0]), z = outline.map(p => p[1]);
    return { minX: Math.min(...x), maxX: Math.max(...x), minZ: Math.min(...z), maxZ: Math.max(...z),
      outline: outline as Point[], holes: holes as Point[][] };
  }));

function withinBanks(x: number, z: number) {
  return banks.some(b => x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ &&
    contains(b.outline, x, z) && !b.holes.some(h => contains(h, x, z)));
}

// An ordinary shell has no facade texture coordinates. U runs from 0 to a
// whole number of bays along a real wall. A reserved negative V separates
// this mapping from the survey UVs, Shandong Road reveals and roof bands.
export function mapBankWalls(geometry: BufferGeometry, plan: Plan, start: number, end: number, candidates: readonly Plan[]) {
  if (plan.use === 'roof' || !plan.height || plan.height < 2.5) return false;
  const [x,z] = plan.points[0];
  if (!withinBanks(x,z)) return false;
  const use = plan.use;
  const family = use === 'house' || use === 'residential' || use === 'apartments' ? 1
    : use === 'industrial' || use === 'warehouse' || use === 'hangar' ? 2
    : use === 'commercial' || use === 'retail' || use === 'office' ? 3
    : use === 'school' || use === 'college' || use === 'hospital' ? 4 : 0;
  const pos = geometry.getAttribute('position'), uv = geometry.getAttribute('uv'), n = geometry.getAttribute('normal');
  const seed = geometry.getAttribute('buildingData').getX(start);
  const width = [3.16,3.34,4.75,2.56,3.6][family] * (.95 + (seed % 11)*.012);
  // An exported draw can contain adjacent, same-height parts of the
  // same OSM relation. Keep the original UVs for the whole draw if its
  // walls do not resolve to an eligible ring. Mixing a tagged and untagged V in
  // a triangle would interpolate through unrelated facade codes.
  const encoded: number[] = [];
  // A single OSM relation may own several disjoint buildings. The GLB
  // stores them in one run of the same seed and elevation. Only match
  // sibling rings with the same source ID, use, height and ground level.
  const parts = plan.id.startsWith('relation/') ? candidates.filter(p =>
    p.id===plan.id && p.height===plan.height && p.minHeight===plan.minHeight &&
    p.use===plan.use && withinBanks(...p.points[0])) : [plan];
  const rings = parts.flatMap(p => [p.points,...(p.holes ?? [])].map((points, index) => ({ points, hole: index !== 0 })));
  // Join nearly straight runs before dividing them into bays. An extra
  // survey point along a wall must not introduce a cut or a sloping seam.
  const runs = rings.flatMap(({points: ring, hole}) => {
    // Adjacent parts may own opposite sides of the very same edge. The
    // outward normal identifies the owner even at a split collinear corner.
    let area=0;
    for (let j=0; j<ring.length; j++) {
      const [u,v]=ring[j], b=ring[(j+1)%ring.length];
      area+=u*b[1]-v*b[0];
    }
    const side=(area < 0) !== hole ? 1 : -1;
    const edges: { x: number; z: number; dx: number; dz: number; length: number }[] = [];
    for (let j=0; j<ring.length; j++) {
      const [x,z]=ring[j], b=ring[(j+1)%ring.length];
      const dx=b[0]-x, dz=b[1]-z, length=Math.hypot(dx,dz);
      if (length>.01) edges.push({x,z,dx:dx/length,dz:dz/length,length});
    }
    const straight = (a: typeof edges[number], b: typeof edges[number]) => a.dx*b.dx+a.dz*b.dz > .99998;
    const first=edges.findIndex((e,i)=>!straight(e,edges[(i+edges.length-1)%edges.length]));
    if (first<0) return [];
    const runs: (typeof edges)[]=[];
    for (let j=0; j<edges.length; j++) {
      const e=edges[(j+first)%edges.length], prev=runs.at(-1);
      if (prev && straight(e,prev[0])) prev.push(e);
      else runs.push([e]);
    }
    return runs.flatMap(run => {
      const span=run.reduce((sum,e)=>sum+e.length,0);
      let offset=0;
      return run.map(e => {
        const segment={ ...e, span, offset, side };
        offset+=e.length;
        return segment;
      });
    });
  });
  for (let i=start; i<end; i++) {
    if (Math.abs(n.getY(i)) > .01) continue;
    const px=pos.getX(i), pz=pos.getZ(i), nx=n.getX(i), nz=n.getZ(i);
    let length=0, along=0, best=Infinity;
    for (const e of runs) {
      const angle=Math.abs(e.dx*nx+e.dz*nz);
      if (angle>.007 || (parts.length>1 && (e.dx*nz-e.dz*nx)*e.side<0)) continue;
      const u=px-e.x, v=pz-e.z;
      const at=u*e.dx+v*e.dz;
      if (Math.min(Math.abs(at),Math.abs(at-e.length))>.025) continue;
      const distance=Math.abs(u*e.dz-v*e.dx);
      const error=angle*50+distance;
      if (distance>.025 || error>=best) continue;
      length=e.span;
      along=(e.offset + (at>e.length/2 ? e.length : 0))/length;
      best=error;
    }
    if (!length) return false;
    const bays = length < 1.75 ? 0 : Math.max(1, Math.min(255, Math.round(length/width)));
    encoded.push(i, along*bays, -32768 - family*256 - bays);
  }
  let moved = false;
  for (let k=0; k<encoded.length; k+=3) {
    const i=encoded[k];
    uv.setXY(i,encoded[k+1],encoded[k+2]);
    // Terrain can be lower than the -0.65 m pavement plane by 35 cm.
    // Keep overhangs, floor slabs and measured roof heights unchanged.
    if (Math.abs(pos.getY(i)+.65)<.01) {
      pos.setY(i,-1.055);
      moved = true;
    }
  }
  return moved;
}
