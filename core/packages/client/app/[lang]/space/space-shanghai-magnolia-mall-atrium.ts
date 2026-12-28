import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import {
  between, front, length, localFace, panel, planPoint, ribbon, type Face, type Plan, type Point,
} from './space-shanghai-block';
import { closed, fillet, mullion, pillar, print, rail, shift, shopGlass, skin, truss, xyz, type Mall } from './space-shanghai-magnolia-mall-kit';
import { hall, innerNorth, innerSouth, innerVoid, L1, L2, L3, LG1, LG2, lobby, roof } from './space-shanghai-magnolia-mall-plan';
import type { Vec3 } from './space-state';

// On plan, the skylight sweeps around the NE corner of the tower. The
// blue-green roof and the interior balustrades follow separate curves.
function barrelVault({ g, m }: Mall): Plan {
  const rows: Vec3[][] = [];
  for (let i = 0; i <= 24; i++) {
    const t = 6.8 + 66 * i / 24, a = t - 20;
    const u = 28.4 - .017 * a * a + .000109 * a * a * a;
    const w = 6.5 + (6.2 + 3 * i / 24) * Math.sqrt(1 - (i / 12 - 1) ** 8);
    const row = Array.from({ length: 9 }, (_, j) => {
      const v = j / 4 - 1;
      const west = Math.min(v, 0) * 3.74 * Math.exp(-((t - 59) ** 2) / 94);
      return lobby(u + w * v + west, roof + .54 + 3.1 * (1 - v * v), -t);
    });
    rows.push(row);
    for (let k = 1; k < row.length; k++) {
      truss(g, row[k - 1], row[k], .145, m.porcelain, .234);
      if (i > 0) {
        const last = rows[i - 1];
        if ((i + k) % 2) truss(g, last[k - 1], row[k], .078, m.steel);
        else truss(g, last[k], row[k - 1], .078, m.steel);
      }
    }
    if (i > 0) {
      ribbon(g, rows[i - 1], row, m.canopy);
      for (let k = 0; k <= 8; k += 2) truss(g, rows[i - 1][k], row[k], .075, m.steel);
    }
  }
  const footprint = (r: Vec3): Point => [r[0], r[2]];
  const edge = [...rows.map(row => footprint(row[0])), ...rows.slice().reverse().map(row => footprint(row[8]))];
  for (const row of [rows[0], rows[24]]) {
    ribbon(g, row, row.map(p => xyz(footprint(p), roof + .52)), m.canopy);
    for (let k = 1; k < row.length - 1; k++) truss(g, row[k], xyz(footprint(row[k]), roof + .46), .104, m.steel);
  }
  fillet(g, closed(edge), roof - 1.21, roof + .56, -.1, .29, m.porcelain, true);
  skin(g, closed(edge).reverse(), roof - 1.04, roof - .95, m.amber, .115);
  return edge;
}

// One 13.2 m escalator module, registered to the top and bottom landings.
// The same kit fits the eastern atrium and the external sunken court.
export function escalator(s: Mall, y: number, next: number, flight: Face) {
  const { g, m } = s;
  const rise = next - y, steps = Math.round(rise / .17), width = 1.18;
  const at = (run: number, h: number, side: number): Vec3 => flight(run, y + h, side);
  const track = (d: number): Vec3[] => {
    const vertices: Vec3[] = [at(0, 0, d), at(1.25, 0, d)];
    for (let i = 1; i <= steps; i++) {
      vertices.push(at(1.25 + (i - 1) * 10.7 / steps, rise * i / steps, d),
        at(1.25 + i * 10.7 / steps, rise * i / steps, d));
    }
    vertices.push(at(13.2, rise, d));
    return vertices;
  };
  ribbon(g, track(-width / 2), track(width / 2), m.frame);
  for (let i = 0; i < steps; i++) {
    const run = 1.25 + i * 10.7 / steps, h = (i + 1) * rise / steps + .003;
    ribbon(g, [at(run, h, -.577), at(run + .026, h, -.577)],
      [at(run, h, .577), at(run + .026, h, .577)], m.bronze);
  }
  const profile = (d: number, h: number): Vec3[] => [
    at(0, h, d), at(1.25, h, d), at(11.95, rise + h, d), at(13.2, rise + h, d),
  ];
  ribbon(g, profile(.818, -.79), profile(-.818, -.79), m.aluminium);
  for (const sign of [-1, 1]) {
    const a = profile(sign * .766, -.79), b = profile(sign * .766, .154);
    if (sign === 1) ribbon(g, b, a, m.aluminium);
    else ribbon(g, a, b, m.aluminium);
    const top = profile(sign * .716, 1.054);
    ribbon(g, profile(sign * .716, .136), top, m.clear);
    for (const [h, size, ink] of [[.086, .261, m.steel], [1.054, .094, m.frame], [.235, .03, m.amber]] as const) {
      const curve = profile(sign * .716, h);
      for (let i = 1; i < curve.length; i++) truss(g, curve[i - 1], curve[i], size, ink);
    }
    for (const i of [0, 3]) g.beam(top[i], b[i], .108, m.frame);
  }
}

