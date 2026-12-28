import * as THREE from 'three';
import { onFace, panel, planPoint, ribbon, wall, type Face } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import type { Arcade, Mat } from './space-shanghai-ifc-arcade-kit';

// Planar, mitred elements on the recessed sides of a case. The fronts
// face the gallery. Depth is negative inside a sales window.
export function board({ g }: Arcade, f: Face, left: number, right: number,
  low: number, high: number, depth: number, mat: Mat) {
  wall(g, [planPoint(f, right, depth), planPoint(f, left, depth)], low, high, mat, undefined, false);
}

export function shelf({ g }: Arcade, f: Face, left: number, right: number,
  y: number, back: number, front: number, mat: Mat) {
  ribbon(g, [f(left, y, back), f(right, y, back)], [f(left, y, front), f(right, y, front)], mat);
}

export function reveal({ g }: Arcade, f: Face, half: number, low: number, high: number,
  back: number, front: number, mat: Mat) {
  const at = (u: number, d: number) => planPoint(f, u, d);
  wall(g, [at(-half, back), at(-half, front)], low, high, mat, undefined, false);
  wall(g, [at(half, front), at(half, back)], low, high, mat, undefined, false);
}

// Leather items have a folded, tapering body, narrow gussets, clasp and a
// separate arch. Use different widths, handles and hides across each shelf.
export function bag(s: Arcade, f: Face, pos: Vec3, colour: Mat, r = 1) {
  const { g, m } = s;
  const [x, y, d] = pos;
  const local: Face = (u, h, v = 0) => f(x + u * r, y + h * r, d + v * r);
  const geo = new THREE.BoxGeometry(.495, .318, .197).translate(0, .159, 0);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    if (p.getY(i) > .1) {
      p.setX(i, p.getX(i) * .874);
      p.setZ(i, p.getZ(i) * .682);
    }
  }
  onFace(g, local, geo, colour);
  const handle = (a: number) => Array.from({ length: 9 }, (_, k) => {
    const t = Math.PI * k / 8;
    return local(a * Math.cos(t), .312 + a * 1.209 * Math.sin(t), .011);
  });
  ribbon(g, handle(.123), handle(.145), m.silk);
  const flap = (u: number) => [local(u, .321, .066), local(u, .189, .084)];
  ribbon(g, flap(.189), flap(-.189), m.brass);
  const cover = (h: number) => [local(-.197, h, .089), local(.197, h, .089)];
  ribbon(g, cover(.317), cover(.199), colour);
  panel(g, local, [.059, .057, .031], [0, .191, .089], m.brass);
}

export function jewels(s: Arcade, f: Face, pos: Vec3, dark: boolean) {
  const { g, m } = s;
  const [u, h, d] = pos;
  const stand = new THREE.LatheGeometry([
    new THREE.Vector2(.152, 0), new THREE.Vector2(.219, .217),
    new THREE.Vector2(.112, .368), new THREE.Vector2(.107, .447),
  ], 8).scale(1, 1, .598).translate(u, h, d);
  const top = new THREE.CircleGeometry(.107, 8).rotateX(-Math.PI / 2).scale(1, 1, .598).translate(u, h + .447, d);
  onFace(g, f, stand, dark ? m.black : m.ivory);
  onFace(g, f, top, dark ? m.black : m.ivory);
  const arc = (offset: number) => Array.from({ length: 11 }, (_, i) => {
    const t = (i - 5) / 5;
    return f(u + .149 * t, h + .143 + .206 * t * t + offset, d + .15 - t * t * .122);
  });
  ribbon(g, arc(.014), arc(0), m.silk);
  g.add(new THREE.OctahedronGeometry(.045).scale(1, 1.29, .71), dark ? m.crystal : m.jade, f(u, h + .114, d + .152));
}

