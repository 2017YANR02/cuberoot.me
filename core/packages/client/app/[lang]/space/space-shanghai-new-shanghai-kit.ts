import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { heritageFinish } from './space-bund-heritage-finish';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { block, localFace, panel, wordmark, type Face, type Lot, type Plan } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { MaterialFactory } from './space-shanghai-geometry';
import { reflectivePool, regentGlass } from './space-shanghai-glass';
import { galleryLight } from './space-shanghai-jinmao-light';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Metres along the two shared returns of relation/12981304. Local +X faces
// Pudong South Road. The other frontage, +Z, looks down towards Yinzhou St.
export const pi = Math.PI, tau = 2 * pi;
export const signs = [-1, 1] as const;
export const frontDoor = localFace(0, 0, -pi / 2);
export const bearing = -Math.atan2(10.1, 19.5);
export const court = .21, lobby = court + 13 * .16, gallery = lobby + 6.46;
export const grid = (row: number) => 9.66 + row * 3.86;
export const podium = grid(6);
export const officeRow = 32, office = grid(officeRow) + .248, roomTop = office + 2.72;
export const club = 163.36, deck = court + 168;
// The mapped southern frontage ends short of the eastern end of the
// podium. Keep the upper floor, roof and angled return on one outline.
export const southReturn: Plan = [[11.2,18.705],[1.77,18.705],[1.77,21.875],[-37.24,21.875]];

