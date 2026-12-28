import { seq } from './space-bund-yuanming-kit';
import type { Plan, Point } from './space-shanghai-block';
import { arrangement, bird } from './space-shanghai-yuanming-explore-floral';
import { ceiling, chamfered, ellipse, pi, rectangle, signs, upper, type Atelier } from './space-shanghai-yuanming-explore-kit';

// Upper salon, according to the gilded ceiling, paired fan sconces, inlaid
// parquet and printed black upholstery in the opening photographs. Both the
// painted silk and the ceiling use newly drawn botanical motifs.
function botanicalCeiling(k: Atelier) {
  const { m, place, box, motif, disc } = k;
  place(8.585, 0, -9.675, 0, () => {
    const height = ceiling - .076;
    box(m.linen, 0, height + .046, 0, 5.792, .097, 5.282);
    for (const s of signs) {
      box(m.brass, 0, height - .059, 2.615 * s, 5.916, .168, .139);
      box(m.brass, 2.889 * s, height - .059, 0, .146, .169, 5.154);
      box(m.walnut, 0, height - .168, 2.653 * s, 5.978, .069, .101);
      box(m.walnut, 2.924 * s, height - .166, 0, .096, .068, 5.206);
      box(m.glow, 0, height - .035, 2.529 * s, 5.611, .043, .048);
      for (const i of seq(5)) {
        const x = (i - 2) * 1.106;
        disc(m.brass, x, height - .151, 2.616 * s, .062, .053, .062, .992, 8);
        disc(m.wick, x, height - .177, 2.616 * s, .04, .013, .04, 1, 8);
      }
    }
    for (const s of signs) {
      const outline = (d: number): Plan => seq(29).map(j => {
        const x = j * .181 - 2.551;
        return [x, s * (1.479 + .398 * Math.sin(x * 1.723 + s) + d)];
      });
      motif(m.moss, [...outline(0), ...outline(.061).reverse()], height - .011, 'down');
      for (const i of seq(7)) {
        const x = i * .763 - 2.322, z = s * (1.477 + .398 * Math.sin(x * 1.723 + s));
        for (const j of seq(5)) {
          const a = j * pi * .4 + .216 * i;
          motif(i % 2 ? m.rose : m.marble, ellipse(x + .155 * Math.cos(a), z + .155 * Math.sin(a),
            .172, .107, 8, a), height - .018 - j * .001, 'down');
        }
        motif(m.ochre, ellipse(x, z, .093, .093, 9), height - .026, 'down');
        for (const t of signs) motif(m.jade, ellipse(x + t * .21, z - s * .287, .278, .102, 8, t * s * .76),
          height - .027, 'down');
      }
    }
    // Two birds with long graduated tail feathers and gilt eyespots.
    for (const s of signs) place(0, 0, 0, s > 0 ? .048 : pi + .048, () => {
      for (const n of seq(5)) {
        const x = -.427 - .219 * n, z = .098 + n * .149;
        const ink = [m.turquoise, m.jade, m.brass, m.rose, m.moss][n];
        motif(ink, ellipse(x, z, 1.206, .124, 14, -.249 + .073 * n), height - .033 - n * .001, 'down');
        motif(m.brass, ellipse(x - .987, z + .246 - .074 * n, .134, .076, 11), height - .041, 'down');
      }
      bird(k, 1.116, .372, height - .043, 2.365, m.marble, 'down');
    });
  });
}

