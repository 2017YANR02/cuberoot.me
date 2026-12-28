import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { heritageFinish } from './space-bund-heritage-finish';
import { block, localFace, panel, wordmark, type Face, type Lot, type Plan } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { displaySurface } from './space-shanghai-advert';
import { exteriorFinish } from './space-shanghai-finishes';
import type { MaterialFactory } from './space-shanghai-geometry';
import { regentGlass } from './space-shanghai-glass';
import { outlineLight } from './space-shanghai-outline-light';
import { wireNet } from './space-shanghai-tennis';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

export const pi = Math.PI, both = [-1, 1] as const;
export const grade = .21, lobby = grade + 4 * .166, mezz = lobby + 5.25;
export const roof = 23.45, pitch = 3.82, officeRow = 26;
export const office = roof + pitch * officeRow, eaves = roof + pitch * 33;
export const front = localFace(0, 0, 0), back = localFace(0, 0, pi);
export const right = localFace(0, 0, -pi / 2), left = localFace(0, 0, pi / 2);
export const faces = [front, right, back, left];

// Both polygons carry relation/12981302, so indexing by id alone loses a
// ring. Survey axes are the mean of the two long parallel tower edges.
// +z runs out to the central green, +x runs along the facade to Dongcheng Rd.
const bearing = Math.atan2(31.95, 18.25);
export const wings: Plan = [
  [18.36, -11.37], [27.22, -12.18], [30.64, 41.72], [-33.71, 44.69],
  [-35.47, 11.09], [-18.43, 9.89],
];
export const footprint: Plan = [
  [-18.43, -18.5], [18.36, -18.5], ...wings,
];

