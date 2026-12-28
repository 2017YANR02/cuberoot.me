import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import {
  block, onFace, panel, removeCollinearCaps, wordmark, type Face, type Lot, type Point,
} from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { heritageFinish } from './space-bund-heritage-finish';

export const pair = [-1, 1];
export const half = 12.12, corner = 2.87, flat = half - corner, depth = 19.15;
export const chamfer = corner / Math.SQRT2;
export const first = 4.82, cornice = 13.55, eave = 16.91;
export const seq = (n: number) => Array.from({ length: n }, (_, i) => i);
export type Mat = THREE.Material;
export type Light = [x: number, width: number, sill: number, spring: number, rise?: number];
export type Kit = ReturnType<typeof yuanmingKit>;

// A circular segment also describes the shallow jack arches over the shop
// windows. Use the same spring line for the actual hole and its mouldings.
export function arc(x: number, y: number, halfWidth: number, rise: number, n = 16): Point[] {
  if (!rise) return [[x - halfWidth, y], [x + halfWidth, y]];
  const r = (halfWidth * halfWidth + rise * rise) / (2 * rise);
  const a = 2 * Math.atan(rise / halfWidth);
  return seq(n + 1).map(i => {
    const t = a * (2 * i / n - 1);
    return [x + r * Math.sin(t), y + rise - r * (1 - Math.cos(t))];
  });
}

// Cut the hole and the fanlight with identical chords. Otherwise the two
// discretisations leave narrow slits of sky around the rounded upper lights.
function springLine([x, w, , spring, rise = 0]: Light) {
  return arc(x, spring, w / 2, rise, rise > .4 ? 24 : 10);
}

export function aperture(light: Light): Point[] {
  const [x, w, sill] = light;
  return [[x - w / 2, sill], ...springLine(light), [x + w / 2, sill]];
}
export function moved(face: Face, x = 0, z = 0): Face {
  return (u, y, v = 0) => face(x + u, y, z + v);
}

// At 8–22 cm cap height some nearly straight glyph curves produce slivers
// below the 10 μm authoring weld. Simplify the contours before triangulating,
// so the caps and their returns keep exactly the same boundary.
function signContours(points: THREE.Vector2[]) {
  if (points[0].equals(points[points.length - 1])) points.pop();
  for (let i = points.length - 1; i >= 0 && points.length > 3; i--) {
    const a = points[(i + points.length - 1) % points.length], b = points[i], c = points[(i + 1) % points.length];
    const ab = b.clone().sub(a), bc = c.clone().sub(b);
    if (ab.dot(bc) >= 0 && Math.abs(ab.cross(bc)) <= .00042 * a.distanceTo(c)) points.splice(i, 1);
  }
  return points;
}

