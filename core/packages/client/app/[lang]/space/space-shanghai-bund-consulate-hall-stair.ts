import * as THREE from 'three';
import type { Plan } from './space-shanghai-block';
import { both, floor, gallery, high, pi, stair, type Frame, type House } from './space-shanghai-bund-consulate-hall-kit';
import { arc, pictureFrame } from './space-shanghai-bund-consulate-hall-house';

// Two granite flights meet at a rounded half-landing. The well is cut out
// of the actual upper slab, including the headroom above the return flight.
export function stairHall({ main, m }: House) {
  const { x, radius, start, run, width, steps } = stair;
  const end = start + run, half = (gallery + floor) / 2;
  const rise = (gallery - floor) / (2 * steps), going = run / steps;
  const at = (i: number) => start + i * going;
  const inner = radius - width - .092, outer = radius - .059;
  function newel(f: Frame, tall = false) {
    f.turn(m.iron, 0, 0, 0, [[.098, -.016], [.098, .113], [.067, .143], [.055, .21], [.047, .677],
      [.074, .754], [.074, .809], [.052, .829], [.052, 1.012]], 6);
    for (const y of [.158, .743]) f.box(m.brass, 0, y, 0, .146, .033, .146);
    if (tall) f.ball(m.gilding, 0, 1.079, 0, .106, .124, .106, 1);
  }
  function cane(f: Frame, i: number) {
    f.box(m.iron, 0, .466, 0, .025, .963, .025);
    if (i % 3 === 1) {
      f.box(m.brass, 0, .147, 0, .048, .053, .048);
      const loop = new THREE.RingGeometry(.73, 1, 4).scale(.09, .234, 1);
      f.shape(m.iron, loop.clone(), 0, .458, .013);
      f.shape(m.iron, loop.rotateY(pi), 0, .458, -.013);
      f.ball(m.brass, 0, .461, 0, .044, .062, .034);
    }
  }
  for (const sign of both) {
    const left = sign < 0, foot = left ? gallery : floor;
    const centre = x + sign * ((inner + outer) * .5);
    const yAt = (z: number) => foot + (z - start) * (half - foot) / run;
    for (let j = 0; j < steps; j++) {
      const z = at(j + .5), y = yAt(z) + rise / 2;
      const toe = z - sign * (going / 2 + .011);
      main.box(m.stair, centre, y - rise / 2 - .034, z, width, rise + .068, going);
      main.box(m.tile, centre, y - .024, toe, width + .018, .048, .066);
      main.box(m.brass, centre, y + .001, toe + sign * .062, width - .107, .004, .023);
      main.box(m.inlay, centre, y - .058, toe + sign * .018, width - .032, .011, .021);
    }
    // The stringer and stepped granite are continuous at the half-landing.
    const string = main.at(centre, 0, 0, pi / 2);
    string.relief(m.mould, [[start, foot - .083], [end, half - .083], [end, half - .34],
      [start, foot - .34]], -width / 2 + .024, width - .048);
    for (const r of [inner, outer]) {
      const u = x + sign * r;
      for (const [v, w, mat] of [[-.072, .083, m.stair], [.21, .025, m.iron], [.892, .042, m.iron],
        [.954, .083, m.dark], [.903, .017, m.brass]] as const) {
        main.line(mat, [u, foot + v, start], [u, half + v, end], w, w * .89);
      }
      for (let j = 1; j < 2 * steps; j++) {
        const d = at(j / 2);
        cane(main.at(u, yAt(d), d, pi / 2), j);
      }
      newel(main.at(u, foot, start), true);
      newel(main.at(u, half, end));
    }
  }
  const outline: Plan = Array.from({ length: 33 }, (_, i) => {
    const a = pi * i / 32;
    return [x + radius * Math.cos(a), end + radius * Math.sin(a)];
  });
  main.plate(m.stair, outline, half - .291, .291);
  // A short granite pier carries the platform. The flared cap stays below
  // the solid landing and leaves both sides of the stair unobstructed.
  const pier = main.at(x, floor, end + .785);
  const crown = half - floor - .291;
  pier.box(m.inlay, 0, .045, 0, .737, .09, .737);
  pier.box(m.stair, 0, .173, 0, .681, .168, .681);
  pier.turn(m.stair, 0, 0, 0, [[.327, .256], [.327, .311], [.273, .341], [.276, .381],
    [.238, .422], [.211, crown - .381], [.257, crown - .362], [.254, crown - .296],
    [.348, crown - .169], [.431, crown - .117]], 12);
  pier.box(m.mould, 0, crown - .064, 0, .917, .132, .917);
  pier.shade(.597);
  for (const r of [inner, outer]) {
    const count = r === inner ? 8 : 40;
    for (let j = 0; j < count; ++j) {
      const a = j * pi / count, b = (j + 1) * pi / count;
      const ax = x + r * Math.cos(a), az = end + r * Math.sin(a);
      const bx = x + r * Math.cos(b), bz = end + r * Math.sin(b);
      for (const [v, w, mat] of [[.041, .064, m.stair], [.89, .041, m.iron], [.954, .087, m.dark]] as const) {
        main.line(mat, [ax, half + v, az], [bx, half + v, bz], w);
      }
      if (j && (r === outer || j % 4 === 0)) cane(main.at(ax, half, az, a + pi / 2), j);
    }
  }

  // Upper guards stop at the second flight, leaving a full-width landing.
  const guard = (u: number, d: number, w: number, angle: number) => {
    const f = main.at(u, gallery, d, angle);
    for (const [h, wide, mat] of [[.066, .132, m.dark], [.923, .035, m.iron],
      [.982, .071, m.timber], [.947, .011, m.gilding]] as const) f.box(mat, w / 2, h, 0, w, wide, wide);
    const count = Math.ceil(w / .203);
    for (let k = 1; k < count; k++) {
      if (k % 11 === 0) newel(f.at(w * k / count, 0, 0));
      else cane(f.at(w * k / count, 0, 0), k);
    }
  };
  guard(x + 2.46, start - .096, 7.306, pi / 2);
  guard(x - 2.46, 25.17, 4.92, 0);
  guard(x + inner, start - .096, 2.46 - inner, 0);
  guard(x - 2.46, start - .096, 7.306, pi / 2);
  for (const s of both) for (const z of [start - .096, 25.17]) {
    newel(main.at(x + s * 2.46, gallery, z), true);
  }
  newel(main.at(x + inner, gallery, start - .096), true);

  // A pale borrowed-light panel above the staircase, against the north
  // wall. The exterior of the north wing and connecting arcade stay intact.
  const f = main.at(-7.333, floor, 20.775, -pi / 2);
  const sill = 3.065, spring = 7.143, r = 1.432;
  f.relief(m.diffuse, [[-r, sill], ...arc(r, 1.09, spring), [r, sill]], .014, .036);
  f.relief(m.mould, [...arc(r, 1.09, spring), ...arc(r + .135, 1.225, spring).reverse()], .008, .116);
  for (const s of both) f.box(m.mould, s * (r + .068), (sill + spring) / 2, .061, .136, spring - sill, .126);
  for (let k = -2; k <= 2; ++k) {
    const angle = k * pi / 6;
    f.line(m.timber, [0, spring, .084], [r * Math.sin(angle), spring + 1.09 * Math.cos(angle), .084], .04);
  }
  for (let i = -2; i <= 2; i++) f.box(m.timber, i * r / 2, (sill + spring) / 2, .081, .051, spring - sill, .052);
  for (let j = 0; j <= 6; j++) f.box(m.timber, 0, sill + j * (spring - sill) / 6, .077, 2 * r, .045, .063);
  f.box(m.tile, 0, sill - .089, .169, 3.453, .178, .346);
  for (const s of both) pictureFrame(f.at(s * 2.604, 4.922, .086), m.mould, 1.408, 6.387, .059, .064);
  for (const s of both) {
    const d = 21.51 + s * 3.28;
    main.box(m.mould, x, high - .089, d, 5.284, .171, .236);
  }
}
