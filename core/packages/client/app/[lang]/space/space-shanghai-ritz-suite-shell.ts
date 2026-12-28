import * as THREE from 'three';
import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import { furniture } from './space-bund-regent-interiors-furniture';
import type { Vec3 } from './space-state';
import { trim, width, depth, lounge, bathroom, ceiling, textile } from './space-shanghai-ritz-suite-kit';

// All six drops are drawn back. Gather the lower hem, leave a little
// standoff from the glazing and give the street side a separate lining.
function curtain(k: Studio, a: number, b: number, sign: number, bath: boolean) {
  const { m } = k;
  const count = Math.round((b - a) / .069);
  const pleat = (u: number, v: number): Vec3 => {
    const pitch = 2 * pi * count * u + Math.sin(6 * u + 1.9 * v) * .46;
    const swell = (.81 + .22 * Math.cos(6.9 * v) + .23 * v);
    const drape = .09 * (v - .1) * (v - .6) * sign + .01 * Math.sin(7 * v);
    return [a + (b - a) * u + drape, 2.78 - v * (2.754 + .008 * Math.sin(pitch)),
      .336 + .055 * swell * (Math.sin(pitch) + .14 * Math.cos(2 * pitch))];
  };
  textile(k, bath ? m.silk : m.washed, count * 6, 6, pleat);
  textile(k, m.grey, count * 6, 3, (u, v) => {
    const [x, y, z] = pleat(1 - u, v);
    return [x, y, z - .005];
  });
  // A lighter inner drape remains behind the heavier outer panel.
  // Frame the clear central span without running chiffon across the view.
  const edge = sign > 0 ? b : a;
  textile(k, m.silk, 18, 5, (u, v) => [
    edge + .119 * (u - .5) + sign * (.027 + .014 * Math.cos(6 * v)),
    2.756 - 2.409 * v, .178 + .028 * Math.cos(6 * pi * u + .711 * v)]);
  k.strip(m.linen, 6 * count, (u, high) => {
    const [x, y, z] = pleat(u, high ? .968 : .972);
    return [x, y, z + .002];
  });
}

function glazing(k: Studio, lower: number, upper: number, span0: number, span1: number) {
  const { m, add, rod } = k;
  for (let j = 0; j < 8; j++) {
    const pane = new THREE.PlaneGeometry(1, 1);
    const p = pane.attributes.position;
    for (let i = 0; i < 4; i++) {
      const top = i < 2, span = top ? span1 : span0;
      p.setXYZ(i, span * (j + i % 2) / 8, top ? upper : lower, 0);
    }
    add(m.glass, pane);
  }
  // The old external fins taper with the roof. The timber mullion caps
  // on the room side track the same grid at both ends of the opening.
  for (let i = 1; i < 8; ++i) {
    const major = i === 3 || i === 6;
    const a = span0 * i / 8, b = span1 * i / 8;
    rod(m.wenge, [a, lower, .038], [b, upper, .038], major ? .109 : .047, .071, false);
    rod(m.bronze, [a, lower, .077], [b, upper, .077], major ? .084 : .024, .012, false);
  }
  trim(k, m.wenge, width / 2, .131, .118, width, .438, .205);
  trim(k, m.bronze, width / 2, .347, .107, width, .021, .205);
  trim(k, m.wenge, width / 2, 3.012, .123, width, .53, .23);
  trim(k, m.wenge, width / 2, 2.802, .335, width, .111, .295);
  trim(k, m.bronze, width / 2, 2.733, .493, width, .036, .023);
  trim(k, m.wenge, width / 2, 2.833, .447, width, .181, .052);
  for (const x of [0, lounge, bathroom, width]) {
    const end = x === 0 || x === width;
    const c = x === 0 ? .093 : x === width ? x - .111 : x;
    trim(k, m.wenge, c, 1.475, .288, end ? .142 : .184, 2.95, .51);
    trim(k, m.bronze, c, 1.454, .548, end ? .121 : .164, 2.896, .019);
  }
  for (const [a, b, w] of [[.16, lounge - .08, .347], [lounge + .09, bathroom - .09, .346],
    [bathroom + .1, width - .186, .419]]) {
    curtain(k, a, a + w, 1, a > bathroom);
    curtain(k, b - w, b, -1, a > bathroom);
  }
}

