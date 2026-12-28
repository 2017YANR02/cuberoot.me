import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { heritageFinish } from './space-bund-heritage-finish';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { block, counterclockwise, length, localFace, wordmark, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { MaterialFactory } from './space-shanghai-geometry';
import { regentGlass } from './space-shanghai-glass';
import { outlineLight } from './space-shanghai-outline-light';
import { plantMaterial } from './space-shanghai-planting';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// The three offices share the same podium at 158, 188 and 228 Zhangyang Road.
// In the architect's plan +X goes to tower A. The street is at negative Z.
export const anchor: Point = [781.25, 2951.5];
export const both = [-1, 1] as const;
export const pi = Math.PI;
export const north = localFace(0, 0, pi), south = localFace(0, 0, 0);
export const east = localFace(0, 0, -pi / 2), west = localFace(0, 0, pi / 2);
export const grade = .218, hall = grade + 4 * .158, lifts = hall + 5 * .158;
export const balcony = hall + 27 * .169, ceiling = 9.74;
export const deck = 17.83, pitch = 3.53;
export const level = (n: number) => deck + (n - 5) * pitch;
export const office = level(22);

// Stations on an arc in plan for the fan stair, cornices and coffer trims.
export function arc(x: number, z: number, radius: number, start: number, end: number, n: number): Plan {
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = start + (end - start) * i / n;
    return [x + radius * Math.cos(a), z + radius * Math.sin(a)];
  });
}

// Form short tangent chamfers on the curtain-wall corners. Long straight
// edges stay intact, so an occupied floor can replace a full bay of glass.
export function eased(points: Plan, cut = .53): Plan {
  const ring = counterclockwise(points);
  return ring.flatMap((a, i): Plan => {
    const before = ring[(i + ring.length - 1) % ring.length], after = ring[(i + 1) % ring.length];
    const toward = (p: Point): Point => {
      const t = Math.min(cut / length(a, p), .32);
      return [a[0] + (p[0] - a[0]) * t, a[1] + (p[1] - a[1]) * t];
    };
    const u = toward(before), v = toward(after);
    return [u, [(u[0] + v[0] + 2 * a[0]) / 4, (u[1] + v[1] + 2 * a[1]) / 4], v];
  });
}

