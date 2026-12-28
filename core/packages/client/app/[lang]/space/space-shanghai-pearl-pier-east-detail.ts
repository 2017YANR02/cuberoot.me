import * as THREE from 'three';
import type { Vec3 } from './space-state';
import { front, length, onFace, panel, type Face, type Lot, type Plan } from './space-shanghai-block';
import { CityGeometry, type MaterialFactory } from './space-shanghai-geometry';
import { lift, member, spanDeck } from './space-shanghai-walkway';
import plan from './space-shanghai-pearl-pier-plan.json';

// 东方明珠游船码头，滨江大道 2852 号。与 cruiseTerminal 共用浮趸轮廓及两座引桥放样。
// https://www.meet-in-shanghai.net/cn/huangpu-river-cruise-terminal/oriental-pearl-tourist-pier-921568/
// https://www.gooood.cn/waiting-lounge-of-oriental-pearl-cruise-dock-by-atelier-z.htm
// https://sdj.alighting.com/Design/show/3855.html
// 照片用于核对引桥、膜顶和导光栏板。五金、护舷断面、磨损与救生设施布置按常见
// 浮码头构造估算，并非现场测绘。尺寸单位为米，局部甲板 +1.80，上海之星吃水线 +0.15。
const deck = 1.8;
const mix = (a: Vec3, b: Vec3, t: number): Vec3 => [
  a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t,
];