export function dress({ g, m }: Arcade, f: Face, pos: Vec3, ink: Mat) {
  const [x, h, d] = pos;
  const contour = [
    [.243, .288], [.174, .811], [.138, .99], [.19, 1.291], [.218, 1.401], [.076, 1.462],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const form = new THREE.LatheGeometry(contour, 9).scale(1, 1, .717).translate(x, h, d);
  onFace(g, f, form, ink);
  g.beam(f(x, h + .01, d), f(x, h + .451, d), .048, m.nickel);
  panel(g, f, [.391, .037, .299], [x, h + .021, d], m.bronze);
  g.add(new THREE.CylinderGeometry(.069, .087, .14, 7), m.brass, f(x, h + 1.493, d));
  onFace(g, f, new THREE.CylinderGeometry(.142, .159, .044, 8).scale(1, 1, .754).translate(x, h + .996, d), m.brass);
}

export function watch(s: Arcade, f: Face, pos: Vec3) {
  const [u, h, d] = pos;
  const { g, m } = s;
  panel(g, f, [.171, .197, .122], [u, h + .099, d], m.fabric);
  board(s, f, u - .026, u + .026, h, h + .195, d + .064, m.black);
  for (const [r, dz, mat] of [[.061, .066, m.brass], [.053, .071, m.ivory]] as const) {
    const dial = new THREE.CircleGeometry(r, 12).translate(u, h + .108, d + dz);
    onFace(g, f, dial, mat);
  }
  g.beam(f(u - .03, h + .127, d + .077), f(u, h + .108, d + .077), .006, m.black);
  g.beam(f(u + .035, h + .133, d + .077), f(u, h + .108, d + .077), .006, m.black);
}

// Jewel boxes and paired bag plinths sit inside a window with visible
// floor, ceiling and side reveals. The clear sheet is the walk boundary.
export function vitrine(s: Arcade, f: Face, half: number, y: number, h: number, tone: Mat, style: number) {
  const { g, m } = s;
  const halfGlass = Math.max(1.25, half - .081), back = -1.386;
  const contrast = tone === m.black || tone === m.wood || tone === m.jade;
  const deck = style === 0 ? .264 : .665;
  reveal(s, f, halfGlass, y, y + h, back, .013, tone);
  board(s, f, -halfGlass, halfGlass, y, y + h, back, contrast ? m.fabric : m.soffit);
  board(s, f, -halfGlass, halfGlass, y, y + deck, .008, tone);
  board(s, f, -halfGlass, halfGlass, y + deck, y + h, .018, m.glass);
  shelf(s, f, -halfGlass, halfGlass, y + deck, back, .036, m.stone);
  shelf(s, f, -halfGlass, halfGlass, y + h, .02, back, m.soffit);
  shelf(s, f, -halfGlass, halfGlass, y + h - .054, -.523, -.763, m.white);
  board(s, f, -halfGlass, halfGlass, y + deck - .074, y + deck - .042, .023, m.warm);
  const offset = half * .493;
  // Each display sits in front of a deeper wall treatment: a stitched
  // leather panel, an enamel halo, or folded silk behind a dress form.
  function lining(x: number) {
    const lo = y + deck, hi = y + h;
    const hw = Math.min(1.302, half * .343);
    if (style === 2) {
      const r = Math.min(hw * .821, (hi - lo) * .293);
      const z = back + .049, centre = lo + .672 + r;
      const disk = new THREE.CircleGeometry(r, 16).translate(x, centre, z);
      const edge = new THREE.RingGeometry(r + .038, r + .093, 16).translate(x, centre, z + .012);
      onFace(g, f, disk, m.inlay);
      onFace(g, f, edge, m.warm);
      return;
    }
    if (style === 1) {
      board(s, f, x - hw, x + hw, lo, hi - .259, back + .038, contrast ? m.inlay : m.fabric);
      board(s, f, x - hw, x + hw, hi - .243, hi - .209, back + .023, m.warm);
      for (const side of [-1, 1]) {
        const u = x + hw * side;
        board(s, f, u - .016, u + .016, lo, hi - .249, back + .049, m.brass);
      }
    } else {
      const fold = (level: number) => Array.from({ length: 11 }, (_, i) => {
        const flare = level === lo ? 1 : .873;
        return f(x + (i - 5) * hw * flare / 5, level, back + (i % 2 === 1 ? .131 : .026));
      });
      ribbon(g, fold(hi - .138), fold(lo), contrast ? m.grey : m.fabric);
      board(s, f, x - hw, x + hw, hi - .129, hi - .062, back + .13, m.brass);
    }
  }
  for (const sign of [-1, 1]) {
    const x = sign * offset;
    lining(x);
    board(s, f, sign * half * .786 - .025, sign * half * .786 + .025, y + deck, y + h, .023, m.brass);
    if (style === 0) {
      dress(s, f, [x, y + deck, -.733], sign < 0 ? m.ivory : tone === m.wood ? m.jade : m.claret);
    } else {
      const dh = sign > 0 ? .459 : .294;
      panel(g, f, [.845, dh, .63], [x, y + deck + dh / 2, -.663], contrast ? m.wood : m.inlay);
      if (style === 2) jewels(s, f, [x, y + deck + dh, -.662], sign > 0);
      else bag(s, f, [x, y + deck + dh, -.586], sign > 0 ? m.claret : m.cognac, sign < 0 ? 1.11 : .856);
    }
  }
}
