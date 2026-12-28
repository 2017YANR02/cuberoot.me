import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, localFace, planPoint, ribbon, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import type { MaterialFactory } from './space-shanghai-geometry';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { reflectivePool, regentGlass } from './space-shanghai-glass';
import { bedding } from './space-shanghai-garden';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { peaceInteriorFinish } from './space-bund-peace-arcade-finish';

export const pi = Math.PI;
export const pair = [-1, 1] as const;
export const series = (n: number) => Array.from({ length: n }, (_, i) => i);
export const grade = .21, terrace = 5.39, seam = 3.47, joint = 101.62;
export const floor = (row: number) => grade + 15 + 3.2 * row;
export const crown = grade + 86, axis = -.96, bay = 4.55, river = 25.24;
export const room = { row: 13, u: bay / 2, width: bay, length: 10.87 };
export const datum = localFace(0, 0, 0);

// Frame is fixed to the midpoint and outward normal of way/178410325's
// rear wall. x increases from Sichuan Road towards the Bund and z south.
// The joint is on the same plane as the Shanghai Club's open rear door.
const azimuth = Math.atan2(9.7, 32.5);
const c = Math.cos(azimuth), s = Math.sin(azimuth);
export const origin: Point = [-1221.95 - joint * c, 1967.75 + joint * s];
export function world([x,z]: Point): Point {
  return [origin[0] + c*x + s*z, origin[1] - s*x + c*z];
}
export const rectangle = (a: number, b: number, r: number, t: number): Plan =>
  [[a,r],[b,r],[b,t],[a,t]];
export function ellipse(x: number, z: number, a: number, b: number, steps = 32): Plan {
  return series(steps).map(i => [x + a*Math.cos(2*pi*i/steps), z + b*Math.sin(2*pi*i/steps)]);
}
export function frame(f: Face, x: number, y: number, z: number, angle = 0): Face {
  const a = Math.cos(angle), b = Math.sin(angle);
  return (u,h,v=0) => f(x + u*a - v*b, y + h, z + u*b + v*a);
}

export type Kit = ReturnType<typeof hotel>;
export type Mat = T.Material;
export function hotel(name: string, lots: Lot, material: MaterialFactory, font: Font) {
  const site = block('Bund Waldorf Astoria ' + name, origin, lots, material);
  const { g, finish } = site;
  const indoor = (label: string, role: Parameters<typeof regentFinish>[1], rgb: number,
    light = .31, rough = .51, metal = .028) => regentFinish(finish(label, rgb, metal, rough, light), role);
  const m = {
    stone: exteriorFinish(finish('sand limestone', 0xd5c7ae,.047,.74,.074),'cladding'),
    trim: finish('edge stone',0xe8dbc9,.068,.62,.156),
    pavers: exteriorFinish(finish('granite pavers',0xbead98,.045,.72,.085),'square'),
    drive: exteriorFinish(finish('drive court',0x696264,.043,.72,.045),'court'),
    grill: exteriorFinish(finish('vent screens',0x7d7365,.39,.57,.069),'louvre'),
    iron: finish('blackened bronze',0x292526,.44,.328,.063),
    bronze: finish('patinated brass',0x8f7855,.62,.28,.164),
    steel: finish('polished nickel',0xc2bdb4,.64,.211,.17),
    gold: finish('gilt edges',0xe7be7d,.58,.24,.41),
    sash: curtain(finish('curtained windows',0x374865,.29,.24,.001),'guestbay'),
    clear: regentGlass(finish('clear plate glass',0xadc6ce,.11,.17,.001)),
    water: reflectivePool(finish('court rill',0x38434b,.15,.154,.065)),
    evergreen: bedding(finish('camellia and bay',0x395737,.024,.86,.108)),
    spring: bedding(finish('palm and pittosporum',0x689842,.024,.83,.103)),
    line: finish('honey cove',0xffd597,.025,.348,1.94),
    cream: indoor('ivory ceiling','solid',0xf5ead6,.345),
    marble: indoor('cream veined marble','calacatta',0xf2e3d3,.344,.321),
    nero: peaceInteriorFinish(finish('black marble',0x32282b,.128,.237,.124),'nero'),
    ash: indoor('travertine','rose',0xbfa380,.275,.452),
    oak: indoor('dark walnut','walnut',0x583028,.194,.365),
    enamel: indoor('ebony lacquer','solid',0x21181e,.102,.19,.123),
    crystal: indoor('cut drops','crystal',0xf7d798,.579,.267,.121),
    light: indoor('silk shades','shade',0xffdc9f,.822,.31),
    sand: indoor('buff mohair','cloth',0xc9af8c,.264,.787),
    carpet: peaceInteriorFinish(finish('flower carpet',0x91645a,.024,.82,.253),'carpet'),
    sage: indoor('celadon','solid',0x9aab9c,.268,.69),
    silk: indoor('cream sateen','bed',0xfff9f5,.424,.788),
    peonies: indoor('lilac and peony','peony',0xbe87af,.315,.75),
    sea: indoor('petrol velvet','velvet',0x316373,.31,.76),
    mirror: indoor('smoked mirror','mirror',0x828a8e,.181,.132,.21),
    rug: indoor('sea mist carpet','rings',0x8b9189,.287,.804),
    painted: indoor('lotus silk','floral',0xaabd87,.44,.62),
  };
  const sources: Vec3[] = [];
  const plan = (way: number): Plan => site.outline(way).map(([x,z]) => [x*c - z*s, s*x + c*z]);
  function group() {
    const result = site.group();
    for (const mesh of result.children as T.Mesh<T.BufferGeometry,Mat>[]) {
      const geometry = mesh.geometry;
      const key = mesh.material.userData.spaceShaderKey;
      // Existing hotel shaders reserve uv for sky visibility and lamp bounce.
      if ((key?.startsWith('bund-regent-') && mesh.material !== m.clear)
          || key?.startsWith('bund-peace-interior-')) {
        const { position: p, normal: n, uv } = geometry.attributes;
        for (let i=0; i<p.count; i++) {
          const x=p.getX(i), y=p.getY(i), z=p.getZ(i);
          let lux = .065;
          for (const [a,h,b] of sources) {
            if (Math.abs(x-a)>5 || Math.abs(z-b)>5 || Math.abs(y-h)>5) continue;
            const dist = (a-x)**2 + (h-y)**2 + (b-z)**2;
            const incidence = (a-x)*n.getX(i) + (h-y)*n.getY(i) + (b-z)*n.getZ(i);
            lux += Math.max(0,incidence)*.197/(.57+dist)**1.5;
          }
          const sill = y>50 ? .11*Math.max(0,1-(river-x)/4) : 0;
          uv.setXY(i,Math.min(.995,.857 + n.getY(i)*.097 + sill),Math.min(.73,lux));
        }
      }
      geometry.rotateY(azimuth);
    }
    return result;
  }
  return { g, m, plan, font, sources, group };
}

