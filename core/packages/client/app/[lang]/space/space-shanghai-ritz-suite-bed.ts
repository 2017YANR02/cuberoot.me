import * as THREE from 'three';
import type { Vec3 } from './space-state';
import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import { furniture } from './space-bund-regent-interiors-furniture';
import { flowers, lounge, bathroom, textile, trim } from './space-shanghai-ritz-suite-kit';

function telephone(k: Studio) {
  const { m, box, rod } = k;
  box(m.grey, 0, .029, 0, .282, .059, .253, .009);
  box(m.walnut, 0, .176, -.14, .276, .255, .023, .009, -.117);
  box(m.silk, -.026, .167, -.124, .137, .183, .008, 0, -.117);
  rod(m.silver, [.089, .088, -.122], [.089, .26, -.139], .009);
  trim(k, m.gold, 0, .193, -.109, .025, .004, .002);
  trim(k, m.satin, 0, .075, .002, .223, .042, .207);
  trim(k, m.linen, .038, .097, -.056, .089, .004, .043);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++)
    trim(k, m.washed, .009 + .032 * j, .1, -.016 + .024 * i, .026, .008, .019);
  box(m.satin, -.063, .121, -.004, .061, .026, .189, .013);
  for (const s of both) trim(k, m.satin, -.063, .107, .069 * s, .054, .029, .043);
  trim(k, m.bronze, 0, .032, .129, .046, .009, .012);
}

function bedside(k: Studio, x: number, s: number) {
  const { m, box, disc, rod, tube, ring } = k;
  // Recessed fluted drawers, a chromed bedside control fascia, switches,
  // three-pin outlet and a hinged leather case holding the telephone.
  trim(k, m.walnut, x, .028, .312, .556, .057, .43);
  trim(k, m.maple, x, .304, .295, .523, .527, .386);
  for (const height of [.149, .321]) {
    trim(k, m.maple, x, height, .491, .51, .156, .024);
    for (let i = -9; i <= 9; ++i)
      trim(k, m.walnut, x + i * .026, height, .503, .004, .149, .006);
    trim(k, m.gold, x, height + .044, .515, .083, .015, .027);
  }
  trim(k, m.silver, x, .481, .495, .497, .117, .024);
  for (const i of both) for (const j of both)
    rod(m.gold, [x - .127 + i * .031, .481 + j * .026, .505],
      [x - .127 + i * .031, .481 + j * .026, .518], .017);
  trim(k, m.satin, x + .151, .477, .512, .098, .096, .012);
  for (const [a, b] of [[.129, .46], [.172, .46], [.151, .497]])
    trim(k, m.piano, x + a, b, .519, .007, .018, .003);
  box(m.maple, x, .579, .302, .58, .051, .465, .021);
  k.pane(x, .608, .308, .523, .406, true);
  if (s < 0) k.place(x, .608, .318, .073, () => telephone(k));
  else {
    flowers(k, x - .088, .608, .322, .288);
    box(m.wenge, x + .113, .623, .33, .071, .029, .163, .01);
    for (let i = 0; i < 5; ++i) trim(k, m.grey, x + .113, .64, .285 + .022 * i, .046, .003, .013);
  }
  // Double-jointed, pivoting cylindrical sconces. Thin gaps in the polished
  // screen expose the warm underside of the diffuser below.
  disc(m.bronze, x, 1.386, .181, .041, .201);
  rod(m.gold, [x, 1.324, .098], [x, 1.324, .295], .024);
  disc(m.glow, x, 1.479, .29, .15, .239, .15, 1, 24);
  k.turn(m.silver, x, 1.479, .29, [[.154, -.104], [.154, .115]], 1, 24, pi * 1.85, .31);
  for (const sign of both)
    ring(m.bronze, x, 1.479 + sign * .117, .29, .157, .006, .157, false, 24);
  disc(m.bronze, x, 1.625, .29, .015, .074);
  const r = s * .917;
  rod(m.silver, [r, 1.248, .128], [r, 1.248, .175], .065);
  tube(m.silver, [[r, 1.248, .163], [r - s * .021, 1.271, .21],
    [r - s * .119, 1.276, .24], [r - s * .16, 1.23, .253]], .011, 7);
  rod(m.silver, [r - s * .147, 1.248, .249], [r - s * .187, 1.208, .268], .054);
  rod(m.glow, [r - s * .187, 1.208, .268], [r - s * .192, 1.203, .271], .042);
}

