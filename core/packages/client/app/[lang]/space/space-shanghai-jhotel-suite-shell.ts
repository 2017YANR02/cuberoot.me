import * as THREE from 'three';
import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import { furniture } from './space-bund-regent-interiors-furniture';
import type { Plan } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { patch, trim } from './space-shanghai-jhotel-suite-detail';

function glazing(k: Studio, glass: Plan, sill: number, head: number) {
  const { m, pane } = k;
  // Traverse from the study to the headboard. In this frame positive Z is
  // the room side of each pane. Keep the simulated half-bay gasket as a
  // tangible glazing bar once the opaque window shader has been removed.
  for (let i = 1; i < glass.length; ++i) {
    k.span(glass[i], glass[i - 1], w => {
      pane(0, (head + sill) / 2, 0, w, head - sill);
      trim(k, m.smoke, 0, sill/2 + .013, .074, w + .003, sill + .032, .152);
      trim(k, m.silver, 0, sill + .03, .081, w, .007, .146);
      trim(k, m.smoke, 0, 1.486, .019, .042, 2.97, .082);
      trim(k, m.silver, 0, 1.497, .065, .027, 2.968, .009);
      trim(k, m.smoke, 0, (head + 2.865)/2, .099, w + .012, head - 2.865, .181);
      trim(k, m.bronze, 0, 2.837, .205, w + .002, .031, .068);
      // Raised Roman shades. The cloth folds forward over the lower rod,
      // then turns back to the next batten, leaving the view unobstructed.
      for (let j = 0; j < 4; ++j) {
        const y = 2.871 - j * .054;
        patch(k, j % 2 ? m.linen : m.boucle, 9, 4, (u, v) => {
          const sag = .024 * Math.sin(pi * u) ** 2 + .006 * Math.sin(17*u + .6*j);
          return [(u - .5) * (w + .001), y - .083*v - sag, .226 + .026*j + .045*Math.sin(pi*v)];
        });
      }
      trim(k, m.bronze, 0, 2.606, .3, w, .012, .018);
    });
  }
  glass.forEach(([x, z], i) => {
    const wide = i === 2;
    trim(k, m.smoke, x + .055, head / 2, z, .129, head, wide ? .146 : .071);
    trim(k, m.silver, x + .124, 1.461, z, .013, 2.92, wide ? .118 : .056);
  });
  // Recessed linen stacks at the end piers and the sliding divider.
  function curtain(x: number, z: number, width: number, side: number) {
    const folded = (u: number, v: number): Vec3 => {
      const wave = pi * 10*u + .49*Math.cos(6*u + 2*v);
      return [x + .064*Math.sin(wave) + .013*Math.sin(2*wave) + .035*v,
        2.864 - 2.839*v + .006*Math.sin(wave), z + side * width * (u*(1+.076*v) - .01*v)];
    };
    patch(k, m.grey, 31, 6, (u, v) => folded(side > 0 ? 1-u : u, v));
    patch(k, m.linen, 31, 3, (u, v) => {
      const [a, h, b] = folded(side > 0 ? u : 1-u, v);
      return [a - .005, h, b];
    });
    const end = z + side * (width + .09);
    trim(k, m.smoke, x, 2.876, (z + end) / 2, .091, .073, width + .09);
  }
  curtain(.951, .087, .39, 1);
  curtain(.386, 3.862, .243, -1);
  curtain(.395, 4.071, .276, 1);
  curtain(.943, glass[5][1] - .081, .295, -1);
}

