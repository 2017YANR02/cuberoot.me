import { PlaneGeometry } from 'three';
import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import type { Plan } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { cloth, downlight, trim } from './space-shanghai-mandarin-suite-detail';
import { width, depth, ceiling, rise, carpetTop } from './space-shanghai-mandarin-river-room-frame';

function drapery(k: Studio, right: boolean, sheer: boolean) {
  const { m } = k;
  const w = sheer ? .21 : .38, folds = sheer ? 4 : 5;
  const x = sheer ? .36 : .067;
  // The sheers slide behind the heavier gathered drapes on a second rail.
  const pleat = (u: number, v: number): Vec3 => {
    const t = right ? 1 - u : u;
    const phase = 2 * pi * folds * t + .18 * Math.sin(7 * t + 2 * v);
    const side = x + w * t + t * v * (.05 + .009 * Math.cos(16 * t));
    return [right ? width - side : side,
      2.684 - v * (2.643 + .009 * Math.cos(phase)),
      (sheer ? .175 : .283) + (.024 + (sheer ? 0 : .03)) *
        (Math.sin(phase) + .14 * Math.cos(phase * 2)) * (.89 + .25 * v)];
  };
  const material = sheer ? m.silk : m.grey;
  cloth(k, material, folds * 7, 6, pleat);
  cloth(k, material, folds * 7, 3, (u, v) => {
    const [a, y, z] = pleat(1 - u, v);
    return [a, y, z - .004];
  });
  cloth(k, m.linen, folds * 7, 1, (u, v) => {
    const [a, y, z] = pleat(u, .976 + .005 * v);
    return [a, y, z + .003];
  });
}

function riverWall(k: Studio, stations: Plan, height: number) {
  const { m, pane } = k;
  // The outer mullions and spandrels remain in northVolume. The four clear
  // leaves follow the actual three intermediate vertices, not a planar chord.
  for (let i = 1; i < stations.length; i++) {
    k.span(stations[i - 1], stations[i], w => {
      pane(0, height / 2 - rise, 0, w, height);
      trim(k, m.wenge, 0, .063, .061, w + .002, .35, .116);
      trim(k, m.plaster, 0, .133, .126, w + .002, .205, .022);
      trim(k, m.shale, 0, .251, .089, w + .002, .03, .162);
      trim(k, m.wenge, 0, 2.998, .102, w + .002, .606, .186);
    });
  }
  for (const [x, z] of stations) {
    trim(k, m.wenge, x, 1.487, z + .037, .079, 2.448, .066);
    trim(k, m.walnut, x, 1.486, z + .071, .043, 2.446, .006);
  }
  for (const z of [.17, .282]) trim(k, m.wenge, width / 2, 2.696, z, width, .025, .035);
  for (const side of [false, true]) {
    drapery(k, side, true);
    drapery(k, side, false);
  }
  trim(k, m.plaster, width / 2, 2.803, .331, width, .286, .661);
}

function interiorCeiling(k: Studio) {
  const { m, box, disc } = k;
  const mid = width / 2;
  k.add(m.plaster, new PlaneGeometry(width, 5.66, 22, 24).rotateX(pi / 2), mid, ceiling, 2.83);
  // Lowered curtains pelmet, duct crossing and two shallow perimeter trays.
  box(m.plaster, mid, 2.787, 1.154, width - .04, .258, 1.001);
  box(m.plaster, mid, 2.76, 1.762, width - .027, .314, .227);
  trim(k, m.wenge, mid, 2.81, 1.881, 3.667, .059, .019);
  for (let i = 0; i < 4; i++) box(m.linen, mid, 2.787 + i * .015, 1.893, 3.654, .009, .027, 0, -.2);
  for (const x of [.397, width - .397]) {
    box(m.plaster, x, 2.804, 3.694, .755, .223, 3.638);
    for (const z of [2.39, 3.891, 5.09]) downlight(k, x, 2.692, z);
  }
  for (const x of [.684, 4.516]) downlight(k, x, 2.658, 1.052);
  disc(m.plaster, 2.77, 2.891, 3.862, .071, .057);
  disc(m.linen, 2.77, 2.854, 3.862, .061, .021);
  disc(m.silver, 2.195, 2.904, 3.863, .039, .032);
  disc(m.plaster, 2.195, 2.879, 3.863, .027, .018);

  k.add(m.plaster, new PlaneGeometry(width, 4.076, 22, 15).rotateX(pi / 2), mid, 2.505, 7.542);
  trim(k, m.plaster, mid, 2.712, 5.532, width, .414, .056);
  for (const z of [5.892, 7.235, 8.676]) downlight(k, 2.006, 2.505, z);
  for (const x of [3.209, 4.528]) for (const z of [6.061, 7.346, 8.679]) downlight(k, x, 2.505, z);
  for (const z of [7.201, 8.565]) downlight(k, .81, 2.505, z);
  k.coving(2.017, 7.239, 2.506, .821, 1.021, m.grey, .01, .009);
  k.coving(3.888, 8.619, 2.505, 1.901, .762, m.grey, .009, .008);
  trim(k, m.glow, 2.017, 2.459, 9.405, 1.041, .022, .028);
}

