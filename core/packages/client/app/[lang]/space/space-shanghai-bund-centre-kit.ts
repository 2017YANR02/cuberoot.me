import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { heritageFinish } from './space-bund-heritage-finish';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { block, localFace, onFace, panel, wordmark, type Face, type Lot, type Plan } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { MaterialFactory } from './space-shanghai-geometry';
import { regentGlass } from './space-shanghai-glass';
import { outlineLight } from './space-shanghai-outline-light';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

export const pi = Math.PI;
export const signs = [-1, 1] as const;
export const floor = .21, podium = 21.45, pitch = 3.76;
export const officeRow = 32, officeFloor = podium + officeRow * pitch;
export const shoulder = podium + 34 * pitch;
export const north = localFace(0, 0, pi), south = localFace(0, 0, 0);
export const east = localFace(0, 0, -pi / 2), west = localFace(0, 0, pi / 2);
export const faces = [south, west, north, east];

// The tower and both wings use the same survey frame. Distances here are
// along the Guangdong Road facade and towards the Yan'an Road entrance.
export function centreKit(lots: Lot, material: MaterialFactory, font: Font) {
  const site = block('Bund Center Office Tower', [-1524, 2098.8], lots, material);
  const { g, finish } = site;
  const [nw, ne] = site.outline(10726438);
  const bearing = Math.atan2(ne[1] - nw[1], ne[0] - nw[0]);
  const batch = (mat: THREE.Material) => new Members(g, mat);
  const m = {
    facade: batch(exteriorFinish(finish('Pearl granite', 0xd1cec5, .075, .58, .047), 'cladding')),
    reveal: batch(finish('Recesses', 0x877f75, .13, .58, .049)),
    vision: batch(curtain(finish('Office glazing', 0x435361, .41, .206, .001), 'laminate')),
    glass: batch(regentGlass(finish('Clear glass', 0xc3deea, .19, .115, .001))),
    sash: batch(finish('Anodised sash', 0x526069, .45, .24, .087)),
    steel: batch(finish('Stainless trim', 0xb7b8b6, .64, .304, .13)),
    silver: batch(finish('Crown aluminium', 0xe0dfd8, .42, .34, .2)),
    wash: batch(outlineLight(finish('Crown amber wash', 0xff9c21, .015, .48, 1.185))),
    flood: batch(outlineLight(finish('Crown grazing light', 0xf7ba60, .121, .47, .419))),
    beacon: batch(finish('Tip lights', 0xf80b08, .084, .21, 2.08)),
    warm: batch(finish('Cove lamps', 0xffcc7d, .068, .26, 2.34)),
    lamp: batch(regentFinish(finish('Opal lamps', 0xffefce, .056, .33, 1.46), 'shade')),
    court: batch(exteriorFinish(finish('Arrival court', 0xbdbbb3, .056, .69, .071), 'court')),
    marble: batch(exteriorFinish(finish('Warm marble', 0xeadbc4, .12, .26, .2), 'marble')),
    black: batch(heritageFinish(finish('Black granite', 0x4b4744, .151, .196, .186), 'granite')),
    gold: batch(heritageFinish(finish('Champagne leaf', 0xe2bd7a, .328, .37, .54), 'bronze')),
    bronze: batch(heritageFinish(finish('Architectural bronze', 0xa46641, .4, .325, .34), 'bronze')),
    wood: batch(heritageFinish(finish('Walnut', 0x835537, .035, .51, .28), 'wood')),
    white: batch(finish('Ivory', 0xf7f0de, .034, .54, .43)),
    linen: batch(finish('Linen', 0xdac6a3, .012, .74, .41)),
    leather: batch(finish('Toffee upholstery', 0xc37439, .035, .54, .34)),
    carpet: batch(finish('Carpet', 0x636363, .009, .95, .25)),
    ink: batch(finish('Graphite', 0x242526, .11, .34, .22)),
    azure: batch(finish('Blue glass', 0x388fa8, .12, .27, .91)),
    amber: batch(finish('Maple glass', 0xea7225, .16, .28, .8)),
    jade: batch(finish('Jade glass', 0x38a158, .145, .286, .87)),
    leaf: batch(finish('Camellia', 0x415d32, .016, .76, .113)),
    bud: batch(finish('New growth', 0x8d9c41, .013, .79, .23)),
  };
  // Window reveals can be seen from both the open office and the street.
  for (const mat of [m.silver, m.wash, m.facade, m.reveal, m.sash, m.steel, m.leaf, m.bud]) {
    mat.material.side = THREE.DoubleSide;
  }
  m.flood.material.opacity = .648;
  function box(mat: Members, x: number, y: number, z: number, w: number, h: number, d: number, angle = 0) {
    if (angle) g.add(new THREE.BoxGeometry(w, h, d).rotateY(-angle), mat.material, [x, y, z]);
    else g.box([w, h, d], [x, y, z], mat.material);
  }
  function rect(mat: Members, f: Face, u: number, y: number, d: number, w: number, h: number, depth: number) {
    panel(g, f, [w, h, depth], [u, y, d], mat.material);
  }
  function slab(mat: Members, points: Plan, y: number, height: number) {
    g.extrude({points}, y, height, mat.material);
  }
  function drum(mat: Members, x: number, y: number, z: number, radius: number, h: number, bottom = radius, n = 12) {
    g.add(new THREE.CylinderGeometry(radius, bottom, h, n), mat.material, [x, y, z]);
  }
  function oval(mat: Members, x: number, y: number, z: number, rx: number, ry: number, rz: number, yaw = 0) {
    g.add(new THREE.SphereGeometry(1, 8, 5).scale(rx, ry, rz).rotateY(-yaw), mat.material, [x, y, z]);
  }
  // UV coordinates address the shared per-pane reflection and occupancy grid.
  function sheet(mat: Members, f: Face, left: number, right: number, bottom: number, top: number,
    d: number, col = 0, row = 0, bays = 1, rows = 1) {
    mat.quad(f(right, bottom, d), f(right, top, d), f(left, top, d), f(left, bottom, d),
      col + .016, row + .014, col + bays - .016, row + rows - .014);
  }
  function sign(mat: Members, f: Face, text: string, at: Vec3, width: number, height: number) {
    wordmark(g, f, font, text, at, width, height, mat.material,
      { depth: height * .103, weight: 0, spacing: .081, curveSegments: 2 });
  }
  function roundel(mat: Members, f: Face, u: number, y: number, d: number, r: number, depth: number) {
    onFace(g, f, new THREE.CylinderGeometry(r, r, depth, 40).rotateX(pi / 2).translate(u, y, d), mat.material);
  }
  function plant(x: number, y: number, z: number, scale: number) {
    drum(m.bronze, x, y + .236 * scale, z, .262 * scale, .469 * scale, .18 * scale, 10);
    drum(m.black, x, y + .481 * scale, z, .253 * scale, .034 * scale, .254 * scale, 10);
    for (let i = 0; i < 18; i++) {
      const a = 2.4 * i + x, r = .443 - i * .014, h = .785 + i * .034;
      const p = (d: number, top: number, side = 0): Vec3 => [
        x + scale * (Math.cos(a) * r * d - Math.sin(a) * side),
        y + scale * top, z + scale * (Math.sin(a) * r * d + Math.cos(a) * side),
      ];
      const mat = i % 3 ? m.leaf : m.bud;
      for (const s of signs) {
        const left = p(.629, h - .031, s * .069);
        mat.triangle(p(.07, .486), left, p(.544, h));
        mat.triangle(p(.544, h), left, p(1, h - .269 + i * .026));
      }
    }
  }
  function group() {
    for (const part of Object.values(m)) part.flush();
    const result = site.group();
    for (const child of result.children as THREE.Mesh[]) child.geometry.rotateY(-bearing);
    return result;
  }
  return { g, m, box, rect, drum, oval, slab, sheet, sign, roundel, plant, group };
}

export type Kit = ReturnType<typeof centreKit>;
