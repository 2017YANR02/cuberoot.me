import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, localFace, panel, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { exteriorFinish } from './space-shanghai-finishes';
import { regentGlass, architecturalGlass } from './space-shanghai-glass';
import { Members } from './space-shanghai-tower-members';
import { galleryLight } from './space-shanghai-jinmao-light';
import type { Vec3 } from './space-state';

// Existing root/133. Heights are finishes on the original steel perimeter
// rings, before the root's -0.65 m translation. Angles go east through south.
export const TAU = 2 * Math.PI, bay = TAU / 72, east = -.145, west = Math.PI + east;
export const lower = 259.325, main = 263.24, lid = 266.64;
export const centre: Point = [-365, 1280];
export const side = [-1, 1];
export type Finish = THREE.Material;

export const point = (a: number, r: number, y: number): Vec3 => [Math.cos(a) * r, y, Math.sin(a) * r];
export const plan = (a: number, r: number): Point => [Math.cos(a) * r, Math.sin(a) * r];
export const circle = (r: number, n = 72, [x, z]: Point = [0, 0]): Plan =>
  Array.from({ length: n }, (_, i): Point => [x + r * Math.cos(i * TAU / n), z + r * Math.sin(i * TAU / n)]);
export const facing = (a: number, [x, z]: Point): Face => localFace(x, z, a - Math.PI / 2);
export const around = (a: number, r: number, inward = false) => facing(a + (inward ? Math.PI : 0), plan(a, r));
export const shift = (f: Face, u: number, h: number, d = 0): Face =>
  (v, y, s = 0) => f(u + v, h + y, d + s);

export function skyKit(lots: Lot, material: MaterialFactory, font: Font, shell = false) {
  const site = block(shell ? 'Pearl sky enclosure' : 'Pearl upper galleries', centre, lots, material);
  const { g, finish } = site;
  const m = {
    pane: regentGlass(finish('ventilated windows', 0xabc7d4, .19, .14, .001)),
    floorGlass: architecturalGlass(finish('laminated deck', 0x8cb9ba, .13, .12, .001)),
    alloy: exteriorFinish(finish('silver cassette', 0xb4bbc2, .32, .36, .16), 'aluminium'),
    white: finish('porcelain enamel', 0xe1e0dc, .12, .42, .21),
    nickel: finish('satin nickel', 0x929da9, .59, .29, .19),
    chrome: finish('rail and point fixings', 0xd0d8da, .69, .22, .24),
    joint: finish('neoprene channel', 0x252d36, .12, .43, .12),
    granite: exteriorFinish(finish('gallery floor', 0x888482, .05, .53, .16), 'terrace'),
    warm: finish('timber and upholstery', 0x996645, .053, .47, .19),
    night: finish('graphite panelling', 0x122035, .27, .35, .15),
    blue: finish('sapphire lacquer', 0x174878, .22, .34, .29),
    teal: finish('azure lacquer', 0x387896, .23, .39, .25),
    ice: galleryLight(finish('edge strips', 0x93e7ff, .07, .26, 1.35)),
    lamp: galleryLight(finish('recessed opal', 0xffead0, .08, .32, 1.11)),
    screen: galleryLight(finish('backlit guide panels', 0xe5f5fe, .12, .35, .64)),
    cyan: galleryLight(finish('ice blue display', 0x3baced, .1, .26, .94)),
    pink: galleryLight(finish('fuchsia display', 0xff7795, .07, .29, .88)),
    mint: galleryLight(finish('turquoise display', 0x39d8bc, .087, .26, .88)),
    gold: galleryLight(finish('amber detail', 0xf4b451, .12, .31, .64)),
  };
  const strips = new Map<Finish, Members>();
  function batch(mat: Finish) {
    let b = strips.get(mat);
    if (!b) { b = new Members(g, mat); strips.set(mat, b); }
    return b;
  }
  const rod = (a: Vec3, b: Vec3, width: number, mat: Finish, facets = 4, depth = width) =>
    batch(mat).strut(a, b, width, facets, depth);
  const plate = (f: Face, mat: Finish, at: Vec3, size: Vec3) => panel(g, f, size, at, mat);
  const quad = (mat: Finish, p: Vec3, q: Vec3, r: Vec3, s: Vec3) =>
    batch(mat).quad(p, q, r, s, 0, 0, Math.hypot(s[0]-p[0], s[1]-p[1], s[2]-p[2]),
      Math.hypot(q[0]-p[0], q[1]-p[1], q[2]-p[2]));
  // Cross-section runs upwards on the exterior and inward on top.
  // Keep the original 72-chord seam at each existing perimeter ring.
  function profile(mat: Finish, section: Plan, count = 72, start = 0, end = TAU, origin: Point = [0, 0]) {
    const ring = (a: number) => section.map(([r, y]): Vec3 =>
      [origin[0] + r*Math.cos(a), y, origin[1] + r*Math.sin(a)]);
    let last = ring(start);
    for (let i = 1; i <= count; i++) {
      const next = ring(start + i / count * (end - start));
      for (let j = 1; j < section.length; j++) quad(mat, last[j-1], last[j], next[j], next[j-1]);
      last = next;
    }
  }
  function band(mat: Finish, r: number, y: number, width: number, height: number, n = 72) {
    const a = r - width / 2, b = r + width / 2, lo = y - height / 2, hi = y + height / 2;
    profile(mat, [[a, lo], [b, lo], [b, hi], [a, hi], [a, lo]], n);
  }
  function drum(mat: Finish, at: Vec3, r: number, h: number, n = 12, top = r) {
    g.add(new THREE.CylinderGeometry(top, r, h, n), mat, at);
  }
  // Printed legends are flat. Use the bundled outlines without bevels, so
  // glazing labels do not acquire deep side walls or cast thick shadows.
  function label(f: Face, text: string, at: Vec3, width: number, height: number, mat: Finish) {
    for (const c of text) if (!font.data.glyphs[c]) throw Error('Unknown Pearl legend glyph ' + c);
    const geo = new THREE.ShapeGeometry(font.generateShapes(text, 1), 3);
    geo.computeBoundingBox();
    const box = geo.boundingBox!, size = box.getSize(new THREE.Vector3());
    const scale = Math.min(width/size.x, height/size.y);
    geo.translate(-(box.max.x+box.min.x)/2, -(box.max.y+box.min.y)/2, 0);
    const pos = geo.getAttribute('position');
    for (let i = 0; i < pos.count; i++) pos.setXYZ(i,
      ...f(at[0]+pos.getX(i)*scale, at[1]+pos.getY(i)*scale, at[2]));
    // Earcut can leave tiny collinear wedges around typeface counters.
    // Keep only printable faces after moving the text to its final height.
    const ids = geo.getIndex()!.array, keep: number[] = [];
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    for (let i = 0; i < ids.length; i += 3) {
      a.fromBufferAttribute(pos,ids[i]);
      b.fromBufferAttribute(pos,ids[i+1]).sub(a);
      c.fromBufferAttribute(pos,ids[i+2]).sub(a);
      if (b.cross(c).lengthSq() > 1e-15) keep.push(ids[i], ids[i+1], ids[i+2]);
    }
    geo.setIndex(keep);
    geo.computeVertexNormals();
    g.add(geo, mat);
  }
  function group() {
    for (const b of strips.values()) b.flush();
    return site.group();
  }
  return { g, m, batch, rod, plate, quad, profile, band, drum, label, group };
}

export type Sky = ReturnType<typeof skyKit>;
