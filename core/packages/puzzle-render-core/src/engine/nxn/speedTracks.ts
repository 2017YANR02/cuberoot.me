import { Vector3 } from 'three';
import { type Mold, axes, Y, Z, turn, speedDimensions, POM, STEEL, RESIN, VIOLET_RESIN, TEAL } from './speedMold';
import { capsule, carrier } from './speedCube4';

// Eight and nine layers share three nested tracks. References: CN214808371U
// figs. 2–7 and CN214808370U figs. 4–14 for the feet, retainers and sealed
// seats. Ball core and coloured sleeves follow the Galaxy M BC. The interior
// profiles and clearances are illustrative, in millimetres.
type Order = 8 | 9;
const diagonal = new Vector3(1, 1, 1).normalize();
const edge = new Vector3(1, 0, 1).normalize();
const tangent = new Vector3(1, 0, -1).normalize();
const sleeves = [TEAL, VIOLET_RESIN, RESIN, VIOLET_RESIN];

function row(n: Order, lateral: number) {
  const { cut } = speedDimensions[n];
  const width = 2 * cut / (n - 2);
  // Counting in from the outside also handles the half-pitch offset on 8x8.
  const tier = 2 - Math.round((cut - width / 2 - lateral) / width);
  return { cut, width, tier };
}

// Three dished retainers around each pole. On 8x8 these fasten to the
// hidden hub. On 9x9 they come away with the fixed centre and its tensioner.
export function trackPlates(m: Mold, axis: Vector3, n: Order) {
  for (let i = 0; i < 3; i++) {
    const h = (n === 8 ? 14.56 : 15.78) + i * 3.26;
    const r = (n === 8 ? 3.42 : 4.29) + i * .42;
    turn(m, axis, POM, [
      [h - .38, 1.91], [h - .38, 2.54], [h - .79, r - .22], [h - .71, r],
      [h - .24, r], [h - .11, r - .14], [h + .28, 2.58], [h + .28, 1.91],
      [h - .38, 1.91],
    ], 24);
  }
}

export function trackCorner(m: Mold, n: Order, seat: number) {
  const { cut } = speedDimensions[n];
  for (let i = 0; i < 3; i++) {
    const p = new Vector3(seat, seat, seat).setComponent(i, cut + .225);
    capsule(m, axes[i].clone().negate(), p, 2.24, sleeves[3]);
  }

  // A triangular foot with three separate locking flares and a long neck.
  const end = cut * Math.sqrt(3);
  turn(m, diagonal, STEEL, [[8.04, 0], [8.04, 1.14], [8.42, 1.21]], 16);
  carrier(m, diagonal, tangent, [
    [8.32, 1.42, 1.42], [9.91, 1.49, 1.49],
    [10.58, 2.83, 2.83], [11.13, 2.9, 2.9], [12.62, 1.55, 1.55],
    [14.5, 1.55, 1.55], [15.33, 3.29, 3.29], [15.96, 3.29, 3.29],
    [17.61, 1.7, 1.7], [19.12, 1.7, 1.7], [20.07, 3.61, 3.61],
    [20.78, 3.61, 3.61], [22.34, 1.74, 1.74],
    [end - 3.7, 1.08, 1.08], [end - .9, 1.25, 1.25], [end + 2.53, 2.48, 2.48],
  ], true);
}

// On the odd puzzle the central edge and its key are one part. The even
// version ends beneath the two adjacent wings and follows the hidden layer.
export function trackKey(m: Mold, n: Order) {
  const even = n === 8;
  const w = even ? 1.55 : 2.91;
  const end = even ? 24.13 : speedDimensions[n].cut * Math.SQRT2 + 1.75;
  carrier(m, edge, tangent, [
    [8.41, 1.23, .91], [10.16, 1.57, 1.14],
    [11.3, 3.5, 1.21], [11.84, 3.52, 1.23], [13.47, 1.92, 1.23],
    [14.74, 1.92, 1.23], [16.1, 3.71, 1.36], [16.72, 3.71, 1.36],
    [18.42, 2.18, w], [19.56, 2.18, w], [20.8, 4.01, w],
    [21.41, 4.01, w], [22.84, 2.46, w], [end, 2.91, w],
  ]);
}

export function trackWing(m: Mold, n: Order, v: number, seat: number) {
  const { cut, width, tier } = row(n, v);
  for (const side of [-1, 1]) {
    const plane = v + side * (width / 2 - .225);
    // At either side of a cut the same pair of capsule rings face each other.
    const sleeve = sleeves[Math.floor(Math.abs(plane) / width + .25)];
    capsule(m, Y.clone().multiplyScalar(side), new Vector3(seat, plane, seat), 2.24, sleeve);
  }
  if (!v) return trackKey(m, n);

  const h = (n === 8 ? 15.44 : 16.62) + tier * 5.58;
  const t = 1.04 - tier * .12;
  const heel = v - width / 2 + (tier ? 1.28 : n === 8 ? 2.94 : 1.55);
  const end = cut * Math.SQRT2 + 1.92;
  carrier(m, edge, tangent, [
    [h, 2.27, t * .8, heel], [h + .39, 3.12, t, heel],
    [h + 1.17, 3.12, t, heel], [h + 1.83, 1.89, t * .73, heel],
    [h + 2.43, 1.89, t * .73, heel + .18],
    [h + 3.16, 3.26, t, heel + .54], [h + 3.74, 3.26, t, heel + .54],
    [end, 2.82, width * .27, v],
  ]);
}

// T, X and oblique centres travel on successively shallower rails. The heel
// is tangent to its own circle, so mirror-image obliques get opposite lean.
export function trackCenter(m: Mold, n: Order, u: number, v: number) {
  const { tier, cut } = row(n, Math.max(u, v));
  const radial = new Vector3(u, v, 0);
  const distance = radial.length();
  const travel = radial.normalize().cross(Z);
  const h = (n === 8 ? 15.14 : 16.46) + tier * 3.26;
  const foot = distance * (tier === 0 ? .97 : tier === 1 ? .81 : .84);
  const width = 1.55 - tier * .23;
  const depth = tier === 0 ? .84 : .76;
  carrier(m, Z, travel, [
    [h, width, depth, foot], [h + .39, width * 1.32, depth * 1.18, foot],
    [h + 1.02, width * 1.32, depth * 1.18, foot],
    [h + 1.57, width * .73, depth * .73, foot + .15],
    [h + 2.12, width * .73, depth * .73, foot + .26],
    [h + 2.63, width, depth, foot + .4],
    [cut + 4.62, 1.61, 1.44, distance * .95],
  ]);
}
