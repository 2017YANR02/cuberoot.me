import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, counterclockwise, front, length, localFace, offsetPoint, onFace, panel, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import { heritageFinish } from './space-bund-heritage-finish';
import type { MaterialFactory } from './space-shanghai-geometry';
import { regentGlass } from './space-shanghai-glass';
import type { Vec3 } from './space-state';

export const seq = (length: number) => Array.from({ length }, (_, i) => i);
export const pair = [-1, 1];
export const tau = 2 * Math.PI;
export const ring = (plan: Plan, d: number) => {
  const closed = [plan[plan.length-1], ...plan, plan[0]];
  return plan.map((_,i) => offsetPoint(closed,i+1,d));
};
// Match the structural centres to a surveyed street edge. Store the
// cumulative dimensions in drawing units until the final conversion.
export function axisCentres(width: number, spans: number[]) {
  const scale = width / spans.reduce((a,b) => a+b,0);
  let axis = 0;
  return spans.map(span => {
    const x = (axis + span/2)*scale - width/2;
    axis += span;
    return x;
  });
}
export const shift = (f: Face, x: number, z = 0): Face => (u, y, v = 0) => f(u + x, y, v + z);
export const turn = (f: Face, x: number, z: number, angle: number): Face => {
  const rotated = localFace(x, z, angle);
  return (u, y, v) => f(...rotated(u, y, v));
};
type Mat = THREE.Material;
type Finish = Parameters<typeof heritageFinish>[1];

// Work in each of the five surveyed planes. An arch, its masonry and the
// glazing bars share a spring line even for very shallow segmental heads.
export function arch(w: number, top: number, rise: number) {
  const radius = w * w / (8 * rise) + rise / 2;
  const cy = top - radius, half = Math.asin(Math.min(1, w / (2 * radius)));
  const point = (t: number, offset = 0): Point => {
    const a = (2 * t - 1) * half;
    return [(radius + offset) * Math.sin(a), cy + (radius + offset) * Math.cos(a)];
  };
  const at = (x: number) => cy + Math.sqrt(Math.max(0, radius * radius - x * x));
  return { point, at };
}

export type Opening = { x: number; w: number; rise?: number };