export function tomsonCentreKit(lots: Lot, material: MaterialFactory, font: Font) {
  const site = block('Tomson Business Centre', anchor, lots, material);
  const { g, finish } = site;
  const outline = site.outline(10627378);
  const yaw = Math.atan2(outline[0][1] - outline[6][1], outline[6][0] - outline[0][0]);
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const footprint: Plan = outline.map(([x, z]) => [c * x - s * z, s * x + c * z]);
  const batch = (m: THREE.Material) => new Members(g, m);
  const m = {
    sky: batch(curtain(finish('Pearl blue curtain wall', 0x739caf, .34, .21, .001), 'laminate')),
    shadow: batch(finish('Opening lights and dark bronze', 0x202c34, .3, .28, .035)),
    shop: batch(curtain(finish('Bow and podium glass', 0x648496, .32, .21, .001), 'entrance')),
    clear: batch(regentGlass(finish('Low iron glass', 0xb7d0d4, .13, .114, .007))),
    sill: batch(finish('Gunmetal mullions', 0x405665, .45, .31, .074)),
    zinc: batch(exteriorFinish(finish('Roof screen', 0x78838a, .24, .414, .064), 'louvre')),
    tile: batch(exteriorFinish(finish('Rosa sandstone rainscreen', 0xb29a8a, .11, .5, .081), 'cladding')),
    paving: batch(exteriorFinish(finish('Grey flamed paving', 0x9c9893, .045, .67, .09), 'square')),
    red: batch(heritageFinish(finish('Honed garnet granite', 0x995a4c, .1, .23, .134), 'granite')),
    steel: batch(finish('Satin stainless steel', 0xbabfc1, .52, .275, .218)),
    brass: batch(finish('Polished yellow brass', 0xe3b655, .56, .23, .36)),
    gold: batch(finish('Gilt letters and capitals', 0xffdc7a, .42, .25, .52)),
    ink: batch(heritageFinish(finish('Black granite and railing', 0x302a27, .09, .234, .173), 'granite')),
    chocolate: batch(regentFinish(finish('Emperador stone', 0x644739, .097, .302, .157), 'rose')),
    sand: batch(exteriorFinish(finish('Ochre marble', 0xdcc49a, .058, .323, .233), 'marble')),
    cream: batch(regentFinish(finish('Ivory marble', 0xf7e6cb, .064, .262, .283), 'calacatta')),
    wall: batch(finish('Plaster coves', 0xf5ede3, .036, .54, .356)),
    oak: batch(regentFinish(finish('Oak and cabinetry', 0xb48252, .036, .43, .192), 'oak')),
    walnut: batch(heritageFinish(finish('Walnut', 0x704130, .049, .354, .176), 'wood')),
    lamp: batch(regentFinish(finish('Opal and crystal', 0xffefcc, .095, .23, 1.492), 'crystal')),
    flush: batch(outlineLight(finish('Concealed warm lighting', 0xffcb75, .093, .41, .857))),
    scarlet: batch(finish('Lacquer and flowers', 0xb92a32, .079, .39, .282)),
    leaf: batch(finish('Laurel', 0x305432, .021, .662, .111)),
    canopy: batch(plantMaterial(finish('Camphor foliage', 0xffffff, .012, .84, .011))),
    blue: batch(finish('Blue porcelain', 0x3c5999, .14, .282, .226)),
  };
  for (const b of [m.leaf, m.flush]) b.material.side = THREE.DoubleSide;
  m.flush.material.opacity = .59;

  // Horizontal wrappers for the city's batched primitives. Face u increases
  // to the right as seen from outside. Positive depth is out of the wall.
  function plate(b: Members, f: Face, l: number, r: number, y0: number, y1: number, d: number,
    u = 0, v = 0, columns = 1, rows = 1) {
    b.quad(f(r, y0, d), f(r, y1, d), f(l, y1, d), f(l, y0, d), u, v, u + columns, v + rows);
  }
  function panel(b: Members, f: Face, x: number, y: number, z: number, w: number, h: number, d: number) {
    const A = x - w / 2, B = x + w / 2, L = y - h / 2, H = y + h / 2, F = z + d / 2, R = z - d / 2;
    const a = f(A,L,F), q = f(B,L,F), r = f(B,H,F), t = f(A,H,F);
    const e = f(A,L,R), u = f(B,L,R), v = f(B,H,R), k = f(A,H,R);
    b.quad(q,r,t,a); b.quad(e,k,v,u); b.quad(a,t,k,e); b.quad(u,v,r,q);
    b.quad(r,v,k,t); b.quad(a,e,u,q);
  }
  function box(b: Members, x: number, y: number, z: number, w: number, h: number, d: number) {
    panel(b,south,x,y,z,w,h,d);
  }
  function slab(b: Members, points: Plan, top: number, h: number, holes?: Plan[]) {
    g.extrude({ points, holes }, top - h, h, b.material);
  }
  function disc(b: Members, x: number, y: number, z: number, radius: number, h: number, n=12, base=radius, caps=true) {
    const lo = y - .5*h, hi = y + .5*h;
    for (let i = 0; i < n; i++) {
      const a = i * 2 * pi / n, j = (i+1) * 2 * pi / n;
      const u: Vec3 = [x + base*Math.cos(a),lo,z + base*Math.sin(a)];
      const v: Vec3 = [x + radius*Math.cos(a),hi,z + radius*Math.sin(a)];
      const p: Vec3 = [x + base*Math.cos(j),lo,z + base*Math.sin(j)];
      const q: Vec3 = [x + radius*Math.cos(j),hi,z + radius*Math.sin(j)];
      b.quad(u,v,q,p,i/n,0,(i+1)/n,1);
      if (caps) {
        b.triangle([x,hi,z],q,v);
        b.triangle([x,lo,z],u,p);
      }
    }
  }
  function band(b: Members, x: number, y: number, z: number, radius: number, width: number, n=16) {
    for (let i = 0; i < n; i++) {
      const p = (angle: number, r: number): Vec3 => [x + r*Math.cos(angle),y,z + r*Math.sin(angle)];
      const a = i * 2 * pi / n, j = (i+1) * 2 * pi / n;
      b.quad(p(a,radius),p(j,radius),p(j,radius+width),p(a,radius+width));
    }
  }
  function label(b: Members, f: Face, text: string, at: Vec3, w: number, h: number, depth = .025) {
    wordmark(g, f, font, text, at, w, h, b.material, {depth, weight: 0, curveSegments: 2, spacing: .038});
  }
  function group() {
    for (const b of Object.values(m)) b.flush();
    const object = site.group();
    for (const child of object.children as THREE.Mesh[]) child.geometry.rotateY(yaw);
    return object;
  }
  return { g, m, font, yaw, footprint, plate, panel, box, slab, disc, band, label, group };
}
export type TomsonCentre = ReturnType<typeof tomsonCentreKit>;
