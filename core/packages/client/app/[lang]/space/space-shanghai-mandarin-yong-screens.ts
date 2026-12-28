import * as THREE from 'three';
import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import { cloth } from './space-shanghai-mandarin-suite-detail';
import { outline, peg, trim } from './space-shanghai-mandarin-yong-work';

// Fixed rails above and below each perforated screen. Inside the mortised
// frame a chain of four-lobed openings leaves sight lines between tables.
export function flowerWindow(k: Studio, x: number, y: number, z: number, w: number, h: number) {
  const { m, place, rod } = k;
  place(x, y, z, 0, () => {
    outline(k, m.walnut, 0, 0, 0, w, h, .064, .103);
    outline(k, m.gold, 0, 0, 0, w - .128, h - .128, .013, .069);
    const rows = Math.max(1, Math.round((h - .18) / (w - .18)));
    const span = (h - .168) / rows;
    for (let j = 0; j < rows; j++) place(0, span * (j - (rows - 1) / 2), 0, 0, () => {
      const a = (w - .168) / 2, b = span / 2;
      // Continuous pierced rose with a darker cut edge.
      const polar = (f: number, d: number) => {
        const t = f * 2 * pi;
        const r = .683 + .135 * Math.cos(t * 4);
        return [(a * r + d) * Math.cos(t), (b * r + d) * Math.sin(t)];
      };
      for (const s of both) {
        k.strip(m.maple, 32, (f, hi) => {
          const [u, v] = polar(s * f, hi ? -.017 : .017);
          return [u, v, s * .022];
        });
        k.strip(m.walnut, 32, (f, hi) => {
          const [u, v] = polar(s * f, s * .017);
          return [u, v, hi ? .022 : -.022];
        });
        for (const t of both) {
          rod(m.walnut, [s * a * .386, t * b * .386, 0], [s * a, t * b, 0], .029, .042, false);
          rod(m.walnut, [s * a * .69, t * b * .69, 0], [s * a * .996, t * b * .37, 0], .022, .033, false);
        }
        trim(k, m.gold, a * .905 * s, 0, 0, a * .206, .024, .025);
        trim(k, m.gold, 0, b * .905 * s, 0, .024, b * .206, .025);
      }
      if (j) trim(k, m.walnut, 0, -b, 0, a * 2 + .025, .031, .048);
    });
  });
}

// Physical pleats carry several separate translucent silhouettes. Both
// faces follow the same warp as the voile, including the weighted hem.
export function inkVoile(k: Studio, x: number, z: number, yaw: number, w: number, seed: number, sill = .172) {
  const { m, place, strip } = k;
  place(x, 0, z, yaw, () => {
    const y = 3.735;
    for (const s of both) trim(k, m.bronze, w * .41 * s, 3.962, 0, .021, .438, .021);
    trim(k, m.gold, 0, y + .022, 0, w + .086, .045, .046);
    const drape = (u: number, h: number, d: number): [number, number, number] => {
      const pitch = 10 * pi * u + .16 * Math.sin(seed + u * 5);
      return [w * (u - .5), sill + (h - .172) * (y - sill) / (y - .172), d + .037 * Math.sin(pitch) + .007 * Math.sin(2 * pitch)];
    };
    cloth(k, m.silk, 42, 2, (u, v) => drape(u, y - v * (y - .172), 0));
    strip(m.gold, 42, (u, high) => drape(u, high ? .193 : .171, .0008));
    // Near and distant mountains. Each ridge has a distinct skyline.
    for (let r = 0; r < 3; ++r) {
      const ridge = (u: number) => .812 + r * .315 +
        .207 * Math.sin(6.32 * u + seed + .92 * r) +
        .108 * Math.sin(17.9 * u + 1.87 * seed) + .068 * Math.cos(32.7 * u - r);
      strip(r === 0 ? m.tea : m.grey, 42, (u, high) =>
        drape(u, ridge(u) - (high ? 0 : .132 + .117 * Math.sin(7 * u + seed + r)), .004 + .002 * r));
      strip(m.grey, 42, (u, high) => drape(u,
        ridge(u) - .189 - (high ? 0 : .016 * (1.3 + Math.cos(30 * u))), .011 + .002 * r));
    }
    for (let i = 0; i < 4; ++i) {
      const offset = .247 + .159 * i;
      const h = 2.1 + .247 * Math.sin(4.1 * i + seed);
      for (const s of both) strip(m.tea, 4, (u, high) =>
        drape(offset + s * u * .053, h + .054 * Math.sin(u * 2) - (high ? 0 : .014 - u * .012), .009));
    }
    for (const s of both) trim(k, m.gold, s * w * .5, (sill + y) / 2, 0, .009, y - sill, .012);
  });
}

export function lanternField(k: Studio) {
  const { m, turn, add } = k;
  const high = 4.21;
  // Stepped row heights echo the perspective of the wine-jar ceiling
  // in the hotel's own 2025 media brochure, page 17.
  for (let j = -2; j <= 2; ++j) {
    const z = 11.49 + .993 * j;
    trim(k, m.walnut, 0, high - .012, z, 10.1, .039, .076);
    for (let i = -5; i <= 5; ++i) {
      const x = i * .916;
      const h = 2.86 + .178 * Math.sin(i * .82 + j * .59) + .068 * Math.cos(j * 1.91);
      const d = .254 + .017 * Math.sin(4 * i + j);
      const top = h + .629;
      trim(k, m.bronze, x, (top + high) / 2, z, .009, high - top, .009);
      turn(m.glow, x, h, z, [[.106, 0], [d * .88, .089], [d, .234], [d * .748, .453],
        [.005, .629]], 1, 9);
      turn(m.bronze, x, h, z, [[.107, -.009], [.108, .005]], 1, 9);
      add(m.glow, new THREE.CircleGeometry(.107, 9).rotateX(pi / 2).rotateY(-pi / 2), x, h - .008, z);
    }
  }
}

// A shallow polished rim, a tier of vertical prisms and a small warm
// diffuser in the centre. The main room and private room use different sizes.
export function chandelier(k: Studio, x: number, z: number, radius: number, low: number) {
  const { m, turn, place } = k;
  place(x, 0, z, 0, () => {
    const top = low + .38;
    peg(k, m.bronze, 0, 4.18, 0, .126, .079);
    peg(k, m.gold, 0, (4.19 + top) / 2, 0, .012, 4.19 - top, 6);
    peg(k, m.glow, 0, low + .244, 0, radius * .78, .17, 24);
    peg(k, m.gold, 0, top - .032, 0, radius, .079, 24);
    turn(m.wick, 0, top, 0, [[radius + .001, -.072], [radius + .001, -.052]], 1, 24);
    const count = radius > .6 ? 32 : 21;
    for (let j = 0; j < count; ++j) {
      const a = 2 * pi * j / count, r = radius * .928;
      const h = low + .042 * (j % 3);
      const u = Math.cos(a) * r, v = Math.sin(a) * r;
      turn(m.crystal, u, 0, v, [[.004, h], [.044, h + .048], [.039, top - .068]], 1, 5);
    }
    peg(k, m.gold, 0, low + .142, 0, radius * .65, .037, 18);
    peg(k, m.crystal, 0, low + .049, 0, .058, .18, 7, .213);
  });
}
