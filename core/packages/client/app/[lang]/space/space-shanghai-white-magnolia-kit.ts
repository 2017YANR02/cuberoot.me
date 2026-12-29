import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, type Plan, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { architecturalGlass, regentGlass } from './space-shanghai-glass';
import { galleryLight } from './space-shanghai-jinmao-light';
import { outlineLight } from './space-shanghai-outline-light';
import type { Vec3 } from './space-state';

// Levels follow the elevation published by The Stage. Coordinates here are
// in the office grid. Only the completed mesh buffers turn to face the quay.
export const ground = .28;
export const soffit = 9.56;
// A 4.5 m module with taller transfer floors at the sky lobby and roof.
export const floor = (n: number) => n < 35 ? 4.5 * n : n === 35 ? 158 :
  n < 65 ? 163.8 + 4.5 * (n - 36) : 295.1;
export const office = floor(51);
export const ceiling = office + 3.12;
export const both = [-1, 1] as const;

// A shared grid keeps the entry trims and the authored tower aligned. The
// OSM ring also includes the paved forecourt, so its centre is off-axis.
export function magnoliaBearing(outline: Plan) {
  const extreme = (axis: 0 | 1, s: number) => outline.reduce((a, b) => s * a[axis] > s * b[axis] ? a : b);
  const sw = extreme(0, -1), se = extreme(1, 1), nw = extreme(1, -1), ne = extreme(0, 1);
  return Math.atan2(se[1] - sw[1] + ne[1] - nw[1], se[0] - sw[0] + ne[0] - nw[0]);
}

export function magnoliaPortal(ring: Plan) {
  return { half: -ring[6][0], z: ring[6][1] + .76, lintel: 3.73 };
}

export function magnoliaKit(site: ReturnType<typeof block>, font: Font) {
  const { g, finish } = site;
  const m = {
    unit: curtain(finish('Low E office units', 0x597b86, .34, .247, .001), 'ifc'),
    clear: regentGlass(finish('Clear vision panels', 0xaccbd5, .13, .14, .001)),
    canopy: architecturalGlass(finish('Laminated canopy', 0x6d9da5, .35, .19, .001)),
    rail: finish('Extruded silver', 0xadb8bd, .57, .31, .077),
    shade: finish('Light shelves', 0xd4ddd9, .45, .34, .086),
    frame: finish('Graphite fins', 0x35424b, .46, .31, .05),
    cove: finish('Vertical light channels', 0xe8dfc9, .28, .32, .92),
    crown: finish('Crown frit', 0x63686c, .47, .33, .114),
    edge: finish('Crown amber reflectors', 0xd8b48b, .43, .27, .614),
    amber: outlineLight(finish('Crown light wash', 0xffb665, .47, .27, .415)),
    gold: finish('Champagne letters', 0xc39147, .57, .24, .59),
    lamp: finish('Grazing light', 0xffd799, .09, .35, 2.51),
    roof: exteriorFinish(finish('Ventilation grilles', 0x45535e, .31, .46, .05), 'louvre'),
    metal: exteriorFinish(finish('Folded aluminium', 0xc9d0ce, .46, .33, .055), 'aluminium'),
    paving: exteriorFinish(finish('Granite setts', 0xaaa8a2, .03, .76, .052), 'promenade'),
    travertine: exteriorFinish(finish('Pearl floor', 0xded8c9, .10, .26, .09), 'marble'),
    stone: exteriorFinish(finish('Grey vein inlay', 0x988e81, .12, .26, .044), 'marble'),
    plaster: galleryLight(finish('Ivory plaster', 0xf3efe6, .035, .48, .14)),
    ceiling: exteriorFinish(finish('Suspended ceiling', 0xf1f3ee, .02, .7, .285), 'terrace'),
    tube: galleryLight(finish('Interior light strips', 0xffe5bc, .01, .29, 1.276)),
    charcoal: finish('Black porcelain', 0x23262b, .23, .32, .13),
    walnut: galleryLight(finish('Oak veneer', 0xb69371, .054, .46, .076)),
    fabric: finish('River blue upholstery', 0x315365, .022, .87, .17),
    carpet: exteriorFinish(finish('Office floor', 0x696d71, .045, .74, .19), 'terrace'),
    foliage: finish('Broad leaves', 0x477254, .012, .73, .15),
    opal: finish('Opal panels', 0xfff8e9, .079, .37, 1.12),
    stage: finish('Cobalt enamel', 0x0c4b9a, .20, .36, .74),
    stair: finish('Blue luminous glazing', 0x3ba8d2, .21, .23, 1.07),
  };
  const rod = (x: number, z: number, bottom: number, top: number, radius: number, mat: THREE.Material, n = 16, open = false) =>
    g.add(new THREE.CylinderGeometry(radius, radius, top - bottom, n, 1, open), mat, [x, (bottom + top) / 2, z]);
  const line = (a: Vec3, b: Vec3, width: number, mat: THREE.Material) =>
    g.beam(a, b, width, mat, width, true);

  function planter(x: number, z: number, y: number, scale = 1) {
    g.add(new THREE.CylinderGeometry(.39 * scale, .29 * scale, .61 * scale, 14), m.plaster, [x, y + .305 * scale, z]);
    rod(x, z, y + .6 * scale, y + .627 * scale, .365 * scale, m.charcoal, 14);
    const stem: Vec3 = [x, y + .61 * scale, z];
    for (let i = 0; i < 11; i++) {
      const angle = i * 2.4, reach = (.58 - .035 * i) * scale;
      const dx = Math.cos(angle), dz = Math.sin(angle);
      const height = y + (1.06 + .078 * i) * scale;
      const base: Vec3 = [x + .33 * reach * dx, height - .28 * scale, z + .33 * reach * dz];
      const p: Vec3 = [x + .68 * reach * dx, height, z + .68 * reach * dz];
      const tip: Vec3 = [x + reach * dx, height + (.015 * i - .11) * scale, z + reach * dz];
      g.beam(stem, base, .019 * scale, m.foliage);
      const leaf = new THREE.BufferGeometry();
      const [a, b, c] = p;
      const span = .084 * scale;
      leaf.setAttribute('position', new THREE.Float32BufferAttribute([
        ...base, a - dz * span, b - .04, c + dx * span, ...p, a + dz * span, b - .04, c - dx * span, ...tip,
      ], 3));
      leaf.setAttribute('uv', new THREE.Float32BufferAttribute([.5,0, 0,.6, .5,.6, 1,.6, .5,1], 2));
      leaf.setIndex([0,1,2, 1,4,2, 2,4,3, 0,2,3]);
      leaf.computeVertexNormals();
      g.add(leaf, m.foliage);
    }
  }
  m.foliage.side = THREE.DoubleSide;
  m.stair.side = THREE.DoubleSide;
  m.amber.opacity = .297;
  return { ...site, font, m, rod, line, planter };
}
export type Magnolia = ReturnType<typeof magnoliaKit>;

