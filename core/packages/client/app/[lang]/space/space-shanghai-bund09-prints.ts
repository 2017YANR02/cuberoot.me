import * as THREE from 'three';
import { both, pi, samples } from './space-bund-regent-interiors-kit';
import type { Plan, Point } from './space-shanghai-block';
import type { Exhibition, Finish } from './space-shanghai-bund09-kit';
import { inlays } from './space-shanghai-bund09-tiles';

type Print = ReturnType<typeof inlays>;

// Linework in the window reveals uses the same two protagonists as the
// pieces inside. Coordinates here are measured on the exhibition panel.
export function broadside(p: Print, ink: Finish, x: number, y: number, w: number, z: number) {
  const path = (pts: Plan, thickness = .008) =>
    p.line(ink, pts.map(([a, b]) => [x + a * w, y + b * w]), z, thickness * w);
  path([[-.49, .068], [-.419, 0], [.403, 0], [.493, .081], [.342, .081],
    [.32, .064], [-.49, .068]], .014);
  path([[-.257, .068], [-.257, .152], [.162, .152], [.162, .067]]);
  path([[-.078, .152], [-.078, .195], [.073, .195], [.073, .152]]);
  for (const a of [-.111, .011]) path([[a, .154], [a, .253], [a + .038, .253], [a + .038, .154]]);
  for (const a of [-.321, .262]) {
    path([[a, .072], [a, .368]], .01);
    path([[a - .149, .069], [a, .356], [a + .144, .071]], .0042);
    path([[a - .089, .286], [a + .094, .286]], .006);
  }
  path([[-.321, .353], [.262, .353]], .0042);
  for (let j = 0; j < 8; j++) {
    const a = -.234 + j * .047;
    p.face(ink, x + a * w, x + (a + .022) * w, y + .093 * w, y + .126 * w, z);
  }
}

export function facade(p: Print, ink: Finish, x: number, y: number, w: number, z: number) {
  const path = (pts: Plan, thickness = .008) =>
    p.line(ink, pts.map(([a, b]) => [x + a * w, y + b * w]), z, thickness * w);
  path([[-.488, 0], [-.488, .483], [.488, .483], [.488, 0], [-.488, 0]]);
  for (const b of [.163, .314, .467]) path([[-.499, b], [.499, b]], .013);
  for (const s of both) {
    const a = s * .351;
    path([[a - .149, .491], [a, .584], [a + .149, .491]]);
    path([[a - .095, .492], [a, .545], [a + .095, .492]], .0053);
    for (const u of [.083, .203]) path([[u * s, .164], [u * s, .472]], .014);
  }
  for (const a of [-.35, -.145, 0, .145, .35]) {
    const r = Math.abs(a) > .2 ? .069 : .046;
    const arc = samples<Point>(8, t => [a - r * Math.cos(t * pi), .081 + .058 * Math.sin(t * pi)]);
    path([[a - r, .002], ...arc, [a + r, .002]], .0067);
    for (const b of [.171, .33]) {
      path([[a - .041, b], [a - .041, b + .088], [a, b + .111],
        [a + .041, b + .088], [a + .041, b]], .0058);
    }
  }
  path([[0, .482], [0, .641], [.066, .606], [0, .593]], .007);
}

export function anchor(k: Exhibition, mat: Finish, x: number, y: number, z: number, r: number) {
  const p = inlays(k);
  const path = (pts: Plan, w: number) => p.line(mat, pts.map(([a, b]) => [x + a * r, y + b * r]), z, w * r);
  path([[0, .62], [0, -.762]], .139);
  path([[-.56, .367], [.56, .367]], .121);
  for (const s of both) {
    path([[0, -.799], [s * .392, -.671], [s * .711, -.422], [s * .838, -.111]], .139);
    path([[s * .582, -.192], [s * .878, .006], [s * .996, -.378]], .093);
  }
  p.flush();
  k.add(mat, new THREE.RingGeometry(r * .101, r * .207, 12), x, y + r * .793, z);
}

export function section(k: Exhibition, number: string, x: number, y: number, z: number) {
  const { m } = k;
  k.lettering(m.gold, number, x, y, z, .314, .535);
  const p = inlays(k);
  for (const h of [-.093, .134]) p.face(m.gold, x + .089, x + .661, y + h, y + h + .013, z);
  for (let j = 0; j < 9; j++) {
    const t = j / 8, u = x + .165 + .419 * t;
    const a = y - .104 - .091 * Math.sin(pi * t);
    p.line(m.gold, samples<Point>(8, v => [u + .034 * Math.cos(2 * pi * v),
      a + .017 * Math.sin(2 * pi * v)]), z, .008);
  }
  p.flush();
  anchor(k, m.gold, x + .643, y - .172, z, .104);
}

export function ironwork(k: Exhibition) {
  const { m, trim, place } = k;
  for (const s of both) {
    for (const u of [7.464, 9.207]) {
      place(s * u, 0, -2.177, 0, () => {
        const building = (u > 8) === (s < 0);
        const p = inlays(k);
        trim(m.washed, 0, 1.511, .001, 1.103, 3.018, .039);
        if (building) facade(p, m.shale, 0, 1.403, .926, .076);
        else broadside(p, m.shale, 0, 1.511, .981, .076);
        p.flush();
        for (const t of both) {
          trim(m.shale, t * .379, building ? 1.553 : 1.572, .048, .009, .011, .063);
        }
        k.lettering(m.bronze, building ? '1901' : '1872', 0, 1.264, .029, .24, .071);
      });
    }
    for (const [x, a] of [[10.173, pi / 2], [1.867, -pi / 2]]) {
      place(s * x, 0, -1.281, a * s, () => {
        trim(m.washed, 0, 1.837, 0, 1.711, 3.694, .076);
        for (const t of both) trim(m.gold, 0, 2.036 + .132 * t, .061, 1.011, .017, .038);
        anchor(k, m.gold, 0, 1.748, .049, .138);
        k.lettering(m.gold, '招商局', 0, 2.037, .048, .521, .154);
      });
    }
  }
}
