import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { heritageFinish } from './space-bund-heritage-finish';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { block, localFace, panel, wordmark, type Face, type Lot, type Plan } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { MaterialFactory } from './space-shanghai-geometry';
import { architecturalGlass, regentGlass } from './space-shanghai-glass';
import { outlineLight } from './space-shanghai-outline-light';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

export const pi = Math.PI;
export const both = [-1, 1] as const;
// Local x follows the long elevation on Lujiazui East Road. Looking into
// the west entrance, the bank is on the right and the escalators on the left.
export const south = localFace(0, 0, 0), west = localFace(0, 0, pi / 2);
export const north = localFace(0, 0, pi), east = localFace(0, 0, -pi / 2);
export const xEdge = 22.9, zEdge = 19.27;
export const street = .21, hall = .89, gallery = 4.53;
export const level = (n: number) => 8.76 + (n - 3) * 3.82 + (n > 28 ? 1.1 : 0);
export const office = level(33), roof = level(38), club = roof + .62;
export const reveal = 6.35, drumRadius = 15.43;
export const arc = (u: number) => Math.sqrt(drumRadius ** 2 - u ** 2);
export const arcBays = 10;
export const bayU = (i: number) => reveal * (i / arcBays * 2 - 1);
export const sides = [south, west, north, east].map((face, i) => {
  const long = i % 2 === 0;
  return { face, long, span: long ? xEdge : zEdge, depth: long ? zEdge : xEdge, offset: i * 40 };
});

