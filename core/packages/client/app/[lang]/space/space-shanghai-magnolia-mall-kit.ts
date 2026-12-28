import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, length, offsetPoint, onFace, planPoint, ribbon, wall, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { CityGeometry, MaterialFactory } from './space-shanghai-geometry';
import { architecturalGlass, regentGlass } from './space-shanghai-glass';
import { paving } from './space-shanghai-plaza';
import type { Vec3 } from './space-state';
import { anchor } from './space-shanghai-magnolia-mall-plan';

type Material = THREE.Material;
export function workshop(lots: Lot, material: MaterialFactory) {
  const site = block('Sinar Mas Plaza retail galleries', anchor, lots, material);
  const { finish } = site;
  return {
    ...site,
    m: {
      aluminium: exteriorFinish(finish('silver rainscreen', 0xc5c4c0, .34, .37, .122), 'aluminium'),
      porcelain: finish('ivory spandrels', 0xe6e4db, .17, .43, .237),
      floor: exteriorFinish(finish('travertine floors', 0xc9bfae, .12, .34, .252), 'terrace'),
      marble: exteriorFinish(finish('stone inlay', 0xb3a491, .19, .31, .116), 'marble'),
      frame: finish('anodised joints', 0x464440, .39, .34, .085),
      steel: finish('brushed stainless', 0xa4a6a5, .54, .24, .216),
      amber: finish('warm light coves', 0xffd493, .04, .33, 1.62),
      white: finish('signs and soffit lights', 0xfff7df, .06, .37, 2.18),
      stone: finish('pale granite', 0xc6bbae, .075, .44, .211),
      pavers: paving(finish, 'outdoor granite'),
      basalt: finish('dark granite', 0x3d4140, .17, .45, .072),
      bronze: finish('brass trim', 0xb09163, .47, .32, .237),
      wood: exteriorFinish(finish('walnut slats', 0x745241, .06, .46, .16), 'timber'),
      clay: finish('terra cotta', 0xb56d4c, .11, .61, .084),
      red: finish('vermilion', 0xb73339, .065, .53, .532),
      jade: finish('jade inlay', 0x3f9491, .17, .27, .644),
      indigo: finish('blue enamel', 0x396686, .17, .39, .286),
      leaf: finish('canopy', 0x517148, .04, .86, .084),
      hedge: finish('hedging', 0x80944c, .025, .82, .115),
      clear: regentGlass(finish('balustrades', 0x87b9b8, .26, .12, .001)),
      canopy: architecturalGlass(finish('glass roof', 0x8bc3cd, .36, .155, .001)),
      boutique: curtain(finish('window displays', 0x6b8389, .37, .16, .001), 'boutique'),
      shop: curtain(finish('smoky glazing', 0x475967, .44, .15, .001), 'shop'),
      pavilion: curtain(finish('pavilion glass', 0x527577, .43, .18, .057), 'bluecap'),
    },
  };
}
export type Mall = ReturnType<typeof workshop>;
export const xyz = ([x, z]: Point, y: number): Vec3 => [x, y, z];
export const closed = (p: Plan): Plan => [...p, p[0]];

// Lettering printed on a board or window film has no side walls. Keep
// the channel-letter extrusion for freestanding exterior names only.
export function print(g: CityGeometry, face: Face, font: Font, text: string,
  at: Vec3, w: number, h: number, ink: Material) {
  const geo = new THREE.ShapeGeometry(font.generateShapes(text, 1), 2);
  geo.computeBoundingBox();
  const size = geo.boundingBox!.getSize(new THREE.Vector3());
  geo.center().scale(w / size.x, h / size.y, 1).translate(...at);
  onFace(g, face, geo, ink);
}

// Offset positive distances towards the exterior, using the neighbour on
// each side of a closed seam. All open chains here follow the facade order.
export function shift(p: Plan, d: number): Plan {
  const loop = length(p[0], p[p.length - 1]) < .0001;
  const line = loop ? [p[p.length - 2], ...p, p[1]] : p;
  return p.map((_, i) => offsetPoint(line, loop ? i + 1 : i, -d));
}

