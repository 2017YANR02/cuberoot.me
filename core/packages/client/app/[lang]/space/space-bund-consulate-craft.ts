import * as THREE from 'three';
import { block, localFace, onFace, panel, removeCollinearCaps, type Face, type Lot, type Point } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';
import { consulateFinish, consulateHeading } from './space-bund-consulate-finish';

export const heading = consulateHeading;
export const west = -20.84, east = 20.89, north = -10.89, south = 9.35;
export const eastBay = 7.68, loggia = 12.81, portico = -13.23, tower = -13.69;
export const westBay = -.764, westDepth = .948;
export const street = localFace(0, north, Math.PI);
export const river = localFace(0, south, 0);
export const gallery = localFace(0, loggia, 0);
export const westFace = localFace(west, 0, Math.PI / 2);
export const eastFace = localFace(east, 0, -Math.PI / 2);

export const both = [-1, 1];
export const each = (n: number) => Array.from({ length: n }, (_, i) => i);
export type Mat = THREE.Material;
export type Workshop = ReturnType<typeof workshop>;
export function relocate(face: Face, u: number, d = 0): Face {
  return (x, y, z = 0) => face(x + u, y, z + d);
}

export function arc(x: number, y: number, r: number, rise: number, n = 14): Point[] {
  return each(n + 1).map(i => [x - r * Math.cos(Math.PI * i / n), y + rise * Math.sin(Math.PI * i / n)]);
}

// Build in the façade's orthogonal frame. Bake the one horizontal rotation
// into the meshes so the site anchor remains editable in metres in Blender.
export function workshop(lots: Lot, material: MaterialFactory) {
  const { g, finish, group } = block('Russian Consulate', [-1207, 850], lots, material);
  function paint(role: Parameters<typeof consulateFinish>[1], name: string, color: number,
    metal = .04, rough = .79, light = .034) {
    return consulateFinish(finish(name, color, metal, rough, light), role);
  }
  const m = {
    facade: paint('stucco', 'mineral plaster', 0xe1e1dd, .01, .93, .036),
    base: paint('base', 'rusticated base', 0xbebbb2, .015, .92, .036),
    stone: paint('carving', 'carved stone', 0xd2cfc7, .03, .77),
    light: paint('carving', 'lime edging', 0xf0efea, .016, .73, .052),
    gray: paint('carving', 'sills and dressings', 0xb0aa9f, .037, .82, .032),
    joint: paint('carving', 'shadow gap', 0x776e61, .014, .92, .017),
    recess: finish('deep reveals', 0x37332e, .012, .94, .012),
    frame: paint('oak', 'stained oak', 0x754834, .151, .59, .058),
    dark: paint('iron', 'ironwork', 0x2d3534, .56, .48, .031),
    lead: paint('iron', 'rainwater goods', 0x736c61, .47, .53, .051),
    accent: finish('gilt relief', 0xf5be4d, .51, .33, .9),
    tile: paint('pantiles', 'terracotta courses', 0x9b4639, .102, .576, .055),
    edge: paint('cupola', 'ridge caps', 0x883c30, .198, .468, .064),
    copper: paint('cupola', 'copper cladding', 0x68554c, .49, .409, .086),
    seam: paint('iron', 'standing seams', 0x96776a, .45, .39, .119),
    bulbs: finish('grazing lamps', 0xffdfaa, .04, .42, 2.32),
    glass: [
      paint('sash', 'mirrored sky', 0x425661, .242, .307, .028),
      paint('sash', 'shaded panes', 0x2c3740, .251, .279, .039),
      paint('sash', 'drawn sheers', 0x68675f, .178, .418, .32),
      paint('sash', 'warm panes', 0x755e4e, .163, .416, .51),
    ],
  };
  const box = (f: Face, x: number, y: number, z: number, width: number, height: number, depth: number, mat: Mat) =>
    panel(g, f, [width, height, depth], [x, y, z], mat);
  const rod = (f: Face, a: Vec3, b: Vec3, w: number, mat: Mat, d = w, round = false) =>
    g.beam(f(...a), f(...b), w, mat, d, round);
  const lathe = (f: Face, x: number, z: number, lower: number, upper: number,
    r: number, mat: Mat, r1 = r, segments = 14) =>
    g.add(new THREE.CylinderGeometry(r1, r, upper - lower, segments), mat, f(x, (upper + lower) * .5, z));
  const ball = (f: Face, x: number, y: number, z: number, rx: number, ry: number, rz: number, mat: Mat) =>
    onFace(g, f, new THREE.SphereGeometry(1, 9, 6).scale(rx, ry, rz).translate(x, y, z), mat);
  function slab(f: Face, outline: Point[], z: number, depth: number, mat: Mat) {
    const points = outline.map(([u, v]) => new THREE.Vector2(u, v));
    const shape = new THREE.Shape(points);
    const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
    removeCollinearCaps(geo);
    onFace(g, f, geo.translate(0, 0, z), mat);
  }
  function cornice(f: Face, x: number, y: number, z: number, w: number, scale = 1, dentils = false) {
    for (const [dy, h, d, material] of [
      [-.265, .16, .115, m.stone], [-.147, .076, .178, m.gray], [-.064, .092, .244, m.light],
      [.013, .052, .261, m.joint], [.087, .096, .328, m.gray], [.18, .097, .432, m.light],
      [.252, .047, .457, m.lead],
    ] as const) {
      box(f, x, y + dy * scale, z + (d - .186) * scale / 2, w + 2 * d * scale,
        h * scale, (d + .186) * scale, material);
    }
    if (dentils) {
      const count = Math.max(1, Math.floor(w / (.32 * scale)));
      for (const i of each(count)) box(f, x + w * ((i + .5) / count - .5), y - .237 * scale,
        z + .156 * scale, .128 * scale, .183 * scale, .136 * scale, m.light);
    }
  }
  function ring(f: Face, x: number, spring: number, z: number, r: number, rise: number,
    width: number, d: number, mat: Mat, steps = 14) {
    slab(f, [...arc(x, spring, r, rise, steps), ...arc(x, spring, r + width, rise + width, steps).reverse()], z, d, mat);
  }
  function finishSite() {
    const result = group();
    for (const child of result.children as THREE.Mesh[]) {
      child.geometry.rotateY(-heading);
      child.geometry.computeBoundingSphere();
    }
    return result;
  }
  return { g, m, finish, paint, finishSite, box, rod, lathe, ball, slab, cornice, ring };
}