function screen(k: Atelier) {
  const { m, box, place, motif, plaque, rod, bead } = k;
  place(8.443, upper, -12.347, 0, () => {
    box(m.walnut, 0, 1.892, .047, 5.366, 3.767, .211);
    box(m.plaster, 0, 1.962, .159, 4.164, 3.216, .071);
    for (const s of signs) {
      box(m.honey, s * 2.143, 1.914, .201, .127, 3.647, .104);
      box(m.brass, s * 2.066, 1.916, .215, .028, 3.64, .077);
      box(m.walnut, 0, 2 + s * 1.451, .221, 4.104, .144, .164);
    }
    box(m.brass, 0, 2.015, .234, 2.587, 2.328, .091);
    box(m.linen, 0, 2.014, .279, 2.519, 2.263, .031);
    for (const i of [-1, 0, 1]) {
      const x = .811 * i;
      box(m.plaster, x, 2.015, .312, .791, 2.167, .054);
      for (const j of seq(4)) {
        const shade = [m.cloud, m.rose, m.linen, m.jade][(i + j + 3) % 4];
        motif(shade, ellipse(x + .112 * Math.sin(i * 7 + j), 1.411 + .35 * j, .227, .38, 14,
          .217 * Math.cos(i * 7 + j)), .341 + .002 * j);
      }
      for (const sign of signs) {
        const path: Plan = seq(19).map(t => [x + sign * .203 + .056 * Math.sin(t * .485 + i), 1.142 + .094 * t]);
        motif(m.brass, [...path, ...path.map(([x, y]): Point => [x + .019, y]).reverse()], .352);
        for (const j of seq(6)) {
          const [u, v] = path[3 * j + 1];
          motif(j % 2 ? m.turquoise : m.red, ellipse(u, v, .097, .039, 9, -.662 * sign), .355);
        }
      }
      bird(k, x + .038, 2.278 - .204 * i, .36, .539, m.walnut);
      bird(k, x + .042, 1.496 + .117 * i, .363, .462, m.turquoise);
    }
    for (const s of signs) {
      const u = s * 1.671;
      rod(m.brass, [u, 1.359, .31], [u, 2.467, .31], .049);
      box(m.ink, u, 1.953, .248, .137, .34, .091);
      const fan: Plan = [[u, 2.331], [u - .269, 2.607], [u - .166, 2.708],
        [u, 2.758], [u + .164, 2.708], [u + .271, 2.607]];
      plaque(m.glow, fan, .331, .097);
      for (let j = 1; j < fan.length; ++j)
        rod(m.brass, [u, 2.318, .435], [fan[j][0], fan[j][1], .435], .018, .02, false);
      bead(m.brass, u, 2.327, .419, .066);
      bead(m.brass, u, 1.318, .312, .039, .089, .036);
    }
  });
}

function brocadeChair(k: Atelier, x: number, z: number, a: number) {
  const { m, place, box, softBox, motif } = k;
  place(x, upper, z, a, () => {
    for (const s of signs) for (const t of signs) {
      box(m.walnut, .415 * s, .194, .368 * t, .081, .374, .087);
      box(m.brass, .415 * s, .041, .368 * t, .088, .081, .094);
    }
    softBox(m.walnut, 0, .268, 0, 1.045, .152, .958, .034);
    softBox(m.silk, 0, .438, .029, .825, .196, .802, .082);
    softBox(m.walnut, 0, .695, -.401, 1.047, .805, .141, .066, -.076);
    softBox(m.silk, 0, .764, -.311, .908, .659, .179, .079, -.077);
    for (const s of signs) {
      softBox(m.walnut, s * .473, .474, -.025, .133, .441, .857, .053);
      softBox(m.silk, s * .446, .644, .047, .173, .163, .824, .069);
      box(m.brass, s * .471, .507, .387, .056, .135, .036);
    }
    // Repeat the small embroidered sprays on the seat back. Apply them in
    // its tilted plane rather than a second rectangular fabric layer.
    for (const i of seq(5)) for (const j of seq(3)) {
      const x = (i - 2) * .15, y = .643 + j * .145, z = -.217 - .077 * (y - .764);
      for (const s of signs) motif((i + j) % 2 ? m.linen : m.jade, ellipse(x + s * .024,
        y + .016, .017, .046, 7, -s * .619), z);
      motif(m.rose, ellipse(x, y - .014, .022, .018, 8), z + .002);
    }
  });
}

