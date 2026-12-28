import * as THREE from 'three';
import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import type { Vec3 } from './space-state';

// Keep a single span for fine profiles. Faces receiving broad contact shadows
// are gridded separately so small trim does not consume the room mesh budget.
export function trim(k: Studio, material: THREE.Material,
  x: number, y: number, z: number, w: number, h: number, d: number) {
  k.add(material, new THREE.BoxGeometry(w, h, d), x, y, z);
}

export function patch(k: Studio, material: THREE.Material, cols: number, rows: number,
  point: (u: number, v: number) => Vec3) {
  const geo = new THREE.PlaneGeometry(1, 1, cols, rows);
  const p = geo.getAttribute('position');
  for (let i = 0; i < p.count; ++i) p.setXYZ(i, ...point(p.getX(i) + .5, .5 - p.getY(i)));
  geo.computeVertexNormals();
  k.add(material, geo);
}

export function carpet(k: Studio, x: number, z: number, w: number, d: number, mat = k.m.pearl) {
  trim(k, k.m.grey, x, .0065, z, w, .013, d);
  k.add(mat, new THREE.PlaneGeometry(w, d, Math.ceil(w / .124), Math.ceil(d / .124))
    .rotateX(-pi / 2), x, .014, z);
  for (const s of both) {
    trim(k, k.m.linen, x, .014, z + s * (d / 2 - .009), w, .003, .018);
    trim(k, k.m.linen, x + s * (w / 2 - .009), .014, z, .018, .003, d - .037);
  }
}

// A hand-cut white magnolia, echoed in the bedside crystal, the folding screen
// and the shower engraving. The ivory petals curl back from a saffron centre.
export function magnolias(k: Studio, x: number, y: number, z: number, size = .31, n = 3) {
  const { m, turn, place, rod, ball } = k;
  place(x, y, z, 0, () => {
    turn(m.glass, 0, 0, 0, [[.048, 0], [.065, .016], [.055, .101], [.042, .135], [.036, .134]], 1, 12);
    turn(m.aqua, 0, 0, 0, [[.045, .004], [.056, .01], [.054, .065], [.001, .065]], 1, 12);
    for (let i = 0; i < n; ++i) {
      const a = i * 2.4 + .3, r = size * (.12 + .14 * i / n);
      const h = size * (1 - .28 * i / n), u = r * Math.cos(a), v = r * Math.sin(a);
      rod(m.leaf, [0, .031, 0], [u, h, v], .005);
      ball(m.leaf, .77*u, .713*h, .77*v, .025, .068, .009, 6, .58, -.55);
      place(u, h, v, a, () => {
        ball(m.ochre, 0, .018, 0, .012, .026, .012, 6);
        for (let j = 0; j < 7; ++j) {
          place(0, 0, 0, j * 2.4, () => {
            const lift = .53 + .69 * j / 6;
            patch(k, j % 3 ? m.satin : m.silk, 5, 3, (t, b) => {
              const width = .023 * (.06 + Math.sin(pi * t) ** .64);
              return [.004 + .068*t*Math.cos(lift) + .009*Math.sin(pi*t),
                .076*t*Math.sin(lift) + width * .42 * (2*b-1) ** 2, width*(2*b-1)];
            });
          });
        }
      });
    }
  });
}

export function panelControls(k: Studio, x: number, y: number, z: number, yaw: number) {
  k.place(x, y, z, yaw, () => {
    const { m } = k;
    trim(k, m.smoke, 0, 0, 0, .194, .089, .018);
    trim(k, m.silver, 0, 0, .012, .188, .084, .01);
    for (let j = -1; j <= 1; ++j) {
      trim(k, m.satin, j*.058, 0, .019, .055, .065, .008);
      trim(k, m.bronze, j*.058, .012, .024, .022, .004, .002);
    }
  });
}

export function tablet(k: Studio, x: number, y: number, z: number, yaw: number) {
  const { m, place } = k;
  place(x, y, z, yaw, () => {
    trim(k, m.silver, 0, .008, 0, .168, .016, .089);
    trim(k, m.bronze, 0, .052, -.027, .079, .092, .012);
    k.box(m.satin, 0, .118, .009, .151, .211, .012, .005, -.257);
    const face = (a: number, h: number, d: number, w: number, t: number, mat: THREE.Material) =>
      k.box(mat, a, .118+h*Math.cos(.257)+d*Math.sin(.257), .009-h*Math.sin(.257)+d*Math.cos(.257),
        w, t, .002, 0, -.257);
    face(0, 0, .007, .136, .182, m.piano);
    face(0, .041, .009, .094, .005, m.silver);
    for (const u of [-.041, 0, .041]) for (const b of [-.014, -.056])
      face(u, b, .009, .031, .021, b < -.03 ? m.smoke : m.aqua);
  });
}