function decks(k: Studio, glass: Plan) {
  const { m } = k;
  const width = glass[5][1];
  const outline: Plan = glass.concat([
    [2.23, width], [2.23, 7.8], [4.8, 7.8], [4.8, 10.2], [7.75, 10.2], [7.75, 7.8],
    [9.14, 7.8], [9.14, 4], [10.02, 4], [10.02, -1.94], [4.81, -1.94], [4.81, 0],
  ]);
  // The original structural slab is 92 mm below finished floor. The finish
  // and slab perimeter follow all five chords, including the desk recess.
  k.slab(m.smoke, outline, -.09, .088);
  function panel(x0: number, x1: number, z0: number, z1: number, material: THREE.Material,
    left1 = x0) {
    const w = x1 - Math.min(x0, left1), d = z1 - z0;
    for (const high of [false, true]) {
      const step = high ? .36 : .23;
      patch(k, high ? m.plaster : material, Math.ceil(w/step), Math.ceil(d/step), (u, v) => {
        const x = x0 + (left1-x0)*v;
        return [x + (x1-x)*(high ? 1-u : u), high ? 2.92 : 0, z0 + d*v];
      });
    }
  }
  for (let i = 0; i < 5; ++i) {
    const [x, z] = glass[i], [u, v] = glass[i+1];
    panel(x, 2.23, z, v, m.oak, u);
  }
  panel(2.23, 6.59, 0, 7.8, m.oak);
  panel(4.81, 6.59, -1.94, 0, m.shale);
  panel(6.59, 10.02, -1.94, 4, m.shale);
  panel(6.59, 9.14, 4, 7.8, m.shale);
  panel(4.8, 7.75, 7.8, 10.2, m.shale);
  trim(k, m.silver, 6.59, .002, 3.9, .025, .005, 7.8);
  trim(k, m.silver, 5.71, .002, 7.8, 1.731, .005, .028);
}

function walls(k: Studio, glass: Plan) {
  const { m } = k;
  const width = glass[5][1];
  function partition(x: number, z: number, u: number, v: number, material = m.washed,
    thick = .106, bottom = 0, fullPanels?: number) {
    k.span([x,z], [u,v], w => {
      const h = 2.92-bottom;
      const grid = new THREE.BoxGeometry(w, h, thick, Math.ceil(w / .295), Math.ceil(h / .291), 1);
      k.add(material, grid, 0, bottom+h/2, 0);
      if (bottom) return;
      trim(k, m.smoke, 0, .046, 0, w, .092, thick+.014);
      trim(k, m.silver, 0, .094, 0, w, .005, thick+.012);
      const panels = fullPanels ?? Math.ceil(w/.926);
      for (let i = 1; i < panels; ++i)
        trim(k, material === m.shell ? m.silver : m.bronze, w*(i/panels-.5),
          1.503, 0, .005, 2.805, thick+.004);
    });
  }
  // Perimeter. The two steps in the inner wall separate the dressing
  // room, the guest powder room and the recessed entry.
  partition(glass[0][0], 0, 6.59, 0);
  partition(4.81, -1.94, 4.81, -.015, m.shell);
  // Both lighted mirrors are mounted on full panels clear of the reveals.
  partition(4.81, -1.94, 10.02, -1.94, m.plaster, .106, 0, 5);
  partition(10.02, -1.94, 10.02, 4, m.plaster);
  partition(9.14, 4, 9.14, 7.8, m.shell, .106, 0, 3);
  partition(7.75, 7.8, 9.14, 7.8, m.shell);
  partition(7.75, 7.8, 7.75, 10.2);
  partition(4.8, 10.2, 7.75, 10.2);
  partition(4.8, 7.8, 4.8, 10.2);
  partition(2.23, 7.8, 5.152, 7.8);
  partition(2.23, 7.8, 2.23, width);
  partition(glass[5][0], width, 2.23, width);

  // Both paths around the media wall are open. The glazing panel between
  // bedroom and bath slides back over the fixed panel, leaving a 1.8 m gap.
  partition(1.58, 3.965, 4.978, 3.965, m.washed, .17);
  partition(.063, 3.965, .49, 3.965, m.shell, .167);
  partition(6.041, 3.965, 6.649, 3.965, m.shell, .167);
  partition(.48, 3.965, 6.137, 3.965, m.plaster, .177, 2.583);
  for (const x of [1.57, 4.99, 6.029]) trim(k, m.silver, x, 1.295, 3.966, .029, 2.594, .194);
  trim(k, m.plaster, 6.59, 2.711, 1.986, .152, .421, 3.975);
  trim(k, m.glow, 6.511, 2.657, 1.932, .012, .059, 3.739);
  trim(k, m.glow, 9.826, 2.882, 1.021, .033, .074, 5.615);
  trim(k, m.silver, 6.59, 2.493, 1.957, .108, .027, 3.867);
  for (const s of both) {
    const x = 6.59 + .027*s, start = .068 + (s+1)*.053, w = 1.883;
    k.place(x, 0, start+w/2, pi/2, () => {
      k.pane(0, 1.252, 0, w, 2.465);
      for (const sign of both) trim(k, m.silver, sign*w/2, 1.249, 0, .019, 2.47, .019);
      trim(k, m.smoke, 0, .019, 0, w, .02, .027);
    });
  }
  for (const y of [.93, 1.382]) trim(k, m.silver, 6.55, y, 1.844, .072, .019, .023);
  trim(k, m.silver, 6.515, 1.156, 1.844, .014, .467, .018);

  partition(7.78, 4, 10.02, 4, m.plaster);
  partition(6.639, 4, 7.78, 4, m.shell, .109, 2.381);
  partition(6.59, 4, 6.59, 4.32, m.shell);
  partition(6.59, 4.32, 6.59, 5.348, m.washed, .107, 2.396);
  partition(6.59, 5.348, 6.59, 6.767);
  partition(6.59, 6.767, 6.59, 7.68, m.washed, .106, 2.359);
  partition(6.59, 7.68, 6.59, 7.86);
  partition(6.59, 6.1, 9.14, 6.1, m.shell);
  partition(6.186, -1.94, 6.186, -.968, m.shell);
  partition(6.186, -.976, 6.186, 0, m.shell, .104, 2.367);
  for (const z of [4.33, 5.334, 6.779, 7.668]) trim(k, m.bronze, 6.59, 1.192, z, .134, 2.384, .032);
  for (const x of [6.69, 7.765]) trim(k, m.silver, x, 1.191, 4, .031, 2.387, .141);
}

