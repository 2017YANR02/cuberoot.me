import * as THREE from 'three';
import type { Vec3 } from './space-state';
import { both, pi, type Mat, type Suite } from './space-shanghai-bund-peninsula-suite-kit';

export function tableLamp(k: Suite, x: number, y: number, z: number) {
  const { m, disc, turn } = k;
  disc(m.macassar, x, y + .029, z, .163, .058, .163, 1, 12);
  turn(m.brass, x, y, z, [[.139, .055], [.138, .073], [.054, .091], [.041, .156], [.041, .396], [.076, .418]], 1, 12);
  disc(m.crystal, x, y + .249, z, .078, .208, .078, .74, 8);
  disc(m.shade, x, y + .547, z, .221, .278, .221, .792, 20);
  disc(m.bronze, x, y + .41, z, .224, .011, .224, 1, 20);
  disc(m.brass, x, y + .686, z, .176, .009, .176, 1, 20);
  disc(m.brass, x, y + .712, z, .019, .049, .019, .66, 8);
}

export function flowers(k: Suite, x: number, y: number, z: number, size = 1, count = 9) {
  const { m, turn, leaf, rod } = k;
  const s = size;
  turn(m.china, x, y, z, [[.084 * s, 0], [.128 * s, .097 * s], [.097 * s, .207 * s], [.064 * s, .19 * s], [.095 * s, .049 * s]], 1, 12);
  for (let i = 0; i < count; i++) {
    const a = i * 2.4;
    const r = .16 * s * Math.sqrt(i / count);
    const cx = x + Math.sin(a) * r, cz = z + Math.cos(a) * r;
    const top = y + (.434 + .024 * Math.cos(7 * i) - .119 * i / count) * s;
    rod(m.green, [x, .06 * s + y, z], [cx, top, cz], .006, .006, false);
    leaf([cx, top, cz], .059 * s, .062 * s, .061 * s, i % 5 === 3 ? m.veil : m.flower, .27 * i, -.119 * i);
    if (i % 2 === 1) leaf([x + (cx - x) * 1.09, top - .061 * s, z + (cz - z) * 1.13],
      .033 * s, .111 * s, .04 * s, m.green, .96 * Math.cos(a), -1.07 * Math.sin(a));
  }
}

export function glass(k: Suite, x: number, y: number, z: number, flute = false) {
  const { m, turn } = k;
  const r = flute ? .027 : .044, h = flute ? .233 : .186;
  turn(m.clear, x, y, z, [[.036, 0], [.032, .006], [.004, .013], [.004, .092],
  [r, .124], [r * .849, h], [r * .757, h - .001], [r * .794, .123], [.002, .1]], 1, 8);
  if (flute) k.disc(m.brass, x, y + .14, z, .023, .05, .023, 1, 8);
}

// Pinch the corners towards a sewn rim and leave the central filling soft.
export function cushion(k: Suite, mat: Mat, x: number, y: number, z: number,
  w: number, h: number, d: number, tilt: number, roll: number) {
  const geo = new THREE.SphereGeometry(1, 12, 7);
  const p = geo.attributes.position;
  const bulge = (a: number) => Math.sign(a) * Math.pow(Math.abs(a), .596);
  for (let i = 0; i < p.count; i++) {
    const u = bulge(p.getX(i)), v = bulge(p.getY(i)), t = bulge(p.getZ(i));
    const tuck = 1 - .087 * Math.pow(Math.abs(u), 5) * Math.sin(15 * v + u)
      - .057 * Math.pow(Math.abs(v), 6) * Math.cos(19 * u - 2 * v);
    p.setXYZ(i, u * w * .5 * (1 + .054 * v * v), v * h * .5 * (1 + .038 * u * u), t * d * .5 * tuck);
  }
  geo.computeVertexNormals();
  k.add(mat, geo.rotateX(tilt).rotateZ(roll), x, y, z);
}

export function clubChair(k: Suite, x: number, z: number, yaw: number, cloth = k.m.plum) {
  const { m, frame, rod, strip, disc, box } = k;
  frame(x, z, yaw, () => {
    for (const s of both) for (const t of both) {
      rod(m.macassar, [s * .292, .026, t * .267], [s * .259, .291, t * .237], .056, .051, false);
      box(m.brass, s * .289, .061, t * .263, .062, .042, .059);
    }
    disc(m.macassar, 0, .253, 0, .404, .114, .376, 1.046, 18);
    disc(cloth, 0, .36, 0, .44, .172, .415, 1, 20);
    box(cloth, 0, .45, .067, .657, .19, .686, .087);
    const point = (u: number, outer: boolean, high: boolean): Vec3 => {
      const a = (u - .5) * 3.74;
      const r = (outer ? .454 : .35) + (high ? .044 : 0);
      const h = high ? .697 + .28 * Math.cos(a * .83) : .279;
      return [Math.sin(a) * r, h, -Math.cos(a) * r * .93];
    };
    strip(cloth, 18, (u, top) => point(u, false, top));
    strip(cloth, 18, (u, top) => point(1 - u, true, top));
    strip(cloth, 18, (u, out) => point(u, out, true));
    for (const s of both) {
      const a = (s + 1) / 2;
      strip(cloth, 1, (u, top) => point(a, u === a, top));
    }
    cushion(k, m.flax, 0, .738, -.175, .487, .387, .218, -.285, .073);
  });
}

