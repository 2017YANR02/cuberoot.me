import * as THREE from 'three';
import { sides, pi, storey, type Hall, type Frame, type Finish } from './space-shanghai-bund-26-hall-kit';

function border(f: Frame, mat: Finish, w: number, d: number, y: number, section: number, drop: number) {
  for (const s of sides) {
    f.box(mat, s * w / 2, y, 0, section, drop, d + section);
    f.box(mat, 0, y, s * d / 2, w - section + .003, drop, section);
  }
}

// Suspended opal bowls, with three separate bridles terminating on the
// bronze gallery, leave space for the fixed pooled spot beneath the diffuser.
function bowl(h: Hall, f: Frame, r: number, drop: number, elaborate = false) {
  const { m } = h;
  f.disc(m.ivory, 0, -.036, 0, r * .69, .117, 24, r * .79);
  f.disc(m.cast, 0, -.109, 0, r * .39, .076, 16, r * .58);
  f.disc(m.brass, 0, -.16, 0, .079, .064, 10, .147);
  f.disc(m.cast, 0, -drop * .49, 0, .024, drop - .263, 8);
  f.turn(m.light, 0, -drop, 0, [[.036, -.52 * r], [.32 * r, -.486 * r], [.66 * r, -.391 * r],
    [.891 * r, -.217 * r], [.953 * r, -.052 * r], [.959 * r, .031]], 20);
  f.turn(m.cast, 0, -drop, 0, [[.901 * r, -.063], [r, -.037], [r, .048], [.924 * r, .067]], 20);
  f.disc(m.brass, 0, -drop + .016, 0, r + .007, .019, 24);
  f.disc(m.brass, 0, -drop - .516 * r, 0, .036, .056, 10, .097);
  f.glow(0, -drop - r * .572 - .056, 0, .28 + .37 * r);
  for (let i = 0; i < 3; i++) {
    const p = f.at(0, 0, 0, pi * 2 * i / 3);
    p.rod(m.cast, [.089, -.13, 0], [.895 * r, -drop + .054, 0], .02, true);
    p.disc(m.brass, .907 * r, -drop + .074, 0, .032, .089, 8);
    if (elaborate) {
      const arc = new THREE.CatmullRomCurve3([
        new THREE.Vector3(.84 * r, -.01, 0), new THREE.Vector3(1.15 * r, -.112, 0),
        new THREE.Vector3(1.359 * r, -.107, 0), new THREE.Vector3(1.473 * r, .052, 0),
        new THREE.Vector3(1.497 * r, .199, 0),
      ]);
      p.add(m.cast, new THREE.TubeGeometry(arc, 11, .019, 6), 0, -drop, 0);
      p.disc(m.brass, 1.49 * r, -drop + .184, 0, .038, .058, 12, .103);
      p.ball(m.light, 1.49 * r, -drop + .326, 0, .129, .147, .129, 12);
      p.glow(1.49 * r, -drop + .431, 0, .134);
    }
  }
}

export function lantern(h: Hall, f: Frame) {
  const { m } = h;
  f.box(m.cast, 0, 0, .024, .14, .42, .068);
  f.box(m.brass, 0, -.126, .114, .047, .057, .226);
  f.disc(m.cast, 0, -.082, .211, .036, .11, 10, .134);
  f.disc(m.light, 0, .159, .211, .108, .37, 8, .131);
  f.disc(m.brass, 0, .351, .211, .136, .034, 8);
  f.disc(m.cast, 0, .371, .211, .136, .023, 8, .067);
  f.glow(0, .165, .251, .127);
  for (const s of sides) f.rod(m.cast, [s * .102, -.011, .264], [s * .123, .336, .274], .012);
}

