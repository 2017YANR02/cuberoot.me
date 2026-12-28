import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import { furniture } from './space-bund-regent-interiors-furniture';
import { cloth, freesias, trim } from './space-shanghai-mandarin-suite-detail';
import type { Vec3 } from './space-state';
import { carpetTop } from './space-shanghai-mandarin-river-room-frame';

// A single meandering cut-pile pattern continues under both beds. Reserve
// space around two closed loops before laying the narrower open contours.
function carpet(k: Studio) {
  const { m } = k;
  const swirls = [[2.317, 3.026, .481], [3.182, 1.173, .352]];
  function flow(x: number, z: number): Vec3 {
    const r = (z - .21) / 5.18;
    const contour = .173 * Math.sin(5.163 * x + 6 * r + Math.sin(5 * r - x)) +
      .142 * Math.cos(3 * x + 3 * r) + .037 * Math.sin(8 * x + 4 * r);
    return [x, carpetTop + .0012, z + Math.sin(pi * r) * contour];
  }
  for (let i = 0; i < 51; i++) {
    const r = (i + .55) / 52;
    k.tone(i % 5 === 0 ? .46 : .7, () => cloth(k, i % 7 ? m.grey : m.linen, 45, 1, (u, v) => {
      const x = .084 + 4.995 * u;
      let z = .21 + r * 5.18;
      for (const [a, b, radius] of swirls) {
        const extent = Math.sqrt(Math.max(0, radius * radius - (x - a) ** 2));
        z += Math.sign(z - b) * extent * .71 * Math.exp(-Math.abs(z - b));
      }
      return flow(x, z + v * (i % 5 === 0 ? .016 : .009));
    }));
  }
  for (const [a, b, radius] of swirls) for (let j = 0; j < 6; ++j) {
    k.tone(.6, () => cloth(k, m.grey, 29, 1, (u, v) => {
      const t = 2 * pi * u, r = radius * (j + 1) * .134 + .012 * v;
      return flow(a + r * Math.cos(t), b - .712 * r * Math.sin(t));
    }));
  }
}

// Mattress-space axes: across the bed, height, distance from the headboard.
// Every layer follows the same roll around the two sides and foot corners.
function duvet(k: Studio, hand: number) {
  const { m } = k;
  function fall(a: number, b: number, layer = 0): Vec3 {
    const side = Math.max(0, Math.abs(a) - .537), foot = Math.max(0, b - 2.147);
    const d = Math.hypot(side, foot), r = Math.max(.00001, d);
    const h = side / r, v = foot / r;
    const corner = h * v, t = Math.tanh(10 * d);
    const tuck = .011 * h * Math.sin(19 * b + hand * a) + .013 * v * Math.sin(17 * a - b);
    const lip = (.112 + layer + tuck) * t + .237 * corner * d;
    const seam = .027 * Math.exp(-((b - .895 + hand * a * .018) ** 2) * 123);
    const ripple = .005 * Math.cos(18 * a - hand * b * 4) + .004 * Math.sin(9 * b + hand * a) +
      .006 * Math.cos(7 * a + 2 * b) * Math.sin(6 * b + hand);
    return [a + Math.sign(a) * (h * lip - side),
      .681 + ripple + seam - (.954 - .17 * corner) * (Math.sqrt(.008 + d * d) - .08944) +
      layer * Math.exp(-d * 4), b + v * lip - foot];
  }
  cloth(k, m.duvet, 32, 27, (u, v) => fall(2.254 * (u - .5), .38 + 2.367 * v));
  cloth(k, m.silk, 32, 6, (u, v) => {
    const curl = Math.max(0, v * 6 - 4) * pi * .5;
    return fall(2.191 * (u - .5), .431 + .705 * Math.min(v, 2 / 3) + .021 * Math.sin(curl)
      + .009 * Math.sin(u * 8 + hand), .024 + .021 * Math.cos(curl));
  });
  for (const d of [.825, .847]) cloth(k, m.linen, 32, 1, (u, v) =>
    fall(2.205 * (u - .5), d + .009 * Math.sin(u * 8 + hand) + .006 * v, .049));

  // Taupe scarf with two offset, curving sprays of jade and russet blossoms.
  const scarf = (a: number, b: number, h = 0) =>
    fall(a, b + .004 * Math.cos(11 * a + hand), .013 + h + .0015 * Math.sin(13 * a));
  k.tone(.53, () => cloth(k, m.grey, 40, 11, (u, v) => scarf(2.136 * (u - .5), 1.337 + .716 * v)));
  for (const z of [1.347, 2.034])
    cloth(k, m.walnut, 36, 1, (u, v) => scarf(2.132 * (u - .5), z + .008 * v, .004));
  for (let j = 0; j < 2; j++) {
    const line = (x: number) => 1.545 + j * .302 + .056 * Math.sin(9 * x + 2 * j + hand);
    cloth(k, m.walnut, 42, 1, (u, v) => {
      const x = (u - .5) * 1.961;
      return scarf(x, line(x) + .009 * v, .003);
    });
    for (let n = 0; n < 5; n++) {
      const x = -.798 + n * .354 + .134 * j;
      const z = line(x), phase = n * 4.4 + j * 1.18 + .47 * hand;
      function petal(mat: typeof m.grey, a: number, r: number, w: number, base: number, h: number) {
        cloth(k, mat, 4, 1, (u, v) => {
          const radial = base + u * r, sin = Math.sin(pi * u);
          const side = (.075 + sin) * w * (v - .5) + sin * .009;
          return scarf(x + radial * Math.cos(a) - side * Math.sin(a),
            z + radial * Math.sin(a) + side * Math.cos(a), h + .002 * sin);
        });
      }
      const accent = (j * 2 + n) % 4 === 1;
      for (const side of both) {
        const theta = .42 * Math.cos(phase) + (side < 0 ? pi : 0);
        petal(m.walnut, theta, .11, .011, .05, .004);
        petal(m.ochre, theta - .26, .072, .033, .089, .006);
        petal(m.walnut, theta + .49, .063, .027, .082, .007);
        petal(m.cabernet, theta + .91, .046, .026, .067, .008);
        petal(m.gold, theta - .64, .065, .012, .073, .01);
      }
      for (let i = 0; i < 7; i++) {
        const a = i * 2 * pi / 7 + phase;
        k.tone(.73 + .24 * Math.cos(phase + i), () => {
          petal(accent ? m.ochre : m.aqua, a, .094 + .015 * Math.sin(6 * a), .061, .006, .012 + i * .00065);
        });
        petal(i % 2 ? m.gold : m.wenge, a + .11, .052, .007, .008, .019);
        if (i % 2) petal(m.linen, a - .118, .043, .004, .037, .02);
      }
      petal(m.wenge, phase, .043, .038, -.022, .021);
    }
  }
}