export function sofa(k: Suite, x: number, z: number, yaw: number, w: number) {
  const { m, frame, box } = k;
  frame(x, z, yaw, () => {
    for (const s of both) {
      for (const a of both) box(m.macassar, s * (w * .5 - .189), .107, a * .35, .134, .171, .126);
      box(m.veil, s * (w * .5 - .11), .464, 0, .221, .586, 1.021, .081);
      box(m.flax, s * (w * .5 - .11), .716, 0, .225, .051, 1.015, .022);
    }
    box(m.macassar, 0, .156, 0, w - .127, .05, .846);
    box(m.veil, 0, .25, 0, w - .072, .187, .994, .06);
    box(m.veil, 0, .649, -.393, w - .102, .837, .216, .074, 0, -.103);
    for (let i = -1; i <= 1; i++) {
      const span = (w - .45) / 3;
      box(m.veil, i * span, .406, .112, span - .012, .198, .803, .074);
      box(m.veil, i * span, .793, -.224, span - .008, .526, .185, .071, 0, -.142);
    }
    for (const a of both) {
      cushion(k, m.plum, a * (w * .5 - .416), .76, -.022, .48, .474, .242, -.242, -a * .188);
      cushion(k, m.rug, a * (w * .5 - .733), .688, .143, .419, .353, .212, -.233, a * .138);
    }
  });
}

// Staggered drops, paired tiers and a narrow central stem. Keep the light
// source inside the cut glass, with a clear interval below the suspension.
export function chandelier(k: Suite, x: number, z: number) {
  const { m, disc, rod, leaf, turn, box, place } = k;
  place(x, 0, z, 0, () => {
    disc(m.brass, 0, 7.028, 0, .333, .121, .333, .916, 24);
    disc(m.bronze, 0, 6.928, 0, .178, .091, .178, 1.29, 16);
    disc(m.brass, 0, 5.899, 0, .027, 2.05, .027, 1, 10);
    turn(m.brass, 0, 4.875, 0, [[.075, 0], [.146, .105], [.083, .147], [.05, .363]], 1, 12);
    for (let i = 0; i < 6; i++) {
      const a = i * pi / 3;
      rod(m.brass, [.055 * Math.cos(a), 5.164, .055 * Math.sin(a)],
        [.712 * Math.cos(a), 4.72, .712 * Math.sin(a)], .025, .025, false);
    }
    for (const [r, y, n] of [[.746, 4.712, 26], [.478, 4.236, 17], [.264, 3.894, 10]]) {
      disc(m.brass, 0, y, 0, r, .067, r, 1, n);
      disc(m.shade, 0, y - .046, 0, r * .847, .062, r * .847, 1, n);
      for (let j = 0; j < n; j++) {
        const a = j * 2 * pi / n;
        const h = .257 + .162 * r + .063 * (j % 2);
        k.frame(r * .942 * Math.cos(a), r * .942 * Math.sin(a), a, () => {
          box(m.crystal, 0, y - .025 - h * .5, 0, .058, h, .109);
          leaf([0, y - .057 - h, 0], .042, .083, .062, j % 3 ? m.crystal : m.lamp, -.08);
        });
      }
    }
    leaf([0, 3.479, 0], .1, .171, .1, m.crystal);
    rod(m.brass, [0, 3.553, 0], [0, 3.916, 0], .031, .031, false);
  });
}

export function fireplace(k: Suite, width: number, tall: boolean) {
  const { m, box, border } = k;
  const w = width;
  box(m.nero, 0, .068, .213, w + .177, .101, .463);
  box(m.marble, 0, .641, .088, w, 1.102, .163, 0, .45);
  box(m.lacquer, 0, .525, .18, w - .409, .795, .063);
  border(m.brass, 0, .55, .228, w - .35, .84, .023, .024);
  box(m.marble, 0, 1.191, .153, w + .121, .123, .336);
  box(m.brass, 0, 1.108, .149, w + .055, .044, .263);
  for (const s of both) {
    box(m.marble, s * (w * .5 - .088), .637, .228, .157, .961, .131);
    for (let i = -1; i <= 1; i++) box(m.plaster, s * (w * .5 - .088) + i * .037, .666, .3, .018, .76, .021);
    box(m.nero, s * (w * .5 - .087), .164, .232, .226, .129, .189);
    box(m.nero, s * (w * .5 - .087), 1.016, .232, .212, .106, .186);
  }
  for (let i = -6; i <= 6; i++) box(m.bronze, i * (w - .56) / 12, .244, .291, .014, .257, .021);
  box(m.brass, 0, .344, .291, w - .456, .026, .031);
  if (tall) {
    box(m.mirror, 0, 2.452, .031, w - .093, 2.14, .055);
    border(m.bronze, 0, 2.442, .09, w + .069, 2.312, .081, .094);
    border(m.brass, 0, 2.442, .149, w - .093, 2.151, .021, .039);
  }
}
