import { PlaneGeometry } from 'three';
import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import { guestService } from './space-bund-regent-interiors-service';
import { cloth, trim } from './space-shanghai-mandarin-suite-detail';
import type { Plan, Point } from './space-shanghai-block';
import { wetRooms } from './space-shanghai-mandarin-river-room-shower';

// A single sampled profile defines both the cut-out in the counter and the
// porcelain rim. The tub and the sinks have different slopes and corner radii.
function bowl(k: Studio, x: number, y: number, z: number, tub = false) {
  const { m } = k;
  const a = tub ? .381 : .201, b = tub ? .815 : .298, n = tub ? 36 : 24;
  const profile = tub ?
    [[1, 0], [.989, .003], [.958, -.001], [.923, -.034], [.792, -.351], [.722, -.408], [.623, -.422], [.002, -.43]] :
    [[1, 0], [.976, -.002], [.957, -.012], [.879, -.118], [.75, -.159], [.665, -.168], [.007, -.177]];
  const corner = (v: number) => Math.abs(v) < 1e-7 ? 0 : Math.sign(v) * Math.pow(Math.abs(v), tub ? .26 : .29);
  const point = (u: number, r: number): Point => [x + r * a * corner(Math.cos(2 * pi * u)), z + r * b * corner(Math.sin(2 * pi * u))];
  const hole: Plan = Array.from({ length: n }, (_, i) => point(i / n, 1));
  cloth(k, m.satin, n, profile.length - 1, (u, v) => {
    const [radius, yy] = profile[Math.round(v * (profile.length - 1))];
    const [a, b] = point(u, radius);
    return [a, y + yy, b];
  });
  const drop = tub ? .43 : .177;
  k.disc(m.silver, x, y - drop + .002, z, tub ? .042 : .025, .006);
  k.disc(m.wenge, x, y - drop + .006, z, tub ? .031 : .018, .003);
  k.disc(m.silver, x, y - drop + .008, z, tub ? .028 : .015, .002);
  return hole;
}

function tub(k: Studio) {
  const { m, box, disc, rod } = k;
  const hole = bowl(k, 4.643, .626, 6.819, true);
  k.slab(m.shell, [[4.198, 5.652], [5.118, 5.652], [5.118, 7.804], [4.198, 7.804]], .066, .56, [hole]);
  trim(k, m.wenge, 4.69, .034, 6.727, .832, .067, 2.14);
  box(m.shell, 5.028, .705, 6.727, .168, .159, 2.143);
  box(m.shell, 5.053, 1.747, 6.84, .142, 1.39, 2.379);
  trim(k, m.glow, 5.041, 1.042, 6.852, .025, .018, 2.314);
  trim(k, m.glow, 5.069, 2.45, 6.837, .038, .021, 2.327);
  // Rough split-stone strip inside the two concealed lights.
  cloth(k, m.shell, 54, 8, (u, v) => {
    const rough = Math.sin(u * 95 + v * 43) * Math.cos(21 * u - v * 5) +
      .63 * Math.sin(u * 117 + v * 35);
    return [5.091 - .018 * rough, 1.057 - .281 * v, 5.654 + 2.374 * u];
  });
  for (const z of [6.453, 7.224]) trim(k, m.grey, 4.198, .342, z, .004, .546, .003);

  // Tub TV, three taps and the removable wand stand on the dry end ledge.
  trim(k, m.silver, 4.627, 1.336, 5.659, .619, .394, .023);
  trim(k, m.piano, 4.627, 1.336, 5.674, .592, .367, .013);
  for (let i = 0; i < 3; ++i) {
    disc(m.silver, 4.416 + .108 * i, .636, 5.874, .032, .02);
    disc(m.silver, 4.416 + .108 * i, .673, 5.874, .021, .055);
    disc(m.wenge, 4.416 + .108 * i, .702, 5.874, .011, .003);
  }
  disc(m.silver, 4.766, .633, 5.874, .038, .014);
  rod(m.silver, [4.766, .636, 5.874], [4.766, .769, 5.932], .027);
  k.ball(m.silver, 4.643, .527, 6.089, .041, .041, .012, 10, -.2);
  // A folded cloth over the lip and a second rolled towel on the metal tray.
  cloth(k, m.silk, 11, 13, (u, v) => {
    const bend = Math.min(1, v * 2.7);
    const x = 4.307 - .133 * Math.sin(pi * bend * .5);
    const y = .65 - .022 * bend ** 3 - .278 * Math.max(0, v - .37);
    return [x - .004 * Math.cos(17 * u), y + .009 * Math.sin(9 * u - v), 6.286 + u * .344];
  });
  trim(k, m.silver, 4.951, .799, 6.513, .226, .016, .485);
  for (let i = 0; i < 2; i++) rod(m.silk, [4.91 + i * .073, .846, 6.355], [4.91 + i * .073, .846, 6.613], .076);
  trim(k, m.piano, 4.957, .815, 6.705, .132, .019, .048);
  for (let i = 0; i < 4; i++) trim(k, m.linen, 4.916 + i * .023, .827, 6.705, .014, .004, .022);
  box(m.silk, 4.598, .669, 7.721, .463, .083, .144, .037);
  box(m.silk, 4.584, .744, 7.721, .422, .073, .141, .03);
}