function balustrades(s: Mall, y: number) {
  const { g, m } = s;
  skin(g, closed(innerVoid), y - .984, y - .063, m.porcelain, .021);
  for (const line of [innerSouth, innerNorth]) {
    rail(s, shift(line, -.116), y);
    fillet(g, line, y - .94, y - .87, -.005, .064, m.amber);
    skin(g, line, y - .172, y - .14, m.steel, .032);
  }
  for (const u of [20.4, 33.6]) {
    const line = (t: number) => hall(u + Math.sign(u - 27) * .116, t);
    // At L3 only the up escalator reaches each side of the void.
    rail(s, [line(21), line(y === L3 && u < 27 ? 24.53 : 22.59)], y);
    rail(s, [line(y === L3 && u > 27 ? 24.47 : 26.41), line(28)], y);
  }
}

// Recessed displays behind clear glass. Use actual shelves, books and
// ceramic vessels so the parallax survives a close walk down the gallery.
export function display({ g, m }: Mall, f: Face, y: number, w: number, h: number, variant: number) {
  const line = (d: number, half = w / 2): Plan => [planPoint(f, half, d), planPoint(f, -half, d)];
  const palette = [m.wood, m.indigo, m.clay, m.jade, m.bronze, m.porcelain];
  const [a, b] = line(.02), [c, d] = line(-1.41);
  skin(g, [a, c, d, b], y, y + h, variant % 2 ? m.wood : m.marble);
  skin(g, [a, b], y + .14, y + h, m.clear);
  fillet(g, line(0), y, y + .18, -1.411, .09, m.frame);
  fillet(g, line(0), y + h - .075, y + h, -1.408, .08, m.amber);
  for (const sign of [-1, 1]) mullion(g, f, sign * w * .28, .058, 0, .066, y + .172, y + h, m.bronze);
  const half = Math.min(2.99, w * .337);
  for (let tier = 0; tier < 2; tier++) {
    const top = y + .738 + tier * .996;
    fillet(g, line(0, half), top - .147, top, -1.409, -.452, m.bronze);
    skin(g, line(-.441, half), top - .123, top - .081, m.white);
    if ((tier + variant) % 2) {
      for (let i = -9; i < 10; i++) {
        const u = half * i / 10, shade = Math.abs(i + variant + tier);
        const edge = (k: number) => planPoint(f, u + k * half * .047, -.632 - .06 * (shade % 2));
        skin(g, [edge(1), edge(-1)], top, top + .302 + .058 * (shade % 5), palette[shade % palette.length]);
      }
    } else {
      for (let i = -1; i <= 1; i++) {
        const large = (variant + i) % 2 === 0, r = large ? .238 : .178;
        const profile = [[.75, 0], [1.13, .21], [.48, .38], [.49, large ? .68 : .46]];
        const geo = new THREE.LatheGeometry(profile.map(([w, h]) => new THREE.Vector2(r * w, h)), 6);
        g.add(geo, palette[(variant + i + 1) % palette.length], f(half * .673 * i, top, -.803));
      }
    }
  }
}

