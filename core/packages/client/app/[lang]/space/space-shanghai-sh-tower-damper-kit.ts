import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Vec3 } from './space-state';
import type { MaterialFactory } from './space-shanghai-geometry';
import { block, localFace, type Face, type Lot, type Point } from './space-shanghai-block';
import { regentGlass } from './space-shanghai-glass';
import { galleryLight } from './space-shanghai-jinmao-light';
import { exteriorFinish } from './space-shanghai-finishes';
import { Members } from './space-shanghai-tower-members';
import { polar, towerCentre } from './space-shanghai-tower-layout';

// Millimetre-scale model parts use a short vertical coordinate. The origin is
// the 125F structural slab in damperChamber, 578.8 m up in the parent tower.
export const deck = .036;
export const upper = 583.43 - 578.8;
export const rad = (degrees: number) => degrees * Math.PI / 180;
export const bay = (degrees: number, radius: number, inward = true) =>
  localFace(...polar(radius, rad(degrees)), rad(degrees + (inward ? 90 : -90)));
export const shifted = (face: Face, x: number, y: number, z: number): Face =>
  (u, h, d = 0) => face(x + u, y + h, z + d);

export function damperKit(lots: Lot, material: MaterialFactory, font: Font) {
  const site = block('Shanghai Tower SKY632', towerCentre, lots, material);
  site.g.group.position.y += 578.8;
  const { g, finish } = site;
  // The projected art uses geometry in existing diffuser materials. It
  // stays visible at noon inside the opaque steel drum without a new shader.
  const phosphor = (label: string, rgb: number, core = false) =>
    galleryLight(finish(label, rgb, .015, .66, core ? 1.77 : .943));
  const palette = {
    floor: exteriorFinish(finish('smoked terrazzo', 0x373338, .21, .3, .15), 'tarmac'),
    liner: finish('midnight lining', 0x171b25, .19, .59, .105),
    black: finish('recesses', 0x080a10, .16, .52, .06),
    basalt: finish('gunmetal', 0x303641, .45, .32, .16),
    iron: finish('satin aluminium', 0x727782, .56, .31, .15),
    steel: finish('chromed pistons', 0xc4ccd0, .66, .21, .17),
    copper: finish('eddy current copper', 0xb45d35, .44, .32, .2),
    bronze: finish('bronze reveals', 0x92663f, .44, .32, .24),
    veil: exteriorFinish(finish('acoustic bronze weave', 0x9e7958, .375, .44, .25), 'bronze'),
    recess: finish('undercroft shadow', 0x463529, .273, .54, .227),
    gold: finish('scale model gold', 0xe8ae50, .46, .26, .49),
    rim: finish('scale model polished edges', 0xffdf94, .38, .22, .54),
    glass: regentGlass(finish('exhibit glass', 0xc0d4d5, .14, .17, .001)),
    white: phosphor('label ivory', 0xdbcdb4),
    spot: phosphor('warm emitters', 0xffdfae, true),
    navy: phosphor('cobalt backdrop', 0x041129),
    blue: phosphor('indigo particles', 0x204fb9),
    aqua: phosphor('cyan particles', 0x42adf1),
    ice: phosphor('blue light cores', 0x9ae5ff, true),
    russet: phosphor('projection shadows', 0x2a1115),
    rust: phosphor('particle tails', 0xb9581f),
    amber: phosphor('ochre particles', 0xffac22),
    yellow: phosphor('amber light cores', 0xffd653, true),
  };
  const bars = new Map<THREE.Material, Members>();
  const lines = (m: THREE.Material) => {
    if (!bars.has(m)) bars.set(m, new Members(g, m));
    return bars.get(m)!;
  };
  const group = () => {
    for (const part of bars.values()) part.flush();
    return site.group();
  };
  // A capped axial component, including cylinders with bevelled ends.
  function pin(a: Vec3, b: Vec3, radius: number, m: THREE.Material, n = 12, end = radius) {
    const from = new THREE.Vector3(...a), to = new THREE.Vector3(...b);
    const axis = to.clone().sub(from);
    const rotation = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis.clone().normalize());
    g.add(new THREE.CylinderGeometry(end, radius, axis.length(), n), m,
      from.add(to).multiplyScalar(.5).toArray(), rotation);
  }
  function disc(f: Face, u: number, h: number, d: number, r: number, m: THREE.Material, n = 12) {
    const p = (a: number) => f(u + r * Math.cos(a), h + r * Math.sin(a), d);
    const c = f(u, h, d), q = lines(m);
    for (let i = 0; i < n; i++) q.triangle(c, p(rad(360 * i / n)), p(rad(360 * (i + 1) / n)));
  }
  // Thin discs screeded into the deck or set into a ceiling recess
  // have only one visible face. Share the same winding convention.
  function flushDisc(center: Vec3, radius: number, metal: THREE.Material, above: boolean, n = 12) {
    const delta = (above ? -2 : 2) * Math.PI / n;
    const p = (i: number): Vec3 => [center[0] + radius * Math.cos(delta * i),
      center[1], center[2] + radius * Math.sin(delta * i)];
    for (let i = 0; i < n; i++) lines(metal).triangle(center, p(i), p(i + 1));
  }
  // Letter faces are cut directly from the city's shared outline font.
  // Keep just the front triangles: flush wall vinyl has no raised sides.
  function text(f: Face, label: string, at: Vec3, width: number, height: number, m: THREE.Material) {
    for (const c of label) if (!font.data.glyphs[c]) throw new Error('Missing SKY632 sign glyph ' + c);
    const geo = new THREE.ShapeGeometry(font.generateShapes(label, 1), 3);
    geo.computeBoundingBox();
    const box = geo.boundingBox!, sz = box.getSize(new THREE.Vector3()), mid = box.getCenter(new THREE.Vector3());
    const p = geo.getAttribute('position'), ix = geo.index!, rec = lines(m);
    const node = (i: number): Point => [(p.getX(ix.getX(i)) - mid.x) * width / sz.x,
      (p.getY(ix.getX(i)) - mid.y) * height / sz.y];
    const xy = ([u, v]: Point) => f(at[0] + u, at[1] + v, at[2]);
    for (let n = 0; n < ix.count; n += 3) {
      const a = node(n), b = node(n + 1), c = node(n + 2);
      if (Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) > 2e-8)
        rec.triangle(xy(a), xy(b), xy(c));
    }
    geo.dispose();
  }
  return { g, m: palette, lines, group, pin, disc, flushDisc, text };
}

export type DamperKit = ReturnType<typeof damperKit>;
