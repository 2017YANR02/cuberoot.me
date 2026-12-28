import * as THREE from 'three';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';
import {
  block, front, length, localFace, onFace, panel, ribbon, type Face, type Lot, type Plan, type Point,
} from './space-shanghai-block';
import { heritageFinish } from './space-bund-heritage-finish';
import { regentGlass } from './space-shanghai-glass';

export const side = [-1, 1] as const;
export const run = (n: number) => Array.from({ length: n }, (_, i) => i);
export const foot = .24, gallery = 5.032;
export const origin = localFace(0, 0, 0);
export const at = (f: Face, shift: number, outset = 0): Face =>
  (x, y, d = 0) => f(x + shift, y, d + outset);
export type Site = ReturnType<typeof southWing>;

// Same old-building chord and west-door datum as space-bund-yifeng-gallery.
// Work in orthogonal metres, X along the concourse, Z towards the service lane.
// Vertex data alone is rotated back. This also keeps the west door aligned with
// the old mesh if the original chord is resurveyed.
export function southWing(lots: Lot, material: MaterialFactory) {
  const north = lots.get('way/177930861')!.points;
  const [ex, ez] = north[6], [wx, wz] = north[8];
  const span = length(north[6], north[8]);
  const c = (ex - wx) / span, s = (ez - wz) / span;
  const anchor: Point = [ex - 116.82*c - 21.637*s, ez - 116.82*s + 21.637*c];
  const { g, group, finish, outline } = block('Yifeng South Gallery', anchor, lots, material);
  const local = (x: number, z: number): Point => [(x-anchor[0])*c + (z-anchor[1])*s,
    (z-anchor[1])*c - (x-anchor[0])*s];
  const plan: Plan = outline(177930863).map(([x,z]) => [x*c+z*s,z*c-x*s]);
  if (plan.length !== 15) throw Error('Check Yifeng south wing corners');
  const face = (i: number) => front(plan[(i+1) % plan.length], plan[i]);
  const width = (i: number) => length(plan[i],plan[(i+1) % plan.length]);
  const stone = (role: string, color: number, glow = .055) =>
    heritageFinish(finish(role, color, .024, .79, glow), 'trim');
  const metal = (role: string, color: number, glow = .052) =>
    heritageFinish(finish(role, color, .47, .385, glow), 'bronze');
  const m = {
    stock: heritageFinish(finish('warm pressed brick', 0xb46248, .031, .87, .039), 'brick'),
    bond: heritageFinish(finish('brick returns', 0x904833, .029, .87, .035), 'brick'),
    ash: stone('pale arch keys', 0xe0d6c1, .079),
    trim: stone('buff limestone', 0xc8bba6),
    reveal: stone('warm grey reveals', 0x857971, .045),
    sill: heritageFinish(finish('granite base', 0x928e87, .038, .81, .043), 'granite'),
    paving: heritageFinish(finish('light granite setts', 0xbab9af, .019, .85, .034), 'paving'),
    drive: heritageFinish(finish('service lane', 0x615f5b, .018, .93, .026), 'granite'),
    roof: heritageFinish(finish('zinc roof', 0x675e57, .18, .67, .044), 'slate'),
    dark: finish('ironwork', 0x29272a, .47, .41, .028),
    brass: metal('satin brass', 0xc09667, .125),
    bronze: metal('patinated frames', 0x70523f),
    oak: heritageFinish(finish('oak joinery', 0x99633d, .021, .64, .081), 'wood'),
    boards: heritageFinish(finish('terrace boards', 0xa47860, .04, .79, .063), 'deck'),
    green: finish('hedge leaves', 0x536b38, .026, .84, .056),
    glass: regentGlass(finish('clear shop glazing', 0xb0c3c6, .07, .17, .001)),
    windows: [
      heritageFinish(finish('ink glass', 0x263543, .11, .31, .041), 'window'),
      heritageFinish(finish('slate glass', 0x465465, .13, .29, .064), 'window'),
      heritageFinish(finish('shaded rooms', 0x705c4c, .11, .39, .395), 'window'),
    ],
    marble: finish('cream marble', 0xe4dace, .074, .29, .15),
    plaster: stone('ivory soffit', 0xf0e8db, .19),
    silk: finish('champagne silk', 0xd0a575, .019, .85, .158),
    liner: finish('peacock velvet', 0x244043, .031, .84, .066),
    lamp: finish('warm opal', 0xffdb9e, .041, .28, 1.72),
    ice: finish('cut crystal', 0xffefcf, .22, .23, .79),
  };
  const box = (f: Face, u: number, y: number, d: number, w: number, h: number, depth: number, mat: THREE.Material) =>
    panel(g, f, [w, h, depth], [u, y, d], mat);
  const sheet = (f: Face, u: number, y: number, d: number, w: number, h: number, mat: THREE.Material) =>
    onFace(g, f, new THREE.PlaneGeometry(w,h).translate(u,y,d), mat);
  // Narrow open strips, e.g. a fascia or the inside of a rebate. No hidden
  // coplanar box ends on a continuous profile around a corner.
  const strip = (a: Vec3[], b: Vec3[], mat: THREE.Material) => ribbon(g, a, b, mat);
  const tube = (a: Vec3, b: Vec3, diameter: number, mat: THREE.Material) =>
    g.beam(a,b,diameter,mat,diameter,true);
  const cyl = (point: Vec3, r: number, h: number, mat: THREE.Material, n = 12, base = r) =>
    g.add(new THREE.CylinderGeometry(r,base,h,n), mat, point);
  const globe = (point: Vec3, radius: number, h: number, mat: THREE.Material, n = 8) =>
    g.add(new THREE.SphereGeometry(radius,n,5).scale(1,h/(radius*2),1),mat,point);
  const assemble = () => {
    const result = group();
    for (const child of result.children as THREE.Mesh[]) {
      child.geometry.rotateY(-Math.atan2(s,c));
      child.geometry.computeBoundingSphere();
    }
    return result;
  };
  return { g, m, plan, local, face, width, box, sheet, strip, cyl, tube, globe, assemble };
}