function pier(h: Hall, f: Frame) {
  const { m } = h;
  const rings: [number, number, number, Finish][] = [
    [.011, .149, .858, m.dark], [.145, .214, .789, m.brass], [.203, .905, .746, m.onyx],
    [.895, .963, .777, m.ivory], [.957, 1.047, .834, m.stone], [1.028, 1.105, .696, m.ivory],
    [1.097, 4.487, .607, m.stone], [4.479, 4.563, .659, m.ivory], [4.549, 4.69, .769, m.stone],
    [4.687, 4.747, .896, m.ivory], [4.731, 4.944, 1.019, m.plaster], [4.938, 5.175, 1.145, m.ivory],
  ];
  for (const [lo, hi, w, mat] of rings) f.box(mat, 0, (lo + hi) / 2, 0, w, hi - lo, w);
  for (let i = 0; i < 4; i++) {
    const a = f.at(0, 0, 0, i * pi / 2);
    for (const s of sides) a.box(m.ivory, s * .226, 2.796, .304, .041, 3.278, .024);
    for (const v of [1.159, 4.424]) a.box(m.ivory, 0, v, .306, .441, .039, .023);
    for (let j = -3; j <= 3; j++) a.box(m.ivory, .121 * j, 4.82, .498, .082, .108, .088);
  }
}

export function lightsAndRoof(h: Hall) {
  const { m, room: f } = h;
  // The reinforced concrete frame follows the large piers between the
  // projecting portal bays and the three narrow river windows.
  for (const x of [-3.981, 3.981]) {
    pier(h, f.at(x, 0, -4.18));
    pier(h, f.at(x, 0, -8.556));
    f.box(m.plaster, x, 5.017, -4.375, .567, .534, 7.679);
    f.box(m.ivory, x, 4.773, -4.375, .717, .081, 7.673);
    f.box(m.plaster, x, 5.011, -11.019, .556, .537, 6.142);
  }
  for (const z of [-4.18, -8.556]) {
    const w = z < -8 ? 11.596 : 15.296, x = z < -8 ? -1.872 : 0;
    f.box(m.plaster, x, 5.029, z, w, .51, .548);
    f.box(m.ivory, x, 4.781, z, w, .078, .668);
  }
  for (const x of [-5.831, 0, 5.831]) {
    for (const [z, depth] of [[-2.369, 2.785], [-6.362, 3.573], [-11.361, 4.699]]) {
      if (x > 0 && z < -8) continue;
      const c = f.at(x, 5.246, z);
      const width = x ? 2.923 : 7.121;
      border(c, m.ivory, width, depth, -.086, .127, .225);
      border(c, m.stone, width - .186, depth - .186, -.042, .071, .126);
      border(c, m.brass, width - .374, depth - .374, -.024, .026, .069);
      if (z < -8 && !x) { for (const s of sides) bowl(h, c.at(s * 1.781, 0, 0), .356, .704); }
      else bowl(h, c, x ? .305 : .546, x ? .675 : .998, !x);
    }
  }
  const top = f.at(-1.826, 9.954, -4.169);
  border(top, m.walnut, 11.298, 6.886, -.095, .203, .233);
  border(top, m.dark, 10.984, 6.571, -.053, .149, .14);
  border(top, m.brass, 10.824, 6.411, -.042, .015, .113);
  border(top, m.ivory, 10.492, 6.079, -.016, .13, .071);
  for (const x of [-2.928, 2.928]) {
    top.box(m.walnut, x, -.103, 0, .19, .221, 6.784);
    top.box(m.dark, x, -.219, 0, .233, .042, 6.737);
    top.box(m.brass, x, -.238, 0, .035, .019, 6.712);
  }
  for (const x of [-4.116, 0, 4.116]) {
    const a = top.at(x, 0, 0);
    border(a, m.ivory, x ? 1.744 : 5.047, 5.502, -.015, .066, .05);
    if (!x) {
      a.disc(m.ivory, 0, -.027, 0, .697, .072, 36, .746);
      a.disc(m.brass, 0, -.057, 0, .628, .018, 32);
    }
    bowl(h, a, x ? .291 : .536, x ? .586 : .951, !x);
  }
  bowl(h, f.at(5.824, 9.956, -4.243), .313, .779);
  bowl(h, f.at(5.794, 9.956, -10.932), .411, 1.26);
  lantern(h, f.at(5.794, 5.163, -14.132));
  for (const x of [-4.101, 4.101]) lantern(h, f.at(x, 2.198, -.734, pi));
  for (const x of [-3.746, 1.862]) lantern(h, f.at(x, storey + 2.076, -7.758));
}