function lounge(k: Atelier) {
  const { m, place, box, softBox, disc, rod, turn, bead } = k;
  place(8.44, upper, -10.473, 0, () => {
    box(m.ink, 0, .03, -1.16, 2.765, .063, .607);
    box(m.walnut, 0, .232, -1.16, 2.917, .357, .716);
    box(m.brass, 0, .415, -1.16, 2.957, .043, .738);
    softBox(m.rose, 0, .514, -1.156, 2.978, .181, .769, .071);
    for (const s of signs) {
      const x = s * 2.109;
      for (const u of signs) for (const t of signs)
        rod(m.ink, [x + u * .355, 0, -1.104 + .276 * t], [x + u * .324, .801, -1.104 + .277 * t], .049, .042, false);
      box(m.ink, x, .762, -1.104, .787, .141, .673);
      box(m.brass, x, .831, -1.104, .807, .018, .692);
      box(m.walnut, x, .853, -1.104, .782, .029, .653);
      disc(m.ink, x, .934, -1.165, .119, .134, .119, .815, 10);
      disc(m.brass, x, 1.059, -1.165, .026, .154, .026, .961, 9);
      turn(m.glow, x, 1.117, -1.165, [[.276, 0], [.272, .065], [.246, .123], [.187, .18],
        [.087, .217], [.041, .218]], 1, 12);
      disc(m.brass, x, 1.132, -1.165, .281, .03, .281, .992, 12);
      for (const j of seq(6)) {
        const a = j * pi / 3;
        rod(m.brass, [x + .272 * Math.cos(a), 1.123, -1.165 + .272 * Math.sin(a)],
          [x + .087 * Math.cos(a), 1.326, -1.165 + .087 * Math.sin(a)], .011, .011, false);
      }
      bead(m.brass, x, 1.347, -1.165, .049);
    }
    disc(m.marble, 0, .057, .158, .391, .116, .299, .878, 14);
    disc(m.ink, 0, .24, .158, .231, .299, .183, .757, 12);
    disc(m.brass, 0, .392, .158, .696, .047, .424, 1.044, 24);
    disc(m.walnut, 0, .423, .158, .732, .059, .445, .997, 24);
    box(m.linen, .249, .478, .259, .351, .051, .225);
    box(m.turquoise, .251, .508, .26, .355, .016, .231);
    disc(m.marble, -.295, .48, .218, .128, .052, .089, .923, 10);
    disc(m.cloud, -.288, .558, .216, .071, .121, .067, 1.105, 10);
  });
  brocadeChair(k, 6.945, -10.159, -pi / 2 - .205);
  brocadeChair(k, 9.94, -10.174, pi / 2 + .213);
}

function garments(k: Atelier) {
  const { m, place, box, rod, plaque, motif, disc, bead } = k;
  place(3.429, upper, -2.448, -pi / 2, () => {
    for (const s of signs) {
      box(m.ink, s * 1.145, .046, 0, .142, .083, .707);
      rod(m.brass, [1.143 * s, .087, 0], [1.143 * s, 1.986, 0], .052);
      rod(m.ink, [1.143 * s, 1.981, 0], [.894 * s, 2.226, 0], .061);
      bead(m.chalk, s * .991, 2.13, 0, .119, .071, .099, -.738 * s);
    }
    rod(m.ink, [-.897, 2.226, 0], [.897, 2.226, 0], .058);
    for (let i = 0; i < 6; ++i) place((i - 2.5) * .319, 0, 0, -1.086 + .066 * Math.sin(i), () => {
      const material = [m.silk, m.linen, m.rose, m.turquoise, m.silk, m.rose][i], hem = .427 + .152 * (i % 3);
      rod(m.brass, [0, 1.806, 0], [0, 2.228, 0], .017);
      const profile: Plan = [[-.076, 1.963], [-.289, 1.856], [-.369, 1.276], [-.256, 1.25],
        [-.218, 1.491], [-.259, hem], [-.13, hem + .041], [.121, hem - .021], [.256, hem],
        [.213, 1.505], [.255, 1.289], [.37, 1.297], [.295, 1.846], [.076, 1.963], [0, 1.849]];
      plaque(material, profile, -.038, .076);
      for (const s of signs) {
        rod(m.honey, [0, 1.977, .004], [s * .275, 1.856, .004], .029, .032, false);
        motif(m.brass, [[s * .077, 1.965], [s * .108, 1.949], [0, 1.748], [0, 1.854]], .041);
        for (const j of seq(4))
          motif(s > 0 ? m.chalk : m.linen, ellipse(.127 * s, .809 + j * .219, .063, .023, 8, s * .623), .043);
      }
      for (const j of seq(4)) bead(m.brass, .014, 1.128 + .146 * j, .042, .013);
    });
    disc(m.walnut, 0, 2.26, 0, .091, .079, .082, .69, 10);
    bead(m.chalk, 0, 2.394, 0, .069, .124, .064);
    bead(m.chalk, 0, 2.525, .038, .054);
  });
}

