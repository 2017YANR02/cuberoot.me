import { BufferGeometry, Float32BufferAttribute, type Material } from 'three';
import { between, length, type Plan, type Point } from './space-shanghai-block';
import type { CityGeometry } from './space-shanghai-geometry';
import { forecourtHeight, type WalkRun } from './space-bund-bundwalk-plan';
import { walkAnchor } from './space-bund-bundwalk-finish';

export type Vertex = [location: Point, height: number, u: number, v: number];

// Keep the position, normal and metric UV channels intact through the
// authored-site vertex weld and glTF round trip. Only final vertices are
// converted to single precision, relative to the site anchor.
export function pavementMesh(g: CityGeometry) {
  const batches = new Map<Material,{xyz:number[];uv:number[]}>();
  const tri = (m: Material, a: Vertex, b: Vertex, c: Vertex) => {
    let batch = batches.get(m);
    if (!batch) { batch = {xyz:[],uv:[]}; batches.set(m,batch); }
    for (const [[x,z],h,u,v] of [a,b,c]) {
      batch.xyz.push(x-walkAnchor[0],h,z-walkAnchor[1]);
      batch.uv.push(u,v);
    }
  };
  const quad = (m: Material, a: Vertex, b: Vertex, c: Vertex, d: Vertex) => {
    tri(m,a,b,c); tri(m,a,c,d);
  };
  const finish = () => {
    for (const [m,{xyz,uv}] of batches) {
      const geo = new BufferGeometry();
      geo.setAttribute('position',new Float32BufferAttribute(xyz,3));
      geo.setAttribute('uv',new Float32BufferAttribute(uv,2));
      geo.computeVertexNormals();
      g.add(geo,m);
    }
  };
  return {tri,quad,finish};
}

type Mesh = ReturnType<typeof pavementMesh>;

// Lay courses in the local street direction. Each change of the wall line
// is a sweep station. Even a re-entrant bay can have multiple independent
// intervals, without filling the recess behind the facade or using a coplanar
// mortar plane. The large movement joints are real cuts through the courses.
export function flags(mesh: Mesh, run: WalkRun, inner: Plan, colours: Material[], joint: Material) {
  const origin = inner[0], tail = inner[inner.length-1];
  const span = length(origin,tail);
  const c = (tail[0]-origin[0])/span, s = (tail[1]-origin[1])/span;
  const outline = inner.concat(run.frontage.slice().reverse());
  const local = outline.map(([x,z]): Point => [
    (x-origin[0])*c + (z-origin[1])*s, (z-origin[1])*c - (x-origin[0])*s,
  ]);
  const cuts = local.map(p => p[0]), lo = Math.min(...cuts), hi = Math.max(...cuts);
  const pitch = 4.8;
  for (let i = Math.ceil(lo/1.2); i*1.2 < hi; ++i) {
    const u = i*1.2;
    if (cuts.some(a => Math.abs(a-u)<.012)) continue;
    if (i%4===0) cuts.push(u-.005,u+.005);
    else cuts.push(u);
  }
  cuts.sort((a,b) => a-b);
  const edges = local.map((a,i) => {
    const b = local[(i+1)%local.length];
    return {lo: Math.min(a[0],b[0]), hi: Math.max(a[0],b[0]),
      at: (u:number) => between(a,b,(u-a[0])/(b[0]-a[0]))[1]};
  });
  const vertex = (u: number, v: number): Vertex => {
    const p: Point = [origin[0]+c*u-s*v,origin[1]+s*u+c*v];
    return [p,forecourtHeight(run,p),u,v];
  };
  for (let i=1; i<cuts.length; ++i) {
    const a = cuts[i-1], b = cuts[i];
    if (b-a<.00012) continue;
    const u = (a+b)*.5;
    const hits = edges.filter(e => e.lo < u && e.hi > u).sort((p,q) => p.at(u)-q.at(u));
    const index = Math.floor(u/1.2);
    const m = Math.abs(u-Math.round(u/pitch)*pitch)<.005 && b-a<.011 ?
      joint : colours[Math.abs(index*7 + Math.floor(index/3)) % colours.length];
    for (let j=1; j<hits.length; j+=2) {
      const low = hits[j-1], high = hits[j];
      const l = low.at(a), h = high.at(a), p = low.at(b), q = high.at(b);
      if (h-l>.00012) mesh.tri(m,vertex(a,l),vertex(a,h),vertex(b,q));
      if (q-p>.00012) mesh.tri(m,vertex(a,l),vertex(b,q),vertex(b,p));
    }
  }
}
