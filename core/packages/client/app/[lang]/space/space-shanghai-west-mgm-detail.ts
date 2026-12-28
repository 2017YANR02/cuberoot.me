import * as THREE from 'three';
import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import type { Vec3 } from './space-state';

export type Finish = THREE.Material;
export const tau = pi * 2;

// Most strips are less than a hand's width. Leave subdivision for the
// broad surfaces that actually receive the soft, baked light.
export function board(k: Studio, mat: Finish, x: number, y: number, z: number,
  width: number, height: number, depth: number, tilt = 0, roll = 0) {
  const geo = new THREE.BoxGeometry(width, height, depth);
  if (tilt) geo.rotateX(tilt);
  if (roll) geo.rotateZ(roll);
  k.add(mat, geo, x, y, z);
}

export function flat(k: Studio, mat: Finish, x: number, y: number, z: number,
  width: number, depth: number, up = true, pitch = .32) {
  const plane = new THREE.PlaneGeometry(width, depth, Math.ceil(width / pitch), Math.ceil(depth / pitch));
  k.add(mat, plane.rotateX(up ? -pi / 2 : pi / 2), x, y, z);
}

export function wall(k: Studio, mat: Finish, x: number, y: number, z: number,
  width: number, height: number, yaw = 0, pitch = .36) {
  const plane = new THREE.PlaneGeometry(width, height, Math.ceil(width / pitch), Math.ceil(height / pitch));
  k.add(mat, plane.rotateY(-yaw), x, y, z);
}

// A ruled grid for pleated shades, upholstery, curved cloth and the lips
// of porcelain. Keep seam vertices explicit so opposite sides may differ.
export function cloth(k: Studio, mat: Finish, nu: number, nv: number,
  point: (u: number, v: number) => Vec3) {
  const geo = new THREE.PlaneGeometry(1, 1, nu, nv);
  const p = geo.getAttribute('position');
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    p.setXYZ(j * (nu + 1) + i, ...point(i / nu, j / nv));
  }
  geo.computeVertexNormals();
  k.add(mat, geo);
}

// A sewn cover has a narrow projecting welt where the two cones meet.
export function pillow(k: Studio, mat: Finish, x: number, y: number, z: number,
  w: number, h: number, d: number, lean = 0, roll = 0) {
  const geo = new THREE.SphereGeometry(1, 16, 10);
  const p = geo.getAttribute('position');
  const soften = (v: number, power: number) => Math.abs(v) < .000001 ? 0 : Math.sign(v) * Math.pow(Math.abs(v), power);
  for (let i = 0; i < p.count; i++) {
    const a = soften(p.getX(i), .48), b = soften(p.getY(i), .59), c = soften(p.getZ(i), .52);
    const tuck = .04 * Math.cos(12 * a + c) * Math.pow(Math.abs(b), 5) + .045 * Math.cos(14 * b - a) * a ** 4;
    const crown = 1 - .09 * Math.exp(-6 * (a * a + b * b)) - tuck;
    p.setXYZ(i, w * .5 * a * (1 + .017 * (1 - c * c)), h * .5 * b, d * .5 * c * crown);
  }
  geo.computeVertexNormals();
  k.add(mat, geo.rotateX(lean).rotateZ(roll), x, y, z);
}

export function downlight(k: Studio, x: number, y: number, z: number, r = .058) {
  const { m, disc } = k;
  disc(m.bronze, x, y - .006, z, r, .014, r, 1, 10);
  disc(m.wick, x, y - .015, z, r * .72, .006, r * .72, 1, 10);
}

export function socket(k: Studio, x: number, y: number, z: number, count = 3) {
  board(k, k.m.bronze, x, y, z, .065 * count + .014, .087, .014);
  for (let i = 0; i < count; ++i) {
    const a = x + (i - (count - 1) / 2) * .065;
    board(k, k.m.piano, a, y, z + .009, .059, .066, .009);
    board(k, k.m.wick, a, y + .019, z + .014, .013, .0024, .002);
  }
}

