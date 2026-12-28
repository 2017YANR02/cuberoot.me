import { seq } from './space-bund-yuanming-kit';
import type { Plan, Point } from './space-shanghai-block';
import {
  bay, chamfered, ellipse, lower, pi, sideLights, signs, soffit, type Atelier,
} from './space-shanghai-yuanming-explore-kit';
import { arrangement, bird, flacon } from './space-shanghai-yuanming-explore-floral';

// The lit lobes are a pair of opaline fan leaves in black cabinet work.
// The multiple faces are intentional: shell, engraved lip and luminous pane.
function fan(k: Atelier) {
  const { m, place, box, plaque, motif, stroke, bead, disc } = k;
  place(2.689, lower, -2.41, -pi / 2, () => {
    box(m.walnut, 0, 1.983, .056, 3.77, 3.984, .116);
    box(m.honey, 0, 2.322, .123, 3.523, 3.012, .064);
    for (const s of signs) {
      const loop = (factor: number): Plan => {
        const pts: Plan = [[.202, 1.207], [.824, 1.207], [1.07, 1.268], [1.187, 1.452], [1.197, 1.756],
          [1.152, 1.881], [1.214, 2.084], [1.186, 2.389], [1.062, 2.574], [.977, 2.66],
          [.886, 2.867], [.741, 2.969], [.602, 3.018], [.357, 3.004], [.217, 2.915]];
        return pts.map(([x, y]) => [s * (.688 + (x - .688) * factor), 2.12 + (y - 2.12) * factor]);
      };
      plaque(m.ink, loop(1.085), .179, .19);
      motif(m.brass, loop(1.034), .371);
      motif(m.glow, loop(.989), .374);
      stroke(m.ink, [[s * .531, 1.232, .385], [s * .633, 1.705, .385],
        [s * .755, 2.156, .385], [s * .873, 2.477, .385], [s * .999, 2.645, .385]], .022);
      for (const j of seq(3)) {
        const x = s * (1.292 + .153 * j), y = j === 1 ? 3.216 : 3.4;
        motif(m.brass, ellipse(x, y, .064, .189, 9, -.648 * s), .167);
      }
      box(m.walnut, s * 1.743, 1.979, .181, .122, 3.918, .136);
      box(m.brass, s * 1.685, 2.295, .217, .032, 3.025, .04);
    }
    plaque(m.ink, chamfered(.816, 2.121, .136, 0, 2.202), .204, .21);
    motif(m.brass, chamfered(.346, .362, .066, 0, 2.147), .419, 'front',
      [chamfered(.318, .334, .06, 0, 2.147)]);
    box(m.walnut, 0, 2.169, .423, .02, 1.883, .022);
    box(m.ink, 0, .564, .355, 3.106, 1.122, .681);
    box(m.marble, 0, 1.129, .382, 3.308, .065, .817);
    for (let j = -3; j <= 3; ++j) {
      const x = j * .411;
      box(m.walnut, x, .651, .694, .384, .643, .042);
      box(m.honey, x, .656, .726, .332, .589, .031);
      box(m.brass, x, .815, .759, .082, .034, .049);
    }
    arrangement(k, 0, 1.165, .597, .813, 1, 8);
    for (const s of signs) {
      flacon(k, s * .973, 1.164, .615, 2);
      flacon(k, s * 1.159, 1.164, .611, 3);
      disc(m.amber, s * 1.362, 1.256, .584, .094, .185, .09, .767, 8);
      for (const t of signs) {
        k.rod(m.honey, [s * 1.362, 1.306, .584], [s * (1.362 + t * .086), 1.731, .614], .007, .008, false);
        bead(m.ochre, s * (1.362 + t * .086), 1.742, .614, .036, .047, .032);
      }
    }
    box(m.ink, 0, 3.856, .179, 3.671, .124, .287);
    box(m.brass, 0, 3.779, .268, 3.658, .032, .118);
  });
}

function flowerCounter(k: Atelier) {
  const { m, box, motif, place, slab, rod, disc } = k;
  place(8.449, lower, -6.687, pi / 2, () => {
    slab(m.ink, chamfered(2.446, 1.075, .141), 0, .12);
    slab(m.walnut, chamfered(2.575, 1.179, .164), .105, .674);
    slab(m.brass, chamfered(2.62, 1.227, .194), .768, .054);
    slab(m.ink, chamfered(2.704, 1.283, .209), .812, .086);
    slab(m.marble, chamfered(2.718, 1.292, .212), .891, .038);
    slab(m.brass, chamfered(2.706, 1.287, .21), .921, .015);
    slab(m.honey, chamfered(2.601, 1.187, .192), .933, .016);
    for (const s of signs) {
      place(0, 0, s * .593, s > 0 ? 0 : pi, () => {
        for (const j of seq(5)) {
          const x = (j - 2) * .421;
          box(m.ink, x, .455, 0, .379, .528, .032);
          motif(m.honey, chamfered(.331, .468, .039, x, .45), .019);
          motif(m.brass, chamfered(.216, .295, .102, x, .456), .022, 'front',
            [chamfered(.184, .248, .088, x, .456)]);
          k.bead(m.chalk, x, .456, .031, .038, .077, .024);
        }
        box(m.brass, 0, .136, .007, 2.213, .031, .03);
        for (const t of signs) {
          box(m.plaster, .709 * t, .972, -.279, .854, .044, .388);
          for (const i of seq(4)) flacon(k, t * (.435 + .183 * i), .995, -.241, (s + 1) * 2 + i);
          box(m.brass, .709 * t, 1.014, -.093, .838, .036, .024);
          box(m.linen, .709 * t, 1.056, -.09, .149, .097, .024);
          box(m.ink, .709 * t, 1.058, -.076, .091, .015, .006);
        }
      });
    }
    disc(m.ink, 0, .967, 0, .334, .038, .476, .923, 12);
    arrangement(k, 0, .99, 0, .931, 2, 12);
    for (const s of signs) {
      box(m.brass, s * 1.296, .411, 0, .046, .541, .611);
      box(m.dark, s * 1.333, .413, 0, .035, .476, .538);
      for (const t of signs) rod(m.brass, [1.368 * s, .193, 0], [1.368 * s, .396, .204 * t], .018, .018, false);
    }
  });
}