function mirror(k: Studio, z: number) {
  const { m, rod, box } = k;
  // All reflective faces share exactly the same plane. The existing vanity
  // shader chooses its -Z side after rotation into the hotel wing.
  k.add(m.vanity, new PlaneGeometry(.94, 1.405).rotateY(pi / 2), 2.665, 1.749, z);
  for (const s of both) {
    trim(k, m.shale, 2.661, 1.747, z + .485 * s, .057, 1.475, .033);
    trim(k, m.shale, 2.661, 1.749 + .721 * s, z, .057, .036, .947);
  }
  const lightZ = z + (z < 7 ? -.507 : .507);
  box(m.glow, 2.741, 1.74, lightZ, .103, 1.133, .086, .023);
  for (let i = -2; i <= 2; i++) trim(k, m.silk, 2.794, 1.74, lightZ + .013 * i, .005, 1.104, .004);
  for (const y of [1.164, 2.318]) trim(k, m.silver, 2.743, y, lightZ, .119, .025, .095);

  // Square-section waterfall taps and the rails below the two drawers.
  trim(k, m.silver, 2.725, .943, z, .041, .157, .049);
  trim(k, m.silver, 2.813, 1.016, z, .218, .029, .047);
  trim(k, m.piano, 2.898, 1.001, z, .024, .004, .031);
  rod(m.silver, [3.221, .635, z - .349], [3.221, .635, z + .349], .021);
  for (const s of both) rod(m.silver, [3.151, .635, z + .321 * s], [3.221, .635, z + .321 * s], .023);
  trim(k, m.wenge, 2.937, .597, z, .411, .171, .943);
  trim(k, m.walnut, 3.176, .689, z, .017, .218, .913);
  for (const s of both) cloth(k, m.silk, 9, 8, (u, v) => [
    3.221 + s * (.016 + .0041 * Math.cos(16 * u) + .008 * Math.sin(v * pi)),
    .637 - v * (s > 0 ? .351 : .302), z + .299 * ((s < 0 ? 1 - u : u) - .5),
  ]);
  rod(m.silk, [3.221, .635, z - .149], [3.221, .635, z + .149], .035);
}

function vanity(k: Studio) {
  const { m, box, rod, disc } = k;
  const holes = [6.255, 7.447].map(z => bowl(k, 2.959, .87, z));
  k.slab(m.shale, [[2.631, 5.671], [3.202, 5.671], [3.202, 8.029], [2.631, 8.029]], .805, .065, holes);
  for (const z of [5.721, 6.847, 7.986]) trim(k, m.walnut, 2.924, .405, z, .479, .81, .039);
  for (const z of [6.255, 7.447]) mirror(k, z);
  trim(k, m.shale, 2.665, .954, 6.846, .068, .168, 2.342);
  trim(k, m.piano, 2.711, 1.143, 6.851, .029, .089, .181);
  for (const s of both) trim(k, m.grey, 2.733, 1.146, 6.851 + .042 * s, .018, .017, .044);
  trim(k, m.wenge, 2.993, .879, 6.847, .346, .018, .459);
  box(m.silk, 3.033, .936, 6.931, .121, .095, .124, .017);
  trim(k, m.wenge, 3.036, .986, 6.934, .087, .004, .016);
  guestService(k).water(3.067, .891, 6.737, .19);
  for (const z of [6.79, 6.845]) {
    disc(m.aqua, 3.111, .919, z, .02, .064);
    disc(m.gold, 3.111, .963, z, .014, .026);
  }
  // White orchids as in the official view from the shower.
  k.turn(m.satin, 2.847, .89, 6.911, [[.049, 0], [.055, .009], [.041, .199], [.049, .231], [.035, .234]], 1, 12);
  for (const s of both) {
    const x = 2.864 + .017 * s;
    k.tube(m.walnut, [[2.847, 1.08, 6.911], [x, 1.309, 6.911 + .034 * s],
      [2.964, 1.421, 6.911 + .148 * s], [3.04, 1.384, 6.921 + .23 * s]], .0025, 9);
    k.ball(m.olive, 2.91, 1.149, 6.908 + .056 * s, .097, .015, .049, 7, .42 * s, .418);
    for (let j = 0; j < 3; j++) {
      const a = 2.94 + j * .051, b = 6.915 + s * (.116 + j * .056);
      const y = 1.404 - .016 * (j - 1) ** 2 + .011 * s;
      rod(m.walnut, [a - .021, y - .017, b], [a, y, b], .003);
      for (let i = 0; i < 5; i++) {
        const t = i * 2 * pi / 5 + s;
        k.ball(m.silk, a, y + .017 * Math.sin(t), b + .017 * Math.cos(t), .009, .017, .024, 6, -t);
      }
      k.ball(m.gold, a + .012, y, b, .011, .009, .009, 5);
    }
  }
  box(m.silk, 3.479, .005, 6.901, .428, .01, 1.45, .008);
}

export function bathroom(k: Studio) {
  tub(k);
  vanity(k);
  wetRooms(k);
}