function passage(k: Studio) {
  const { m, box, rod, ball } = k;
  // Opposite the wardrobe, an uninterrupted ribbed partition carries the
  // mirrors in the bath. The bath itself opens directly onto the bedroom.
  box(m.walnut, 2.579, 1.26, 7.528, .102, 2.52, 3.975);
  box(m.grey, 2.517, 1.244, 7.476, .023, 2.469, 3.598);
  for (const z of [5.61, 9.33]) trim(k, m.walnut, 2.503, 1.243, z, .06, 2.487, .154);
  box(m.walnut, 1.456, 1.251, 6.403, .098, 2.502, 1.769);
  box(m.walnut, 1.454, 1.249, 9.04, .102, 2.498, .926);
  trim(k, m.walnut, 1.451, 2.389, 7.932, .103, .232, 1.291);
  trim(k, m.shale, 1.517, 1.125, 6.814, .022, 2.251, .828);
  trim(k, m.frost, 1.536, 1.12, 6.815, .017, 2.218, .796);
  for (const z of [7.276, 8.586]) trim(k, m.wenge, 1.455, 1.139, z, .141, 2.281, .046);
  for (const x of [2.667, 4.67]) {
    const w = x < 4 ? .236 : .943;
    box(m.walnut, x, 1.249, 5.564, w, 2.498, .107);
    trim(k, m.shell, x, 1.24, 5.626, w - .012, 2.48, .035);
  }
  trim(k, m.walnut, 3.491, 2.421, 5.567, 1.42, .17, .11);
  trim(k, m.piano, 3.49, 2.334, 5.536, 1.44, .021, .04);
  for (const x of [2.785, 4.198]) trim(k, m.wenge, x, 1.168, 5.561, .034, 2.337, .144);
  // Sliding panel lies completely outside the clear opening.
  trim(k, m.frost, 4.667, 1.165, 5.489, .927, 2.298, .022);
  trim(k, m.silver, 4.264, 1.096, 5.464, .025, .286, .03);
  for (const y of [1.016, 1.21]) trim(k, m.piano, 2.687, y, 5.496, .128, .139, .034);
  for (let i = 0; i < 4; i++) trim(k, m.silver, 2.647 + i * .026, 1.166, 5.476, .019, .012, .007);

  // Closed entrance, latch, viewer, inset card and three service switches.
  box(m.walnut, 2.013, 1.244, 9.481, 1.074, 2.488, .071);
  trim(k, m.wenge, 2.01, 1.121, 9.439, 1.022, 2.242, .021);
  box(m.walnut, 2.011, 1.102, 9.419, .981, 2.204, .028);
  trim(k, m.wenge, 2.004, .018, 9.401, .974, .035, .008);
  for (const x of [1.533, 2.49]) trim(k, m.gold, x, 1.106, 9.402, .007, 2.193, .007);
  trim(k, m.piano, 1.643, 1.049, 9.389, .072, .309, .041);
  rod(m.silver, [1.643, 1.058, 9.385], [1.643, 1.058, 9.307], .03);
  rod(m.silver, [1.643, 1.058, 9.307], [1.794, 1.058, 9.307], .023);
  ball(m.gold, 2.012, 1.535, 9.403, .016, .016, .012, 8);
  trim(k, m.grey, 2.015, 1.345, 9.401, .239, .173, .005);
  trim(k, m.piano, 1.511, 1.151, 9.131, .042, .165, .235);
  for (let j = 0; j < 3; j++) {
    trim(k, m.wenge, 1.537, 1.146, 9.063 + .067 * j, .016, .131, .059);
    trim(k, m.gold, 1.546, 1.176, 9.063 + .067 * j, .006, .009, .024);
  }
}

export function enclosure(k: Studio, stations: Plan, span: number) {
  const { m, add } = k;
  const mid = width / 2, join = 5.535;
  trim(k, m.wenge, mid, -.067, depth / 2 + .031, width, .09, depth - .062);
  add(m.pearl, new PlaneGeometry(width, join - .09, 24, 28).rotateX(-pi / 2), mid, carpetTop, (join + .09) / 2);
  add(m.shell, new PlaneGeometry(width, depth - join, 25, 21).rotateX(-pi / 2), mid, 0, (depth + join) / 2);
  trim(k, m.gold, mid, .006, join, width, .018, .023);
  for (const s of both) {
    const x = mid + s * (mid - .031);
    add(m.plaster, new PlaneGeometry(depth, 2.92, 32, 12).rotateY(-s * pi / 2), x - s * .031, 1.46, depth / 2);
    trim(k, m.wenge, x - s * .04, .063, 2.844, .028, .108, 5.469);
  }
  add(m.shell, new PlaneGeometry(3.916, 2.506, 15, 11).rotateY(-pi / 2), width - .089, 1.253, 7.543);
  add(m.shell, new PlaneGeometry(width - .124, 2.506, 19, 10).rotateY(pi), mid, 1.253, depth - .078);
  riverWall(k, stations, span);
  interiorCeiling(k);
  passage(k);
}
