import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Vec3 } from './space-state';
import { block, type Lot, type Plan, type Point } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { regentGlass } from './space-shanghai-glass';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { Members } from './space-shanghai-tower-members';

// The reference planes come from 167061959 and 524263611, and the existing
// J-Life escalator landings. Only the offsets to those landings are exact.
export const ground = .32, court = 4.16, mezzanine = 8.16, bridge = 12.16;
export const north = -21.5, south = 7.5;
export const west = (z: number) => -42.9 + (z - 59.8) * 3.6 / 129.7;
export const east = (z: number) => Math.min(0, (z + 7.2) * 2.6 / 57.5);
export const pair = [-1, 1] as const;
export const tau = 2 * Math.PI;
type M = THREE.Material;

export function arcade(lots: Lot, material: MaterialFactory, font: Font) {
  const site = block('Jin Mao J-Life arcade', [176.3, 1796], lots, material);
  const { g, finish } = site;
  const twoSides = (m: M) => { m.side = THREE.DoubleSide; return m; };
  const pane = twoSides(finish('Vault glazing', 0xa7beb9, .10, .15, 0));
  pane.transparent = true;
  pane.opacity = .42;
  pane.depthWrite = false;
  // Match the original podium finishes at cuts. The new shopfronts and
  // balustrades use interior glass so nearby reflections stay subdued.
  const m = {
    pane,
    silver: finish('Brushed silver', 0xc1c7c0, .78, .29, .06),
    granite: twoSides(finish('Lintel stone', 0xb4b4ab, .08, .52, .05)),
    tint: twoSides(finish('Spandrel', 0x485b5c, .32, .20, .005)),
    joint: finish('Reveals', 0x181d1d, .25, .25),
    clear: regentGlass(finish('Glass balustrade', 0xaec7c4, .14, .19, .028)),
    inox: regentFinish(finish('Satin stainless', 0xa8acaa, .62, .32, .22), 'metal'),
    step: regentFinish(finish('Ribbed stair', 0x434747, .58, .48, .13), 'metal'),
    grip: finish('Hand belts', 0x161820, .12, .42, .08),
    gold: finish('Ochre nosings', 0xcba05a, .32, .44, .22),
    chalk: regentFinish(finish('Bone china', 0xefe8db, .09, .36, .29), 'solid'),
    stone: regentFinish(finish('Pale flagstones', 0xdcd2c2, .07, .39, .27), 'tile'),
    brass: regentFinish(finish('Champagne brass', 0xc7a574, .73, .28, .32), 'metal'),
    bronze: regentFinish(finish('Patinated frames', 0x584337, .6, .31, .18), 'metal'),
    oak: regentFinish(finish('Parquet islands', 0xae6941, .096, .46, .31), 'oak'),
    walnut: regentFinish(finish('Coffee bar', 0x603e2d, .09, .41, .22), 'walnut'),
    port: regentFinish(finish('Claret velvet', 0x8e3535, .013, .68, .34), 'velvet'),
    cocoa: regentFinish(finish('Coffee velvet', 0x543833, .013, .71, .3), 'velvet'),
    petal: twoSides(finish('Blossom pink', 0xd99598, .015, .73, .39)),
    leaf: twoSides(finish('Palm leaf', 0x355444, .055, .66, .22)),
    sage: twoSides(finish('Palm tips', 0x829462, .053, .72, .28)),
    lamp: finish('Recessed strip', 0xffd8a1, .11, .33, 1.94),
    opal: finish('Backlit diffusers', 0xffebc2, .048, .44, .95),
    enamel: finish('Bottle green enamel', 0x155b46, .08, .33, .44),
  };
  const batches = new Map<M, Members>();
  const stock = (mat: M) => {
    if (!batches.has(mat)) batches.set(mat, new Members(g, mat));
    return batches.get(mat)!;
  };
  const rod = (mat: M, a: Vec3, b: Vec3, width: number, n = 4, depth = width) =>
    stock(mat).strut(a, b, width, n, depth);
  const box = (mat: M, x: number, y: number, z: number, w: number, h: number, d: number) =>
    g.box([w, h, d], [x, y, z], mat);
  const slab = (mat: M, x1: number, x2: number, z1: number, z2: number, y: number, h: number) =>
    box(mat, (x1+x2)/2, y-h/2, (z1+z2)/2, x2-x1, h, z2-z1);
  const disc = (mat: M, x: number, y: number, z: number, r: number, h: number, n = 16, top = r) =>
    g.add(new THREE.CylinderGeometry(top, r, h, n), mat, [x, y, z]);
  const orb = (mat: M, x: number, y: number, z: number, rx: number, ry: number, rz: number) =>
    g.add(new THREE.IcosahedronGeometry(1, 0).scale(rx, ry, rz), mat, [x, y, z]);
  const deck = (mat: M, points: Plan, y: number, h: number, holes: Plan[] = []) =>
    g.extrude({ points, holes }, y-h, h, mat);
  function rail(a: Point, b: Point, y: number) {
    const at = (p: Point, h: number): Vec3 => [p[0], y+h, p[1]];
    const length = Math.hypot(a[0]-b[0], a[1]-b[1]);
    const n = Math.ceil(length/1.44);
    stock(m.clear).quad(at(a, .085), at(a, 1.037), at(b, 1.037), at(b, .085), 0, 0, length, .952);
    rod(m.inox, at(a, .042), at(b, .042), .093, 4, .132);
    rod(m.silver, at(a, 1.04), at(b, 1.04), .057, 8);
    for (let i = 0; i < n; i++) {
      const p: Point = [a[0]+(b[0]-a[0])*(i+.5)/n, a[1]+(b[1]-a[1])*(i+.5)/n];
      rod(m.inox, at(p, .069), at(p, 1.033), .043);
    }
  }
  function build() {
    for (const batch of batches.values()) batch.flush();
    return site.group();
  }
  return { ...site, m, font, stock, rod, box, slab, disc, deck, orb, rail, build };
}

export type Arcade = ReturnType<typeof arcade>;