function galleryShops(s: Mall) {
  const { g, m } = s;
  // The invisible rear of each display faces the back-of-house service
  // zone. Leave the approach from the south vestibule clear to the bend.
  const line = (points: Plan) => points.map(([u, t]) => hall(u, t));
  const salon = line([[7.9, .9], [7.9, 4.4], [10.3, 8.3], [21.5, 8.3], [28, 6.6], [36.3, 8.3],
    [40.1, 13.2], [42.5, 23], [41.2, 33.8], [36.4, 42.6], [28.7, 51.3],
    [20, 58.2], [11.7, 67.4], [2.6, 73.5], [-6.5, 74.2], [-13.2, 70.7], [-15.5, 64.2],
    [-13.2, 55.8], [-6.4, 48.8], [2.3, 40], [8.7, 32.6], [11.2, 24.1], [10.1, 19],
    [7.8, 16.2], [.7, 14.2], [-7.2, 12.4], [-9.6, 8.9], [-9.6, .45]]);
  for (const [index, y] of [LG2, LG1, L1, L2, L3].entries()) {
    const pitch = index < 2 ? 5.1 : 6;
    const line = index === 2 ? salon : [...salon.slice(3, -4), hall(3, 7.3), ...salon.slice(3, 4)];
    fillet(g, line, y + pitch - 1.83, y + pitch - 1.1, -.022, .137, m.frame);
    skin(g, line, y + pitch - 1.817, y + pitch - 1.774, m.amber, .153);
    for (let i = 1; i < line.length; i++) {
      const a = line[i - 1], b = line[i], w = length(a, b), f = front(a, b);
      mullion(g, f, w / 2, .166, -.038, .163, y, y + pitch - 1.064, m.steel);
      const showcase = y === L1 ? [3, 6, 8, 12, 15, 18, 21, 24, 25, 27].includes(i) : i % 5 === (index + 3) % 5;
      if (showcase && w > 4.2) display(s, f, y, w, pitch - 1.791, i + index);
      else shopGlass(g, [a, b], y, y + pitch - 1.057, (i + index) % 2 ? m.shop : m.boutique, index);
    }
  }
  for (const [u, t] of [[12.9, 12.4], [37.2, 13.6], [38.4, 31], [30.5, 44.2], [17.1, 56.5],
    [1, 69.7], [-11.6, 62.5], [-4.65, 51.7], [10.3, 36.8], [15.8, 24.1]]) {
    const p = hall(u, t);
    pillar(g, p, LG2, roof - 1, 1.035, m.aluminium);
    for (const y of [LG2, LG1, L1, L2, L3]) {
      pillar(g, p, y, y + .23, 1.097, m.bronze);
      pillar(g, p, y + .23, y + .279, 1.075, m.amber);
    }
  }
}

// Direction boards identify the five public levels without inventing
// tenant names. The entrance sign points into the right-hand gallery.
function wayfinding({ g, m }: Mall, font: Font) {
  const floor = ['LG2', 'LG1', 'L1', 'L2', 'L3'];
  for (const [index, y] of [LG2, LG1, L1, L2, L3].entries()) {
    const f = localFace(...hall(15.8, 24.1), Math.atan2(4.8, 22.3) - .79);
    panel(g, f, [1.036, .85, .12], [0, y + 2.211, .493], m.frame);
    panel(g, f, [.995, .03, .014], [0, y + 1.83, .555], m.amber);
    print(g, f, font, floor[index], [0, y + 2.231, .568], index < 2 ? .84 : .551, .351, m.white);
  }
  for (const x of [-1.18, 1.18]) panel(g, lobby, [.037, 1.363, .037], [x, 4.501, -7.96], m.steel);
  panel(g, lobby, [3.31, .879, .211], [0, 3.415, -7.96], m.frame);
  print(g, lobby, font, 'L1', [-.926, 3.412, -7.835], .56, .404, m.white);
  panel(g, lobby, [1.29, .059, .038], [.484, 3.414, -7.824], m.white);
  for (const sign of [-1, 1]) g.beam(lobby(.884, 3.414 + sign * .227, -7.818),
    lobby(1.131, 3.414, -7.818), .061, m.white);
}

// Fan-shaped strips of the suspended ceiling. Use strips with a real
// shadow gap instead of a patterned texture on the adjacent stone.
function ceiling(s: Mall) {
  const { g, m } = s;
  for (const h of [L2 - 1.12, L3 - 1.12]) for (const line of [innerNorth, innerSouth]) {
    const b = shift(line, -4.1);
    ribbon(g, b.map(p => xyz(p, h + .033)), line.map(p => xyz(p, h + .033)), m.basalt);
    for (let i = 1; i < line.length; i++) {
      const count = Math.ceil(length(line[i - 1], line[i]) / .71);
      for (let k = 0; k < count; k++) {
        const a1 = between(line[i - 1], line[i], k / count), b1 = between(b[i - 1], b[i], k / count);
        const a2 = between(line[i - 1], line[i], (k + .36) / count), b2 = between(b[i - 1], b[i], (k + .36) / count);
        const slat = k === 0 && i % 3 === 0 ? m.amber : k % 2 ? m.steel : m.frame;
        ribbon(g, [xyz(a1, h), xyz(b1, h)], [xyz(a2, h), xyz(b2, h)], slat);
      }
    }
  }
}