function upholsteredBed(k: Studio) {
  const { m, box, add, place } = k;
  box(m.maple, 0, .067, 1.153, 1.924, .134, 1.985, .043);
  box(m.linen, 0, .232, 1.155, 2.044, .311, 2.093, .071);
  box(m.duvet, 0, .481, 1.155, 2.004, .249, 2.072, .079);
  box(m.silk, 0, .596, 1.139, 2.003, .12, 2.061, .057);
  const { cushion } = furniture(k);
  for (const s of both) {
    box(m.linen, s * .523, .875, .149, 1.037, .823, .111, .049, -.082);
    place(.48 * s, .971, .362, .017 * s, () => {
      cushion(m.duvet, 0, 0, 0, .988, .567, .251, -.248, -.026 * s, 16, m.silk);
      cushion(m.silk, .011 * s, -.068, .169, .954, .481, .215, -.296, -.043 * s, 16);
      // The olive bolsters have piped ends. Smaller cream cushions sit
      // in front of them in the hotel photographs.
      add(m.olive, new THREE.CylinderGeometry(.123, .123, .839, 18).rotateZ(pi / 2), 0, -.112, .309);
      for (const side of both) {
        add(m.gold, new THREE.CylinderGeometry(.124, .124, .008, 16).rotateZ(pi / 2), side * .394, -.112, .309);
        add(m.grey, new THREE.CylinderGeometry(.094, .094, .011, 16).rotateZ(pi / 2), side * .419, -.112, .309);
      }
      cushion(m.boucle, s * .018, -.126, .427, .501, .311, .17, -.364, .035 * s, 12, m.ochre);
    });
  }

  // The turned-down edge curves over the cotton sheet as it changes from
  // a horizontal blanket to a vertical fall. The two corners gather more
  // fabric than a straight side. Leave the upholstered plinth exposed.
  function cover(x: number, z: number, lift: number): Vec3 {
    const a = Math.max(0, Math.abs(x) - .948), b = Math.max(0, z - 2.13);
    const d = Math.hypot(a, b), side = a / Math.max(1e-6, d), foot = b / Math.max(1e-6, d);
    const fold = .006 * Math.sin(9 * x + 3 * z) * Math.cos(8 * z + x)
      + .004 * Math.cos(19 * x + z * 4) + .005 * Math.sin(9 * z - x * 8);
    const flounce = .015 * side * Math.sin(14 * z + x) + .013 * foot * Math.sin(23 * x - z);
    const bend = (.123 + flounce + lift) * Math.tanh(9.2 * d) + .17 * d * foot * side;
    const drape = (Math.sqrt(.0056 + d * d) - .0748) * (.939 - .32 * side * foot);
    return [x + Math.sign(x) * (bend * side - a), .718 + fold + lift * Math.exp(-4 * d) - drape,
      z - b + bend * foot];
  }
  textile(k, m.duvet, 34, 24, (u, v) => cover(2.78 * (u - .5), .5 + 1.778 * v, 0));
  textile(k, m.silk, 32, 8, (u, v) => {
    const turn = pi * Math.max(0, (v - .75) / .25);
    return cover(2.779 * (u - .5), .618 + .694 * Math.min(v, .75) + .009 * Math.cos(7 * u)
      + .021 * Math.sin(turn), .022 + .021 * Math.cos(turn));
  });
  for (const z of [1.074, 1.09]) textile(k, m.linen, 34, 1, (u, v) =>
    cover(2.767 * (u - .5), z + .005 * v + .009 * Math.cos(7 * u), .045));
}

function bench(k: Studio) {
  const { m, box } = k;
  // Bent maple legs form a waterfall edge around the suspended seat.
  box(m.maple, 0, .397, 2.492, 1.537, .083, .428, .041);
  for (const s of both) {
    box(m.maple, .728 * s, .203, 2.492, .081, .405, .424, .026);
    trim(k, m.gold, .728 * s, .018, 2.492, .084, .036, .43);
    box(m.linen, .772 * s, .216, 2.492, .016, .354, .339, .007);
    box(m.linen, .593 * s, .441, 2.492, .287, .024, .34, .01);
  }
  box(m.boucle, 0, .422, 2.492, .956, .04, .426, .016);
  textile(k, m.boucle, 18, 8, (u, v) => [
    (u - .5) * .964, .49 - .039 * Math.sin(pi * u) + .006 * Math.cos(v * 3),
    2.492 + .455 * (v - .5)]);
  for (const s of both) {
    trim(k, m.gold, s * .482, .469, 2.492, .012, .04, .46);
    k.strip(m.linen, 18, (f, top) => {
      const u = s > 0 ? f : 1 - f;
      return [.964 * (u - .5), .488 - .039 * Math.sin(pi * u) - (top ? 0 : .032), 2.492 + s * .2275];
    });
  }
}

export function bedroom(k: Studio) {
  const { m, box } = k;
  k.place((lounge + bathroom) / 2, 0, 4.947, pi, () => {
    trim(k, m.maple, 0, .519, .039, 4.125, 1.036, .067);
    box(m.linen, 0, 1.846, .042, 4.094, 1.966, .074);
    // A wall of narrow, softly rolled textile pleats and the wire-thin
    // horizontal reveal seen above the paired reading arms.
    textile(k, m.linen, 212, 6, (u, v) => [4.083 * (u - .5), 2.839 - 1.562 * v,
      .111 + .018 * Math.sin(2 * pi * 51 * u + .28 * Math.sin(5 * v + 13 * u))]);
    trim(k, m.bronze, 0, 1.271, .112, 4.091, .015, .059);
    trim(k, m.wenge, 0, 2.827, .115, 4.09, .049, .172);
    trim(k, m.glow, 0, 2.809, .208, 4.044, .019, .037);
    for (const s of both) bedside(k, s * 1.341, s);
    upholsteredBed(k);
    bench(k);
  });
}
