import * as THREE from 'three';
import { panel, type Face } from './space-shanghai-block';
import { at, circle, tau } from './space-shanghai-tower-layout';
import { bay, rad, upper, type DamperKit } from './space-shanghai-sh-tower-damper-kit';
import type { Vec3 } from './space-state';

// Use the two existing rows of black speaker placeholders as backs.
// Only their exposed round bezels and inset slotted grilles are new.
function grille(k: DamperKit, f: Face, y: number) {
  const { m, lines, disc } = k;
  lines(m.bronze).strut(f(0, y, -.16), f(0, y), .306, 12);
  disc(f, 0, y, 0, .153, m.bronze);
  disc(f, 0, y, .004, .134, m.black);
  for (let j = -2; j <= 2; j++) {
    const v = j * .044;
    const u = Math.sqrt(.126 ** 2 - v * v);
    lines(m.basalt).quad(f(-u, y + v, .006), f(u, y + v, .006),
      f(u, y + v + .009, .006), f(-u, y + v + .009, .006));
  }
}

function projectors(k: DamperKit) {
  const { g, lines, m, pin } = k;
  // The operator lists 26 projectors. Pairing and aiming are estimated
  // from the bays in the frontal and reverse views of the 126F chamber.
  for (let i = 0; i < 13; i++) {
    const f = bay(90 + 360 * i / 13, 9.89);
    panel(g, f, [1.242, .075, .14], [0, 12.216, 0], m.basalt);
    for (const s of [-1, 1]) {
      const u = .327 * s;
      lines(m.black).strut(f(u, 12.204), f(u, 13.091), .057, 6);
      const box = (w: number, h: number, depth: number, y: number, z: number, metal: THREE.Material) =>
        panel(g, f, [w, h, depth], [u, y, z], metal);
      box(.456, .065, .323, 12.151, 0, m.iron);
      box(.47, .268, .593, 11.995, 0, m.basalt);
      box(.431, .206, .026, 11.997, .305, m.black);
      box(.395, .029, .524, 11.857, 0, m.black);
      for (let j = 0; j < 4; j++) box(.338, .014, .028, 11.915 + .053 * j, -.297, m.black);
      pin(f(u, 12.016, .317), f(u, 11.952, .468), .084, m.iron, 10, .106);
      pin(f(u, 11.955, .46), f(u, 11.937, .503), .095, m.black, 10);
      pin(f(u, 11.942, .499), f(u, 11.934, .513), .072, i % 2 ? m.aqua : m.spot, 10);
      lines(m.black).chain([f(u, 11.974, -.31), f(.112 * s, 11.902, -.482),
        f(0, 12.152, -.439)], .021);
    }
    lines(m.black).strut(f(0, 12.152, -.439), f(0, 12.21, -.023), .021);
  }
}

function columnTrim(k: DamperKit) {
  const { m, lines } = k;
  for (let i = 0; i < 8; i++) for (const s of [-1, 1]) {
    // Use exactly the slope and position of the old 1.044 m outrigger
    // steel. Wrap only its room-facing side, leaving the truss in place.
    const a = tau * i / 8;
    const p = new THREE.Vector3(...at(a + .048 * s, 4.652, 14.66));
    const q = new THREE.Vector3(...at(a + .314 * s, 12.74, 12.07));
    const axis = q.clone().sub(p).normalize();
    const axial = new THREE.Vector3(-Math.cos(a), 0, -Math.sin(a));
    const side = axial.clone().cross(axis).normalize();
    const front = axis.clone().cross(side).normalize();
    const pt = (t: number, theta: number, r: number): Vec3 =>
      p.clone().lerp(q, t).addScaledVector(side, r * Math.sin(theta)).addScaledVector(front, r * Math.cos(theta)).toArray();
    for (let j = 0; j < 14; j++) {
      const start = (j - 7) * .224, end = (j - 6) * .224;
      const r = .541;
      lines(m.bronze).quad(pt(.005, start, r), pt(.983, start, r), pt(.983, end, r), pt(.005, end, r));
      for (const t of [.316, .722])
        lines(m.basalt).quad(pt(t, start, .543), pt(t + .002, start, .543),
          pt(t + .002, end, .543), pt(t, end, .543));
    }
    // The original diagonal steel ends below the soffit. Terminate
    // the inclined casing in a flared collar against the new return.
    k.pin(pt(.968, 0, 0), pt(1.058, 0, 0), .558, m.bronze, 16, .635);
    k.pin(pt(.971, 0, 0), pt(.976, 0, 0), .565, m.recess, 16);
    for (const t of [.126, .367]) {
      const f: Face = (x, h, d = 0) => p.clone().lerp(q, t).addScaledVector(side, -x)
        .addScaledVector(axis, h).addScaledVector(front, .555 + d).toArray();
      grille(k, f, 0);
    }
  }
}

