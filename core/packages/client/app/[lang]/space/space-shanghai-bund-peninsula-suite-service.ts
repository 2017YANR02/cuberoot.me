import { both, pi, type Suite } from './space-shanghai-bund-peninsula-suite-kit';
import { toilet, vanity } from './space-shanghai-bund-peninsula-suite-bath';
import { flowers, tableLamp } from './space-shanghai-bund-peninsula-suite-furniture';
import { diningSeat } from './space-shanghai-bund-peninsula-suite-salon';

function gallery(k: Suite) {
  const { m, box, frame, disc, border, inset, arc } = k;
  for (const s of both) {
    const x = s * 2.302;
    frame(x, 7.653, 0, () => {
      box(m.macassar, 0, .543, .215, 1.398, .772, .391);
      box(m.marble, 0, .936, .211, 1.439, .046, .449);
      for (const t of both) {
        inset(.337 * t, .535, .415, .647, .646, m.walnut, m.brass);
        box(m.brass, .083 * t, .637, .449, .026, .156, .045);
        box(m.bronze, .54 * t, .103, .24, .069, .177, .26);
      }
      box(m.mirror, 0, 1.88, .026, 1.25, 1.714, .03);
      border(m.brass, 0, 1.892, .065, 1.293, 1.755, .046, .042);
      if (s === 1) flowers(k, 0, .962, .228, 1.276, 12);
      else tableLamp(k, 0, .961, .219);
    });
    frame(x, 11.644, pi, () => {
      inset(0, 1.668, .005, 1.7, 2.66, m.plaster, m.brass);
      box(m.rug, 0, 1.903, .038, 1.255, 1.665, .028);
      border(m.macassar, 0, 1.891, .055, 1.361, 1.791, .066, .053);
      for (let i = 0; i < 4; i++) {
        arc(i % 2 ? m.flax : m.brass, s * .101, 1.303 + i * .168, .083, .43 - .063 * i, .022, 21);
      }
      for (let i = -2; i <= 2; i++) box(m.flax, .139 * i, 2.321 - .068 * Math.abs(i), .077, .031, .474, .017);
    });
  }
  disc(m.brass, 0, 3.143, 9.61, .033, .411);
  disc(m.macassar, 0, 3.296, 9.61, .233, .083, .233, 1, 16);
  disc(m.shade, 0, 2.754, 9.61, .483, .372, .483, .8, 16);
  for (const s of both) disc(m.brass, 0, 2.754 + s * .182, 9.61, .451 - .05 * s, .026, .451 - .05 * s, 1, 16);
  disc(m.nickel, 0, 2.515, 9.61, .088, .097, .088, 1.252, 10);
}

function study(k: Suite) {
  const { m, box, frame, inset, disc, rod } = k;
  frame(6.373, 9.925, pi * .5, () => {
    box(m.macassar, 0, 1.473, .027, 3.117, 2.897, .081, 0, .476);
    for (const x of [-1.494, -.821, .821, 1.494]) box(m.walnut, x, 1.487, .171, .049, 2.904, .327);
    for (const y of [.126, .679, 1.156, 1.645, 2.112, 2.602, 2.881]) {
      box(m.walnut, 0, y, .161, 3.102, .051, .328);
      box(m.brass, 0, y, .328, 3.094, .013, .016);
    }
    inset(0, 1.753, .312, 1.588, 1.929, m.walnut, m.brass);
    box(m.lacquer, 0, 1.84, .357, 1.28, .969, .054);
    box(m.flax, 0, 1.842, .391, 1.174, .877, .032);
    // A plum branch in low relief, inlaid with shell and garnet on silk.
    const twigs = [
      [[-.555, 1.513], [-.393, 1.668], [-.223, 1.703], [-.022, 1.891], [.156, 1.916], [.391, 2.134]],
      [[-.405, 1.656], [-.416, 1.842], [-.289, 1.971], [-.297, 2.117]],
      [[-.281, 1.698], [-.127, 1.663], [.101, 1.71], [.351, 1.621]],
      [[-.048, 1.863], [-.083, 2.045], [.052, 2.199]],
      [[.118, 1.922], [.332, 1.886], [.511, 1.948]],
    ];
    for (const [j, twig] of twigs.entries()) {
      for (let i = 1; i < twig.length; i++) {
        const [x, y] = twig[i - 1], [u, v] = twig[i];
        const w = (j === 0 ? .043 : .021) / (1 + i * .29);
        rod(m.macassar, [x, y, .417], [u, v, .417], w, w, false);
      }
    }
    const blooms = [[-.402, 1.832], [-.286, 1.971], [-.314, 2.117], [-.246, 1.719],
    [.038, 2.18], [-.067, 2.036], [.376, 2.12], [.256, 2.031], [.317, 1.869], [.494, 1.953], [.082, 1.719], [.354, 1.63]];
    for (const [j, [x, y]] of blooms.entries()) {
      const r = j % 3 === 0 ? .033 : .023;
      for (let i = 0; i < 5; i++) {
        const t = i * 2 * pi / 5 + j;
        k.leaf([x - r * Math.sin(t), y + r * Math.cos(t), .433], r * .671, r, .01, j % 3 === 1 ? m.flower : m.china, 0, t);
      }
      k.leaf([x, y, .444], r * .48, r * .48, .01, m.brass);
    }
    for (const s of both) {
      inset(s * 1.139, .409, .335, .613, .519, m.macassar, m.brass);
      for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) {
        const h = .269 + .036 * Math.cos(i * 7.61 + j);
        const z = .696 + .478 * j;
        box([m.nero, m.green, m.plum, m.flax][(i + j) % 4], s * 1.136 + (i - 2) * .086, z + h * .5, .193,
          .076, h, .187);
        box(m.brass, s * 1.136 + (i - 2) * .086, z + h * .758, .289, .062, .014, .012);
      }
      box(m.shade, s * 1.14, 2.552, .226, .51, .017, .03);
      box(m.macassar, s * .763, .431, .713, .256, .757, .573);
      for (const y of [.187, .433, .657]) inset(s * .763, y, 1, .237, .196, m.walnut, m.brass);
    }
    box(m.walnut, 0, .794, .703, 1.986, .109, .803, .033);
    box(m.nero, 0, .854, .787, .9, .012, .442);
    box(m.veil, 0, .873, .788, .381, .013, .253);
    for (const i of [-1, 0, 1]) box(m.flax, 0, .881, .773 + .051 * i, .263, .006, .007);
    rod(m.brass, [.249, .875, .851], [.327, .875, .666], .012);
    disc(m.bronze, -.677, .874, .64, .166, .039, .166, 1, 12);
    disc(m.brass, -.677, 1.104, .639, .019, .451);
    rod(m.brass, [-.677, 1.322, .639], [-.5, 1.371, .74], .023);
    disc(m.green, -.5, 1.329, .74, .163, .144, .163, .658, 14);
    disc(m.shade, -.499, 1.251, .74, .152, .024, .152, 1, 14);
    flowers(k, .641, .853, .623, .69, 7);
  });
  diningSeat(k, 4.953, 9.915, -pi / 2);
  frame(4.9, 11.647, pi, () => {
    for (let i = -1; i <= 1; i++) inset(.861 * i, 1.511, .012, .811, 2.402, m.walnut, m.brass);
  });
}