function doors(k: Studio) {
  const { m, box } = k;
  // A TV spine with a passage at each end is the defining plan detail
  // in the hotel's Pearl Tower Suite photograph. The second opening
  // is the way into the dressing aisle, behind the sleeping area.
  box(m.maple, lounge, 1.43, 3.004, .178, 2.86, 1.986);
  trim(k, m.wenge, lounge, 1.388, .63, .201, 2.78, .42);
  trim(k, m.wenge, lounge, 2.722, 2.865, .171, .39, 4.694);
  trim(k, m.linen, lounge, 2.747, 2.804, .207, .335, 4.571);
  trim(k, m.walnut, lounge, 2.533, 2.805, .18, .021, 4.557);
  for (const z of [.828, 2.007, 4.001, 4.991]) {
    trim(k, m.wenge, lounge, 1.303, z, .202, 2.607, .056);
    trim(k, m.gold, lounge - .106, 1.294, z, .011, 2.587, .015);
  }
  // Both doors have slid back into the wall. Model the reveals, the
  // exposed leading edge, recessed pull, slim brass track and threshold.
  for (const [x, a, b] of [[lounge, .857, 1.978], [lounge, 4.03, 4.963],
    [bathroom, 1.44, 2.404], [bathroom, 3.879, 5.071]]) {
    const w = b - a, z = (a + b) / 2;
    trim(k, m.gold, x, .002, z, .078, .004, w);
    trim(k, m.bronze, x, 2.519, z, .039, .019, w);
    const sign = a < 2 ? -1 : 1;
    const edge = (sign === -1 ? b : a) + sign * .048;
    trim(k, m.walnut, x, 1.249, edge, .077, 2.494, .108);
    trim(k, m.gold, x, 1.269, edge + sign * .053, .079, 2.464, .012);
    for (const side of both) {
      trim(k, m.bronze, x + side * .043, 1.011, edge, .014, .202, .035);
      trim(k, m.piano, x + side * .051, 1.014, edge, .004, .179, .024);
    }
  }
  box(m.washed, (lounge + bathroom) / 2, 1.46, 5.023, bathroom - lounge, ceiling, .138);
  trim(k, m.wenge, lounge, 1.46, 5.028, .201, ceiling, .109);
  trim(k, m.walnut, (lounge + bathroom) / 2, .062, 5.106, bathroom - lounge, .124, .046);
  // All plumbing and the two glass cubicles remain on the marble side.
  for (const [a, b] of [[.511, 1.428], [2.421, 3.864], [5.089, depth]]) {
    box(m.shell, bathroom, 1.354, (a + b) * .5, .143, 2.709, b - a);
    box(m.walnut, bathroom - .079, 1.346, (a + b) / 2, .023, 2.691, b - a);
    for (const z of [a, b]) trim(k, m.bronze, bathroom, 1.346, z, .188, 2.693, .019);
  }
  trim(k, m.wenge, bathroom, 2.721, 3.43, .174, .396, 5.912);
  trim(k, m.bronze, bathroom - .085, 2.542, 3.47, .021, .016, 5.866);
}

function ceilingAndLedges(k: Studio) {
  const { m, add } = k;
  const { spotlight } = furniture(k);
  add(m.plaster, new THREE.PlaneGeometry(width, depth - .144, 35, 20).rotateX(pi / 2),
    width / 2, ceiling, (depth + .144) / 2);
  trim(k, m.plaster, .237, 2.818, 3.366, .357, .212, 5.765);
  trim(k, m.glow, .419, 2.886, 3.378, .023, .017, 5.761);
  trim(k, m.wenge, .42, 2.718, 3.378, .024, .015, 5.766);
  for (const [x, w, z, d] of [[2.181, 4.027, 3.056, 4.545], [6.457, 4.084, 2.671, 3.836]]) {
    k.coving(x, z, 2.909, w, d, m.bronze, .022, .022);
    for (const s of both) {
      spotlight(x + s * 1.29, ceiling, 1.222);
      spotlight(x + s * 1.28, ceiling, z + 1.511);
    }
  }
  // Recessed slots at the entry and a slim reveal over the headboard.
  trim(k, m.plaster, 4.349, 2.756, 5.728, 8.479, .351, 1.375);
  trim(k, m.piano, 2.153, 2.729, 5.039, 3.975, .129, .009);
  for (let i = 0; i < 6; ++i)
    trim(k, m.bronze, 2.152, 2.675 + .021 * i, 5.026, 3.941, .007, .019);
  for (const x of [1.054, 2.719, 4.054, 5.498, 7.544]) spotlight(x, 2.58, 5.541);
  trim(k, m.plaster, 10.029, 2.808, 3.464, 2.769, .242, 5.996);
  trim(k, m.wenge, 10.023, 2.667, 1.346, 2.741, .059, 1.779);
  for (const x of [9.153, 10.929]) {
    spotlight(x, 2.637, 1.579);
    for (const z of [3.082, 4.631, 5.531]) spotlight(x, 2.687, z);
  }
}

export function envelope(k: Studio, lower: number, upper: number, span0: number, span1: number) {
  const { m, box, add } = k;
  // Finish floors, not rugs hovering over a second surface. Only the fine
  // inlaid sill strips and actual threshold bars rise through the pile.
  trim(k, m.wenge, width / 2, -.077, (depth + .15) / 2, width, .141, depth - .15);
  const deck = (mat: THREE.Material, x: number, z: number, w: number, d: number) =>
    add(mat, new THREE.PlaneGeometry(w, d, Math.ceil(w / .215), Math.ceil(d / .215)).rotateX(-pi / 2),
      x + w / 2, 0, z + d / 2);
  deck(m.pearl, 0, .16, bathroom, 4.904);
  deck(m.oak, 0, 5.064, bathroom, depth - 5.064);
  deck(m.shell, bathroom, .16, width - bathroom, depth - .16);
  trim(k, m.gold, 2.184, .001, 5.064, 4.253, .002, .016);
  box(m.washed, .053, 1.46, (depth + .148) / 2, .103, ceiling, depth - .148);
  box(m.washed, width / 2, 1.46, depth - .048, width, ceiling, .093);
  box(m.shell, width - .081, 1.458, (depth + .157) / 2, .108, 2.916, depth - .157);
  trim(k, m.walnut, .111, .063, 3.38, .022, .126, 5.985);
  trim(k, m.walnut, 4.294, .063, depth - .104, 8.573, .127, .031);
  trim(k, m.bronze, width - .144, .057, 3.328, .023, .114, 5.987);
  glazing(k, lower, upper, span0, span1);
  doors(k);
  ceilingAndLedges(k);
}
