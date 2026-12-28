import * as THREE from 'three';
import { pi, both, type Studio } from './space-bund-regent-interiors-kit';
import type { Vec3 } from './space-state';

export type Paint = THREE.Material;

// Match the three / three / two window modules across the northwest facet.
// X runs from the west corner towards the short north facade. Z goes in.
export const width = 11.48223;
export const depth = 74 / width;
export const lounge = width * 3 / 8;
export const bathroom = width * 6 / 8;
export const ceiling = 2.92;

// One lightmap sample at either end of a fine moulding, a denser grid
// for surfaces that carry a pool of light or a furniture contact shadow.
export function trim(k: Studio, m: Paint, x: number, y: number, z: number,
  w: number, h: number, d: number) {
  k.add(m, new THREE.BoxGeometry(w, h, d), x, y, z);
}

export function textile(k: Studio, m: Paint, nx: number, ny: number, at: (u: number, v: number) => Vec3) {
  const geo = new THREE.PlaneGeometry(1, 1, nx, ny);
  const p = geo.getAttribute('position');
  for (let j = 0; j <= ny; ++j) for (let i = 0; i <= nx; ++i)
    p.setXYZ(j * (nx + 1) + i, ...at(i / nx, j / ny));
  geo.computeVertexNormals();
  k.add(m, geo);
}

// A short cylindrical drum with cut-glass drops beneath it. The bathroom
// version is narrower and its mounting disc sits on the dark soffit.
export function pendant(k: Studio, x: number, top: number, z: number, radius: number) {
  const { m, disc, rod, turn, ring, add } = k;
  const r = radius, bottom = top - .59;
  disc(m.bronze, x, top - .018, z, .128, .036, .128, 1, 16);
  rod(m.gold, [x, top - .034, z], [x, bottom + .18, z], .022);
  turn(m.glow, x, bottom, z, [[r, 0], [r, .282], [r - .009, .282], [r - .009, .014]], 1, 28);
  disc(m.glow, x, bottom + .019, z, r - .006, .018, r - .006, 1, 28);
  for (const y of [bottom, bottom + .284]) ring(m.gold, x, y, z, r, .007, r, false, 28);
  // Scalloped gold tracery on the shade. The slender curved ribbons follow
  // the drum circumference, including their return on the far side.
  for (let j = 0; j < 14; ++j) {
    k.strip(m.gold, 14, (u, top) => {
      const a = 2 * pi * (j + u) / 14, b = .082 + .141 * Math.sin(pi * u);
      return [x + (r + .002) * Math.sin(a), bottom + b + (top ? .007 : 0), z + (r + .002) * Math.cos(a)];
    });
    const a = 2 * pi * (j + .5) / 14;
    add(m.gold, new THREE.OctahedronGeometry(.014).scale(1, 2.32, 1),
      x + r * Math.sin(a), bottom + .154, z + r * Math.cos(a));
  }
  for (let j = 0; j < 2; j++) {
    const n = j ? 12 : 24;
    for (let i = 0; i < n; i++) {
      const a = (2 * pi * i + j) / n;
      const u = x + r * (.91 - j * .39) * Math.sin(a);
      const v = z + r * (.91 - j * .39) * Math.cos(a);
      const d = .066 + j * .047 + .019 * (i % 2);
      trim(k, m.gold, u, bottom - .5 * d, v, .003, d + .04, .003);
      for (let s = 1; s <= 2; ++s)
        add(m.crystal, new THREE.OctahedronGeometry(.018).scale(1, s === 1 ? 1.4 : 1.8, 1),
          u, bottom - d * .52 * s, v);
    }
  }
  disc(m.bronze, x, bottom - .067, z, .014, .175);
  add(m.crystal, new THREE.IcosahedronGeometry(.055).scale(1, 1.36, 1), x, bottom - .186, z);
}

export function readingLamp(k: Studio, x: number, z: number, sign: number) {
  const { m, disc, rod, ring } = k;
  disc(m.bronze, x, .016, z, .148, .031);
  disc(m.gold, x, .032, z, .111, .012);
  rod(m.silver, [x, .032, z], [x, 1.206, z], .024);
  rod(m.silver, [x, 1.185, z], [x + .157 * sign, 1.185, z + .118], .018);
  x += .157 * sign;
  z += .118;
  rod(m.gold, [x, 1.167, z], [x, 1.378, z], .028);
  disc(m.glow, x, 1.386, z, .208, .239, .208, .988, 24);
  for (const s of both) ring(m.bronze, x, 1.386 + .12 * s, z, .208, .006, .208, false, 24);
}

// A low amethyst vase and a branching spray of orchids. Cut the curved
// petals to a real width even at the tips so they survive the city weld.
export function flowers(k: Studio, x: number, y: number, z: number, h = .286) {
  const { m, turn, rod, place, ball } = k;
  const s = h / .3;
  turn(m.cabernet, x, y, z, [[.038, 0], [.05, .014], [.054, .082],
    [.041, .108], [.027, .136], [.032, .15], [.025, .15], [.023, .127]], 1, 12);
  for (let i = 0; i < 5; ++i) {
    const a = 2.4 * i, r = (.02 + .021 * i) * s;
    const top = .146 + (h - .146) * (1 - i * .098);
    place(x, y, z, a, () => {
      rod(m.leaf, [0, .119, 0], [r, top, 0], .005);
      ball(m.leaf, r * .67, .135 + .03 * s, 0, .014, .037, .009, 5, 0, -.76);
      for (let j = 0; j < 5; ++j) {
        const ang = 2 * pi * j / 5 + .71 * i;
        k.tone(.9 + .14 * Math.cos(ang), () =>
          textile(k, m.petal, 4, 2, (u, v) => {
            const t = (.004 + .041 * u) * s;
            const b = ((v - .5) * .046 * (.23 + Math.sin(pi * u))) * s;
            return [r + t * Math.cos(ang) - b * Math.sin(ang), top + t * Math.sin(ang) + b * Math.cos(ang),
              s * (.012 * Math.sin(pi * u) + .011 * v * v - .012 * v)];
          }));
      }
      ball(m.gold, r, top, .008, .008, .008, .007, 5);
    });
  }
}