function powderRoom(k: Suite) {
  const { m, box, frame, rod } = k;
  frame(-5.006, 11.637, pi, () => vanity(k, false));
  frame(-6.675, 8.542, -pi / 2, () => toilet(k));
  box(m.marble, -5.36, 1.333, 8.47, .098, 2.657, 1.693, 0, .57);
  box(m.brass, -5.358, 1.331, 9.321, .117, 2.66, .029);
  frame(-4.295, 7.667, 0, () => {
    for (const s of both) rod(m.nickel, [s * .52, 1.396, 0], [s * .52, 1.396, .139], .032);
    rod(m.nickel, [-.558, 1.396, .139], [.558, 1.396, .139], .023);
    for (const s of both) {
      box(m.linen, s * .217, 1.102, .149, .336, .639, .048, .014);
      box(m.flax, s * .217, .831, .179, .336, .023, .018);
    }
    k.inset(0, 2.076, .007, 1.144, .876, m.walnut, m.brass);
  });
}

function pantry(k: Suite) {
  const { m, box, frame, disc, rod, inset, tube } = k;
  frame(-9.106, 11.635, pi, () => {
    box(m.macassar, 0, .477, .295, 3.322, .882, .601, 0, .557);
    box(m.marble, 0, .942, .327, 3.361, .071, .693, 0, .415);
    box(m.tile, 0, 1.445, .032, 3.365, .958, .074, 0, .532);
    for (let j = -2; j <= 2; j++) {
      const x = .648 * j;
      inset(x, .458, .612, .611, .694, m.walnut, m.brass);
      box(m.nickel, x, .718, .642, .142, .023, .046);
      box(m.walnut, x, 2.338, .207, .639, 1.121, .419);
      inset(x, 2.33, .424, .608, 1.061, m.macassar, m.brass);
      box(m.nickel, x, 1.957, .453, .121, .017, .037);
    }
    box(m.shade, 0, 1.75, .328, 3.17, .015, .062);
    box(m.nickel, 0, .977, .38, .849, .017, .447);
    box(m.nero, 0, .991, .38, .748, .016, .361);
    tube(m.nickel, [[0, .982, .134], [0, 1.268, .134], [0, 1.302, .207], [0, 1.211, .333]], .019, 10);
    for (const s of both) disc(m.nickel, s * .138, 1.018, .127, .027, .109);
    // Espresso machine, tray and a stack of porcelain plates on the pass.
    box(m.lacquer, 1.049, 1.178, .326, .542, .408, .421, .049);
    box(m.nickel, 1.049, 1.311, .549, .511, .129, .05);
    for (const s of both) {
      disc(m.brass, 1.049 + s * .109, 1.226, .552, .042, .065);
      disc(m.china, 1.049 + s * .109, 1.068, .559, .06, .091, .06, 1.076, 10);
    }
    box(m.nickel, 1.049, 1.005, .524, .541, .045, .271);
    for (let i = 0; i < 5; i++) disc(m.china, -.914, .997 + i * .028, .387, .183, .029, .183, 1.086, 14);
    flowers(k, -1.316, .978, .282, .646, 6);
  });
  frame(-6.878, 9.141, pi / 2, () => {
    box(m.macassar, 0, 1.438, .315, 2.789, 2.844, .638, 0, .655);
    for (const s of both) {
      box(m.nickel, -.771 + s * .291, 1.375, .652, .571, 2.487, .077, 0, .476);
      box(m.bronze, -.771 + s * .063, 1.351, .721, .032, .688, .058);
    }
    box(m.marble, .658, .96, .587, 1.377, .078, .446);
    box(m.nero, .658, .511, .653, 1.297, .799, .094);
    box(m.nickel, .652, .781, .718, 1.123, .051, .071);
    for (let i = -2; i <= 2; i++) rod(m.brass, [.657 + .146 * i, .666, .697], [.657 + .146 * i, .666, .738], .064, .062, true);
    inset(.657, 1.429, .652, 1.323, .859, m.marble, m.brass);
    inset(.659, 2.339, .652, 1.326, .874, m.walnut, m.brass);
  });
}

export function serviceRooms(k: Suite) {
  gallery(k);
  study(k);
  powderRoom(k);
  pantry(k);
}