export function huanengKit(lots: Lot, material: MaterialFactory, font: Font) {
  const site = block('Huaneng Union Tower', [449.925, 1353.1], lots, material);
  const { g, finish } = site;
  const batch = (surface: THREE.Material) => new Members(g, surface);
  const m = {
    rose: batch(exteriorFinish(finish('Peach granite', 0xd1a794, .074, .54, .071), 'cladding')),
    trim: batch(exteriorFinish(finish('Pale coping', 0xe8dace, .121, .459, .155), 'cladding')),
    stripe: batch(finish('Warm reveals', 0xaa786c, .13, .45, .097)),
    blue: batch(curtain(finish('Bow windows', 0x3996ac, .288, .177, .001), 'laminate')),
    dark: batch(curtain(finish('Corner glazing', 0x3d6375, .312, .204, .001), 'crease')),
    film: batch(curtain(finish('Vision coating', 0x307e94, .322, .193, .001), 'pleat')),
    clear: batch(regentGlass(finish('Clear panels', 0xbfdfe6, .164, .135, .001))),
    teal: batch(finish('Ceramic frit', 0x226070, .357, .238, .108)),
    graphite: batch(finish('Shadow gaps', 0x253139, .224, .351, .176)),
    steel: batch(finish('Stainless steel', 0xc9ceca, .469, .271, .21)),
    lamp: batch(regentFinish(finish('Opal bulbs', 0xffefcf, .035, .27, 1.41), 'shade')),
    safety: batch(finish('Warning lamps', 0xe53821, .095, .312, .91)),
    wash: batch(outlineLight(finish('Crown wash', 0xffae4b, .053, .375, 1.75))),
    apron: batch(exteriorFinish(finish('Granite paving', 0xada9a0, .06, .687, .08), 'court')),
    black: batch(heritageFinish(finish('Basalt', 0x343338, .102, .25, .252), 'granite')),
    marble: batch(regentFinish(finish('Veined white stone', 0xf2f0ed, .048, .248, .67), 'calacatta')),
    russet: batch(regentFinish(finish('Polished rose stone', 0xc39984, .073, .25, .518), 'rose')),
    sand: batch(heritageFinish(finish('Ochre stone', 0xd4b991, .08, .294, .31), 'granite')),
    ivory: batch(regentFinish(finish('Ivory plaster', 0xf7f6f0, .039, .628, .51), 'solid')),
    ash: batch(heritageFinish(finish('Maple', 0xe6c58b, .047, .445, .352), 'wood')),
    wood: batch(heritageFinish(finish('Teak', 0xae632f, .065, .401, .305), 'wood')),
    brass: batch(heritageFinish(finish('Gilded bronze', 0xe1b05a, .372, .309, .52), 'bronze')),
    hide: batch(finish('Espresso leather', 0x523629, .025, .409, .239)),
    rug: batch(regentFinish(finish('Carpet tiles', 0x948a78, .015, .923, .488), 'cloth')),
    turf: batch(regentFinish(finish('Pitch', 0x218362, .018, .882, .37), 'cloth')),
    leaf: batch(finish('Foliage', 0x668646, .038, .668, .187)),
    net: batch(wireNet(finish('Goal mesh', 0x3a4d46, .091, .639, .136))),
    led: batch(displaySurface(finish('Media panel', 0x377c92, .105, .258, .001))),
  };
  for (const item of [m.rose, m.trim, m.stripe, m.steel, m.teal, m.leaf, m.ivory, m.brass, m.graphite, m.hide, m.wash]) {
    item.material.side = THREE.DoubleSide;
  }
  m.wash.material.opacity = .784;

  function box(mat: Members, x: number, y: number, z: number, w: number, h: number, d: number, yaw = 0) {
    if (yaw) g.add(new THREE.BoxGeometry(w, h, d).rotateY(-yaw), mat.material, [x, y, z]);
    else g.box([w, h, d], [x, y, z], mat.material);
  }
  function rect(mat: Members, face: Face, u: number, y: number, d: number, w: number, h: number, depth: number) {
    panel(g, face, [w, h, depth], [u, y, d], mat.material);
  }
  function slab(mat: Members, points: Plan, y: number, height: number, holes?: Plan[]) {
    g.extrude({ points, holes }, y, height, mat.material);
  }
  function drum(mat: Members, x: number, y: number, z: number, r: number, h: number, base = r, n = 16) {
    g.add(new THREE.CylinderGeometry(r, base, h, n), mat.material, [x, y, z]);
  }
  function globe(mat: Members, x: number, y: number, z: number, a: number, b: number, c: number) {
    g.add(new THREE.SphereGeometry(1, 9, 5).scale(a, b, c), mat.material, [x, y, z]);
  }
  function sign(mat: Members, face: Face, text: string, u: number, y: number, d: number, w: number, h: number) {
    wordmark(g, face, font, text, [u, y, d], w, h, mat.material,
      { depth: h * .123, weight: 0, spacing: .092, curveSegments: 1 });
  }
  // One UV unit per office light bay, including the shallow cylindrical bow.
  function pane(mat: Members, face: Face, a: number, b: number, y: number, top: number, d: number,
    u = 0, v = 0, cols = 1, rows = 1) {
    mat.quad(face(b, y, d), face(b, top, d), face(a, top, d), face(a, y, d), u + cols, v, u, v + rows);
  }
  function plant(x: number, y: number, z: number, scale = 1) {
    drum(m.marble, x, y + .24 * scale, z, .29 * scale, .48 * scale, .212 * scale, 10);
    drum(m.black, x, y + .487 * scale, z, .261 * scale, .032 * scale, .252 * scale, 10);
    for (let i = 0; i < 17; i++) {
      const a = i * 2.399 + x * .3, r = .49 - .018 * i;
      const p = (t: number, side: number, h: number): Vec3 => [
        x + scale * (Math.cos(a) * r * t - Math.sin(a) * side),
        y + scale * h,
        z + scale * (Math.sin(a) * r * t + Math.cos(a) * side),
      ];
      const height = .817 + i * .043;
      const foot = p(.07, 0, .48), mid = p(.62, 0, height + .043), tip = p(1, 0, height - .227 + .013 * i);
      for (const side of both) {
        const edge = p(.574, .064 * side, height), end = p(.86, .042 * side, height - .107 + i * .009);
        const root = p(.26, .029 * side, height * .611 + .177);
        m.leaf.triangle(foot, root, mid);
        m.leaf.triangle(mid, root, edge);
        m.leaf.triangle(mid, edge, end);
        m.leaf.triangle(mid, end, tip);
      }
    }
  }
  function group() {
    for (const part of Object.values(m)) part.flush();
    const result = site.group();
    for (const child of result.children as THREE.Mesh[]) {
      // Regent finishes read exposure and local lamp contribution from UV,
      // not the default box UVs. Preserve the alternating turf pile direction.
      const mat = child.material;
      if (mat === m.marble.material || mat === m.russet.material || mat === m.rug.material || mat === m.ivory.material
          || mat === m.lamp.material || mat === m.turf.material) {
        const { position, normal, uv } = child.geometry.attributes;
        for (let i = 0; i < position.count; i++) {
          const u = position.getX(i), v = position.getZ(i), h = position.getY(i);
          if (mat === m.turf.material) {
            const pile = Math.cos((u - normal.getX(i) * .01) * pi / 2.3);
            uv.setXY(i, .897 + .095 * pile, .012);
          } else if (mat === m.ivory.material) {
            uv.setXY(i, .976, normal.getY(i) < -.65 ? .117 : .036);
          } else {
            const stone = mat === m.marble.material || mat === m.russet.material;
            const spill = h < mezz ? Math.exp(-.035 * (u * u + (v - 33.723) ** 2)) : 0;
            uv.setXY(i, stone ? .949 : .924, (stone ? .073 : .032) + spill * .221);
          }
        }
      }
      child.geometry.rotateY(-bearing);
      if (child.material === m.net.material) child.castShadow = false;
    }
    return result;
  }
  return { g, m, box, rect, slab, drum, globe, sign, pane, plant, group };
}

export type Kit = ReturnType<typeof huanengKit>;
