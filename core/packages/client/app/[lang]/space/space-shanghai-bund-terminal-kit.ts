import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, localFace, panel, type Lot, type Plan, type Point } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import type { MaterialFactory } from './space-shanghai-geometry';
import { architecturalGlass, regentGlass } from './space-shanghai-glass';
import { galleryLight } from './space-shanghai-jinmao-light';
import { plantMaterial } from './space-shanghai-planting';
import { towerGlass } from './space-shanghai-tower-glass';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// X follows the long edge of the glass observation building, perpendicular
// to Taiping Road. Positive Z faces the river. Elevations are above the
// site's footing, with 13 m from the garden to the first occupied deck.
export const park = .21, hall = park + 13, salons = hall + 4.8, loft = salons + 4.15;
export const belly = park + 10.54;
export const pair = [-1, 1] as const;
export const firstFlight = { x: -29, z: -5, run: 8.4, rise: 4.8, steps: 28 };
export const lastFlight = { x: -18, z: -5, run: 7.2, rise: 4.15, steps: 24 };
export const entryFlight = { x: 1.7, run: 22.68, steps: 72 };
export const landing = entryFlight.x - entryFlight.run;
export const trackHeight = 25.29;
export const booths: Plan = [
  [-24.4,3.13],[-19.7,4.192],[-15,4.52],[-10.3,4.24],[-5.6,3.631],[-.9,2.573],[3.8,1.24],
];
export const rect = (left: number, right: number, back: number, front: number): Plan =>
  [[left, back], [right, back], [right, front], [left, front]];

export function terminalKit(lots: Lot, material: MaterialFactory, font: Font) {
  const bearing = -25.2 * Math.PI / 180;
  const c = Math.cos(bearing), s = Math.sin(bearing);
  // The OSM ring has useful asymmetric shoulders but the outline is wider
  // than the architect's dimensions and the stored 12 m height is a default.
  const survey = lots.get('way/656626139')!.points.map<Point>(([x,z]) => [x*c+z*s, z*c-x*s]);
  const range = (i: number) => {
    const axis = survey.map(p => p[i]);
    const min = Math.min(...axis), max = Math.max(...axis);
    return { mid: (max+min)/2, size: max-min };
  };
  const u = range(0), v = range(1);
  const anchor: Point = [u.mid*c-v.mid*s, u.mid*s+v.mid*c];
  const site = block('North Bund Water Drop', anchor, lots, material);
  const { g, finish } = site;
  const outline = survey.map<Point>(([x,z]) => [82*(x-u.mid)/u.size, 31*(z-v.mid)/v.size]);
  if (Math.hypot(outline[0][0]-outline.at(-1)![0], outline[0][1]-outline.at(-1)![1]) < .01) outline.pop();
  const luminous = finish('hall pendants', 0xffe7bc, .081, .34, 1.49);
  galleryLight(luminous);
  const m = {
    skin: towerGlass(finish('blue insulating panes', 0x436789, .37, .157, .001), true),
    glass: architecturalGlass(finish('atrium enclosure', 0x5e919c, .34, .155, .001)),
    clear: regentGlass(finish('balustrades', 0x9cbfbd, .09, .105, .001)),
    cap: finish('blue spandrel panels', 0x456982, .343, .217, .114),
    gasket: finish('pressure caps', 0x223441, .52, .312, .073),
    steel: finish('tubular frames', 0xafbec2, .424, .379, .186),
    silver: finish('machined collars', 0xbec9ce, .754, .243, .213),
    dark: finish('powder coating', 0x222729, .41, .385, .092),
    under: finish('luminous belly', 0xa6d0d6, .335, .256, .921),
    cool: galleryLight(finish('opal fittings', 0xd2f7ff, .134, .225, 1.6)),
    stone: exteriorFinish(finish('entry paving', 0xb4b1a5, .078, .638, .079), 'court'),
    marble: exteriorFinish(finish('travertine', 0xd7cbb7, .127, .32, .18), 'marble'),
    wood: exteriorFinish(finish('oak flooring', 0x977054, .058, .485, .19), 'timber'),
    walnut: finish('walnut', 0x5d3725, .083, .397, .177),
    gold: finish('champagne trim', 0xd7ae73, .613, .289, .241),
    ivory: finish('satin plaster', 0xe5dbca, .046, .537, .255),
    linen: finish('damask', 0xf3ecdb, .03, .729, .218),
    velvet: finish('claret velvet', 0x8a3235, .04, .764, .215),
    ocean: finish('deep blue upholstery', 0x254953, .049, .713, .247),
    lamp: luminous,
    grass: bedding(finish('lawn', 0x7b9b4b, .013, .846, .067)),
    hedge: bedding(finish('evergreen beds', 0x456332, .014, .857, .075)),
    leaf: plantMaterial(finish('summer leaves', 0xffffff, 0, .81, .017)),
    bark: finish('garden trunks', 0x614638, .037, .878, .058),
  };
  m.cap.side = THREE.DoubleSide;
  const strips = new Map<THREE.Material, Members>();
  function batch(mat: THREE.Material) {
    let b = strips.get(mat);
    if (!b) { b = new Members(g, mat); strips.set(mat, b); }
    return b;
  }
  function rod(a: Vec3, b: Vec3, width: number, mat: THREE.Material, facets = 4, depth = width) {
    batch(mat).strut(a, b, width, facets, depth);
  }
  function slab(points: Plan, top: number, thickness: number, mat: THREE.Material, holes?: Plan[]) {
    g.extrude({ points, holes }, top-thickness, thickness, mat);
  }
  function drum(x: number, y: number, z: number, r: number, h: number, mat: THREE.Material, n = 16, top = r) {
    g.add(new THREE.CylinderGeometry(top, r, h, n), mat, [x, y+h/2, z]);
  }
  function pane(a: Point, b: Point, base: number, h: number, mat = m.clear) {
    batch(mat).quad([a[0], base, a[1]], [a[0], base+h, a[1]], [b[0], base+h, b[1]], [b[0], base, b[1]],
      0, base, Math.hypot(b[0]-a[0], b[1]-a[1]), base+h);
  }
  function rail(a: Vec3, b: Vec3, hand = m.silver, h = 1.09, spacing = 1.56) {
    const at = (t: number, dy: number): Vec3 => [
      a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t+dy, a[2]+(b[2]-a[2])*t,
    ];
    const len = Math.hypot(a[0]-b[0], a[2]-b[2]);
    const count = Math.max(1, Math.ceil(len/spacing));
    batch(m.clear).quad(at(0,.08), at(0,h-.05), at(1,h-.05), at(1,.08), 0, 0, len, h);
    rod(at(0,.071), at(1,.071), .077, m.steel);
    rod(at(0,h), at(1,h), .069, hand, 8);
    for (let j = 0; j <= count; j++) {
      const t = .037/len + j/count*(1-.074/len);
      rod(at(t,.008), at(t,h), .042, m.silver);
    }
  }
  function wall(a: Point, b: Point, y: number, h: number, mat: THREE.Material, width = .114) {
    const [dx, dz] = [b[0]-a[0], b[1]-a[1]], length = Math.hypot(dx, dz);
    const face = localFace(a[0], a[1], Math.atan2(dz,dx));
    panel(g, face, [length,h,width], [length/2,y+h/2,0], mat);
  }
  function group() {
    for (const b of strips.values()) b.flush();
    const root = site.group();
    for (const child of root.children as THREE.Mesh[]) child.geometry.rotateY(-bearing);
    return root;
  }
  return { g, m, font, outline, batch, rod, slab, drum, pane, rail, wall, group };
}

export type Terminal = ReturnType<typeof terminalKit>;
