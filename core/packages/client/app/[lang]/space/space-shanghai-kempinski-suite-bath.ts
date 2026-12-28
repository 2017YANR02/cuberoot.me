import * as THREE from 'three';
import { both, oval, pi, type Studio } from './space-bund-regent-interiors-kit';
import { amenities } from './space-bund-regent-interiors-amenities';
import { guestFixtures } from './space-bund-regent-interiors-guest';
import { furniture } from './space-bund-regent-interiors-furniture';
import type { Plan } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { fabric, fitting } from './space-shanghai-kempinski-suite-detail';

function towels(k: Studio, x: number, y: number, z: number) {
  const { m, rod, place } = k;
  place(x, y, z, 0, () => {
    for (const s of both) {
      rod(m.silver, [s * .427, 0, -.01], [s * .427, 0, .139], .034);
      rod(m.silver, [s * .427, 0, -.005], [s * .427, 0, .019], .071);
    }
    rod(m.silver, [-.456, 0, .133], [.456, 0, .133], .025);
    for (const s of both) {
      const w = s > 0 ? .333 : .371, length = s > 0 ? .587 : .728;
      const towel = (u: number, v: number): Vec3 => {
        const arc = pi * Math.min(v * 5, 1), drop = Math.max(0, v * 1.25 - .25);
        const ripple = .008 * Math.sin(17 * u + 1.34 * v) + .004 * Math.sin(33 * u);
        return [.204 * s + w * (u - .5), .024 * Math.sin(arc) - length * drop + .005 * Math.sin(8 * u),
          .133 - .024 * Math.cos(arc) + ripple * (.34 + drop) - .01 * drop];
      };
      fabric(k, m.duvet, 14, 10, towel);
      fabric(k, m.silk, 9, 2, (u, v) => {
        const [a, b, c] = towel(1 - u, .2 + v * .73);
        return [a, b, c - .042];
      });
      for (const h of [.879, .917]) fabric(k, m.linen, 14, 1, (u, v) => {
        const [a, b, c] = towel(u, h + v * .017);
        return [a, b, c + .003];
      });
    }
  });
}

function vanity(k: Studio) {
  const { m, turn, rod, disc, box } = k;
  const { pump } = amenities(k);
  fitting(k, m.shell, 0, 1.457, .021, 1.979, 2.917, .049);
  // One actual mirror plane over the two bow-fronted basin pedestals.
  // Its positive X normal is selected by the shared spa mirror extractor.
  fitting(k, m.walnut, 0, 1.706, .062, 1.768, 1.588, .066);
  fitting(k, m.gold, 0, 1.714, .097, 1.667, 1.471, .009);
  k.add(m.spa, new THREE.PlaneGeometry(1.628, 1.428), 0, 1.714, .104);
  // Trace the outside of the pedestal on the front edge of the stone.
  // A straight slab or a circular cap would close the two sink cavities.
  const counter: Plan = [[-.944, .039], [.944, .039], [.944, .397]];
  for (const x of [.471, -.471]) {
    counter.push([x + .375, .397]);
    for (let i = 0; i <= 16; i++) {
      const a = pi * i / 16;
      counter.push([x + .375 * Math.cos(a), .361 - .297 * Math.sin(a)]);
    }
    counter.push([x - .375, .397]);
  }
  counter.push([-.944, .397]);
  k.slab(m.shell, counter, .711, .152);
  for (const s of both) {
    const x = .471 * s;
    fitting(k, m.gold, .916 * s, 1.693, .065, .055, .541, .066);
    rod(m.silver, [.916 * s, 1.601, .082], [.916 * s, 1.601, .176], .023);
    disc(m.silver, .916 * s, 1.762, .172, .059, .412, .059, 1, 14);
    disc(m.glow, .916 * s, 1.774, .172, .062, .353, .062, 1, 16);

    // The upper elliptical rim rolls down into the counter. The inner
    // section continues to a slightly domed waste surrounded by a flange.
    disc(m.gold, x, .022, .361, .293, .044, .226, 1, 24);
    turn(m.wenge, x, .038, .361, [[.276, 0], [.296, .042], [.331, .363], [.376, .732], [.376, .784]], .802, 28);
    turn(m.silver, x, .817, .361, [[.38, -.012], [.38, .012], [.365, .012]], .802, 28);
    turn(m.satin, x, 0, .361, [[.374, .825], [.388, .849], [.385, .873],
      [.359, .879], [.318, .875], [.278, .854], [.232, .805], [.154, .764],
      [.079, .745], [.012, .744]], .809, 32);
    disc(m.silver, x, .752, .361, .041, .014, .041, 1, 14);
    disc(m.gold, x, .761, .361, .027, .005);
    // Squared mixer with tapered outlet.
    box(m.silver, x, .949, .117, .074, .182, .083, .011);
    fitting(k, m.silver, x, 1.019, .197, .065, .038, .187);
    fitting(k, m.piano, x, .999, .269, .043, .008, .033);
    fitting(k, m.gold, x, 1.056, .149, .02, .019, .113, .13);
    pump(.858 * s, .863, .19, .174, s < 0 ? m.olive : m.walnut);
  }
  fitting(k, m.silver, 0, .869, .339, .145, .012, .128);
  for (const s of both) box(m.duvet, .033 * s, .892, .342, .065, .035, .111, .012);
}