function casementDisplays(k: Atelier) {
  const { m, box, place, disc, slab, rod } = k;
  for (const s of signs) {
    const x = bay + 1.468 * s;
    place(x, lower, -.831, pi, () => {
      slab(m.ink, chamfered(1.715, .563, .072), -.002, .039);
      slab(m.marble, chamfered(1.803, .635, .076), .035, .514);
      slab(m.brass, chamfered(1.863, .709, .084), .544, .027);
      slab(m.marble, chamfered(1.912, .745, .111), .571, .088);
      for (const i of seq(6)) {
        const u = .279 * (i - 2.5);
        box(m.honey, u, .293, .328, .177, .322, .042);
        box(m.walnut, u, .286, .363, .139, .274, .036);
      }
      arrangement(k, -.166, .66, -.013, .749, s < 0 ? 1 : 4, 7);
      flacon(k, .474, .66, .176, 0);
      flacon(k, .649, .66, .159, 1);
      disc(m.ink, -.646, .734, .124, .084, .145, .084, 1, 8);
    });
  }
  // Northern window bays. Retain the flower silhouettes already standing
  // in the six shop windows; the cabinets stop below their display ledges.
  for (const i of seq(4)) {
    const x = i ? 11.398 : 11.265, z = -sideLights[i];
    place(x, lower, z, pi / 2, () => {
      const w = !i || i === 2 ? 1.685 : 1.373;
      box(m.ink, 0, .409, 0, w, .819, .682);
      box(m.marble, 0, .849, 0, w + .041, .074, .727);
      box(m.brass, 0, .779, .343, w + .024, .033, .046);
      for (const s of signs) {
        box(m.walnut, s * w * .24, .403, .348, w * .443, .593, .046);
        box(m.honey, s * w * .24, .411, .376, w * .372, .477, .028);
        k.bead(m.brass, s * .094, .541, .395, .03);
        box(m.chalk, s * w * .221, .907, .041, w * .384, .047, .383);
        for (const t of signs) flacon(k, s * w * .221 + t * .089, .934, .104, i + (s > 0 ? 1 : 0));
      }
      if (!i || i === 2) {
        disc(m.dark, 0, 1.005, -.14, .138, .243, .123, .74, 10);
        for (const t of signs) rod(m.amber, [0, 1.044, -.14], [.082 * t, 1.401, -.179], .011, .01, false);
      }
    });
  }
  // Flared wood envelope and a bank of small drawers beside the jade doorway.
  place(4.414, lower, -12.391, 0, () => {
    box(m.walnut, 0, .023, .194, 2.663, .052, .388);
    box(m.ink, 0, 1.432, .206, 2.785, 2.843, .421);
    box(m.honey, 0, 1.522, .426, 2.611, 2.485, .076);
    for (const s of signs) {
      box(m.walnut, .928 * s, 1.511, .478, .694, 2.431, .055);
      for (const i of seq(5)) {
        const y = .477 + .501 * i, u = .928 * s;
        k.motif(m.honey, [[u - .314, y], [u, y + .233], [u + .313, y], [u, y - .188]], .511);
        k.motif(m.ink, [[u - .144, y], [u, y + .168], [u + .144, y], [u, y - .178]], .514);
      }
    }
    for (const i of seq(8)) {
      const y = .449 + i * .299, z = i % 3 === 1 ? .67 : .498;
      box(m.walnut, 0, y, z - .157, 1.123, .277, .33);
      box(i % 2 ? m.honey : m.walnut, 0, y, z, 1.077, .246, .065);
      k.bead(m.ink, 0, y, z + .055, .039);
      if (z > .6) k.softBox(m.linen, 0, y + .144, z - .094, .713, .104, .153, .04);
    }
    box(m.brass, 0, 2.891, .249, 2.821, .086, .543);
  });
}

