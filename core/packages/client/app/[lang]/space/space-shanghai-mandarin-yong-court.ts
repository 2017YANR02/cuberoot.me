import * as THREE from 'three';
import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import { leaf, plane, trim } from './space-shanghai-mandarin-yong-work';

// Only the planted reveal and passage visible from LG. The existing city
// ground, hotel terrace, river path and external beds remain uncut.
function glazing(k: Studio) {
  const { m, pane } = k;
  for (const [a, b, n] of [[-12.477, -6.41, 4], [-6.41, -.974, 3], [.974, 6.398, 3]]) {
    const w = (b - a) / n;
    for (let i = 0; i < n; ++i) {
      const x = a + w * i;
      pane(x + w / 2, 1.861, .72, w - .03, 3.71);
      trim(k, m.wenge, x, 1.863, .72, .051, 3.727, .134);
      trim(k, m.bronze, x, 1.863, .79, .033, 3.703, .014);
    }
    trim(k, m.walnut, (a + b) / 2, .07, .72, b - a, .139, .165);
    trim(k, m.gold, (a + b) / 2, .149, .727, b - a, .021, .17);
  }
  trim(k, m.wenge, -.974, 1.857, .72, .066, 3.715, .141);
  trim(k, m.maple, -3.053, 3.939, .74, 19.038, .505, .379);
  trim(k, m.walnut, 0, 3.248, .717, 1.968, .878, .136);
  // Recessed muntins in the lintel, between the sliding rails.
  plane(k, m.washed, 0, 3.255, .794, 1.83, .7, 'front');
  for (let i = -7; i <= 7; ++i)
    trim(k, i % 3 ? m.maple : m.gold, i * .117, 3.245, .822, .021, .709, .053);
  for (const s of both) trim(k, m.gold, 0, 3.255 + s * .353, .821, 1.864, .019, .056);
  trim(k, m.bronze, 0, 2.795, .666, 3.782, .066, .371);
  trim(k, m.bronze, 0, .003, .626, 1.927, .008, .303);
  for (const s of both) {
    // Both leaves are held open, on a second track outside the fixed panes.
    const x = 1.405 * s;
    pane(x, 1.393, .547, .931, 2.736);
    for (const j of both) {
      trim(k, m.bronze, x + j * .473, 1.39, .547, .04, 2.771, .063);
      trim(k, m.wenge, x, 1.39 + j * 1.368, .547, .936, .037, .071);
    }
    trim(k, m.gold, s * .973, 1.24, .459, .022, .696, .025);
    for (const y of [.939, 1.539])
      trim(k, m.bronze, s * .961, y, .491, .034, .021, .074);
  }
}

function canopy(k: Studio, x: number, z: number, h: number, phase: number) {
  const { m, place, rod } = k;
  place(x, .423, z, phase, () => {
    // Staggered, leaning canes with folded lanceolate blades. Heights
    // are limited to the field visible below the retained terrace deck.
    for (let j = 0; j < 3; ++j) place(0, 0, 0, j * 2.39, () => {
      const tip = h * (.84 + .105 * Math.cos(phase + j));
      const drift = .263 + .112 * j;
      rod(m.walnut, [j * .054, 0, 0], [drift, tip, 0], .033, .033, false);
      for (let i = 0; i < 7; ++i) {
        const t = .316 + i * .114;
        const a = i * 2.41 + phase, r = (.49 + .36 * t) * (.755 + .203 * Math.cos(i * 3 + j));
        const u = j * .054 * (1 - t) + drift * t;
        const v = t * tip;
        const top = v + (.61 * t - .437);
        leaf(k, (i + j) % 3 ? m.leaf : m.olive, [u, v, 0],
          [u + r * Math.cos(a), top, r * Math.sin(a)], .089 + .038 * t, .263, a - pi / 2);
      }
    });
  });
}

function planting(k: Studio) {
  const { m, place } = k;
  trim(k, m.shale, -3.053, .188, -2.541, 18.95, .456, 2.536);
  trim(k, m.leaf, -3.05, .418, -2.611, 18.781, .022, 2.334);
  trim(k, m.washed, -3.049, .248, -1.27, 18.869, .496, .149);
  trim(k, m.wenge, -3.049, .498, -1.27, 18.887, .038, .186);
  trim(k, m.glow, -3.049, .44, -1.193, 18.655, .011, .014);
  for (const [x, z, h, s] of [
    [-11.27, -2.726, 3.044, .32], [-9.25, -2.66, 2.412, 2.25],
    [-8.18, -2.378, 2.976, .912], [-5.72, -2.648, 2.843, 4.31],
    [-4.03, -2.483, 3.369, 1.48], [-1.73, -2.623, 2.491, 3.21],
    [.83, -2.486, 3.28, 1.65], [2.25, -2.67, 2.923, 2.438],
    [4.65, -2.554, 3.43, .31], [5.331, -2.648, 2.079, 1.09],
  ]) canopy(k, x, z, h, s);
  for (let i = 0; i < 24; i++) {
    const h = .19 + .137 * Math.cos(i * .87);
    const x = -11.98 + i * .776, z = -1.914 + .102 * Math.sin(i * 1.47);
    const stone = new THREE.DodecahedronGeometry(1).scale(.247 + h * .4, h + .093, .213);
    stone.rotateY(i * 1.739).rotateZ(.346 * Math.sin(i));
    k.add(i % 5 ? m.shale : m.washed, stone, x, .449, z);
    place(x + .336, .429, z - .031, 2.46 * i, () => {
      for (let j = 0; j < 6; ++j) {
        const a = j * 2.468, r = .396 + .086 * Math.cos(j + i);
        leaf(k, j % 2 ? m.leaf : m.olive, [0, 0, 0], [r * Math.cos(a), .267 + .089 * j, r * Math.sin(a)],
          .088, .185 + .08 * Math.cos(i * .67), a - pi / 2);
      }
    });
  }
}

export function courtyard(k: Studio) {
  const { m } = k;
  glazing(k);
  trim(k, m.shale, -3.051, -.104, -1.548, 19.111, .185, 4.536);
  plane(k, m.washed, -3.052, -.004, -.328, 18.973, 2.096, 'up', .391);
  for (let i = -12; i <= 6; i++) trim(k, m.shale, i, -.001, -.23, .012, .007, 1.861);
  for (const s of both) {
    const x = s < 0 ? -12.496 : 6.411;
    trim(k, m.shale, x, 2.081, -1.547, .154, 4.181, 4.583);
    k.place(x - s * .089, 0, -1.545, s * pi / 2, () => {
      plane(k, m.washed, 0, 2.071, 0, 4.51, 4.158, 'front', .806);
      trim(k, m.bronze, 0, .129, .013, 4.527, .258, .042);
    });
  }
  plane(k, m.washed, -3.04, 2.079, -3.773, 19.113, 4.207, 'front', .613);
  for (let i = -11; i < 6; i += 2)
    trim(k, m.shale, i, 2.066, -3.766, .032, 4.185, .026);
  // A high return hides the intact ground plane above this local section.
  plane(k, m.plaster, -3.047, 4.17, -1.534, 19.096, 4.567, 'down', .73);
  trim(k, m.washed, -3.027, 3.91, -.129, 18.989, .522, 1.704);
  trim(k, m.glow, -3.046, 3.833, -.992, 18.945, .03, .027);
  planting(k);
}