function windowside(k: Atelier) {
  const { m, place, box, softBox, disc, bead, motif, ring } = k;
  place(7.268, upper, -2.697, 0, () => {
    for (const s of signs) {
      box(m.walnut, 1.09 * s, .384, 0, .109, .774, .776);
      box(m.brass, 1.087 * s, .054, 0, .218, .11, .886);
      for (const t of signs) box(m.brass, 1.089 * s, .378, .289 * t, .116, .561, .039);
    }
    box(m.walnut, 0, .766, 0, 2.797, .108, 1.226);
    box(m.brass, 0, .814, 0, 2.796, .021, 1.233);
    box(m.marble, 0, .841, 0, 2.753, .041, 1.202);
    arrangement(k, -.58, .865, .019, .746, 5, 7);
    for (const s of signs) for (const i of seq(3)) {
      const hue = [m.linen, m.turquoise, m.silk, m.rose][i + (s > 0 ? 1 : 0)];
      softBox(hue, .519, .904 + i * .07, s * .256, .664 - .031 * i, .079, .422, .03);
      box(m.brass, .661, .948 + i * .069, s * .261, .046, .017, .427);
    }
  });
  // Round carved inset seen from the landing, with a textile stitched bird.
  place(4.05, upper, -12.323, 0, () => {
    box(m.walnut, 0, 1.823, .059, 2.682, 3.671, .13);
    box(m.honey, 0, 1.752, .141, 2.415, 3.29, .067);
    motif(m.linen, ellipse(0, 1.945, .777, .777, 32), .181);
    ring(m.walnut, 0, 1.945, .196, .803, .053, .803, true, 28);
    ring(m.brass, 0, 1.945, .218, .742, .014, .742, true, 28);
    bird(k, .117, 1.896, .196, 1.19, m.burgundy);
    box(m.walnut, 0, .349, .302, 2.176, .695, .543);
    box(m.brass, 0, .723, .302, 2.268, .057, .601);
    for (const s of signs) {
      disc(m.marble, s * .919, .846, .359, .097, .187, .093, .811, 10);
      bead(m.jade, s * .914, 1.032, .361, .086, .147, .086);
    }
  });
}

function parquet(k: Atelier) {
  const { m, motif, box, disc } = k;
  for (let i = 0; i < 8; ++i) for (let j = 0; j < 10; ++j) {
    const x = 3.436 + 1.074 * i, z = -1.024 - 1.123 * j;
    if ((x < 5.922 && z > -9.552 && z < -4.162) || x + z > 8.342) continue;
    motif(m.brass, rectangle(x, z, .185, .185), upper + .003, 'up');
    motif(m.marble, rectangle(x, z, .167, .167), upper + .006, 'up');
  }
  for (const [x, z, depth, count] of [[4.216, -2.271, 3.064, 3], [6.707, -3.671, 5.772, 4], [9.54, -4.436, 4.291, 4]]) {
    box(m.brass, x, ceiling - .02, z, .044, .038, depth);
    for (const i of seq(count)) {
      const p = z + depth * ((i + .5) / count - .5);
      disc(m.chalk, x, ceiling - .112, p, .062, .177, .058, .941, 8);
      disc(m.wick, x, ceiling - .205, p, .046, .016, .044, 1, 8);
    }
  }
  for (const x of [7.054, 9.191, 10.997]) {
    motif(m.brass, chamfered(.276, .276, .081, x, -8.52), upper + .004, 'up');
    motif(m.walnut, chamfered(.243, .243, .073, x, -8.52), upper + .008, 'up');
  }
}

export function salon(k: Atelier) {
  parquet(k);
  botanicalCeiling(k);
  screen(k);
  lounge(k);
  garments(k);
  windowside(k);
}
