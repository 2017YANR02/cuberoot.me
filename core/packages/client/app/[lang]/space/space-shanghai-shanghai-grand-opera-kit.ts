import * as THREE from 'three';
import { block, length, type Lot, type Point, type Plan } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { exteriorFinish } from './space-shanghai-finishes';
import { regentGlass } from './space-shanghai-glass';
import type { Vec3 } from './space-state';

// Local north on the published drawings is rotated relative to true north.
// u is parallel to Yongzhan Road. The pivot is the centre of both helices.
export const pivot: Point = [-3147.7, 8067.05];
export const grade = .96;
export const apron = -.75;
export const deg = Math.PI / 180;
export const point = ([x,z]: Point, y: number): Vec3 => [x,y,z];
export const ray = (a: number, r: number): Point => [r*Math.cos(a), r*Math.sin(a)];
export const radius = ([x,z]: Point) => Math.hypot(x,z);
export const angle = ([x,z]: Point) => Math.atan2(z,x);
export const move = (p: Point, v: Point): Point => [p[0]+v[0],p[1]+v[1]];
export const add = (a: Point, t: number, r: number) => move(a,ray(t,r));

type Material = THREE.Material;
type Facets = { positions: Float32Array; uv: Float32Array; count: number };

// The only OSM placeholder is way/1316877742. Keep the long survey edge
// horizontal while laying out the halls, then bake its bearing into vertices.
export function operaSite(lots: Lot, material: MaterialFactory) {
  const site = block('Shanghai Grand Opera House', pivot, lots, material);
  const {g, finish} = site;
  const outline = site.outline(1316877742);
  const south = outline.map((a,i) => [a,outline[(i+1)%outline.length]])
    .reduce((best,p) => length(p[0],p[1]) > length(best[0],best[1]) ? p : best);
  const heading = Math.atan((south[1][1]-south[0][1])/(south[1][0]-south[0][0]));
  const c = Math.cos(heading), s = Math.sin(heading);
  const plot: Plan = outline.map(([x,z])=>[x*c+z*s,z*c-x*s]);
  const m = {
    // Abrasion-resistant mineral treads, cool in daylight. The separate
    // soffits retain a warm bounce from the illuminated foyer at night.
    chalk: finish('Fan folded UHPC',0xf2f1ed,.055,.55,.075),
    cut: finish('Cut edges of limestone',0xdad8d1,.068,.68,.063),
    tread: finish('Roof promenade',0xe8e7e2,.045,.56,.092),
    soffit: finish('Folded underside',0xe2dfd8,.074,.59,.14),
    seam: finish('Drip and expansion joints',0x8f9698,.27,.48,.039),
    apron: exteriorFinish(finish('Radial granite apron',0xdbd9d3,.041,.61,.05),'square'),
    court: exteriorFinish(finish('Arrival pavers',0xc4c2bb,.025,.69,.057),'court'),
    fin: exteriorFinish(finish('Glazed ceramic fins',0xe8e6e0,.19,.43,.097),'aluminium'),
    satin: finish('Frosted fly towers',0xcad0d3,.28,.37,.136),
    silver: finish('Stainless rails',0x929696,.64,.32,.04),
    black: finish('Charcoal reveals',0x293038,.47,.36,.027),
    glass: regentGlass(finish('Low iron entrance glass',0x98afba,.24,.18,.012)),
    obscure: finish('Back of house glazing',0x354b59,.41,.24,.065),
    wine: finish('Opera red acoustic core',0x982e27,.085,.53,.265),
    garnet: finish('Recessed galleries',0x5e201f,.09,.62,.135),
    scarlet: finish('Lacquered parapets',0xb44134,.16,.39,.32),
    ivory: finish('Ivory plaster',0xe4dbcd,.035,.62,.18),
    pearl: exteriorFinish(finish('Foyer terrazzo',0xeae1d9,.12,.35,.12),'marble'),
    teak: exteriorFinish(finish('Thermowood seating',0x99704a,.045,.57,.091),'timber'),
    champagne: finish('Bronze and brass trim',0xbc9966,.61,.35,.16),
    lamp: finish('Warm linear luminaire',0xffdfa8,.03,.37,1.75),
    glow: finish('Amber transoms',0xf6bc77,.075,.42,.68),
    plant: finish('Evergreen border',0x53654c,0,.94,.021),
    bloom: finish('Seasonal ochre planting',0xba8353,0,.8,.05),
  };
  const panels = new Map<Material,Facets>();
  function flush(material: Material, {positions,uv,count}: Facets) {
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position',new THREE.BufferAttribute(positions.subarray(0,count*18),3));
    geom.setAttribute('uv',new THREE.BufferAttribute(uv.subarray(0,count*12),2));
    geom.computeVertexNormals();
    g.add(geom,material);
  }
  // Emit each panel once, with independent normals at the actual folds.
  // Meter UVs follow its leading edge. No coincident caps between sectors.
  function quad(mat: Material, a: Vec3, b: Vec3, d: Vec3, e: Vec3) {
    let batch = panels.get(mat);
    if (!batch || batch.count===192) {
      if (batch) flush(mat,batch);
      batch = {positions:new Float32Array(192*18),uv:new Float32Array(192*12),count:0};
      panels.set(mat,batch);
    }
    const u = Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
    const v = Math.hypot(a[0]-e[0],a[1]-e[1],a[2]-e[2]);
    const w = Math.hypot(e[0]-d[0],e[1]-d[1],e[2]-d[2]);
    const i=batch.count++*18;
    batch.positions.set(a,i); batch.positions.set(b,i+3); batch.positions.set(d,i+6);
    batch.positions.set(a,i+9); batch.positions.set(d,i+12); batch.positions.set(e,i+15);
    batch.uv.set([0,0,u,0,w,v,0,0,w,v,0,v],i*2/3);
  }
  function face(mat: Material, a: Point, b: Point, low: number, high: number, endLow = low, endHigh = high) {
    quad(mat,point(a,low),point(a,high),point(b,endHigh),point(b,endLow));
  }
  function top(mat: Material, a: Point, b: Point, d: Point, e: Point, y: number) {
    quad(mat,point(a,y),point(b,y),point(d,y),point(e,y));
  }
  // Slender members are written to the same typed buffers as the folding
  // panels. Their ends are optional for closed runs and rail junctions.
  function bar(a: Point, b: Point, y: number, h: number, depth: number, mat: Material, offset = 0,
    endY = y, cap = true) {
    const w=length(a,b), u=(b[1]-a[1])/w, v=(a[0]-b[0])/w;
    const outer: Point=[u*(offset+depth/2),v*(offset+depth/2)];
    const inner: Point=[u*(offset-depth/2),v*(offset-depth/2)];
    const p=move(a,outer), q=move(b,outer), r=move(b,inner), s=move(a,inner);
    const low=y-h/2, high=y+h/2, lowB=endY-h/2, highB=endY+h/2;
    face(mat,p,q,low,high,lowB,highB); face(mat,r,s,lowB,highB,low,high);
    quad(mat,point(p,high),point(s,high),point(r,highB),point(q,highB));
    quad(mat,point(p,low),point(q,lowB),point(r,lowB),point(s,low));
    if(cap) {face(mat,s,p,low,high); face(mat,q,r,lowB,highB);}
  }
  // Open-ended louvres and balusters are always seated between two rails.
  function blades(a: Point, b: Point, y0: number, y1: number, width: number, depth: number, mat: Material) {
    const dx = b[0]-a[0], dz = b[1]-a[1];
    const x = width*.5, z = depth*.5;
    const pts: Plan = [[-x,-z],[x,-z],[0,z]];
    for (let j=0;j<3;j++) {
      const lo = move(a,pts[j]), hi = move(a,pts[(j+1)%3]);
      quad(mat,point(lo,y0),point(move(lo,[dx,dz]),y1),point(move(hi,[dx,dz]),y1),point(hi,y0));
    }
  }
  function group() {
    for (const [mat,batch] of panels) flush(mat,batch);
    panels.clear();
    const result = site.group();
    for (const child of result.children as THREE.Mesh[]) {
      child.geometry.rotateY(-heading).translate(0,grade,0);
      child.geometry.computeBoundingSphere();
    }
    return result;
  }
  return {g,m,plot,quad,top,face,bar,blades,group};
}
export type Opera = ReturnType<typeof operaSite>;