export function vase(k: Studio, mat: Finish, x: number, y: number, z: number,
  h: number, form = 0, sides = 14) {
  const radii = form === 0 ? [.13, .17, .25, .28, .104, .137] :
    form === 1 ? [.178, .174, .286, .19, .116, .156] : [.17, .2, .244, .175, .217, .231];
  const [a, b, c, d, e, f] = radii.map(r => r * h);
  k.turn(mat, x, y, z, [[a, 0], [b, h * .08], [c, h * .38], [d, h * .62],
    [e, h * .806], [e, h * .935], [f, h * .99], [f * .98, h], [f * .77, h], [e * .76, h * .834]], 1, sides);
  k.disc(k.m.piano, x, y + .847 * h, z, e * .78, .003, e * .78, 1, 10);
}

// Curl the edge of each calla around its spadix, widening the raised tip.
export function callas(k: Studio, x: number, y: number, z: number, h: number, n = 5) {
  const { m } = k;
  vase(k, m.piano, x, y, z, h * .45, 2);
  for (let j = 0; j < n; ++j) {
    k.place(x, y, z, j * 2.4, () => {
      const v = (.128 + .088 * Math.sin(j * 3.9)) * h, top = h * (.79 + .108 * Math.sin(j * 4.87));
      const r = h * .06;
      k.tube(m.leaf, [[0, h * .388, 0], [0, h * .54, v * .12], [0, top, v]], .009 * h, 4);
      k.ball(m.leaf, 0, h * .617, v + .033 * h, .039 * h, .191 * h, .022 * h, 7, .56);
      k.rod(m.gold, [0, top, v], [0, top + 1.93 * r, v + .5 * r], .29 * r);
      const petal = (u: number, a: number): Vec3 => {
        const t = (u - .5) * (tau + .37) + a * .3;
        const rad = r * (.27 + a * (.83 - .29 * Math.cos(t)) + .05 * u);
        return [rad * Math.sin(t), top + r * a * (1.88 - Math.cos(t)), v + rad * Math.cos(t) + r * a * .4];
      };
      cloth(k, m.satin, 9, 3, (u, a) => petal(1 - u, a));
      cloth(k, m.satin, 9, 3, (u, a) => {
        const [px, py, pz] = petal(u, a);
        return [px * .96, py + .001, v + (pz - v) * .96];
      });
    });
  }
}

// The passenger lift frames are closed, with a real depth to the jambs,
// threshold tracks and etched stainless leaves. Front faces local +Z.
export function lift(k: Studio, x: number, z: number, heading: number, h = 2.53) {
  k.place(x, 0, z, heading, () => {
    const { m } = k;
    board(k, m.piano, 0, h / 2, .017, 1.75, h, .034);
    for (const s of both) {
      board(k, m.bronze, s * .812, h * .5, .126, .184, h + .008, .254);
      board(k, m.gold, s * .789, h * .5, .261, .028, h, .016);
      board(k, m.silver, s * .36, h * .5, .073, .711, h - .018, .067);
      for (let j = 0; j < 9; j++) {
        const u = s * (.021 + .079 * j);
        board(k, j % 3 === 1 ? m.gold : m.bronze, u, h / 2, .108, .005, h - .02, .003);
      }
    }
    board(k, m.bronze, 0, h + .118, .127, 1.808, .236, .252);
    board(k, m.piano, 0, h + .107, .256, .305, .122, .01);
    for (const s of both) board(k, m.wick, s * .019, h + .108, .264, .056, .01, .005, 0, -s * .72);
    board(k, m.silver, 0, .008, .19, 1.46, .016, .18);
    for (const a of [.153, .196]) board(k, m.piano, 0, .017, a, 1.443, .002, .012);
    board(k, m.bronze, .998, 1.18, .08, .131, .367, .032);
    for (const s of both) {
      const y = 1.18 + s * .058;
      k.ball(m.gold, .998, y, .101, .035, .035, .009, 8);
      board(k, m.satin, .998, y, .111, .018, .006, .003);
    }
  });
}

// Reading and registration screens have a quiet dark face, not a texture.
export function monitor(k: Studio, x: number, y: number, z: number, angle: number) {
  const { m } = k;
  k.place(x, y, z, angle, () => {
    board(k, m.bronze, 0, .009, 0, .248, .018, .16);
    board(k, m.piano, 0, .117, 0, .069, .227, .041);
    k.box(m.piano, 0, .248, .036, .468, .277, .039, .01, -.118);
    board(k, m.aqua, 0, .248, .057, .446, .252, .006, -.118);
    board(k, m.gold, 0, .248, .015, .047, .025, .005, -.118);
  });
}