export function yuanmingKit(lots: Lot, factory: MaterialFactory, font: Font) {
  // The road tangent and the shared alley with Ampire determine the origin.
  const site = block('Yuanmingyuan Apartments', [-1465.102, 1110.578], lots, factory);
  const { g, finish } = site;
  g.group.position.y = -.44;
  const signs: Font = {
    ...font,
    generateShapes: (...args) => font.generateShapes(...args).map(original => {
      const paths = original.extractPoints(4);
      const result = new THREE.Shape(signContours(paths.shape));
      result.holes = paths.holes.map(points => new THREE.Path(signContours(points)));
      return result;
    }),
  };
  const m = {
    brick: heritageFinish(finish('Shanghai red facing brick', 0xae7058, .022, .86, .063), 'brick'),
    red: heritageFinish(finish('Rubbed brick arches', 0xb87455, .017, .84, .073), 'trim'),
    terra: heritageFinish(finish('Fired reliefs', 0x97543e, .016, .84, .047), 'trim'),
    joint: heritageFinish(finish('Recessed bands', 0x744835, .023, .81, .045), 'trim'),
    lime: heritageFinish(finish('Mineral render', 0xcdd0c9, .016, .9, .037), 'granite'),
    stone: heritageFinish(finish('Sandstone mouldings', 0xbab3a5, .033, .84, .071), 'trim'),
    capital: heritageFinish(finish('Ionic limestone', 0xd8cdb9, .025, .79, .079), 'column'),
    granite: heritageFinish(finish('Granite thresholds', 0x978d7c, .024, .79, .051), 'granite'),
    slate: heritageFinish(finish('Clay roof tiles', 0x9e654f, .03, .83, .035), 'slate'),
    zinc: heritageFinish(finish('Standing seam roofs', 0x787a82, .31, .59, .056), 'bronze'),
    iron: heritageFinish(finish('Cast iron downpipes', 0x444146, .38, .51, .043), 'bronze'),
    gold: heritageFinish(finish('Antique brass', 0xb67948, .51, .4, .079), 'bronze'),
    ink: finish('Raised lettering and recesses', 0x231f20, .23, .46, .04),
    timber: heritageFinish(finish('Oxide red casements', 0x70403b, .09, .58, .082), 'wood'),
    oak: heritageFinish(finish('Varnished mouldings', 0x8d5440, .071, .55, .074), 'wood'),
    glass: [
      heritageFinish(finish('Drawn blinds', 0x3b4b58, .16, .34, .042), 'window'),
      heritageFinish(finish('Dark rooms', 0x243541, .13, .32, .025), 'window'),
      heritageFinish(finish('Lamplit rooms', 0x514a42, .129, .39, .51), 'window'),
      heritageFinish(finish('Sky glass', 0x485761, .13, .33, .22), 'window'),
    ],
    display: heritageFinish(finish('Perfume windows', 0x554339, .14, .36, .59), 'display'),
    paint: heritageFinish(finish('Ivory transoms', 0xb0b19c, .044, .55, .107), 'trim'),
    black: finish('Lacquered door leaves', 0x313847, .19, .34, .18),
    lit: finish('Opal glass', 0xffeac3, .03, .32, 1.85),
    leaf: finish('Clipped leaves', 0x456239, .017, .78, .13),
    fern: finish('Hanging foliage', 0x778644, .022, .81, .14),
    violet: finish('Violet flowers', 0x916198, .035, .74, .19),
    rose: finish('Pink flowers', 0xd28589, .022, .7, .18),
    crust: finish('Bakery counter', 0xc3874b, .021, .66, .38),
  };
  const box = (f: Face, x: number, y: number, z: number, w: number, h: number, d: number, mat: Mat) =>
    panel(g, f, [w, h, d], [x, y, z], mat);
  const post = (f: Face, x: number, y: number, z: number, r: number, h: number, mat: Mat, top = r, n = 12) =>
    g.add(new THREE.CylinderGeometry(top, r, h, n), mat, f(x, y, z));
  const section = (f: Face, outline: Point[], z: number, d: number, mat: Mat, holes: Point[][] = []) => {
    // ExtrudeGeometry only corrects hole winding if it also flips the outer
    // path. Give each reveal its own inward-facing cheek on either approach.
    const ring = (path: Point[], clockwise: boolean) => {
      const points = path.map(([u, v]) => new THREE.Vector2(u, v));
      return THREE.ShapeUtils.isClockWise(points) === clockwise ? points : points.reverse();
    };
    const profile = new THREE.Shape(ring(outline, true));
    for (const hole of holes) profile.holes.push(new THREE.Path(ring(hole, false)));
    const geo = new THREE.ExtrudeGeometry(profile, { depth: d, bevelEnabled: false });
    removeCollinearCaps(geo);
    onFace(g, f, geo.translate(0, 0, z), mat);
  };
  const wall = (f: Face, left: number, right: number, lo: number, hi: number, mat: Mat, openings: Light[] = []) =>
    section(f, [[left, lo], [left, hi], [right, hi], [right, lo]], -.39, .39, mat, openings.map(aperture));
  const band = (f: Face, x: number, y: number, w: number, h: number, out: number, mat: Mat) =>
    box(f, x, y, (out - .14) / 2, w, h, out + .14, mat);
  function label(f: Face, str: string, x: number, y: number, z: number, w: number, h: number,
    mat: Mat, d = .016, spacing = .075) {
    if (d > .012) {
      wordmark(g, f, signs, str, [x, y, z], w, h, mat, { depth: d, spacing, weight: 0 });
      return;
    }
    // Painted names on canvas, joinery and small plaques have no extrusion.
    const geo = new THREE.ShapeGeometry(signs.generateShapes(str, 1));
    geo.computeBoundingBox();
    const bounds = geo.boundingBox!, centre = bounds.getCenter(new THREE.Vector3());
    const size = bounds.getSize(new THREE.Vector3());
    geo.translate(-centre.x, -centre.y, 0).scale(w / size.x, h / size.y, 1);
    // Keep the glyph's source normal when the small outlines are far from
    // the origin. Recomputing it there can flatten near-collinear strokes.
    const a = f(x - .01, y), b = f(x + .01, y);
    g.add(geo.rotateY(-Math.atan2(b[2] - a[2], b[0] - a[0])), mat, f(x, y, z + d));
  }

  // Use real splayed voussoirs where the masonry changes direction. The
  // ordinary courses are handled by the shared running bond material.
  function head(f: Face, [x, w, , y, rise = 0]: Light, h: number, count: number, spread: number, edge = true) {
    const inner = arc(x, y - .011, w / 2, rise, count);
    const outer = arc(x, y + h, w / 2 + spread, rise, count);
    if (!rise) {
      for (const i of seq(count + 1)) {
        inner[i] = [x + w * (i / count - .5), y - .011];
        outer[i] = [x + (w + 2 * spread) * (i / count - .5), y + h];
      }
    }
    for (const i of seq(count)) {
      const a = inner[i], b = inner[i + 1], c = outer[i], d = outer[i + 1];
      const step = (p: Point, q: Point): Point => [p[0] * .972 + q[0] * .028, p[1] * .972 + q[1] * .028];
      section(f, [step(a, b), step(c, d), step(d, c), step(b, a)], -.014, i % 2 ? .066 : .076,
        i % 5 === 1 ? m.terra : m.red);
    }
    if (edge) section(f, [...outer, ...outer.slice().reverse().map(([u, v]): Point => [u, v + .068])], -.018, .137, m.terra);
  }
  function sill(f: Face, [x, w, y]: Light, deep = false) {
    // Project the sill 12 mm above the rough opening. Flush tops would
    // put the stone and the inside of the brick reveal on the same plane.
    band(f, x, y - .043, w + .26, .11, .143, m.stone);
    band(f, x, y - .127, w + .16, .058, .086, m.joint);
    if (deep) band(f, x, y - .261, w + .104, .211, .065, m.brick);
  }
  function sash(f: Face, hole: Light, panes: number, light: number, attic = false, clear = false) {
    const [x, w, bottom, top, rise = 0] = hole;
    const h = top - bottom, y = (bottom + top) / 2;
    const small = attic || h < 1.55;
    if (!clear) box(f, x, y, -.28, w + .018, h + .02, .055, m.glass[light]);
    if (rise > .005) {
      const curve = springLine(hole);
      if (!clear) section(f, [[x - w / 2, top - .012], ...curve, [x + w / 2, top - .012]], -.311, .055, m.glass[light]);
      const inner = arc(x, top - .005, w / 2 - .061, rise * .955, curve.length - 1);
      const lip = arc(x, top, w / 2 + .011, rise + .009, curve.length - 1);
      section(f, [...lip, ...inner.reverse()], -.271, .11, m.timber);
      for (let i = 1; i < panes; i++) {
        const k = i / panes - .5, px = w * k;
        const r = (w * w * .25 + rise * rise) / (2 * rise);
        const l = rise - r + Math.sqrt(r * r - px * px);
        box(f, x + px, top + l * .5, -.225, .049, l + .02, .089, m.timber);
      }
    }
    for (const s of pair) box(f, x + s * (w / 2 - .037), y, -.211, .076, h, .106, m.timber);
    for (const p of [top - .04, bottom + .04]) box(f, x, p, -.201, w - .081, .079, .099, m.timber);
    for (let i = 1; i < panes; i++) box(f, x + w * (i / panes - .5), y, -.209, .064, h - .09, .097, m.timber);
    if (small) {
      if (h > .8) box(f, x, top - h * .322, -.207, w - .141, .033, .062, m.timber);
      return;
    }
    const cross = top - h * .317;
    box(f, x, cross, -.193, w - .064, .088, .111, m.timber);
    box(f, x, cross - .054, -.154, w - .131, .023, .065, m.oak);
    box(f, x, (bottom + cross) / 2, -.216, w - .109, .042, .083, m.timber);
    box(f, x, (cross + top) / 2, -.213, w - .128, .038, .072, m.timber);
    for (const i of seq(panes)) box(f, x + w * ((i + .5) / panes - .5), (cross + top) / 2,
      -.202, .031, top - cross - .082, .061, m.timber);
  }
  function drain(f: Face, x: number, height: number) {
    post(f, x, height / 2, .091, .054, height, m.iron);
    post(f, x, height - .148, .091, .061, .294, m.iron, .115);
    for (const y of [.32, 2.41, 4.58, 6.92, 9.02, 11.09, 13.27, 15.44]) {
      if (y >= height - .26) break;
      g.add(new THREE.CylinderGeometry(.067, .067, .087, 8, 1, true), m.iron, f(x, y, .091));
      box(f, x, y - .022, .035, .174, .027, .102, m.iron);
    }
  }
  function uplight(f: Face, x: number, y: number, z: number) {
    box(f, x, y + .04, z, .097, .097, .088, m.iron);
    onFace(g, f, new THREE.BoxGeometry(.228, .173, .115).rotateX(.485).translate(x, y + .158, z), m.iron);
    onFace(g, f, new THREE.BoxGeometry(.174, .015, .079).rotateX(.485).translate(x, y + .238, z + .042), m.lit);
  }
  return { ...site, m, box, post, section, wall, band, label, head, sill, sash, drain, uplight };
}