export function threeKit(lots: Lot, material: MaterialFactory, font: Font) {
  const { g, outline, finish, group } = block('Three on the Bund', [-1216, 1926], lots, material);
  g.group.position.y = -.44;
  // The short chamfer carries the tower. Keep it at index 3 even when
  // re-exporting the source polygon with a different start or winding.
  const lot = counterclockwise(outline(178408816)).reverse();
  if (lot.length !== 5) throw new Error('Expected five edges at Three on the Bund');
  const widths = lot.map((a,i) => length(a,lot[(i+1)%lot.length]));
  const start = (widths.indexOf(Math.min(...widths)) + 2) % lot.length;
  const plan = [...lot.slice(start), ...lot.slice(0,start)];
  const sides = plan.map((a, i) => {
    const b = plan[(i + 1) % plan.length];
    return { f: front(b, a), w: length(a, b) };
  });
  const paint = (role: Finish, name: string, color: number, metal: number, rough: number, glow: number) =>
    heritageFinish(finish(name, color, metal, rough, glow), role);
  const m = {
    stone: paint('ashlar', 'wall courses', 0xaca9a8, .03, .84, .051),
    granite: paint('granite', 'granite piers', 0xa8a29e, .05, .77, .064),
    trim: paint('trim', 'mouldings', 0xbdb8b3, .035, .74, .068),
    bead: paint('trim', 'light edges', 0xd0ccc6, .04, .69, .088),
    reveal: paint('trim', 'splayed reveals', 0x746d68, .032, .85, .03),
    shaft: paint('column', 'Ionic shafts', 0xc3b8ae, .027, .82, .084),
    plinth: paint('granite', 'rose granite plinth', 0xa09485, .07, .7, .04),
    dome: paint('bronze', 'cupola wash', 0x8d714d, .55, .46, 1.54),
    shade: finish('deep rebates', 0x413b36, .04, .91, .023),
    iron: finish('wrought iron', 0x29292c, .38, .48, .04),
    sash: finish('bronze glazing bars', 0x3d342c, .37, .48, .038),
    copper: paint('bronze', 'aged copper', 0x786d62, .46, .51, .099),
    brass: finish('brushed brass', 0xd6a054, .56, .36, .48),
    gilt: finish('illuminated inscriptions', 0xffdb96, .23, .37, 1.67),
    lamp: finish('warm white lamps', 0xffd598, .05, .36, 2.55),
    glass: paint('window', 'steel casements', 0x313944, .19, .29, .037),
    sky: paint('window', 'reflected sky', 0x435463, .16, .32, .06),
    lit: paint('window', 'supper rooms', 0x685b51, .19, .32, .42),
    shop: paint('display', 'jewellery displays', 0x443c37, .16, .38, .29),
    clear: regentGlass(finish('clear plate glass', 0x8da5b3, .11, .173, .019)),
    roof: paint('slate', 'roof coping', 0x766e62, .22, .58, .03),
    timber: paint('wood', 'walnut tables', 0x775332, .04, .62, .098),
    deck: paint('deck', 'teak deck', 0x906d51, .04, .81, .075),
    linen: finish('folded parasols', 0xe8ddc8, .03, .86, .107),
    leaves: finish('terrace planting', 0x53653c, .015, .94, .047),
  };
  const sheets = new Map<Mat, { xyz: number[]; uv: number[] }>();
  function tri(a: Vec3, b: Vec3, c: Vec3, mat: Mat, ua: Point, ub: Point, uc: Point) {
    let batch = sheets.get(mat);
    if (!batch) { batch = { xyz: [], uv: [] }; sheets.set(mat, batch); }
    batch.xyz.push(...a, ...b, ...c);
    batch.uv.push(...ua, ...ub, ...uc);
  }
  const quad = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, mat: Mat) => {
    tri(a, b, c, mat, [0, 0], [1, 0], [1, 1]);
    tri(c, d, a, mat, [1, 1], [0, 1], [0, 0]);
  };
  // A rectangle facing the street. Many fittings are flush with a pane or
  // sunk in stone. Give just their visible edges thickness.
  function relief(f: Face, x: number, y: number, z: number, w: number, h: number, d: number, mat: Mat, lampY?: number) {
    const l = x - w / 2, r = x + w / 2, lo = y - h / 2, hi = y + h / 2;
    const a = f(l, lo, z), b = f(r, lo, z), c = f(r, hi, z), e = f(l, hi, z);
    if (lampY === undefined) quad(a, b, c, e, mat);
    else {
      // Drive a single fan of light across the recessed and projecting
      // courses with signed offsets from the sconce (heritageFinish).
      const ul = 256 - w / 2, ur = 256 + w / 2, vl = 256 + lo - lampY, vh = 256 + hi - lampY;
      tri(a,b,c,mat,[ul,vl],[ur,vl],[ur,vh]);
      tri(c,e,a,mat,[ur,vh],[ul,vh],[ul,vl]);
    }
    if (!d) return;
    const a1 = f(l, lo, z - d), b1 = f(r, lo, z - d), c1 = f(r, hi, z - d), e1 = f(l, hi, z - d);
    quad(a1, b1, b, a, mat);
    quad(b1, c1, c, b, mat);
    quad(c1, e1, e, c, mat);
    quad(e1, a1, a, e, mat);
  }
  const strip = (f: Face, x: number, y: number, z: number, w: number, h: number, mat: Mat, lampY?: number) =>
    relief(f, x, y, z, w, h, 0, mat, lampY);
  const box = (f: Face, x: number, y: number, z: number, w: number, h: number, d: number, mat: Mat) =>
    panel(g, f, [w, h, d], [x, y, z], mat);
  const round = (p: Vec3, bottomRadius: number, height: number, mat: Mat, topRadius = bottomRadius, n = 12) =>
    g.add(new THREE.CylinderGeometry(topRadius, bottomRadius, height, n), mat, p);
  const bead = (p: Vec3, r: number, h: number, mat: Mat, n = 8) =>
    g.add(new THREE.SphereGeometry(1, n, Math.max(4, n / 2)).scale(r, h, r), mat, p);
  const lathe = (p: Vec3, profile: Plan, mat: Mat, n = 16) =>
    g.add(new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), n), mat, p);
  function section(f: Face, shape: Plan, z: number, depth: number, mat: Mat) {
    const path = new THREE.Shape(shape.map(([x, y]) => new THREE.Vector2(x, y)));
    onFace(g, f, new THREE.ExtrudeGeometry(path, { depth, bevelEnabled: false }).translate(0, 0, z - depth), mat);
  }
  // Circular, elliptical and segmental fillets share an extruded return.
  // A negative sweep reverses the winding, e.g. on a spiral end.
  function mould(f: Face, inside: Plan, outside: Plan, z: number, d: number, mat: Mat) {
    for (let i = 1; i < inside.length; i++) {
      const a = inside[i - 1], b = inside[i], c = outside[i], e = outside[i - 1];
      const p = f(...a, z), q = f(...b, z), r = f(...c, z), s = f(...e, z);
      quad(p, q, r, s, mat);
      if (d > 0) {
        quad(f(...a, z - d), f(...b, z - d), q, p, mat);
        quad(f(...c, z - d), f(...e, z - d), s, r, mat);
      }
    }
  }
  function oval(f: Face, x: number, y: number, z: number, rx: number, ry: number, band: number,
    mat: Mat, depth = 0, n = 12) {
    const ring = (r: number): Plan => seq(n + 1).map(i => [
      x + (rx + r) * Math.sin(i * tau / n), y + (ry + r) * Math.cos(i * tau / n),
    ]);
    mould(f, ring(0), ring(band), z, depth, mat);
  }
  function arc(f: Face, w: number, top: number, rise: number, offset: number, band: number,
    z: number, d: number, mat: Mat, n = 14) {
    const { point } = arch(w, top, rise);
    const contour = (dr: number) => seq(n + 1).map(i => point(i / n, dr));
    mould(f, contour(offset), contour(offset + band), z, d, mat);
  }
  // The vertical reveals and soffits run all the way to the glazing. Leave
  // the bottom open on the entrance bays so the stone threshold can continue.
  function opening(f: Face, w: number, lo: number, top: number, rise: number, cap: number,
    depth: number, glass?: Mat, lining = m.reveal, n = 12, soffit = true) {
    const a = w / 2, h = top - rise;
    quad(f(-a,lo,-depth),f(-a,h,-depth),f(-a,h),f(-a,lo),lining);
    quad(f(a,lo),f(a,h),f(a,h,-depth),f(a,lo,-depth),lining);
    if (lo > .15) quad(f(-a,lo), f(a,lo), f(a,lo,-depth), f(-a,lo,-depth), lining);
    // Glaze the entire opening behind the masonry. One continuous pane
    // keeps the curtains and interior glow coherent across an arched head.
    // A thin dark backing sits another 18 mm behind the glass to preserve
    // room depth at the oblique river views. Lit panes still show through it.
    if (glass) {
      strip(f, 0, (top + lo) / 2, -depth - .018, Math.max(.04, w - .08),
        Math.max(.04, top - lo - .08), m.shade);
      strip(f, 0, (top + lo) / 2, -depth, w, top - lo, glass);
    }
    if (!rise) {
      quad(f(-a,h,-depth), f(a,h,-depth), f(a,h), f(-a,h), lining);
      if (cap > top) strip(f, 0, (cap + top) / 2, 0, w, cap - top, m.stone);
      return;
    }
    const { point } = arch(w, top, rise);
    for (const i of seq(n)) {
      const p = point(i / n), q = point((i + 1) / n);
      quad(f(...p), f(...q), f(q[0],cap), f(p[0],cap), m.granite);
      if (soffit) quad(f(...p,-depth), f(...q,-depth), f(...q), f(...p), lining);
    }
  }
  function infill(f: Face, span: number, slots: Opening[], lo: number, hi: number, mat = m.stone) {
    let left = -span / 2;
    const fill = (right: number) => {
      if (right < left - .001) throw new Error('Overlapping Union Building openings');
      if (right > left + .001) strip(f, (left + right) / 2, (lo + hi) / 2, 0, right - left, hi - lo, mat);
    };
    for (const { x, w } of slots) {
      fill(x - w / 2);
      left = x + w / 2;
    }
    fill(span / 2);
  }
  // Projected ornament and glazing lattice. This limits fine lines to two
  // triangles per segment while preserving the outline from oblique views.
  function stroke(f: Face, points: Plan, z: number, width: number, mat: Mat) {
    const offsets = points.map(([x, y], i) => {
      const a = points[Math.max(0, i - 1)], b = points[Math.min(points.length - 1, i + 1)];
      const r = width / (2 * length(a, b));
      const dx = (a[1] - b[1]) * r, dy = (b[0] - a[0]) * r;
      return [f(x - dx, y - dy, z), f(x + dx, y + dy, z)];
    });
    for (let i = 1; i < points.length; i++) {
      const a = offsets[i - 1], b = offsets[i];
      quad(a[0], b[0], b[1], a[1], mat);
    }
  }
  const glyphs = new Map<string, THREE.BufferGeometry>();
  // These inscriptions are printed on glass and metal, not channel letters.
  function ink(f: Face, text: string, x: number, y: number, z: number, w: number, h: number, mat: Mat, slant = 0) {
    let geo = glyphs.get(text);
    if (!geo) {
      for (const ch of text) if (!font.data.glyphs[ch]) throw new Error('Missing Union Building glyph ' + ch);
      geo = new THREE.ShapeGeometry(font.generateShapes(text, 1), 2).toNonIndexed();
      geo.computeBoundingBox();
      const size = geo.boundingBox!.getSize(new THREE.Vector3());
      geo.center().scale(1 / size.x, 1 / size.y, 1);
      glyphs.set(text, geo);
    }
    const p = geo.getAttribute('position');
    const xy = (i: number): Point => [x + w * p.getX(i) + slant * h * p.getY(i), y + h * p.getY(i)];
    for (let i = 0; i < p.count; i += 3) {
      const a = xy(i), b = xy(i + 1), c = xy(i + 2);
      const area = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
      if (area > 1e-7) tri(f(...a, z), f(...b, z), f(...c, z), mat, a, b, c);
    }
  }
  function complete() {
    for (const [mat, { xyz, uv }] of sheets) {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3));
      geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geometry.computeVertexNormals();
      g.add(geometry, mat);
    }
    for (const geo of glyphs.values()) geo.dispose();
    return group();
  }
  return { g, finish, sides, plan, m, quad, strip, relief, box, round, bead, lathe, section,
    mould, oval, arc, opening, infill, stroke, ink, complete };
}
export type Kit = ReturnType<typeof threeKit>;