function coves(k: Studio) {
  const { m } = k;
  const f = furniture(k);
  for (const [x, z, w, d] of [[3.386, 1.98, 4.989, 2.627], [3.59, 5.946, 5.307, 2.652]]) {
    trim(k, m.plaster, x, 2.888, z, w, .069, d);
    for (const s of both) {
      trim(k, m.glow, x, 2.85, z+s*(d/2-.033), w-.047, .011, .017);
      trim(k, m.glow, x+s*(w/2-.032), 2.85, z, .018, .011, d-.093);
    }
  }
  for (const [x,z] of [[3.12,.631],[3.284,4.274],[8.314,3.768],[6.283,9.929]]) {
    const width = x < 4 ? 3.713 : 1.83;
    trim(k, m.plaster, x, 2.75, z, width, .318, .414);
    trim(k, m.glow, x, 2.588, z-.166, width-.037, .021, .028);
    trim(k, m.bronze, x, 2.582, z+.189, width, .013, .009);
  }
  for (const [x,z] of [[1.34,1.29],[5.39,1.29],[2.034,2.834],[4.756,2.834],
    [1.41,5.02],[3.795,5.883],[5.74,5.02],[5.692,6.874]]) f.spotlight(x,2.852,z);
  for (const [x,z] of [[6.109,1.31],[6.134,2.865],[5.5,-.81],[7.272,-.937],
    [7.661,1.697],[8.751,2.755],[7.479,4.846],[8.448,4.846],[7.842,7.208],
    [6.161,8.42],[6.16,9.521],[1.366,8.338],[1.366,9.221]]) f.spotlight(x,2.918,z);
  for (const [x, z] of [[5.91, 7.447], [7.551, 3.28], [6.131, 9.09]]) {
    trim(k, m.smoke, x, 2.91, z, .924, .025, .111);
    for (let i=0; i<5; ++i) trim(k, m.silver, x, 2.897, z + (i-2)*.02, .933, .008, .007);
  }
}

export function suiteEnvelope(k: Studio, glass: Plan, sill: number, head: number) {
  decks(k, glass);
  walls(k, glass);
  glazing(k, glass, sill, head);
  coves(k);
}