function whirlpool(k: Studio) {
  const { m, turn, slab, disc, rod, tube, box } = k;
  const { towelRoll, pump } = amenities(k);
  const w = 1.216, d = .541;
  // A single polygon with a true opening supports the inset oval bath.
  // Leave an exposed inner band with air jets above the shallow water.
  slab(m.shell, [[-w, -d], [w, -d], [w, d], [-w, d]], .036, .522, [oval(.961, .432, 44)]);
  fitting(k, m.wenge, 0, .022, 0, 2.364, .044, 1.024);
  fitting(k, m.gold, 0, .473, .544, 2.421, .012, .008);
  for (const s of both)
    fitting(k, m.walnut, .711 * s, .249, .542, .006, .422, .003);
  turn(m.satin, 0, 0, 0, [[.973, .552], [.98, .581], [.971, .594], [.927, .595],
    [.912, .583], [.901, .534], [.873, .388], [.817, .246], [.715, .161], [.584, .137], [.013, .131]], .451, 44);
  disc(m.silver, 0, .14, 0, .044, .013);
  // Fitted nozzles on the inner oval. Radial insets have elliptical normals.
  for (let i = 0; i < 10; i++) {
    const a = 2 * pi * (i + .24) / 10, x = .879 * Math.cos(a), z = .396 * Math.sin(a);
    const angle = Math.atan2(Math.cos(a), -Math.sin(a) / .451);
    k.place(x, .425, z, angle, () => {
      rod(m.silver, [0, 0, -.012], [0, 0, .011], .052);
      rod(m.piano, [0, 0, .011], [0, 0, .013], .025);
      k.ball(m.silver, 0, .002, .014, .009, .009, .006, 6);
    });
  }
  disc(m.tea, 0, .327, 0, .858, .008, .387, 1, 44);
  k.add(m.glass, new THREE.CircleGeometry(.856, 44).rotateX(-pi / 2).scale(1, 1, .451), 0, .332, 0);
  for (const r of [.029, .074, .158])
    k.ring(m.glass, .548, .334, .049, r, .0025, .784 * r, false, 20);
  // Deck-mounted filler, separate hand shower and flush mixer blocks.
  fitting(k, m.silver, 1.026, .682, .122, .071, .258, .096);
  fitting(k, m.silver, .898, .797, .122, .307, .043, .094);
  fitting(k, m.piano, .771, .774, .122, .046, .008, .067);
  for (const s of both) {
    disc(m.gold, 1.116, .581, .11 + .104 * s, .034, .047);
    fitting(k, m.silver, 1.114, .608, .11 + .104 * s, .084, .016, .028, 0, -.197);
  }
  disc(m.silver, .956, .576, -.172, .044, .036);
  tube(m.silver, [[.916, .592, -.302], [.954, .671, -.238], [1.074, .627, -.234], [1.031, .577, -.298]], .009, 13);
  rod(m.silver, [.946, .567, -.184], [.859, .748, -.217], .031);
  k.ball(m.silver, .841, .783, -.217, .026, .059, .046, 10, .04, .486);
  towelRoll(-1.078, .619, .195, .061, .329);
  towelRoll(-.933, .61, .321, .052, .189);
  for (const s of both) pump(-1.054 + .072 * s, .559, -.259, .197, m.walnut);

  box(m.wenge, .042, 1.801, -.511, .811, .509, .066, .019);
  fitting(k, m.piano, .042, 1.797, -.473, .771, .461, .013);
  fitting(k, m.silver, .042, 1.563, -.463, .071, .006, .015);
  towels(k, -.655, 1.37, -.537);
  fitting(k, m.gold, .007, 2.403, -.526, 2.412, .009, .028);
}