export function pearlPierEastDetail(_lots: Lot, material: MaterialFactory): THREE.Group {
  const g = new CityGeometry();
  g.group.name = 'Oriental Pearl pier | berth fittings';
  const rubber = material(0x25292a, .03, .87);
  const tread = material(0x424c50, .12, .81);
  const paint = material(0x2d4252, .36, .55);
  const wet = material(0x223630, .12, .36);
  const steel = material(0x88979e, .71, .4);
  const bright = material(0xc8d4d4, .77, .26);
  const amber = material(0xe7a438, .11, .53);
  const ivory = material(0xf8f3db, .09, .49);
  const orange = material(0xf0501a, .04, .56);
  const fibre = material(0xbca178, .02, .87);
  const lamp = material(0xb8e7f6, .13, .29, 1.25);

  function tube(points: Vec3[], radius: number, segments: number, m: THREE.Material) {
    const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
    g.add(new THREE.TubeGeometry(curve, segments, radius, 6), m);
  }

  // The shell, three rubbing strips, rectangular fender backs and twin bitts
  // already exist. Fit half-round rubber and retainers onto each existing back.
  const board = plan.pier as Plan;
  for (const [j, a] of board.entries()) {
    const b = board[(j + 1) % board.length];
    const w = length(a, b), f = front(b, a);
    const bays = Math.max(1, Math.round(w / 5.912));
    panel(g, f, [w, .37, .03], [0, .079, .004], wet);
    panel(g, f, [w, .036, .068], [0, 1.74, .027], paint);
    for (let k = 0; k < bays; k++) {
      const u = ((k + .5) / bays - .5) * w;
      // Keep the flat backing clear of the outboard contact surface.
      const nose = new THREE.CylinderGeometry(.166, .166, 1.19, 8, 1, false, -Math.PI / 2, Math.PI);
      onFace(g, f, nose.translate(u, .816, .142), rubber);
      for (const s of [-1, 1]) {
        panel(g, f, [.038, 1.238, .045], [u + s * .193, .817, .128], steel);
        for (const y of [.33, .804, 1.296]) {
          panel(g, f, [.061, .056, .041], [u + s * .193, y, .162], bright);
        }
      }
      // Weld at the bay boundary and short wet marks around the drains.
      const seam = u - w / bays / 2 + .04;
      panel(g, f, [.024, 1.272, .024], [seam, .88, .006], paint);
      const stain = .14 + .12 * Math.sin(1.73 * k + j);
      panel(g, f, [.12, .327 + stain, .028], [seam + .131, .353 + stain / 2, .009], wet);
      panel(g, f, [.154, .101, .068], [seam + .131, .557 + stain, .029], steel);
      panel(g, f, [.113, .064, .02], [seam + .131, .557 + stain, .063], rubber);

      // The existing Shanghai Star boarding break has no mooring post.
      if (j === 4 && Math.abs(u + 15.323) < 1.672) continue;
      panel(g, f, [.86, .049, .318], [u, deck + .023, -.343], steel);
      for (const s of [-1, 1]) {
        panel(g, f, [.064, .114, .208], [u + s * .45, deck + .272, -.343], amber);
        for (const d of [-.451, -.235]) {
          panel(g, f, [.051, .023, .051], [u + s * .377, deck + .057, d], paint);
        }
      }
      if (j === 4 && [1, 14, 18, 19, 23].includes(k)) {
        // Figure-eight turns run under the horns, with a loose end on deck.
        const line: Vec3[] = [];
        for (let i = 0; i <= 32; i++) {
          const t = i * Math.PI / 8;
          line.push(f(u + .39 * Math.cos(t), 1.983 - i * .0037, -.343 + .126 * Math.sin(2 * t)));
        }
        line.push(f(u + .439, 1.842, -.488), f(u + .68, 1.815, -.626), f(u + .914, 1.815, -.569));
        tube(line, .015, 49, fibre);
      }
    }
  }

  // A rescue station clips onto the existing guard, with four retroreflective
  // wraps and slack grab lines. Split the torus into sectors to avoid z-fighting.
  function ring(f: Face, u: number) {
    const h = 2.5, d = .167;
    const point = (theta: number, radius: number, out = d): Vec3 =>
      f(u + Math.cos(theta) * radius, h + Math.sin(theta) * radius, out);
    for (let i = 0; i < 4; i++) {
      const t = i * Math.PI / 2;
      for (const [offset, arc, n, m] of [[-.145, .29, 2, ivory], [.145, Math.PI / 2 - .29, 6, orange]] as const) {
        const part = new THREE.TorusGeometry(.293, .065, 7, n, arc);
        onFace(g, f, part.rotateZ(t + offset).translate(u, h, d), m);
      }
      tube([point(t, .34), point(t + .37, .402), point(t + .8, .408),
        point(t + 1.18, .402), point(t + Math.PI / 2, .34)], .011, 8, ivory);
    }
    for (const s of [-1, 1]) {
      panel(g, f, [.054, .369, .048], [u + s * .165, 2.694, .066], steel);
      panel(g, f, [.054, .052, .225], [u + s * .165, 2.86, .058], steel);
      panel(g, f, [.054, .036, .185], [u + s * .165, 2.693, .135], bright);
    }
  }

  function ladder(f: Face, u: number) {
    for (const s of [-1, 1]) {
      const at = (y: number, d: number) => f(u + s * .271, y, d);
      g.beam(at(-.296, .334), at(2.29, .334), .052, bright, .052, true);
      tube([at(2.29, .334), at(2.431, .276), at(2.45, .147), at(2.377, .058), at(1.804, .058)], .026, 13, amber);
      panel(g, f, [.125, .049, .232], [u + s * .271, 1.814, -.007], steel);
      for (const y of [.429, 1.561]) {
        const base = y < 1 ? .106 : .157;
        panel(g, f, [.155, .175, .057], [u + s * .271, y, base + .025], paint);
        member(g, steel, at(y, base), at(y, .333), .062);
        for (const sign of [-1, 1]) {
          panel(g, f, [.033, .033, .024], [u + s * .271, y + sign * .059, base + .059], bright);
        }
      }
    }
    for (let i = 0; i < 8; i++) {
      const h = 1.741 - i * .264;
      panel(g, f, [.546, .041, .092], [u, h, .335], i < 2 ? amber : steel);
      panel(g, f, [.464, .008, .057], [u, h + .022, .335], tread);
    }
  }
  const berth = front(board[5], board[4]);
  for (const u of [-68, .4, 35.35, 62]) ring(berth, u);
  for (const u of [-69.72, 1.56, 33.95, 63.53]) ladder(berth, u);
  ring(front(board[2], board[1]), 1.16);

  // Interpolate both edges independently, retaining the original slope and
  // skew even at the moving hinge. Keep every tread below the hinge cover.
  for (const [[a, b], [c, d]] of plan.gangways as Vec3[][][]) {
    const at = (t: number, s: number, h: number) => lift(mix(mix(a, b, t), mix(c, d, t), s), h);
    const length3 = new THREE.Vector3(...a).distanceTo(new THREE.Vector3(...b));
    const steps = Math.round(length3 / .32);
    const plate = (s: number) => [at(.69 / length3, s, .009), at(1 - .24 / length3, s, .009)];
    spanDeck(g, steel, plate(.068), plate(.498), .011);
    spanDeck(g, steel, plate(.502), plate(.932), .011);
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      if (t * length3 < .69) continue;
      member(g, tread, at(t, .073, .009), at(t, .927, .009), .061, .016);
    }
    for (const s of [.061, .939]) {
      member(g, amber, at(0, s, .007), at(1, s, .007), .064, .012);
    }
    // Hinged cover bridges the fixed end of the pontoon and the sloping ramp.
    const wing = (s: number): Vec3[] => [
      lift(at(-.61 / length3, s, 0), .016 + .61 * (b[1] - a[1]) / length3),
      at(.004 - .157 / length3, s, .15), at(.004 + .157 / length3, s, .15),
      at(.69 / length3, s, .012),
    ];
    spanDeck(g, steel, wing(.057), wing(.943), .026);
    for (const t of [0, 1]) {
      const edge = t === 0 ? .004 : .996;
      const rise = t === 0 ? .133 : .034;
      if (t === 1) member(g, steel, at(edge, .057, rise), at(edge, .943, rise), .319, .036);
      for (let i = 0; i < 13; i++) {
        const s = .084 + i * .069;
        member(g, i % 2 === 0 ? amber : rubber, at(edge, s, rise + .022), at(edge, s + .066, rise + .022), .091, .009);
      }
    }
    for (const s of [0, 1]) {
      const side = s === 0 ? -1 : 1;
      const pos = (t: number, offset: number, h: number) => at(t, s + side * offset, h);
      // Lower inner handrail and its saddles, outer side girder diagonals,
      // white marker lenses and stepped bearing caps.
      member(g, bright, pos(0, -.037, .807), pos(1, -.037, .807), .045, .045, true);
      for (let i = 0; i <= 12; i++) {
        const t = i / 12;
        member(g, steel, pos(t, 0, .781), pos(t, -.037, .781), .031);
        panelMarker(pos(t, .039, -.346), pos(t, .062, -.346));
        if (i < 12) {
          member(g, steel, pos(t, .049, i % 2 ? -.079 : -.426), pos((i + 1) / 12, .049, i % 2 ? -.426 : -.079), .066, .073);
        }
      }
      for (const [from, to, size, m] of [[.016, .063, .354, paint], [.063, .079, .263, steel], [.079, .088, .144, amber]] as const) {
        g.beam(pos(0, from, -.031), pos(0, to, -.031), size, m, size, true);
      }
    }
  }
  function panelMarker(a: Vec3, b: Vec3) {
    g.beam(a, b, .101, paint, .101, true);
    g.beam(b, mix(a, b, 1.41), .069, lamp, .069, true);
  }

  const result = g.finish();
  for (const mesh of result.children as THREE.Mesh[]) {
    mesh.geometry.translate(plan.anchor[0], -.65, plan.anchor[1]);
  }
  return result;
}