// 32 glazing modules per side, sampled from a concave middle, then a
// tangential turn around the projecting tip. The corner spans four modules.
// The same parameter controls floor plates, spandrels and the six crest rails.
export const bays = 128;
export function section(i: number, y: number): Point {
  const face = Math.floor((i + 16) / 32), u = i - face * 32;
  const t = Math.abs(u) / 12, a = (Math.abs(u) - 12) / 4, b = 1 - a;
  const curve = (p: number, q: number, r: number, s: number) =>
    b * b * b * p + 3 * b * b * a * q + 3 * b * a * a * r + a * a * a * s;
  const x = -Math.sign(u) * (t <= 1 ? 18.5 * t : curve(18.5, 20.8, 22.94, 24.32));
  const z = t <= 1 ? 23.8 + 1.95 * t * t : curve(25.75, 26.235, 25.7, 24.32);
  const scale = y <= 155 ? 1 - .17 * ((155 - y) / 136) ** 2 : 1 - .117 * ((y - 155) / 165) ** 2;
  switch ((face % 4 + 4) % 4) {
    case 0: return [x * scale, z * scale];
    case 1: return [-z * scale, x * scale];
    case 2: return [-x * scale, -z * scale];
    default: return [z * scale, -x * scale];
  }
}

export function plate(y: number): Plan {
  return Array.from({ length: bays }, (_, i) => section(i, y));
}
export function atHeight([x, z]: Point, y: number): Vec3 {
  return [x, y, z];
}
export function loop(path: Vec3[]) {
  return [...path, path[0]];
}

// Applied graphics are planar. A typeface can place three successive
// points on the same curve tangent, which would otherwise become a sliver
// when the 320 m high lettering is rounded to the export's float precision.
export function printFace(font: Font, text: string, width: number, height: number) {
  const face = new THREE.ShapeGeometry(font.generateShapes(text, 1), 3);
  face.computeBoundingBox();
  const bounds = face.boundingBox!, size = bounds.getSize(new THREE.Vector3());
  const centre = bounds.getCenter(new THREE.Vector3());
  face.translate(-centre.x, -centre.y, 0).scale(width / size.x, height / size.y, 1);
  const p = face.getAttribute('position'), ids = face.getIndex()!, kept: number[] = [];
  for (let i = 0; i < ids.count; i += 3) {
    const a = ids.getX(i), b = ids.getX(i + 1), c = ids.getX(i + 2);
    const dx = p.getX(b) - p.getX(a), dy = p.getY(b) - p.getY(a);
    const vx = p.getX(c) - p.getX(a), vy = p.getY(c) - p.getY(a);
    if (Math.abs(dx * vy - dy * vx) > Math.max(1.3e-7, .000026 * Math.hypot(dx, dy, vx, vy))) kept.push(a, b, c);
  }
  face.setIndex(kept);
  return face;
}