// Parametric pieces in a single right-handed frame. Curves are sampled
// at the modelling scale and only rotated to the map after batching.
export function shop({g, sources}: Kit, f: Face = datum) {
  const a=f(0,0), b=f(1,0);
  const angle=-Math.atan2(b[2]-a[2], b[0]-a[0]);
  const add=(m: Mat, at: Vec3, geo: T.BufferGeometry) => g.add(geo.rotateY(angle),m,f(...at));
  function box(m: Mat, x: number, y: number, z: number, w: number, h: number, d: number,
    bevel = 0, tilt = 0, roll = 0) {
    const geo=bevel>0 ? new RoundedBoxGeometry(w,h,d,1,Math.min(bevel,Math.min(w,h,d)*.46)) : new T.BoxGeometry(w,h,d);
    add(m,[x,y,z],geo.rotateX(tilt).rotateZ(roll));
  }
  function drum(m: Mat, x: number, y: number, z: number, r: number, h: number,
    bottom=r, n=10, depth=1) {
    add(m,[x,y,z],new T.CylinderGeometry(r,bottom,h,n).scale(1,1,depth));
  }
  function oval(m: Mat, x: number, y: number, z: number, a: number, b: number, c: number, n=8) {
    add(m,[x,y,z],new T.SphereGeometry(1,n,Math.max(4,Math.round(n*.55))).scale(a,b,c));
  }
  const rod = (m: Mat, a: Vec3, b: Vec3, w: number, d=w, round=false) =>
    g.beam(f(...a), f(...b), w,m,d,round);
  const skin = (m: Mat, x: number, y: number, z: number, w: number, h: number, u=0, v=0) => {
    const geo = new T.PlaneGeometry(w,h);
    const uv=geo.attributes.uv;
    for (let j=0; j<4; j++) uv.setXY(j, u+uv.getX(j), v+uv.getY(j));
    add(m,[x,y,z],geo);
  };
  const plan = (ring: Plan) => ring.map(([x,z])=>planPoint(f,x,z));
  const plate = (m: Mat, ring: Plan, top: number, depth: number, holes: Plan[] = []) =>
    g.extrude({points:plan(ring),holes:holes.map(plan)},f(0,top-depth)[1],depth,m);
  const path = (ring: Plan,y: number) => ring.map(([x,z])=>f(x,y,z));
  function rim(m: Mat, outer: Plan, inner: Plan, y: number) {
    const close = (ring: Plan) => [...ring,ring[0]];
    ribbon(g,path(close(outer),y),path(close(inner),y),m);
  }
  function guard(m: Mat, handrail: Mat, points: Plan, bottom: number, h=1.06, step=1) {
    ribbon(g,path(points,bottom+.047),path(points,bottom+h-.01),m);
    for (let i=1; i<points.length; i++) {
      const [x,z]=points[i-1], [u,v]=points[i];
      rod(handrail,[x,bottom+h,z],[u,bottom+h,v],.047);
      if (i%step===0) rod(handrail,[x,bottom+.012,z],[x,bottom+h,z],.029);
    }
  }
  const source = (x: number,y: number,z: number) => sources.push(f(x,y,z));
  return { box, drum, add, oval, rod, skin, plate, rim, source, guard };
}

