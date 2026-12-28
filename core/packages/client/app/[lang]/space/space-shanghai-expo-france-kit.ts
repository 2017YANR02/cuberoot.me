import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, localFace, type Face, type Lot } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import { architecturalGlass, regentGlass } from './space-shanghai-glass';
import type { MaterialFactory } from './space-shanghai-geometry';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

export const ground = .21;
export const firstRamp = 4.83, lapRise = 4.8, rampWidth = 8.7;
export const north = localFace(0, 0, Math.PI), east = localFace(0, 0, -Math.PI / 2);
export const south = localFace(0, 0, 0), west = localFace(0, 0, Math.PI / 2);

// Local +X follows the north edge toward Lupu Bridge. Under the open
// roof the four fronts face inward. Their positive u is uphill, from NE.
export const courtyard = [
  { f: localFace(19.2, 1.8, Math.PI / 2), length: 32.4 },
  { f: localFace(1.5, 18, Math.PI), length: 35.4 },
  { f: localFace(-16.2, 1.8, -Math.PI / 2), length: 32.4 },
  { f: localFace(1.5, -14.4, 0), length: 35.4 },
] as const;

export function franceKit(lots: Lot, material: MaterialFactory, font: Font) {
  const anchor: [number, number] = [-2337.45, 7432.5];
  const footprint = lots.get('relation/19063615')!;
  const [p, q] = footprint.points;
  const yaw = -Math.atan2(q[1] - p[1], q[0] - p[0]);
  const site = block("Centre d'Art Rodin", anchor, lots, material);
  const { g, finish } = site;
  const boundary = footprint.points.slice(0,-1).map(([x,z]): [number,number] => [
    (x-anchor[0])*Math.cos(yaw)-(z-anchor[1])*Math.sin(yaw),
    (x-anchor[0])*Math.sin(yaw)+(z-anchor[1])*Math.cos(yaw),
  ]);
  const batch = (mat: THREE.Material) => new Members(g, mat);
  const m = {
    white: batch(finish('Folded aluminium lace', 0xf5f3eb, .22, .42, .81)),
    return: batch(finish('Lattice reveals', 0xcdd1d0, .28, .52, .38)),
    screen: batch(finish('Opal rainscreen', 0xafb7b9, .29, .48, .175)),
    sheet: batch(exteriorFinish(finish('Soffit panels', 0xd3d1c9, .15, .53, .21), 'aluminium')),
    frame: batch(finish('Galvanised steel', 0x818987, .42, .39, .115)),
    dark: batch(finish('Graphite', 0x31393d, .33, .39, .104)),
    recess: batch(finish('Recesses', 0x1c2429, .12, .63, .058)),
    glass: batch(architecturalGlass(finish('Court glazing', 0x73959d, .34, .135, .037))),
    clear: batch(regentGlass(finish('Clear partitions', 0xa7c5c9, .16, .135, .011))),
    pave: batch(exteriorFinish(finish('Honed courtyard pavers', 0xaaaba5, .06, .63, .119), 'terrace')),
    kerb: batch(exteriorFinish(finish('Flamed granite', 0x737975, .075, .71, .075), 'cladding')),
    plaster: batch(finish('Warm white walls', 0xeeeae0, .03, .67, .325)),
    deck: batch(finish('Gallery resin', 0xcfd1cc, .105, .45, .231)),
    oak: batch(finish('Oiled oak', 0xb38559, .061, .55, .199)),
    bronze: batch(finish('Patinated cast', 0x4e5148, .59, .48, .176)),
    brass: batch(finish('Satin brass', 0xbe9f6d, .59, .39, .27)),
    plinth: batch(finish('Pale stone', 0xe2d6c6, .057, .59, .317)),
    fern: batch(bedding(finish('Fern beds', 0x4e7148, .018, .83, .089))),
    reed: batch(bedding(finish('Meadow grass', 0xa7ac64, .019, .85, .147))),
    sage: batch(finish('Verdigris silk', 0x639990, .036, .65, .237)),
    teal: batch(finish('Exhibition green', 0x31625f, .04, .74, .224)),
    rose: batch(finish('Clay banners', 0xa57672, .054, .72, .25)),
    lamp: batch(finish('Warm track lights', 0xffe3bd, .069, .32, 2.12)),
    milk: batch(finish('Opal lettering', 0xf6f4ef, .044, .36, 1.107)),
    vent: batch(exteriorFinish(finish('Ventilation', 0x4d5759, .32, .53, .087), 'louvre')),
  };
  for (const b of [m.plaster, m.sage, m.teal, m.rose, m.fern, m.reed, m.dark, m.frame, m.milk, m.oak]) {
    b.material.side = THREE.DoubleSide;
  }

  // In an elevation, the visible face looks towards positive depth.
  function panel(b: Members, f: Face, x: number, y: number, z: number, w: number, h: number, d: number) {
    const l = x - w/2, r = x + w/2, n = z - d/2, s = z + d/2, lo = y - h/2, hi = y + h/2;
    const A = f(l,lo,n), B = f(l,hi,n), C = f(r,hi,n), D = f(r,lo,n);
    const E = f(l,lo,s), F = f(l,hi,s), G = f(r,hi,s), H = f(r,lo,s);
    b.quad(A,B,C,D, l,lo,r,hi);
    b.quad(H,G,F,E, r,lo,l,hi);
    b.quad(E,F,B,A, s,lo,n,hi);
    b.quad(D,C,G,H, n,lo,s,hi);
    b.quad(B,F,G,C, l,n,r,s);
    b.quad(E,A,D,H, l,s,r,n);
  }
  function box(b: Members, x: number, y: number, z: number, w: number, h: number, d: number) {
    panel(b,south,x,y,z,w,h,d);
  }
  function plate(b: Members, l: number, r: number, n: number, s: number, top: number, h = .24) {
    box(b,(l+r)/2,top-h/2,(n+s)/2,r-l-.001,h,s-n-.001);
  }
  function pane(b: Members, f: Face, l: number, r: number, bottom: number, top: number, d: number) {
    b.quad(f(r,bottom,d), f(r,top,d), f(l,top,d), f(l,bottom,d), r,bottom,l,top);
  }
  function drum(b: Members, x: number, y: number, z: number, r: number, h: number, base = r, n = 14) {
    g.add(new THREE.CylinderGeometry(r,base,h,n), b.material, [x,y,z]);
  }
  // Flat-cut graphics share the city's own glyphs. Keep the real contour
  // and discard collinear cap samples before transforming into a facade.
  function print(b: Members, f: Face, label: string, u: number, y: number, out: number, w: number, h: number) {
    const lettering = new THREE.ShapeGeometry(font.generateShapes(label, 1), h<.12 ? 1 : 3);
    lettering.computeBoundingBox();
    const bounds = lettering.boundingBox!, size = bounds.getSize(new THREE.Vector3());
    const centre = bounds.getCenter(new THREE.Vector3());
    const attr = lettering.getAttribute('position'), idx = lettering.index!.array;
    const map = (i: number): Vec3 => f(u+(attr.getX(i)-centre.x)*w/size.x, y+(attr.getY(i)-centre.y)*h/size.y, out);
    for (let j = 0; j < idx.length; j += 3) {
      const [a,c,d] = [idx[j], idx[j+1], idx[j+2]];
      const area = (attr.getX(c)-attr.getX(a))*(attr.getY(d)-attr.getY(a))
        - (attr.getX(d)-attr.getX(a))*(attr.getY(c)-attr.getY(a));
      if (Math.abs(area)*w*h/(size.x*size.y)>4e-8) b.triangle(map(a),map(c),map(d));
    }
    lettering.dispose();
  }
  function group() {
    for (const batch of Object.values(m)) batch.flush();
    const result = site.group();
    for (const mesh of result.children as THREE.Mesh[]) mesh.geometry.rotateY(yaw);
    result.userData.reconstruction = 'Former French Pavilion, Shanghai Expo Culture Park. ' +
      'Surveyed envelope and offset, photo-based lattice, atrium and reconstructed gallery ramps. ' +
      'Stair positions, interior levels and furnishings are estimates.';
    return result;
  }
  return { m, g, boundary, box, panel, pane, plate, drum, print, group };
}
export type France = ReturnType<typeof franceKit>;
