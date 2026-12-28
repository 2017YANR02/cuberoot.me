import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { between, block, front, length, onFace, panel, planPoint, ribbon, type Face, type Lot, type Point } from './space-shanghai-block';
import { heritageFinish } from './space-bund-heritage-finish';
import type { MaterialFactory } from './space-shanghai-geometry';
import { architecturalGlass } from './space-shanghai-glass';
import { galleryLight } from './space-shanghai-jinmao-light';
import type { Vec3 } from './space-state';

export type Mat = THREE.Material;
export type Kit = ReturnType<typeof somekhKit>;
export const pair = [-1, 1];
export const seq = (n: number) => Array.from({ length: n }, (_, i) => i);
export const wings = 9.04, bay = 4.43;
export const porch = 6.56, stepBack = 1.96;
export const deck = 18.28, terrace = 21.81, gallery = 25.22, roof = 29.07;
export const sconceHeight = 3.71;

export function somekhKit(lots: Lot, material: MaterialFactory, font: Font) {
  const { g, finish, outline, group } = block('Somekh Building', [-1476.45, 1051.35], lots, material);
  // The east wall faces Yuanmingyuan Road. Offset just the party wall
  // from the YWCA, and preserve the skew of both the alley and the rear.
  const plan = outline(11636786);
  const datum = -.44 - g.group.position.y;
  const south = between(plan[1], plan[0], .02 / length(plan[0], plan[1]));
  plan[2] = [plan[2][0] + south[0] - plan[1][0], plan[2][1] + south[1] - plan[1][1]];
  plan[1] = south;
  const half = length(plan[0], plan[1]) / 2;
  const face = (a: Point, b: Point): Face => {
    const f = front(a, b);
    return (x, y, z) => f(x, y + datum, z);
  };
  // Street and rear are centred. The alley starts at the front corner.
  const street = face(plan[0], plan[1]), rear = face(plan[2], plan[3]);
  const alleySpan = length(plan[3], plan[0]), backSpan = length(plan[2], plan[3]);
  const side = face(plan[3], plan[0]);
  const alley: Face = (x, y, z) => side(x - alleySpan / 2, y, z);

  const m = {
    plaster: heritageFinish(finish('lime render', 0xd2d2cf, .019, .86, .038), 'granite'),
    wall: heritageFinish(finish('ruled stucco', 0xcacbc9, .013, .87, .039), 'ashlar'),
    trim: heritageFinish(finish('pale cornices', 0xe7e4dd, .022, .74, .064), 'trim'),
    shade: heritageFinish(finish('plaster relief', 0xaaa9a7, .024, .84, .034), 'granite'),
    granite: heritageFinish(finish('grey granite', 0x909698, .054, .79, .024), 'granite'),
    joint: finish('reveals', 0x605c55, .045, .8, .046),
    iron: heritageFinish(finish('steel joinery', 0x242728, .4, .39, .024), 'bronze'),
    bronze: heritageFinish(finish('lettering', 0x695239, .59, .4, .083), 'bronze'),
    brass: heritageFinish(finish('brass', 0xc39555, .59, .33, .21), 'bronze'),
    lamp: finish('opal lights', 0xffc370, .032, .28, 1.709),
    ivory: finish('enamel', 0xf0e9d9, .11, .48, .68),
    glass: [
      heritageFinish(finish('sky', 0x40566b, .105, .25, .035), 'window'),
      heritageFinish(finish('shadow', 0x253039, .16, .33, .018), 'window'),
      heritageFinish(finish('shades', 0x626567, .12, .33, .382), 'window'),
      heritageFinish(finish('lamplit offices', 0x514d46, .13, .38, .51), 'window'),
    ],
    shop: heritageFinish(finish('shop windows', 0x493a2f, .082, .33, .468), 'display'),
    clear: architecturalGlass(finish('display glazing', 0x799099, .095, .166, .001)),
    lobby: finish('lit plaster', 0xc68b52, .036, .71, .466),
    oak: heritageFinish(finish('lobby joinery', 0x593d2e, .093, .51, .161), 'wood'),
    canvas: finish('canvas', 0x211e21, .018, .835, .06),
    green: finish('green pennant', 0x213e38, .014, .82, .106),
    plum: finish('plum pennant', 0x503238, .014, .82, .131),
    ivy: finish('ivy leaves', 0x40502a, .023, .78, .069),
    tips: finish('ivy tips', 0x74873d, .016, .74, .09),
    felt: finish('roof felt', 0x414644, .12, .79, .031),
  };

  // The five opal globes stay lit in daylight, like the gallery coves.
  galleryLight(m.lamp);
  galleryLight(m.lobby);
  m.ivy.side = m.tips.side = THREE.DoubleSide;

  // Six wall cylinders straddle elaborate stepped stone panels. Keep
  // their two cones continuous across each separate piece of the relief.
  const add = (f: Face, geo: THREE.BufferGeometry, mat: Mat, lampX?: number) => {
    if (lampX !== undefined) {
      const p = geo.getAttribute('position'), uv = geo.getAttribute('uv');
      for (let i = 0; i < p.count; i++) uv.setXY(i, 256 + p.getX(i) - lampX, 256 + p.getY(i) - sconceHeight);
    }
    onFace(g, f, geo, mat);
  };
  function box(f: Face, x: number, y: number, z: number, w: number, h: number, d: number, mat: Mat, lampX?: number) {
    if (lampX === undefined) panel(g, f, [w, h, d], [x, y, z], mat);
    else add(f, new THREE.BoxGeometry(w, h, d).translate(x, y, z), mat, lampX);
  }
  function pane(f: Face, x: number, y: number, z: number, w: number, h: number, mat: Mat) {
    // Apply the offset and storey datum together. Rounding the sill twice
    // to float32 can leave a hairline against an extruded slab.
    const place: Face = (u, v) => f(x + u * w, y + v * h, z);
    onFace(g, place, new THREE.PlaneGeometry(), mat);
  }
  function solid(f: Face, path: Point[], z: number, depth: number, mat: Mat, lampX?: number) {
    const shape = new THREE.Shape(path.map(([x, y]) => new THREE.Vector2(x, y)));
    add(f, new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false }).translate(0, 0, z), mat, lampX);
  }
  function bar(f: Face, a: Point, b: Point, z: number, w: number, d: number, mat: Mat) {
    const [x, y] = a, [u, v] = b;
    const edge = new THREE.BoxGeometry(Math.hypot(u - x, v - y), w, d);
    add(f, edge.rotateZ(Math.atan2(v - y, u - x)).translate((x + u) / 2, (y + v) / 2, z), mat);
  }
  function disc(f: Face, x: number, y: number, z: number, rx: number, ry: number, d: number, mat: Mat, n = 12) {
    add(f, new THREE.CylinderGeometry(1, 1, d, n).rotateX(Math.PI / 2).scale(rx, ry, 1).translate(x, y, z), mat);
  }
  function moulding(f: Face, x: number, w: number, section: Point[], mat: Mat) {
    const edge = (u: number) => section.map(([y, z]) => f(x + u, y, z));
    ribbon(g, edge(-w / 2), edge(w / 2), mat);
    // Cap only the exposed profile, without a second face across the top.
    for (const side of pair) {
      const end: Face = (u, y, d = 0) => f(x + side * (w / 2 + d), y, -side * u);
      const shape = new THREE.Shape(section.map(([y, z]) => new THREE.Vector2(-side * z, y)));
      add(end, new THREE.ShapeGeometry(shape), mat);
    }
  }
  function frame(f: Face, x: number, y: number, z: number, w: number, h: number, a: number, d: number, mat: Mat, lampX?: number) {
    for (const s of pair) {
      box(f, x + s * (w - a) / 2, y, z, a, h - 2 * a, d, mat, lampX);
      box(f, x, y + s * (h - a) / 2, z, w, a, d, mat, lampX);
    }
  }
  function reveal(f: Face, x: number, bottom: number, top: number, w: number, z: number, depth: number, mat: Mat) {
    const a = x - w / 2, b = x + w / 2;
    const ring = (v: number) => [f(a, bottom, v), f(b, bottom, v), f(b, top, v), f(a, top, v), f(a, bottom, v)];
    ribbon(g, ring(z - depth), ring(z), mat);
  }
  // Leave real holes for the doors, balconies and casements. The thin
  // spandrels end at the jambs so they cannot cover the shop interiors.
  type Aperture = [centre: number, width: number, sill: number, head: number];
  function row(f: Face, left: number, right: number, low: number, high: number, z: number, holes: Aperture[], mat: Mat) {
    let edge = left;
    const cover = (a: number, b: number, y: number, top: number) => {
      if (b > a && top > y) pane(f, (a + b) / 2, (top + y) / 2, z, b - a, top - y, mat);
    };
    for (const [x, w, sill, head] of holes) {
      cover(edge, x - w / 2, low, high);
      cover(x - w / 2, x + w / 2, low, sill);
      cover(x - w / 2, x + w / 2, head, high);
      edge = x + w / 2;
    }
    cover(edge, right, low, high);
  }
  function label(f: Face, text: string, at: Vec3, width: number, height: number, mat: Mat, spacing = .045, depth = .009) {
    // The small enamel and fabric inscriptions have no bevels or backs.
    // Keep the original baselines, including the descender in Songmont.
    const shapes = font.generateShapes(text, 1);
    const bounds = new THREE.Box2().setFromPoints(shapes.flatMap(s => s.getPoints(4)));
    const sy = height / (bounds.max.y - bounds.min.y);
    const sx = width / (bounds.max.x - bounds.min.x + spacing * (text.length - 1));
    let u = at[0] - width / 2 - bounds.min.x * sx;
    for (const c of text) {
      if (c !== ' ') {
        const ink = new THREE.ShapeGeometry(font.generateShapes(c, 1), 3);
        ink.scale(sx, sy, 1);
        const p = ink.getAttribute('position'), index = ink.index!, keep: number[] = [];
        // A few glyph contours double back along exactly straight strokes.
        // Remove their collinear earcuts before mapping onto the wall.
        for (let i = 0; i < index.count; i += 3) {
          const a = index.getX(i), b = index.getX(i + 1), d = index.getX(i + 2);
          const dx = p.getX(b) - p.getX(a), dy = p.getY(b) - p.getY(a);
          const ex = p.getX(d) - p.getX(a), ey = p.getY(d) - p.getY(a);
          if (Math.abs(dx * ey - dy * ex) > 2e-10) keep.push(a, b, d);
        }
        ink.setIndex(keep);
        const v = at[1] - (bounds.min.y + bounds.max.y) * sy / 2;
        add(f, ink.translate(u, v, at[2] + depth), mat);
      }
      u += (font.data.glyphs[c].ha / font.data.resolution + spacing) * sx;
    }
  }
  function floor(y: number, h: number, inset: number, mat: Mat) {
    const edge = between(plan[1], plan[2], inset / length(plan[1], plan[2]));
    const points = [planPoint(alley, inset), edge, plan[2], plan[3]];
    g.extrude({ points }, y + datum, h, mat);
    return points;
  }
  return { g, finish, group, font, plan, datum, street, half, rear, alley, alleySpan, backSpan, m, add, box, pane, solid, bar,
    disc, moulding, frame, reveal, row, label, floor };
}
