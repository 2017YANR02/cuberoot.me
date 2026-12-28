import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, type Lot, type Plan, type Point } from './space-shanghai-block';
import { shanghaiShape, type MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';

export type V = Vec3;
export type Surface = THREE.Material;
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const blend = (a: V, b: V, t: number): V =>
  [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const plus = (a: V, b: V): V => [a[0]+b[0], a[1]+b[1], a[2]+b[2]];
export const rise = (a: V, h: number): V => [a[0], a[1]+h, a[2]];
export const at = (a: Point, h: number): V => [a[0], h, a[1]];
export const ground = .21;
export const distance = (a: V, b: V) => Math.hypot(a[0]-b[0], a[1]-b[1], a[2]-b[2]);

// The sports buildings have different grids. Bake each survey axis into
// vertices and normals. No rotation or scale on exported parent groups.
export function sportsVenue(name: string, origin: Point, angle: number,
  lots: Lot, factory: MaterialFactory, font: Font) {
  const site = block(name, origin, lots, factory);
  const { g, finish } = site;
  const batches = new Map<Surface, { pos: number[], uv: number[] }>();
  function surface(role: string, hex: number, metal = .1, rough = .6, light = .14) {
    const m = finish(role, hex, metal, rough, light);
    m.side = THREE.DoubleSide;
    return m;
  }
  function tri(m: Surface, a: V, b: V, c: V, ua?: Point, ub?: Point, uc?: Point) {
    let batch = batches.get(m);
    if (!batch) { batch = { pos: [], uv: [] }; batches.set(m, batch); }
    batch.pos.push(...a, ...b, ...c);
    if (ua && ub && uc) { batch.uv.push(...ua, ...ub, ...uc); return; }
    const u = Math.abs(a[0]-b[0])+Math.abs(a[0]-c[0]);
    const v = Math.abs(a[2]-b[2])+Math.abs(a[2]-c[2]);
    if (Math.max(Math.abs(a[1]-b[1]), Math.abs(a[1]-c[1])) < .001) {
      batch.uv.push(a[0],a[2], b[0],b[2], c[0],c[2]);
    } else {
      const i = u >= v ? 0 : 2;
      batch.uv.push(a[i],a[1], b[i],b[1], c[i],c[1]);
    }
  }
  function quad(m: Surface, a: V, b: V, c: V, d: V, uv?: [Point,Point,Point,Point]) {
    tri(m,a,b,d,uv?.[0],uv?.[1],uv?.[3]);
    tri(m,b,c,d,uv?.[1],uv?.[2],uv?.[3]);
  }
  // A run from A to B with a lateral vector. Open edges are used where
  // the ends meet another member, to avoid doubling a shared cap.
  function band(m: Surface, a: V, b: V, offset: V) {
    quad(m, a, b, plus(b,offset), plus(a,offset));
  }
  function stick(m: Surface, a: V, b: V, w: number, h = w, caps = true) {
    const x=b[0]-a[0], y=b[1]-a[1], z=b[2]-a[2];
    const len=Math.hypot(x,y,z), plan=Math.hypot(x,z);
    if (len < .0001) return;
    const dx=plan ? x/plan : 1, dz=plan ? z/plan : 0;
    const point = (p: V, sign: number, side: number): V => [
      p[0] - sign * w * dz / 2 - side * h * y * dx / (2 * len),
      p[1] + side * h * plan / (2 * len),
      p[2] + sign * w * dx / 2 - side * h * y * dz / (2 * len),
    ];
    const section = (p: V) => [point(p,-1,-1),point(p,-1,1),point(p,1,1),point(p,1,-1)];
    const lo=section(a), hi=section(b);
    for (let i=0; i<4; i++) {
      const j=(i+1)%4;
      quad(m,lo[i],lo[j],hi[j],hi[i]);
    }
    if (caps) {
      quad(m,lo[3],lo[2],lo[1],lo[0]);
      quad(m,hi[0],hi[1],hi[2],hi[3]);
    }
  }
  function box(m: Surface, p: V, w: number, h: number, d: number) {
    stick(m,[p[0]-w/2,p[1],p[2]],[p[0]+w/2,p[1],p[2]],d,h);
  }
  function plate(m: Surface, points: Plan, y: number, holes: Plan[] = []) {
    const geometry = new THREE.ShapeGeometry(shanghaiShape({ points, holes }));
    g.add(geometry.rotateX(-Math.PI/2),m,[0,y,0]);
  }
  function wall(m: Surface, points: Plan, bottom: number, top: number) {
    points.forEach((p,i) => band(m, at(p,bottom), at(points[(i+1)%points.length],bottom), [0,top-bottom,0]));
  }
  function complete() {
    for (const [m,{pos,uv}] of batches) {
      const geometry=new THREE.BufferGeometry();
      geometry.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
      geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
      geometry.computeVertexNormals();
      g.add(geometry,m);
    }
    batches.clear();
    const result=site.group();
    for (const mesh of result.children as THREE.Mesh[]) mesh.geometry.rotateY(angle);
    return result;
  }
  return { surface, g, font, tri, quad, band, stick, box, plate, wall, complete };
}
export type Venue = ReturnType<typeof sportsVenue>;