function shower(k: Studio) {
  const { m, disc, box, tube, rod } = k;
  const { pump } = amenities(k);
  box(m.shell, 8.121, .012, 3.032, 1.593, .024, 1.531);
  fitting(k, m.piano, 8.135, .026, 2.414, .966, .007, .069);
  for (let i = 0; i < 4; i++) fitting(k, m.silver, 8.135, .031, 2.389 + .017 * i, .939, .004, .009);
  // Fixed side panel with a shorter return. Keep the full 0.92 m
  // opening to the dry area clear of handles and of the nearest tub edge.
  k.pane(8.634, 1.291, 3.812, .602, 2.55);
  k.place(7.334, 0, 3.036, -pi / 2, () => k.pane(0, 1.288, 0, 1.541, 2.556));
  fitting(k, m.frost, 7.329, 1.337, 3.031, .009, .988, 1.514);
  for (const y of [.047, 2.57]) {
    fitting(k, m.gold, 8.632, y, 3.812, .615, .019, .021);
    fitting(k, m.gold, 7.334, y, 3.029, .024, .022, 1.521);
  }
  for (const x of [7.337, 8.339, 8.912])
    fitting(k, m.silver, x, 1.293, 3.809, .026, 2.569, .027);
  rod(m.silver, [8.449, 1.071, 3.814], [8.449, 1.071, 3.874], .022);
  rod(m.silver, [8.449, 1.448, 3.814], [8.449, 1.448, 3.874], .022);
  rod(m.silver, [8.449, 1.071, 3.874], [8.449, 1.448, 3.874], .019);
  // Ceiling rose, rubber nozzles and their concentric face rings.
  disc(m.silver, 8.027, 2.903, 2.952, .063, .034);
  disc(m.silver, 8.027, 2.607, 2.952, .023, .579);
  disc(m.silver, 8.027, 2.301, 2.952, .192, .041, .192, 1, 29);
  disc(m.piano, 8.027, 2.277, 2.952, .17, .008, .17, 1, 29);
  for (let i = 0; i < 27; i++) {
    const r = .031 * Math.sqrt(i), a = i * 2.4;
    disc(m.silver, 8.027 + r * Math.cos(a), 2.268, 2.952 + r * Math.sin(a), .006, .013, .006, 1, 5);
  }
  for (const h of [.94, 2.069]) rod(m.gold, [8.796, h, 2.82], [8.953, h, 2.82], .037);
  rod(m.silver, [8.792, .883, 2.82], [8.792, 2.109, 2.82], .023);
  box(m.silver, 8.85, .981, 2.82, .151, .084, .344, .019);
  rod(m.silver, [8.754, 1.458, 2.865], [8.72, 1.689, 2.865], .034);
  rod(m.silver, [8.787, 1.492, 2.82], [8.742, 1.492, 2.869], .053);
  k.ball(m.silver, 8.72, 1.721, 2.865, .023, .081, .067, 11, .017, .219);
  tube(m.silver, [[8.832, .961, 2.682], [8.793, .402, 2.631], [8.593, .289, 2.746],
    [8.668, .644, 2.892], [8.759, 1.476, 2.865]], .009, 18);
  fitting(k, m.wenge, 8.171, .931, 2.369, .664, .042, .22);
  for (let i = 0; i < 3; i++) pump(8.019 + .15 * i, .952, 2.38, .202, i === 1 ? m.olive : m.walnut);
}

export function bath(k: Studio) {
  const { m, place } = k;
  const { toilet } = guestFixtures(k, furniture(k));
  place(5.545, 0, 4.822, -pi / 2, () => vanity(k));
  place(8.389, 0, 5.578, pi / 2, () => whirlpool(k));
  shower(k);
  // Frosted cubicle and independent entrance alongside the shower.
  fitting(k, m.shell, 6.433, .55, 2.338, 1.763, 1.099, .164);
  fitting(k, m.wenge, 6.42, 1.118, 2.37, 1.74, .046, .219);
  place(6.428, 0, 2.694, 0, toilet);
  fitting(k, m.silver, 6.435, .977, 2.424, .211, .133, .025);
  for (const s of both) fitting(k, m.wenge, 6.432 + .045 * s, .976, 2.438, .083, .086, .011);
  fitting(k, m.frost, 5.916, 1.298, 3.808, .723, 2.553, .019);
  for (const x of [5.562, 6.276]) fitting(k, m.silver, x, 1.301, 3.809, .021, 2.578, .025);
  k.rod(m.silver, [5.53, .711, 2.951], [5.69, .711, 2.951], .022);
  k.add(m.duvet, new THREE.CylinderGeometry(.067, .067, .127, 14).rotateX(pi / 2), 5.68, .711, 2.991);
  k.rod(m.silver, [5.681, .711, 2.931], [5.681, .711, 3.074], .022);
  fitting(k, m.duvet, 5.743, .643, 2.992, .006, .163, .124);
  // Staggered pale stone tiles run parallel to the counter and tub.
  for (let i = 0; i < 12; ++i) {
    const x = 5.586 + .284 * i;
    k.add(m.grey, new THREE.PlaneGeometry(.004, 4.929).rotateX(-pi / 2), x, .0008, 4.734);
    for (let j = 0; j < 9; ++j) {
      const z = 2.376 + .565 * j + .281 * (i % 2);
      k.add(m.grey, new THREE.PlaneGeometry(.28, .004).rotateX(-pi / 2), x + .142, .0008, z);
    }
  }
  // Bath mat made from a single thin piece on the tile, with two woven hems.
  fitting(k, m.duvet, 7.364, .004, 5.488, .64, .008, 1.179);
  for (const s of both) for (let i = 0; i < 2; i++)
    fitting(k, m.linen, 7.364, .009, 5.488 + s * (.506 + .027 * i), .627, .003, .009);
  for (const z of [2.43, 3.138, 3.841, 4.551, 5.254, 5.957, 6.661])
    fitting(k, m.linen, 8.939, 1.454, z, .006, 2.907, .004);
  for (const y of [.611, 1.224, 1.837, 2.45])
    fitting(k, m.linen, 8.937, y, 4.735, .008, .004, 4.944);
}
