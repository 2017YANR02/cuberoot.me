import * as T from 'three';
import { seq } from './space-bund-yuanming-kit';
import { ellipse, pi, signs, type Atelier, type Brush } from './space-shanghai-yuanming-explore-kit';

// The flowers were photographed at different seasons. Keep the late winter
// counter arrangements and the existing model's planting on the exterior.
export function arrangement(k: Atelier, x: number, y: number, z: number, s: number, seed: number, count: number) {
  const { m, add, place, disc, turn, bead, rod } = k;
  place(x, y, z, .61 * seed, () => {
    const pot = seed % 2 ? m.marble : m.brass;
    turn(pot, 0, 0, 0, [[.118 * s, 0], [.121 * s, .035 * s], [.211 * s, .149 * s],
      [.235 * s, .303 * s], [.188 * s, .393 * s], [.114 * s, .432 * s],
      [.119 * s, .485 * s], [.13 * s, .484 * s]], .854, 12);
    disc(m.brass, 0, s * .476, 0, s * .139, s * .031, s * .113, 1.04, 12);
    for (const j of seq(6)) {
      const a = pi * 2 * j / 6;
      bead(m.jade, .228 * s * Math.sin(a), .271 * s, .201 * s * Math.cos(a), .029 * s, .065 * s, .024 * s);
    }
    for (const j of seq(count)) {
      const a = seed * .812 + j * 2.395, r = (.24 + .104 * (j % 4)) * s, h = (.81 + .27 * Math.sin(1.91 * a) + .08 * (j % 3)) * s;
      const dx = r * Math.cos(a), dz = r * Math.sin(a), stem = j % 3 === 1 ? m.honey : m.moss;
      rod(stem, [0, s * .437, 0], [dx, h, dz], .012 * s, .012 * s, false);
      const q = s * (.056 + .016 * Math.cos(a * 1.5));
      const hue = [m.ochre, m.chalk, m.rose, m.red, m.ochre, m.rose, m.chalk][(j + seed) % 7];
      for (const t of signs) {
        const leaf = new T.OctahedronGeometry(1).scale(.052 * s, .144 * s, .024 * s)
          .rotateX(t * .953).rotateZ(.618 * t).rotateY(a);
        add(stem, leaf, dx * .694, h * .674 + s * .177, dz * .71 + t * .036 * s);
      }
      for (const n of seq(5)) {
        const t = a + n * pi * .4;
        const petal = new T.OctahedronGeometry(1).scale(q * .57, q, q * .37)
          .rotateX(.54 + .18 * Math.sin(j)).rotateZ(t).rotateY(a);
        add(hue, petal, dx - .71 * q * Math.sin(t) * Math.cos(a), h + .72 * q * Math.cos(t),
          dz + .71 * q * Math.sin(t) * Math.sin(a));
      }
      bead(m.ochre, dx, h, dz, .031 * s);
      if (j % 3) continue;
      const ax = dx * 1.36, az = dz * 1.22, ah = h + s * .353;
      rod(m.honey, [dx * .75, .113 * s + h * .75, dz * .75], [ax, ah, az], .008 * s, .009 * s, false);
      for (let i = 0; i < 4; ++i)
        bead(i === 1 ? m.rose : m.plaster, ax - .05 * dx * i, ah - .055 * s * i, az - .042 * dz * i, .024 * s);
    }
  });
}

// A small repertoire of flower, branch and bird inlays. The drawings are
// original shapes, used on terrazzo and brocade independently of the font.
export function bird(k: Atelier, x: number, y: number, z: number, scale: number,
  mat: Brush, plane: 'front' | 'up' | 'down' = 'front') {
  const { motif, m } = k;
  const map = (u: number, v: number): [number, number] => [x + u * scale, y + v * scale];
  const sign = plane === 'down' ? -1 : 1;
  motif(mat, [[-.472, -.062], [-.253, -.091], [-.03, -.185], [.132, -.137],
    [.236, -.028], [.301, .17], [.27, .24], [.166, .235], [.117, .14],
    [.03, .073], [-.179, .09], [-.281, .019]].map(([u, v]) => map(u, v)), z, plane);
  motif(m.brass, [map(.292, .211), map(.402, .153), map(.283, .141)], z + .001 * sign, plane);
  motif(m.ink, ellipse(...map(.239, .193), .017 * scale, .017 * scale, 7), z + .002 * sign, plane);
  for (let i = 0; i < 3; ++i) {
    const a = -.34 - .16 * i;
    motif(i === 1 ? m.brass : m.cloud, ellipse(...map(-.085 - .032 * i, .005 + i * .071),
      (.202 + i * .032) * scale, .056 * scale, 9, a), z + .002 * (i + 1) * sign, plane);
    motif(mat, ellipse(...map(-.434 - .034 * i, -.062 - .038 * i),
      .215 * scale, .022 * scale, 9, .144 * i), z + .001 * (i + 1) * sign, plane);
  }
}

export function flacon(k: Atelier, x: number, y: number, z: number, style: number) {
  const { m, disc, box } = k;
  const h = [.114, .168, .127, .149][style % 4], mat = [m.amber, m.marble, m.rose, m.turquoise][style % 4];
  if (style % 3 === 0) disc(mat, x, y + h * .5, z, .051, h, .051, .862, 8);
  else box(mat, x, y + h * .5, z, .087, h, .071);
  box(m.plaster, x, y + h * .482, z + (style % 3 ? .037 : .046), .052, .047, .006);
  box(m.brass, x, y + h * .48, z + (style % 3 ? .042 : .05), .028, .008, .004);
  disc(m.brass, x, y + h + .018, z, .024, .039, .024, 1.024, 7);
  box(style % 2 ? m.ink : m.walnut, x, y + h + .047, z, .055, .027, .052);
}
