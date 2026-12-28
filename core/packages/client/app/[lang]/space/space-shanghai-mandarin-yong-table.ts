import * as THREE from 'three';
import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import { cloth } from './space-shanghai-mandarin-suite-detail';
import { leaf, peg, trim } from './space-shanghai-mandarin-yong-work';

// Local +Z is the guest side, so place settings and chairs turn together.
function chair(k: Studio) {
  const { m, rod, turn } = k;
  for (const side of both) {
    rod(m.walnut, [side * .219, .008, -.229], [side * .198, .414, -.187], .033, .042, false);
    rod(m.walnut, [side * .221, .008, .232], [side * .201, .828, .152], .036, .038, false);
    trim(k, m.walnut, side * .194, .368, 0, .038, .061, .406);
    for (const end of both) trim(k, m.bronze, side * .22, .016, end * .23, .037, .032, .042);
  }
  trim(k, m.walnut, 0, .371, -.184, .413, .061, .043);
  // A rounded trapezoid with a softer rolled front and a narrower back.
  const cushion = new THREE.CylinderGeometry(1, 1, .116, 12, 2);
  const p = cushion.attributes.position;
  for (let i = 0; i < p.count; ++i) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (x === 0 && z === 0) continue;
    const fit = (x ** 4 + z ** 4) ** -.25;
    const size = fit * (y > 0 ? .928 : y < 0 ? .978 : 1);
    p.setXYZ(i, x * size * (.249 - .015 * z), y === 0 ? .031 : y, z * size * .226);
  }
  cushion.computeVertexNormals();
  k.add(m.linen, cushion, 0, .443, -.017);
  // Curved crest and a pierced square-knot splat, rather than a flat back.
  for (const h of [.516, .815]) {
    turn(m.walnut, 0, h, -.054, [[.286, -.023], [.314, -.023], [.314, .023],
      [.286, .023], [.286, -.023]], 1, 8, 1.56, -.78);
  }
  for (const s of both) {
    trim(k, m.walnut, s * .123, .666, .219, .021, .286, .022);
    trim(k, m.maple, s * .067, .664, .241, .017, .149, .018);
    trim(k, m.maple, 0, .664 + .066 * s, .242, .12, .017, .019);
    trim(k, m.walnut, 0, .664 + .105 * s, .245, .018, .076, .022);
    rod(m.walnut, [s * .07, .664, .241], [s * .125, .664, .219], .018, .018, false);
  }
}

// White bone china, a gold hairline, footed tea bowl, rest and chopsticks.
// Profiles run from the underside of the foot to the inner bowl.
function setting(k: Studio, goblet: boolean) {
  const { m, turn } = k;
  turn(m.satin, 0, 0, 0, [[.081, 0], [.084, .009], [.141, .022],
    [.139, .027], [.091, .014]], 1, 14);
  k.add(m.satin, new THREE.CircleGeometry(.092, 14).rotateX(-pi / 2), 0, .0145, 0);
  turn(m.gold, 0, 0, 0, [[.1412, .023], [.1402, .025]], 1, 14);
  // Fold and raised return of the ivory napkin.
  trim(k, m.boucle, -.007, .0255, -.004, .094, .022, .18);
  trim(k, m.linen, -.02, .0395, -.005, .058, .006, .176);
  trim(k, m.gold, -.008, .045, .012, .099, .005, .024);
  peg(k, m.satin, -.158, .006, -.079, .061, .012, 10);
  turn(m.satin, -.158, .012, -.079, [[.022, 0], [.023, .01], [.04, .055],
    [.037, .055], [.027, .024]], 1, 10);
  k.add(m.tea, new THREE.CircleGeometry(.032, 10).rotateX(-pi / 2), -.158, .0475, -.079);
  trim(k, m.satin, .176, .0105, -.068, .052, .021, .024);
  for (const x of [.166, .183]) {
    k.box(m.piano, x, .01641, .01, .0065, .0065, .224, 0, .1);
    k.box(m.gold, x, .00476, .126, .0075, .0075, .019, 0, .1);
  }
  if (!goblet) return;
  peg(k, m.glass, .142, .002, -.147, .039, .004, 8);
  peg(k, m.crystal, .142, .046, -.147, .003, .087, 6);
  turn(m.glass, .142, 0, -.147, [[.003, .087], [.037, .104], [.042, .124], [.034, .194]], 1, 9);
  turn(m.crystal, .142, 0, -.147, [[.0341, .193], [.0341, .195]], 1, 9);
}

function orchids(k: Studio, size: number, count: number) {
  const { m, turn, rod, ball, place } = k;
  turn(m.washed, 0, 0, 0, [[.073, 0], [.113, .093], [.088, .158], [.061, .164]], 1, 14);
  peg(k, m.tea, 0, .15, 0, .08, .012);
  for (let j = 0; j < count; j++) place(0, 0, 0, j * 2.4, () => {
    const u = size * (.24 + .53 * j / count), v = .16 + size * (1.13 - .3 * j / count);
    rod(m.leaf, [0, .15, 0], [u * .42, v - .038, 0], .005, .005, false);
    rod(m.leaf, [u * .42, v - .038, 0], [u, v, 0], .005, .005, false);
    leaf(k, m.leaf, [0, .15, 0], [u + .13, .158, 0], .038, .072, -pi / 2);
    for (let n = 0; n < 5; ++n) {
      const a = n * 2 * pi / 5;
      k.strip(m.petal, 4, (t, hi) => {
        const width = (hi ? 1 : -1) * (.002 + .017 * Math.sin(t * pi));
        const d = .043 * t;
        return [u + .017 * (1 - t) - .009 * Math.sin(t * pi), v + Math.cos(a) * d + Math.sin(a) * width,
          Math.sin(a) * d - Math.cos(a) * width];
      });
    }
    ball(m.gold, u + .021, v, 0, .007, .008, .007, 4);
  });
}

