import * as THREE from 'three';
import { localFace, panel, wall, type Face, type Point } from './space-shanghai-block';
import { circle, polar, tau } from './space-shanghai-tower-layout';
import type { Vec3 } from './space-state';
import { bay, deck, rad, type DamperKit } from './space-shanghai-sh-tower-damper-kit';

const angle = 202.5;
const base = .717;

// A freestanding teaching maquette, photographed in the renewed 125F
// gallery. It deliberately has its own crossed gold leaves, not a copy of
// the monumental glass sculpture, which remains one storey above it.
function gildedEye(k: DamperKit, face: Face, h: number) {
  const { m, lines, pin } = k;
  const profile = new THREE.CatmullRomCurve3([
    [-.23, 0], [-.109, .03], [.04, .147], [.138, .299], [.151, .449],
    [.113, .587], [.031, .703], [-.047, .77],
  ].map(([x, y]) => new THREE.Vector3(x, y, 0)));
  const samples = Array.from({ length: 25 }, (_, j) => {
    const t = j / 24;
    return { t, p: profile.getPointAt(t), n: profile.getTangentAt(t) };
  });
  for (const sign of [-1, 1]) for (let i = 0; i < 6; i++) {
    const s = 1 - .126 * i;
    let prev: Vec3[] = [];
    for (const { t, p, n } of samples) {
      if (i > 0 && (t < .19 || t > .966)) continue;
      const w = .0118 * (1 - .082 * i), d = (.02 + .034 * Math.sin(Math.PI * t)) * s;
      const section = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([side, depth]) =>
        face(sign * s * p.x + side * n.y * w,
          h + .447 + s * (p.y - .447) - sign * side * n.x * w, depth * d + .003 * sign - i * .0046));
      if (prev.length) {
        for (let j = 0; j < 4; j++) {
          const a = (j + 1) % 4;
          lines(j === 2 ? m.rim : m.gold).quad(prev[j], section[j], section[a], prev[a]);
        }
      } else lines(m.gold).quad(section[0], section[1], section[2], section[3]);
      prev = section;
    }
    lines(m.rim).quad(prev[3], prev[2], prev[1], prev[0]);
  }
  pin(face(0, h + .344, -.032), face(0, h + .436, -.032), .005, m.rim, 10, .033);
  pin(face(0, h + .435, -.032), face(0, h + .527, -.032), .033, m.gold, 10, .005);
}

export function goldModel(k: DamperKit) {
  const { g, m, lines, pin, disc } = k;
  const center = polar(10.933, rad(angle));
  const f = bay(angle, 10.933);
  const axis = (a: number, y: number, r: number) => localFace(...center, rad(a - 90))(0, y, r);
  const round = (y: number, h: number, r: number, metal: THREE.Material, n = 40, end = r) =>
    pin(f(0, y), f(0, y + h), r, metal, n, end);
  const collar = (r: number, y: number, width: number, metal: THREE.Material) => {
    const ring = Array.from({ length: 32 }, (_, i) => axis(i * 360 / 32, y, r));
    lines(metal).chain(ring, width, 4, true);
  };
  round(deck - .002, .053, .888, m.black, 48);
  round(.087, .031, .824, m.bronze, 48, .796);
  round(.112, .513, .795, m.liner, 48, .848);
  round(.622, .039, .87, m.iron, 48);
  round(.659, base - .659, .898, m.basalt, 48);
  collar(.87, .636, .008, m.rim);
  collar(.874, .71, .011, m.bronze);
  // Glass cylinder, upper socket, tension-wire hangers and internal spots.
  const edge = circle(.862, 48).map<Point>(([x, z]) => [x + center[0], z + center[1]]);
  wall(g, edge, base, 3.023, m.glass);
  round(3.019, .106, .903, m.basalt, 48);
  round(3.118, .049, .875, m.bronze, 48, .83);
  round(3.158, .275, .622, m.black);
  collar(.889, 3.034, .011, m.gold);
  for (const a of [angle + 56, angle - 56, angle + 124, angle - 124])
    lines(m.iron).strut(axis(a, base, .861), axis(a, 3.023, .861), .012, 6);
  for (let i = 0; i < 12; i++) {
    const a = i * 30 + 7.5;
    const foot = axis(a, base + .014, .736), tip = axis(a, base + .065, .678);
    pin(foot, tip, .027, m.black, 8, .023);
    pin(tip, axis(a, base + .069, .671), .019, m.spot, 8);
    pin(axis(a, 2.98, .736), axis(a, 3.025, .736), .031, m.black, 8, .044);
    pin(axis(a, 2.976, .736), axis(a, 2.981, .736), .023, m.spot, 8);
  }
  // Ring, copper disk, bearings and eight lateral pistons. The maquette
  // exposes more of the lower machinery than can be seen on the real unit.
  round(base, .021, .421, m.bronze);
  round(base + .019, .025, .408, m.rim);
  round(base + .043, .019, .201, m.copper);
  round(base + .061, .119, .056, m.gold, 16);
  collar(.215, base + .095, .042, m.gold);
  for (let i = 0; i < 8; i++) {
    const a = angle + 45 * i;
    const arm = localFace(...center, rad(a - 90));
    panel(g, arm, [.144, .024, .185], [0, base + .013, .478], m.gold);
    panel(g, arm, [.078, .095, .081], [0, base + .068, .487], m.rim);
    lines(m.rim).strut(arm(0, base + .096, .208), arm(0, base + .096, .475), .023, 8);
    pin(arm(0, base + .096, .262), arm(0, base + .096, .409), .029, m.gold, 8);
    pin(arm(-.053, base + .096, .48), arm(.053, base + .096, .48), .017, m.bronze, 6);
    for (const s of [-1, 1]) {
      pin(arm(.051 * s, base + .024, .536), arm(.051 * s, base + .038, .536), .009, m.rim, 6);
      lines(m.gold).strut(arm(.047 * s, base + .061, .479), arm(.047 * s, base + .061, .26), .009);
    }
  }
  round(base + .155, .321, .346, m.gold, 56);
  round(base + .161, .015, .354, m.rim, 56);
  round(base + .462, .049, .456, m.gold, 64);
  collar(.451, base + .511, .012, m.rim);
  for (let i = 0; i < 5; i++) collar(.184 + .053 * i, base + .513, .005, m.rim);
  for (let i = 0; i < 4; i++) {
    const a = angle + 45 + 90 * i;
    const face = localFace(...center, rad(a - 90));
    panel(g, face, [.172, .306, .196], [0, base + .317, .407], m.gold);
    panel(g, face, [.189, .021, .213], [0, base + .167, .41], m.bronze);
    panel(g, face, [.166, .251, .008], [0, base + .328, .507], m.bronze);
    for (const u of [-.058, 0, .058]) {
      lines(m.gold).strut(face(u, base + .467, .42), face(u, 3.023, .453), .0086, 6);
      pin(face(u, base + .451, .42), face(u, base + .535, .421), .012, m.rim, 8);
      pin(face(u, 2.963, .452), face(u, 3.02, .453), .017, m.gold, 6);
      for (let j = 0; j < 8; j++) disc(face, u, base + .228 + .028 * j, .513, .005, m.rim, 5);
    }
  }
  gildedEye(k, f, base + .517);
  // Recessed circumferential index plate faces the main aisle.
  for (let i = 0; i < 48; i++) {
    const t = tau * i / 48;
    const p = (r: number) => f(r * Math.cos(t), base + .002, r * Math.sin(t));
    lines(m.bronze).strut(p(.79), p(i % 6 ? .814 : .842), .003);
  }
}
