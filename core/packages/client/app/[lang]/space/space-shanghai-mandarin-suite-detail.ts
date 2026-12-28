import * as THREE from 'three';
import { both, type Studio } from './space-bund-regent-interiors-kit';
import type { Vec3 } from './space-state';

// Drapery, embroidered petals, and the turned edges of the sheets are cut
// from parametric surfaces. UV0 is reserved for room occlusion and bounce.
export function cloth(k: Studio, mat: THREE.Material, nx: number, ny: number,
  at: (u: number, v: number) => Vec3) {
  const sheet = new THREE.PlaneGeometry(1, 1, nx, ny);
  const p = sheet.attributes.position;
  for (let i = 0; i < p.count; ++i) p.setXYZ(i, ...at(.5 + p.getX(i), .5 - p.getY(i)));
  sheet.computeVertexNormals();
  k.add(mat, sheet);
}

// Linear trim needs only a single segment along each side. Reserve the
// denser indoor lighting grid for exposed floors, walls and tabletops.
export function trim(k: Studio, m: THREE.Material, x: number, y: number, z: number,
  width: number, height: number, depth: number) {
  k.add(m, new THREE.BoxGeometry(width, height, depth), x, y, z);
}

export function downlight(k: Studio, x: number, y: number, z: number) {
  const { m, disc } = k;
  disc(m.bronze, x, y - .004, z, .047, .008, .047, 1, 12);
  disc(m.wick, x, y - .01, z, .029, .006, .029, 1, 10);
}

// One stem bends out of each little fluted cup. The leaf and the petals
// share its end position so changing the size keeps the bouquet assembled.
export function freesias(k: Studio, x: number, y: number, z: number, size: number, count: number) {
  const { m, turn, place, ball, rod } = k;
  place(x, y, z, 0, () => {
    turn(m.glass, 0, 0, 0, [[.04, 0], [.047, .01], [.052, .096], [.047, .096], [.043, .011]], 1, 12);
    turn(m.tea, 0, .005, 0, [[.042, 0], [.046, .053], [.002, .053]], 1, 12);
    for (let i = 0; i < count; ++i) {
      const angle = 2.4 * i, f = (i + .5) / count;
      const h = size * (1.05 - .26 * f + .06 * Math.cos(i * 17));
      const span = Math.sqrt(f) * size * .358;
      place(0, 0, 0, angle, () => {
        rod(m.leaf, [-.009, .013, 0], [span, h, 0], .0046);
        ball(m.leaf, span * .85, h * .72, 0, .019, h * .22, .005, 5, .21, -.48);
        ball(m.petal, span, h, 0, .019, .029, .018, 6, .3, -.43);
        for (const s of both) ball(m.petal, span + .007, h + .011, s * .012, .016, .019, .008, 5, .42 * s, -.45);
      });
    }
  });
}