// A white fish dumpling over a pea-green broth, a reference to the
// Hangzhou dish singled out in the current Michelin Guide.
function serving(k: Studio) {
  const { m, turn, ball } = k;
  turn(m.satin, 0, 0, 0, [[.074, 0], [.083, .018], [.164, .077],
    [.185, .082], [.185, .088], [.151, .087], [.096, .044]], 1, 18);
  peg(k, m.olive, 0, .061, 0, .131, .016, 18);
  ball(m.satin, 0, .071, 0, .071, .052, .072, 12);
  for (let j = 0; j < 7; ++j) {
    const a = 2.4 * j;
    ball(m.leaf, .094 * Math.cos(a), .07, .094 * Math.sin(a), .008, .008, .008, 5);
  }
  leaf(k, m.leaf, [0, .121, 0], [.056, .133, -.02], .011, .006, -pi / 2);
}

export function roundTable(k: Studio, x: number, z: number, radius: number, seats: number,
  kind: 'linen' | 'marble' | 'booth' | 'dish') {
  const { m, turn, place } = k;
  const dressed = kind !== 'marble';
  const n = radius > 1 ? 32 : 24;
  place(x, 0, z, 0, () => {
    peg(k, m.bronze, 0, .029, 0, radius * .56, .058, n);
    peg(k, m.wenge, 0, .378, 0, radius * .33, .648, 16, radius * .415);
    peg(k, dressed ? m.wenge : m.shell, 0, .731, 0, radius, .062, n);
    if (dressed) {
      // The cloth is one continuous gathered drop right up to the rim.
      // The radius stays well inside the knees and the hem clears the floor.
      peg(k, m.boucle, 0, .766, 0, radius + .009, .009, n * 2);
      cloth(k, m.boucle, n * 3, 3, (f, t) => {
        const angle = f * pi * 2;
        const pleat = Math.sin(12 * angle + .27 * t);
        const r = radius + .009 + t * (.026 + .029 * pleat + .007 * Math.sin(7 * angle));
        return [r * Math.sin(angle), .769 - t * (.618 + .012 * pleat), r * Math.cos(angle)];
      });
    } else {
      turn(m.gold, 0, 0, 0, [[radius + .001, .724], [radius + .001, .735]], 1, n);
    }
    const top = dressed ? .771 : .762;
    if (seats > 4) {
      peg(k, m.bronze, 0, top + .009, 0, .142, .018, 16);
      peg(k, m.glass, 0, top + .025, 0, radius - .347, .014, n);
      turn(m.gold, 0, top, 0, [[radius - .346, .02], [radius - .346, .025]], 1, n);
    }
    place(0, top + (seats > 4 ? .033 : 0), 0, 0, () => {
      if (kind === 'dish') serving(k);
      else orchids(k, kind === 'marble' ? .383 : .198, kind === 'marble' ? 7 : 3);
    });
    for (let i = 0; i < seats; ++i) place(0, 0, 0, pi * (2 * i + 1) / seats, () => {
      place(0, top, radius - .176, 0, () => setting(k, kind === 'marble' || kind === 'dish'));
      place(0, 0, radius + .278, 0, () => chair(k));
    });
  });
}

// Communal elm table and long benches in the hotel press photograph.
export function teaTable(k: Studio) {
  const { m, place, ball, tube, rod } = k;
  place(2.78, 0, 12.01, pi / 2, () => {
    for (const s of both) {
      trim(k, m.walnut, 1.098 * s, .354, 0, .144, .708, .798);
      trim(k, m.bronze, 1.098 * s, .033, 0, .153, .063, .803);
      for (const j of both) trim(k, m.walnut, 1.173 * j, .207, s * .866, .084, .414, .277);
      k.box(m.maple, 0, .447, .866 * s, 2.86, .075, .372, .018);
      trim(k, m.wenge, 0, .36, .866 * s, 2.493, .12, .053);
    }
    k.box(m.maple, 0, .747, 0, 3.08, .089, 1.04, .015);
    trim(k, m.walnut, 0, .797, 0, 2.72, .012, .38);
    place(.426, .803, 0, 0, () => orchids(k, .339, 5));
    place(-.438, .803, 0, -.176, () => {
      trim(k, m.wenge, 0, .016, 0, .563, .032, .308);
      for (let j = 0; j < 11; ++j) trim(k, m.maple, j * .047 - .235, .035, 0, .036, .008, .278);
      ball(m.tea, -.091, .098, 0, .083, .069, .076, 12);
      peg(k, m.tea, -.091, .163, 0, .059, .012, 14);
      peg(k, m.gold, -.091, .181, 0, .017, .023, 9);
      tube(m.tea, [[-.155, .134, 0], [-.211, .132, 0], [-.215, .074, 0], [-.151, .072, 0]], .009, 9);
      rod(m.tea, [-.055, .082, 0], [.031, .142, 0], .027);
      for (const s of both) k.turn(m.satin, .141, .039, s * .072,
        [[.021, 0], [.027, .01], [.039, .043], [.034, .043], [.023, .017]], 1, 11);
    });
  });
}