// The blue wirework is suspended in the existing round crown aperture.
// Its loops leave open sky between them. There is no cap over the oculus.
function oculus(k: DamperKit) {
  const { m, lines } = k;
  const loop = (y: number, r: number) => circle(r, 48).map<Vec3>(([x, z]) => [x, y, z]);
  lines(m.bronze).chain(loop(21.65, 1.966), .072, 4, true);
  lines(m.aqua).chain(loop(21.688, 1.834), .034, 4, true);
  for (let i = 0; i < 16; i++) {
    const a = tau * i / 16;
    lines(m.iron).strut(at(a, 21.65, 1.976), at(a, 21.688, 1.811), .041);
    const path = Array.from({ length: 13 }, (_, j) =>
      at(a + j * .217, 21.688 + .667 * Math.sin(j * Math.PI / 12), 1.834 - 1.51 * Math.sin(j * Math.PI / 12)));
    lines(i % 4 ? m.aqua : m.ice).chain(path, .019);
  }
}

function acousticReturns(k: DamperKit) {
  // The bare slab above the viewing apron intersects the curved ceiling
  // between radii 9.31 and 11.4. Fit a bronze return to the exposed edge
  // and align the slats with every second baffle of the chamber.
  const { m, lines } = k;
  for (let j = 0; j < 120; j++) {
    const a = tau * j / 120, b = tau * (j + 1) / 120;
    lines(m.recess).quad(at(a, 13.077, 9.259), at(a, 13.026, 11.918),
      at(b, 13.026, 11.918), at(b, 13.077, 9.259));
    lines(m.bronze).strut(at(a, 13.052, 9.252), at(a, 12.991, 11.92), .058, 4, .092);
    lines(m.bronze).quad(at(a, 13.077, 9.26), at(b, 13.077, 9.26),
      at(b, 13.362, 9.26), at(a, 13.362, 9.26));
  }
  // A folded strip softens each of the 24 exposed steel posts between
  // adjacent speaker bays. Leave the acoustic grilles and exit recess clear.
  for (let i = 0; i < 24; i++) {
    const a = tau * i / 24;
    const path = [[-.091, 14.202], [-.043, 14.177], [-.026, 14.132], [-.017, 14.046],
      [0, 13.999], [.017, 14.046], [.026, 14.132], [.043, 14.177], [.091, 14.202]];
    for (let j = 1; j < path.length; j++) {
      const [u, r] = path[j - 1], [v, s] = path[j];
      lines(j % 4 === 2 ? m.bronze : m.veil).quad(at(a + u, upper, r), at(a + v, upper, s),
        at(a + v, 11.916, s - .07), at(a + u, 11.916, r - .07));
    }
  }
}

export function theatre(k: DamperKit) {
  const { m } = k;
  for (let i = 0; i < 24; i++) {
    const a = tau * i / 24;
    const f = bay(15 * i + .129 * 180 / Math.PI, 14.122);
    for (const y of [5.32, 6.99]) grille(k, f, y);
    // Flush optical targets suggest the 24 laser strings without static
    // columns of luminous geometry across a walkable part of the room.
    const p = (h: number) => at(a + rad(3.75), upper + h, 11.365);
    k.flushDisc(p(.005), .125, m.bronze, true);
    k.flushDisc(p(.008), .103, m.black, true);
    k.flushDisc(p(.012), .031, i % 4 ? m.blue : m.aqua, true, 8);
  }
  acousticReturns(k);
  columnTrim(k);
  projectors(k);
  oculus(k);
}
