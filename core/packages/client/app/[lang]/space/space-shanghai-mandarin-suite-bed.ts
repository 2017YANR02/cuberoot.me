import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import { furniture } from './space-bund-regent-interiors-furniture';
import { guestService } from './space-bund-regent-interiors-service';
import type { Vec3 } from './space-state';
import { cloth, freesias, trim } from './space-shanghai-mandarin-suite-detail';

// A fitted goose-down cover. Distance from the mattress rectangle controls
// both the roll at the edge and the length of the drop at the two corners.
function sheets(k: Studio) {
  const { m } = k;
  function cotton(x: number, z: number, layer = 0): Vec3 {
    const side = Math.max(0, Math.abs(x) - .933);
    const foot = Math.max(0, z - 2.136);
    const d = Math.hypot(side, foot);
    const a = side / Math.max(d, .00001), b = foot / Math.max(d, .00001);
    const fall = Math.sqrt(.007 + d * d) - Math.sqrt(.007);
    const tuck = .014 * Math.sin(23 * z + x) * a + .013 * Math.sin(22 * x - z) * b;
    const roll = .113 * Math.tanh(d * 9) + (layer + tuck) * Math.tanh(8 * d) + .23 * a * b * d;
    const loft = Math.exp(-Math.pow((z - .82 + .031 * x) * 9, 2)) * .029;
    const folds = .008 * Math.sin(6 * x + z * 4) * Math.cos(7 * z + 2 * x) +
      .004 * Math.cos(x * 22 + z * 7) + .006 * Math.cos(z * 8 - x * 2) +
      .008 * Math.sin(14 * z + 4 * x) * Math.exp(-Math.pow((z - 1) * 6, 2));
    return [
      x + Math.sign(x) * (a * roll - side),
      .691 + loft + folds - (.92 - .145 * a * b) * fall + layer * Math.exp(-5 * d),
      z + b * roll - foot,
    ];
  }
  cloth(k, m.duvet, 42, 30, (u, v) => cotton(2.99 * (u - .5), .42 + 2.266 * v));
  cloth(k, m.silk, 36, 8, (u, v) => {
    const lip = pi * Math.max(0, (v - .75) * 4);
    return cotton(2.98 * (u - .5), .463 + .582 * Math.min(v, .75) +
      .009 * Math.sin(u * 9) + .025 * Math.sin(lip), .023 + .021 * Math.cos(lip));
  });
  for (const z of [.846, .867]) cloth(k, m.linen, 32, 1, (u, v) =>
    cotton(2.94 * (u - .5), z + .007 * v + .009 * Math.sin(u * 9), .047));

  // The photographed bed scarf has a bronze ground, russet twigs and
  // blue flowers. Lay each stitched shape on the same folded textile.
  const scarf = (x: number, z: number, layer: number) =>
    cotton(x, z + .004 * Math.sin(7 * x), .012 + layer + .002 * Math.cos(15 * x));
  k.tone(.61, () => cloth(k, m.grey, 56, 11, (u, v) => scarf(2.92 * (u - .5), 1.296 + v * .751, 0)));
  for (const z of [1.305, 2.024]) cloth(k, m.gold, 46, 1, (u, v) =>
    scarf(2.931 * (u - .5), z + v * .008, .003));
  for (let j = 0; j < 2; ++j) {
    const vine = (x: number) => 1.484 + .354 * j + .057 * Math.sin(x * 7 + j * pi);
    cloth(k, m.walnut, 64, 1, (u, v) => {
      const x = 2.89 * (u - .5);
      return scarf(x, vine(x) + .006 * v, .005);
    });
    for (let i = 0; i < 8; ++i) {
      const x = -1.31 + i * .351 + j * .127;
      const phase = i * 4.91 + j;
      const z = vine(x) + .017 * Math.cos(phase);
      const scale = .091 + .024 * Math.sin(phase);
      // Vary the weave directions and leave narrow slits between petals.
      // Give each tip positive width for the 10 µm authoring weld.
      function stitch(a: number, r: number, w: number, bias: number, lift: number,
        mat: typeof m.silk, bend = 0) {
        cloth(k, mat, 5, 1, (u, v) => {
          const d = r * u + bias;
          const swell = Math.sin(pi * u);
          const h = w * (.06 + swell * (.64 + .8 * u)) * (v - .5) + bend * swell;
          return scarf(x + d * Math.cos(a) - h * Math.sin(a),
            z + d * Math.sin(a) + h * Math.cos(a), lift + .002 * swell);
        });
      }
      for (const s of both) {
        const twig = (s < 0 ? pi : 0) + .613 * Math.cos(phase + s);
        stitch(twig, .115, .009, .055, .005, m.walnut, .014);
        stitch(twig + .289, .081, .045, .076, .006, m.ochre, .008);
        stitch(twig - .227, .069, .028, .091, .007, m.cabernet, -.011);
        stitch(twig + .88, .061, .023, .063, .006, m.walnut, .007);
      }
      const turquoise = (i + 2 * j) % 4 !== 1;
      for (let t = 0; t < 7; ++t) {
        const angle = 2 * pi * t / 7 + phase;
        k.tone(.68 + .28 * Math.cos(angle + x), () =>
          stitch(angle, scale * (.923 + .124 * Math.sin(phase + t * 2)), .061,
            .003, .009 + t * .0008, turquoise ? m.aqua : m.cabernet, .006));
        stitch(angle + .1, scale * .48, .009, .012, .016, t % 2 ? m.ochre : m.wenge, -.005);
      }
      stitch(.72, .043, .044, -.022, .019, m.wenge);
      stitch(.67, .018, .014, -.009, .022, m.gold);
    }
  }
}