// An alabaster seat set in planting, observed in the visitor photographs.
// The sculpture is represented by a new botanical study in bronze and enamel.
function alcove(k: Atelier) {
  const { m, place, slab, bead, rod, tube, ball } = k;
  place(9.47, lower, -11.946, 0, () => {
    const seat = (sx: number, sz: number): Plan => seq(23).map(i => {
      const a = i * pi * 2 / 23, c = Math.cos(a), s = Math.sin(a);
      return [sx * (c - .079 * s * s), sz * (s - .27 * Math.cos(2 * a) - .144 * c)];
    });
    slab(m.walnut, seat(.577, .238), -.003, .081);
    slab(m.plaster, seat(.598, .251), .071, .348);
    slab(m.marble, seat(.673, .307), .405, .087);
    slab(m.chalk, seat(.663, .291), .487, .019);
    // The plant and turf occupy just the return, clear of the jade doorway.
    place(.927, 0, .036, -.21, () => {
      slab(m.brass, chamfered(.563, .622, .112), -.002, .173);
      for (const i of seq(8)) {
        const a = i * 2.3999, dx = .22 * Math.cos(a), dz = .185 * Math.sin(a);
        bead(i % 2 ? m.moss : m.dark, dx, .192, dz, .17, .101, .109);
        const h = .826 + .318 * Math.cos(1.52 * a);
        const end = [dx * 1.43, h, dz * 1.52] as [number, number, number];
        rod(m.moss, [dx, .17, dz], end, .019, .011, false);
        bead(m.moss, dx * 1.23, .296 + .241 * h, dz * 1.247, .061, .195, .042, .79 * Math.sin(a));
        const color = [m.ochre, m.chalk, m.turquoise][i % 3];
        for (const j of seq(4)) bead(color, end[0] + .038 * Math.cos(a + 1.63 * j),
          h - .078 + .05 * j, end[2] + .042 * Math.sin(a + 1.63 * j), .036, .047, .031);
      }
      for (const s of signs) {
        tube(m.jade, [[0, .197, 0], [.097 * s, 1.161, .028], [.271 * s, 1.528, .034],
          [.425 * s, 1.335, .083], [.491 * s, 1.199, .17]], .029, 12);
        bead(m.moss, .184 * s, 1.401, .015, .122, .334, .057, -.581 * s);
      }
    });
    place(-.168, .502, .017, -.29, () => {
      ball(m.walnut, 0, .088, 0, .159, .108, .161, 9);
      tube(m.brass, [[0, .053, 0], [-.147, .383, -.065], [-.009, .629, -.057], [.076, .929, 0]], .045, 12);
      for (const s of signs) {
        tube(m.dark, [[0, .074, .039], [.186 * s, .232, .104], [.21 * s, .393, .046],
          [.127 * s, .588, .03], [-.016, .617, .018]], .029, 9);
        bead(m.jade, s * .198, .403, .063, .084, .157, .046, .317 * s);
      }
      for (const i of seq(5)) {
        const a = i * pi * .4 + .299;
        ball(i % 2 ? m.rose : m.red, .077 + .176 * Math.cos(a), .917 + .176 * Math.sin(a), .015,
          .186, .134, .079, 8, -.217, a);
      }
      ball(m.brass, .076, .915, .081, .119, .121, .089, 8);
    });
  });
}

function pattern(k: Atelier) {
  const { m, motif, place } = k;
  for (const [x, z, yaw, col] of [[7.697, -2.302, .083, m.moss], [8.234, -10.771, -.533, m.red]] as const) {
    place(x, 0, z, yaw, () => {
      motif(m.burgundy, ellipse(0, 0, 1.07, .51, 28), lower + .003, 'up');
      motif(m.brass, ellipse(0, 0, .991, .449, 28), lower + .005, 'up');
      motif(m.marble, ellipse(0, 0, .966, .428, 28), lower + .007, 'up');
      bird(k, .081, -.031, lower + .008, 1.186, col, 'up');
    });
  }
  const wave = (u: number, offset: number): Point => {
    const z = -1.329 - u * 10.727;
    return [6.37 + offset + 3.196 * Math.exp(-((u - .18) ** 2) * 25) + .303 * Math.sin(7.98 * u), z];
  };
  for (const d of [-.131, -.083, .09]) {
    const side = (n: number) => seq(36).map(i => wave(i / 35, n));
    motif(d < -.1 ? m.burgundy : m.brass, [...side(d), ...side(d + .021).reverse()], lower + .003, 'up');
  }
}

function spots(k: Atelier) {
  const { m, box, disc } = k;
  for (const [x, z, d, count] of [[4.671, -2.506, 2.908, 3], [7.029, -6.929, 9.791, 6], [10.024, -7.595, 8.663, 5]]) {
    box(m.brass, x, soffit - .026, z, .046, .054, d);
    for (const i of seq(count)) {
      const p = z + d * ((i + .5) / count - .5);
      disc(m.chalk, x, soffit - .125, p, .065, .172, .065, .904, 9);
      disc(m.wick, x, soffit - .213, p, .052, .012, .052, 1, 9);
    }
  }
}

export function perfumery(k: Atelier) {
  pattern(k);
  fan(k);
  flowerCounter(k);
  casementDisplays(k);
  alcove(k);
  spots(k);
}