export function newShanghaiKit(lots: Lot, material: MaterialFactory, font: Font) {
  const site = block('New Shanghai International Tower', [563.65, 1388.55], lots, material);
  const { g, finish } = site;
  const batch = (m: THREE.Material) => new Members(g, m);
  const m = {
    jade: batch(curtain(finish('Viracon green', 0x45768a, .34, .201, .001), 'laminate')),
    cool: batch(curtain(finish('Silver returns', 0x94aeb9, .491, .167, .001), 'crease')),
    clear: batch(regentGlass(finish('Vision glass', 0xb7dcd9, .205, .135, .001))),
    vent: batch(exteriorFinish(finish('Air slots', 0x42515b, .361, .43, .029), 'louvre')),
    alloy: batch(finish('Pressure caps', 0xc7cecd, .436, .279, .118)),
    dark: batch(finish('Weather seals', 0x33404a, .43, .312, .047)),
    chrome: batch(galleryLight(finish('Polished steel', 0xe6ebe8, .784, .091, .108))),
    nickel: batch(exteriorFinish(finish('Machinery enclosure', 0xb4b9b8, .39, .327, .135), 'aluminium')),
    satin: batch(heritageFinish(finish('Satin stainless steel', 0x849096, .659, .271, .278), 'bronze')),
    ashlar: batch(exteriorFinish(finish('Pearl granite', 0xd3cdc1, .066, .577, .102), 'cladding')),
    umber: batch(heritageFinish(finish('Brown granite', 0x766056, .114, .51, .108), 'granite')),
    paving: batch(exteriorFinish(finish('Forecourt paving', 0xada8a1, .081, .683, .076), 'court')),
    black: batch(heritageFinish(finish('Black granite', 0x41474d, .303, .093, .142), 'granite')),
    stone: batch(heritageFinish(finish('Warm granite', 0xdacdb2, .146, .225, .258), 'granite')),
    white: batch(galleryLight(finish('Porcelain', 0xf1eee5, .054, .489, .295))),
    walnut: batch(heritageFinish(finish('Veneer', 0x926e58, .066, .43, .279), 'wood')),
    maple: batch(heritageFinish(finish('Maple', 0xd7b27e, .037, .45, .271), 'wood')),
    ink: batch(finish('Graphite', 0x212429, .163, .468, .183)),
    felt: batch(galleryLight(finish('Felt', 0x96928e, .021, .927, .183))),
    navy: batch(finish('Indigo', 0x284664, .091, .396, .333)),
    red: batch(finish('Cinnabar', 0xa83227, .139, .472, .483)),
    brass: batch(heritageFinish(finish('Champagne brass', 0xd6b774, .376, .303, .354), 'bronze')),
    leaf: batch(finish('Laurel', 0x31583e, .03, .664, .161)),
    lime: batch(finish('New shoots', 0x75944a, .024, .683, .207)),
    lamp: batch(regentFinish(finish('Opal diffuser', 0xffefd6, .064, .283, 1.637), 'shade')),
    cove: batch(finish('Cove lights', 0xffc477, .115, .311, 2.176)),
    beacon: batch(finish('Red light', 0xfb351c, .11, .261, 2.126)),
    pool: batch(reflectivePool(finish('Entry ponds', 0x305c55, .242, .116, .005))),
  };
  for (const part of [m.chrome, m.navy, m.leaf, m.lime, m.dark, m.alloy, m.red, m.lamp]) {
    part.material.side = THREE.DoubleSide;
  }

  // Axis-aligned shop drawings use bounds. Furniture uses centre dimensions
  // in its own rotated frame. Batch the numerous little box faces directly.
  function fill(mat: Members, x: number, a: number, z: number, u: number, b: number, v: number) {
    mat.quad([x,a,z], [x,b,z], [u,b,z], [u,a,z]);
    mat.quad([u,a,v], [u,b,v], [x,b,v], [x,a,v]);
    mat.quad([x,a,v], [x,b,v], [x,b,z], [x,a,z]);
    mat.quad([u,a,z], [u,b,z], [u,b,v], [u,a,v]);
    mat.quad([x,b,z], [x,b,v], [u,b,v], [u,b,z]);
    mat.quad([x,a,v], [x,a,z], [u,a,z], [u,a,v]);
  }
  function box(mat: Members, x: number, y: number, z: number, w: number, h: number, d: number) {
    fill(mat, x - w/2, y - h/2, z - d/2, x + w/2, y + h/2, z + d/2);
  }
  function rect(mat: Members, face: Face, u: number, y: number, d: number, w: number, h: number, depth: number) {
    panel(g, face, [w, h, depth], [u, y, d], mat.material);
  }
  function slab(mat: Members, points: Plan, lo: number, hi: number, holes: Plan[] = []) {
    g.extrude({points, holes}, lo, hi - lo, mat.material);
  }
  function drum(mat: Members, x: number, y: number, z: number, r: number, h: number, foot = r, n = 16) {
    g.add(new THREE.CylinderGeometry(r, foot, h, n), mat.material, [x, y, z]);
  }
  // Annuli are independent inlays, bezels and light rings. XY/YZ planes
  // face the street or the room. A zero depth avoids invisible cap faces.
  function ring(mat: Members, x: number, y: number, z: number, r: number, w: number, n = 36, axis: 'x'|'y'|'z' = 'y', reverse = false) {
    const geo = new THREE.RingGeometry(r - w, r, n);
    if (axis === 'y') geo.rotateX(-pi / 2);
    if (axis === 'x') geo.rotateY(pi / 2);
    if (reverse) geo.rotateY(pi);
    g.add(geo, mat.material, [x, y, z]);
  }
  function label(mat: Members, f: Face, text: string, at: Vec3, width: number, height: number, depth = .032) {
    wordmark(g, f, font, text, at, width, height, mat.material,
      { depth, weight: 0, spacing: .071, curveSegments: 2 });
  }
  function build() {
    for (const part of Object.values(m)) part.flush();
    const group = site.group();
    // Keep authoring groups translation-only for the Blender boundary.
    for (const mesh of group.children as THREE.Mesh[]) mesh.geometry.rotateY(-bearing);
    return group;
  }
  return { g, m, box, fill, rect, slab, drum, ring, label, build };
}

export type Kit = ReturnType<typeof newShanghaiKit>;