function bedWall(k: Studio) {
  const { box, m, place } = k;
  const { cushion } = furniture(k);
  const { nightstand } = guestService(k);
  // Headboard and folded wings extend past both night tables. The small
  // rectangular glass shades are fastened to the return at each end.
  trim(k, m.wenge, 0, 1.337, .009, 3.282, 2.618, .09);
  for (let i = 0; i < 4; ++i) {
    const x = (i - 1.5) * .813;
    box(m.grey, x, 1.326, .053, .804, 2.589, .055);
    trim(k, m.bronze, x + .407, 1.334, .075, .008, 2.581, .011);
  }
  for (const s of both) {
    trim(k, m.bronze, 1.623 * s, 1.342, .198, .036, 2.59, .314);
    box(m.grey, 1.609 * s, 1.338, .196, .033, 2.55, .287);
    const x = s * 1.321;
    box(m.wenge, x, .285, .36, .528, .525, .536, .023);
    box(m.shale, x, .581, .37, .55, .038, .559, .012);
    box(m.linen, x, .455, .635, .504, .19, .029, .012);
    trim(k, m.gold, x, .46, .658, .052, .054, .025);
    trim(k, m.walnut, x, .144, .632, .496, .175, .026);
    trim(k, m.bronze, x, 1.117, .129, .45, .136, .104);
    trim(k, m.glow, x, 1.127, .221, .426, .163, .151);
    for (let i = -9; i < 10; ++i)
      trim(k, m.silk, x + i * .022, 1.127, .297, .0026, .164, .005);
    for (const h of [1.043, 1.21]) trim(k, m.gold, x, h, .217, .433, .006, .161);
    trim(k, m.piano, x, .826, .093, .196, .115, .024);
    for (const a of [-1, 0, 1]) trim(k, m.bronze, x + a * .061, .827, .109, .055, .076, .012);
    if (s < 0) {
      nightstand(x);
      freesias(k, x + .153, .6, .235, .16, 4);
    } else {
      freesias(k, x, .6, .414, .215, 7);
      trim(k, m.gold, x, .605, .414, .163, .009, .147);
    }
  }

  box(m.wenge, 0, .105, 1.193, 1.86, .18, 1.979, .033);
  box(m.grey, 0, .224, 1.179, 2.002, .218, 2.053, .062);
  box(m.duvet, 0, .464, 1.176, 1.971, .339, 2.015, .086);
  box(m.silk, 0, .614, 1.172, 1.964, .094, 1.995, .046);
  for (const s of both) {
    box(m.pearl, .52 * s, .878, .18, 1.034, .786, .19, .073, -.091);
    place(.483 * s, .929, .395, .013 * s, () => {
      cushion(m.duvet, 0, 0, 0, .953, .521, .245, -.296, -.033 * s, 18, m.linen);
      cushion(m.silk, .012 * s, -.075, .149, .864, .407, .177, -.354, .029 * s, 14);
      cushion(m.linen, .069 * s, -.022, .276, .476, .464, .191, -.31, -.073 * s, 16, m.grey);
    });
  }
  sheets(k);
}

function tufting(k: Studio) {
  const { m } = k;
  k.box(m.pearl, 1.945, .008, 3.68, 3.121, .016, 3.065);
  // Tone-on-tone relief follows meandering contours, as on the carpet
  // under the bed. Leave the strip of timber before the TV unobstructed.
  for (const s of both) {
    for (let i = 0; i < 12; ++i) {
      const r = .087 + i * .071;
      k.tone(.49, () => cloth(k, i % 4 ? m.grey : m.linen, 40, 1, (u, v) => {
        const a = pi * 1.935 * (u - .5);
        const radius = r * (1 + .13 * Math.sin(3 * a + r * 4) + .05 * Math.cos(a * 7)) + .009 * v;
        return [2.482 + radius * .996 * Math.cos(a),
          .018 + .0002 * i, 3.679 + s * .821 - radius * .623 * Math.sin(a)];
      }));
    }
  }
}

export function bedroom(k: Studio) {
  tufting(k);
  k.place(.11, 0, 3.655, -pi / 2, () => bedWall(k));

  // Console with radiused ends and a recessed television niche on the
  // partition. No exterior photograph or mirrored city is used as a screen.
  k.place(4.995, 0, 3.88, pi / 2, () => {
    const { m, box, disc } = k;
    box(m.wenge, 0, 1.26, .046, 1.863, 1.419, .109);
    box(m.bronze, 0, 1.411, .112, 1.67, .982, .049);
    trim(k, m.piano, 0, 1.414, .14, 1.615, .923, .013);
    trim(k, m.silver, 0, .942, .145, .097, .006, .007);
    trim(k, m.wenge, 0, .853, .123, 1.559, .068, .044);
    for (let i = 0; i < 4; ++i) trim(k, m.piano, 0, .839 + .012 * i, .146, 1.506, .005, .006);
    box(m.walnut, 0, .341, .236, 1.927, .608, .422, .061);
    box(m.shale, 0, .671, .242, 2.033, .054, .465, .025);
    for (const s of both) {
      trim(k, m.gold, s * .478, .519, .451, .196, .011, .012);
      trim(k, m.wenge, s * .478, .36, .449, .935, .009, .011);
    }
    trim(k, m.wenge, 0, .343, .446, .009, .547, .016);
    trim(k, m.glow, 0, .045, .395, 1.821, .011, .021);
    box(m.ochre, -.436, .707, .283, .547, .017, .326, .007);
    disc(m.gold, -.436, .719, .283, .146, .011);
    furniture(k).fruit(-.436, .726, .283);
    box(m.piano, .542, .718, .327, .052, .037, .19, .013);
    for (let i = 0; i < 6; ++i) trim(k, m.grey, .542, .737, .26 + .027 * i, .036, .003, .011);
  });
}