// Three transparent LED drops below the vault. Stylised petal lighting
// stands in for the changing campaign images, without loading any media.
function lightScreens({ g, m }: Mall) {
  for (const [i, u] of [13.4, 16.6, 19.8].entries()) {
    const t = 42.55, bottom = 7.5 + Math.abs(i - 1) * .94, height = 6.7;
    skin(g, [hall(u + 1.34, t), hall(u - 1.34, t)], bottom, bottom + height, m.canopy);
    for (const sign of [-1, 1]) {
      const x = u + sign * 1.34;
      g.beam(lobby(x, bottom, -t), lobby(x, bottom + height, -t), .065, m.frame);
      g.beam(lobby(x, bottom + height, -t), lobby(x, 21.75 - 3.1 * ((x - 21.01) / 14.32) ** 2, -t), .036, m.steel);
      const line = (offset: number) => Array.from({ length: 18 }, (_, k): Vec3 => {
        const p = k / 17;
        const wave = Math.sin(p * Math.PI) * (.956 + .2 * Math.sin(p * 6 + i));
        return lobby(u + sign * (wave + offset), bottom + .62 + p * 5.45, -t + .034);
      });
      const a = line(0), b = line(.134);
      ribbon(g, a, b, sign === 1 ? m.amber : m.jade);
    }
    for (const h of [bottom, bottom + height]) g.beam(lobby(u - 1.34, h, -t), lobby(u + 1.34, h, -t), .128, m.frame);
  }
}

function sittingArea({ g, m }: Mall) {
  for (const [u, t, y] of [[3, 10, L1], [29, 9.4, L1], [1, 69, L2], [28, 9.4, L3], [15.3, 16.4, LG1]]) {
    const p = hall(u, t);
    g.add(new THREE.CylinderGeometry(1.54, 1.43, .36, 16), m.basalt, xyz(p, y + .18));
    g.add(new THREE.CylinderGeometry(1.61, 1.61, .097, 16), m.wood, xyz(p, y + .403));
    g.add(new THREE.CylinderGeometry(.824, .697, .365, 14), m.bronze, xyz(p, y + .632));
    for (let k = 0; k < 11; k++) {
      const a = k * 2.399;
      const leaf = new THREE.OctahedronGeometry(.309).scale(.77, 1.48, .4).rotateX(.65).rotateY(a);
      g.add(leaf, k % 2 ? m.leaf : m.hedge, lobby(u + Math.sin(a) * .48, y + 1.016, -t + Math.cos(a) * .48));
    }
  }
}

export function galleries(s: Mall, outer: Plan, font: Font) {
  const { g, m } = s;
  const light = barrelVault(s);
  // The ground slot is smaller than the below-grade halls. Their floors
  // continue *under* the plaza, connecting to recessed displays on both sides.
  g.extrude({ points: outer }, LG2 - .38, .38, m.floor);
  for (const y of [LG1, L1, L2, L3]) {
    g.extrude({ points: outer, holes: [innerVoid] }, y - 1.06, 1.06, m.floor);
    balustrades(s, y);
  }
  g.extrude({ points: outer, holes: [light] }, roof - 1.06, 1.06, m.aluminium);
  // Hold the travel direction of each shaft constant on successive floors.
  // Alternating it would superimpose two landings and leave no headroom.
  for (const [i, lo] of [LG2, LG1, L1, L2].entries()) {
    for (const [t, direction] of [[23.54, 1], [25.46, -1]]) {
      const start = 27 - 6.6 * direction;
      escalator(s, lo, [LG1, L1, L2, L3][i], (u, y, d = 0) => lobby(start + direction * u, y, -t + d * direction));
    }
  }
  galleryShops(s);
  wayfinding(s, font);
  ceiling(s);
  lightScreens(s);
  sittingArea(s);
}