function bedside(k: Studio, sign: number) {
  const { m, box, rod, disc } = k;
  const x = 1.823 * sign;
  box(m.wenge, x, .306, .325, .472, .567, .536, .019);
  box(m.shale, x, .604, .332, .498, .035, .555, .01);
  for (const y of [.184, .439]) {
    trim(k, m.walnut, x, y, .599, .453, .239, .022);
    trim(k, m.silver, x, y + .044, .618, .105, .013, .02);
  }
  trim(k, m.piano, x, .818, .041, .083, .085, .014);
  for (const s of both) trim(k, m.silver, x + .012 * s, .819, .05, .005, .015, .004);
  const arm = 2.017 * sign;
  trim(k, m.silver, arm, 1.057, .214, .047, .187, .115);
  trim(k, m.piano, .5 * (arm + x), 1.044, .219, .211, .022, .026);
  rod(m.silver, [x, 1.044, .219], [x, 1.105, .219], .018);
  // Ribbed glass bedside sconces, suspended from the two folded returns.
  box(m.glow, x, 1.162, .219, .314, .141, .172, .022);
  for (let j = -9; j <= 9; j++) {
    trim(k, m.linen, x + .015 * j, 1.163, .306, .003, .132, .005);
  }
  for (const y of [1.09, 1.233]) trim(k, m.gold, x, y, .221, .289, .006, .147);
  // Push-button panel, cordless handset and stationery.
  k.place(x - .097 * sign, .622, .218, -.085 * sign, () => {
    box(m.piano, 0, .02, 0, .155, .029, .091, .012, .183);
    for (let i = -2; i <= 2; i++) for (const t of both)
      box(m.silver, i * .026, .036 - t * .004, t * .018, .018, .005, .016, 0, .183);
  });
  if (sign < 0) {
    freesias(k, x - .104, .622, .416, .177, 3);
    box(m.piano, x - .106, .645, .185, .102, .047, .08, .021);
    box(m.piano, x - .106, .722, .177, .047, .174, .042, .012, -.166);
    trim(k, m.grey, x - .106, .757, .195, .035, .034, .009);
    trim(k, m.wenge, x + .104, .625, .48, .174, .007, .191);
    trim(k, m.silk, x + .098, .632, .48, .141, .009, .168);
    rod(m.piano, [x + .18, .635, .391], [x + .18, .635, .544], .007);
  } else {
    disc(m.walnut, x, .627, .442, .068, .01);
    k.turn(m.glass, x, .632, .442, [[.032, 0], [.036, .008], [.044, .092], [.04, .092], [.032, .009]], 1, 12);
  }
}

export function twinBeds(k: Studio) {
  const { m, box, place } = k;
  const { cushion } = furniture(k);
  carpet(k);
  place(5.032, carpetTop, 3.383, pi / 2, () => {
    trim(k, m.wenge, 0, 1.064, -.062, 4.177, 2.128, .094);
    for (let i = -2; i <= 2; i++) {
      box(m.grey, i * .825, 1.063, .001, .811, 2.103, .049);
      trim(k, m.wenge, i * .825 + .412, 1.06, .011, .012, 2.124, .038);
    }
    trim(k, m.wenge, 0, 2.126, .007, 4.148, .018, .059);
    for (const s of both) {
      box(m.wenge, s * 2.078, 1.064, .153, .023, 2.129, .383);
      box(m.grey, s * 2.056, 1.064, .163, .027, 2.099, .341);
      bedside(k, s);
      place(s * .886, 0, 0, 0, () => {
        box(m.wenge, 0, .099, 1.201, 1.048, .197, 1.964, .027);
        box(m.grey, 0, .216, 1.185, 1.219, .241, 2.047, .039);
        box(m.duvet, 0, .463, 1.181, 1.202, .336, 2.036, .08);
        box(m.grey, 0, .853, .131, 1.197, .791, .181, .066, -.081);
        cushion(m.duvet, -.016 * s, .919, .339, 1.014, .522, .212, -.244, -.037 * s, 16, m.silk);
        cushion(m.silk, .056 * s, .884, .501, .863, .436, .19, -.224, -.02 * s, 16);
        cushion(m.olive, .06 * s, .872, .655, .508, .46, .191, -.339, .044 * s, 16, m.linen);
        duvet(k, s);
      });
    }
  });
}