export function merchantsKit(lots: Lot, material: MaterialFactory, font: Font) {
  const site = block('China Merchants Tower Shanghai', [522.45, 1540.35], lots, material);
  const { g, finish } = site;
  const [ne, , , nw] = site.outline(164972436);
  const yaw = Math.atan2(nw[1] - ne[1], ne[0] - nw[0]);
  const batch = (m: THREE.Material) => new Members(g, m);
  const m = {
    jade: batch(curtain(finish('Jade vision panels', 0x388e90, .38, .226, .001), 'laminate')),
    glass: batch(regentGlass(finish('Low iron glass', 0x97c6ca, .17, .145, .001))),
    shop: batch(architecturalGlass(finish('Canopy glazing', 0x427b8b, .237, .159, .001))),
    opaque: batch(finish('Teal shadow boxes', 0x284f59, .39, .31, .06)),
    silver: batch(exteriorFinish(finish('Silver cladding', 0xc8c8c5, .34, .32, .097), 'aluminium')),
    grey: batch(exteriorFinish(finish('Graphite spandrels', 0x535866, .318, .385, .062), 'aluminium')),
    vent: batch(exteriorFinish(finish('Plant screens', 0x57534f, .34, .327, .051), 'louvre')),
    steel: batch(finish('Satin steel', 0xb8b9b6, .54, .271, .23)),
    strut: batch(finish('Spire trusses', 0xeee9d7, .31, .362, .445)),
    glow: batch(outlineLight(finish('Crown floodlighting', 0xffbf68, .13, .43, .81))),
    stone: batch(exteriorFinish(finish('Limestone', 0xe1dbca, .066, .54, .167), 'cladding')),
    paving: batch(exteriorFinish(finish('Paving', 0x98969a, .07, .64, .069), 'square')),
    black: batch(heritageFinish(finish('Nero marble', 0x383941, .12, .228, .187), 'granite')),
    cream: batch(exteriorFinish(finish('Ivory marble', 0xe2cfb5, .063, .258, .195), 'marble')),
    oak: batch(heritageFinish(finish('Quartered oak', 0xaa7048, .031, .534, .232), 'wood')),
    gold: batch(finish('Satin brass', 0xd59c42, .414, .325, .374)),
    ink: batch(finish('Black frames', 0x1b2128, .21, .347, .146)),
    white: batch(finish('Plaster', 0xf0ece4, .058, .475, .39)),
    light: batch(regentFinish(finish('Warm white lamps', 0xffebc7, .095, .275, 1.857), 'shade')),
    red: batch(finish('Crimson fascia', 0xce1f36, .113, .361, .693)),
    blue: batch(finish('Display glass', 0x2470a9, .083, .231, .823)),
    floor: batch(regentFinish(finish('Woven floor', 0x8e9aaf, .017, .893, .213), 'rug')),
    chair: batch(finish('Graphite mesh', 0x48515d, .047, .621, .178)),
    leather: batch(finish('Persimmon upholstery', 0xcb623e, .026, .471, .281)),
    leaf: batch(finish('Camellia', 0x39643b, .017, .748, .128)),
    shoot: batch(finish('New shoots', 0x87a941, .013, .761, .246)),
  };
  for (const mat of [m.leaf, m.shoot, m.glow, m.chair]) mat.material.side = THREE.DoubleSide;
  m.glow.material.opacity = .71;

  function box(mat: Members, x: number, y: number, z: number, w: number, h: number, d: number) {
    g.box([w, h, d], [x, y, z], mat.material);
  }
  function rect(mat: Members, f: Face, u: number, y: number, d: number, w: number, h: number, depth: number) {
    panel(g, f, [w, h, depth], [u, y, d], mat.material);
  }
  function slab(mat: Members, points: Plan, top: number, height: number) {
    g.extrude({ points }, top - height, height, mat.material);
  }
  function cylinder(mat: Members, x: number, y: number, z: number, r: number, h: number, n = 12, bottom = r) {
    g.add(new THREE.CylinderGeometry(r, bottom, h, n), mat.material, [x, y, z]);
  }
  function oval(mat: Members, x: number, y: number, z: number, a: number, b = a, c = a) {
    g.add(new THREE.SphereGeometry(1, 8, 5).scale(a, b, c), mat.material, [x, y, z]);
  }
  // Each pane gets a distinct room on the city's occupancy grid, including
  // bent central bays. Positive u reads left to right when outside.
  function pane(mat: Members, f: Face, l: number, r: number, low: number, high: number, d: number,
    col = 0, row = 0, bays = 1, rows = 1) {
    mat.quad(f(r, low, d), f(r, high, d), f(l, high, d), f(l, low, d),
      col + .018, row + .036, col + bays - .018, row + rows - .036);
  }
  function label(mat: Members, f: Face, text: string, at: Vec3, w: number, h: number, depth = .03) {
    wordmark(g, f, font, text, at, w, h, mat.material, { depth, weight: 0, spacing: .064, curveSegments: 2 });
  }
  function plant(x: number, y: number, z: number, scale = 1) {
    cylinder(m.white, x, y + .234 * scale, z, .259 * scale, .468 * scale, 10, .193 * scale);
    cylinder(m.ink, x, y + .47 * scale, z, .241 * scale, .02 * scale, 10);
    for (let i = 0; i < 15; i++) {
      const az = i * 2.39996 + x, co = Math.cos(az), si = Math.sin(az);
      const p = (r: number, h: number, w = 0): Vec3 =>
        [x + (co * r - si * w) * scale, y + h * scale, z + (si * r + co * w) * scale];
      const h = .827 + .034 * i, radius = .501 - .018 * i;
      const base = p(.051, .464), bend = p(radius * .61, h), tip = p(radius, h + i * .024 - .15);
      const mat = i % 3 ? m.leaf : m.shoot;
      for (const s of both) {
        const edge = p(radius * .62, h - .046, s * .082);
        mat.triangle(base, edge, bend);
        mat.triangle(bend, edge, tip);
      }
    }
  }
  function group() {
    for (const b of Object.values(m)) b.flush();
    const result = site.group();
    for (const mesh of result.children as THREE.Mesh[]) mesh.geometry.rotateY(yaw);
    return result;
  }
  return { g, m, box, rect, slab, cylinder, oval, pane, label, plant, group };
}
export type Merchants = ReturnType<typeof merchantsKit>;