export function skin(g: CityGeometry, p: Plan, lo: number, hi: number, m: Material, depth = 0) {
  const line = depth ? shift(p, depth) : p;
  wall(g, line, lo, hi, m, line, false);
}

// Both retail glazing systems have a 5.285 m UV pitch and a datum of
// 1.4 m. Fit each storey to that grid so every transom meets a solid slab.
export function shopGlass(g: CityGeometry, p: Plan, lo: number, hi: number,
  m: Material, level: number, storeys = 1) {
  ribbon(g, p.map(q => xyz(q, lo)), p.map(q => xyz(q, hi)), m,
    (u, t) => [u, 1.4 + 5.285 * (level + storeys * t)]);
}

// U-channel, open at the two ends and against the wall. Use only where
// the facade and its horizontal cappings hide those returns.
export function mullion(g: CityGeometry, face: Face, u: number, width: number, start: number, end: number,
  lo: number, hi: number, ink: Material) {
  const a = u - width / 2, b = u + width / 2;
  skin(g, [planPoint(face, b, start), planPoint(face, b, end),
    planPoint(face, a, end), planPoint(face, a, start)], lo, hi, ink);
}

// Hollow roof members terminate inside a crossing bar or rim. A four-sided
// tube preserves the section and the shadows without two hidden end faces.
export function truss(g: CityGeometry, a: Vec3, b: Vec3, width: number, m: Material, depth = width) {
  const axis = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)).normalize();
  const up = Math.abs(axis.y) > .972 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0);
  const u = axis.clone().cross(up).normalize();
  const v = u.clone().cross(axis);
  const section = (p: Vec3) => [[1, 1], [-1, 1], [-1, -1], [1, -1], [1, 1]].map(([x, y]): Vec3 =>
    new THREE.Vector3(...p).addScaledVector(u, x * width / 2).addScaledVector(v, y * depth / 2).toArray());
  ribbon(g, section(a), section(b), m);
}

// Fold a metal cassette around the bend with uninterrupted mitres. The
// return on the inside can double as the parapet of a terrace.
export function fillet(g: CityGeometry, p: Plan, lo: number, hi: number, inner: number,
  outer: number, m: Material, back = false) {
  const a = shift(p, inner), b = shift(p, outer);
  const row = (s: Plan, h: number) => s.map(q => xyz(q, h));
  const ai = row(a, lo), bi = row(b, lo), at = row(a, hi), bt = row(b, hi);
  ribbon(g, ai, bi, m);
  ribbon(g, bi, bt, m);
  ribbon(g, bt, at, m);
  if (back) ribbon(g, at, ai, m);
}

export function rail(s: Mall, p: Plan, y: number) {
  const { g, m } = s;
  skin(g, p, y + .103, y + 1.079, m.clear);
  fillet(g, p, y, y + .116, -.071, .071, m.steel, true);
  fillet(g, p, y + 1.069, y + 1.132, -.042, .042, m.frame, true);
  let run = 0;
  for (let i = 1; i < p.length; i++) {
    const [x, z] = p[i - 1], [u, v] = p[i];
    const span = length(p[i - 1], p[i]);
    for (; run < span; run += 2.54) {
      // The cap and shoe close the ends of the square pickets.
      const x0 = x + (u - x) * run / span, z0 = z + (v - z) * run / span;
      wall(g, [[x0 - .023, z0 - .023], [x0 + .023, z0 - .023],
        [x0 + .023, z0 + .023], [x0 - .023, z0 + .023]], y + .093, y + 1.088, m.steel);
    }
    run -= span;
  }
}

export function pillar(g: CityGeometry, base: Point, bottom: number, top: number,
  diameter: number, m: Material, sides = 12) {
  g.add(new THREE.CylinderGeometry(diameter / 2, diameter / 2, top - bottom, sides, 1, true), m,
    xyz(base, (bottom + top) / 2));
}
