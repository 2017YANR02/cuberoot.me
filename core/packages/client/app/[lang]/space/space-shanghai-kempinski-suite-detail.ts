import * as THREE from 'three';
import { pi, both, type Studio } from './space-bund-regent-interiors-kit';
import type { Vec3 } from './space-state';

// Small fittings need no extra tessellation. Only visible architectural
// surfaces use a higher resolution grid to carry the lamp gradients.
export function fitting(k: Studio, material: THREE.Material, x: number, y: number, z: number,
  w: number, h: number, d: number, pitch = 0, roll = 0) {
  const geometry = new THREE.BoxGeometry(w, h, d);
  if (pitch) geometry.rotateX(pitch);
  if (roll) geometry.rotateZ(roll);
  k.add(material, geometry, x, y, z);
}

// Row zero is the top selvedge. A grid running rightwards and then down
// faces +Z. A grid running rightwards and then towards +Z faces upwards.
export function fabric(k: Studio, material: THREE.Material, across: number, rows: number,
  point: (u: number, v: number) => Vec3) {
  const piece = new THREE.PlaneGeometry(1, 1, across, rows);
  const p = piece.attributes.position;
  for (let j = 0; j <= rows; ++j) {
    for (let i = 0; i <= across; ++i) p.setXYZ(j * (across + 1) + i, ...point(i / across, j / rows));
  }
  piece.computeVertexNormals();
  k.add(material, piece);
}

export function lampshade(k: Studio, x: number, y: number, z: number, radius: number) {
  const { m, turn, disc, rod } = k;
  const r = radius, h = r * 1.22;
  turn(m.glow, x, y, z, [[r, 0], [.855 * r, h], [.832 * r, h], [r * .975, .002]], 1, 24);
  disc(m.silk, x, y + .008, z, r * .977, .005, r * .977, 1, 24);
  for (const a of [0, 2 * pi / 3, 4 * pi / 3])
    rod(m.gold, [x, y + h - .022, z], [x + .84 * r * Math.cos(a), y + h - .021, z + .84 * r * Math.sin(a)], .005, .005, false);
  for (const t of [0, 1]) {
    const q = r * (1 - .145 * t);
    turn(m.gold, x, y + t * (h - .008), z, [[q + .001, 0], [q, .008]], 1, 24);
  }
}

// A single stem arches over its dark glazed pot. Successive butterfly
// orchid flowers are worked on both sides of the stem with a small lip.
export function orchids(k: Studio, x: number, y: number, z: number, size: number, light = true) {
  const { m, turn, place, tube, ball, disc } = k;
  place(x, y, z, 0, () => {
    const r = size * .166;
    turn(m.wenge, 0, 0, 0, [[.72 * r, 0], [r, .27 * size], [1.02 * r, .29 * size], [.92 * r, .299 * size]], 1, 12);
    disc(m.piano, 0, size * .282, 0, r * .964, .009, r * .964, 1, 12);
    for (let i = 0; i < 5; ++i) {
      place(0, .272 * size, 0, 2.4 * i, () => {
        ball(i % 2 ? m.olive : m.leaf, .1 * size, .098 * size, 0, r * 1.09, .012 * size, r * .49, 7, .2, .61 + .2 * i);
      });
    }
    const branch = (t: number): Vec3 =>
      [size * (.36 * t ** 2 - .074 * t), size * (.272 + .72 * Math.sin(t * 1.93)), .016 * Math.sin(7 * t)];
    tube(m.leaf, [0, .28, .57, .84, 1].map(branch), .003, 12);
    for (let i = 0; i < 5; i++) {
      place(...branch(.456 + .133 * i), i % 2 ? .56 : -.382, () => {
        const a = size * (.064 - .006 * i);
        for (const s of both)
          ball(light ? m.silk : m.petal, s * .61 * a, .24 * a, .49 * a, .89 * a, .687 * a, .25 * a, 6, -.55, s * .57);
        ball(m.ochre, 0, -.16 * a, a, .41 * a, .38 * a, .33 * a, 5);
      });
    }
  });
}

export function television(k: Studio, x: number, y: number, z: number, width: number) {
  const { m, box } = k;
  const h = .5625 * width;
  box(m.piano, x, y, z, width + .048, h + .05, .067, .012);
  fitting(k, m.silver, x, y, z + .034, width + .019, h + .02, .007);
  k.tone(.79, () => fitting(k, m.piano, x, y, z + .04, width, h, .008));
  fitting(k, m.silver, x, y - .5 * h - .012, z + .039, .077, .005, .004);
  fitting(k, m.petal, x + .47 * width, y - .5 * h - .012, z + .039, .006, .003, .004);
}
