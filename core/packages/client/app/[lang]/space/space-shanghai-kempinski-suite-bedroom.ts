import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import { furniture } from './space-bund-regent-interiors-furniture';
import { guestService } from './space-bund-regent-interiors-service';
import { guestFixtures } from './space-bund-regent-interiors-guest';
import type { Vec3 } from './space-state';
import { fabric, fitting, lampshade, orchids, television } from './space-shanghai-kempinski-suite-detail';

function coverlet(k: Studio) {
  const { m } = k;
  // Map the straight selvedge onto the turned foot and sides. A shared
  // distance field keeps the rolled corners, binding and brocade attached.
  const fold = (x: number, z: number, loft = 0): Vec3 => {
    const a = Math.max(0, Math.abs(x) - .936), b = Math.max(0, z - 2.124);
    const r = Math.hypot(a, b), c = a / Math.max(.0001, r), s = b / Math.max(.0001, r);
    const roll = Math.tanh(r * 9.33), gather = (.004 + .029 * r) * Math.sin(21 * z + 8 * x);
    const fall = Math.sqrt(r * r + .0043) - .06557;
    const out = roll * (.116 + loft + gather * c + .009 * Math.cos(23 * x) * s) + .21 * c * s * r;
    const puff = .024 * Math.exp(-((z - .843 - x * .031) ** 2) * 81);
    const creases = .006 * Math.cos(13 * x + 5 * z) + .004 * Math.sin(z * 11 - 5 * x)
      + .003 * Math.sin(z * 9 + 21 * x) + .008 * Math.sin(12 * z - .6 * x) * Math.exp(-4 * (z - .9) ** 2);
    return [x + Math.sign(x) * (out * c - a),
      .677 + puff + creases + loft * (1 - .954 * roll) - fall * (.955 - .126 * c * s),
      z - b + s * out];
  };
  fabric(k, m.duvet, 40, 29, (u, v) => fold((u - .5) * 2.916, .365 + 2.303 * v));
  // Double returned turn-down over the top edge of the duvet.
  fabric(k, m.silk, 38, 9, (u, v) => {
    const t = Math.max(0, 3 * v - 2) * pi;
    return fold((u - .5) * 2.87, .429 + Math.min(2 / 3, v) * .752 + .017 * Math.sin(t)
      + .011 * Math.sin(12 * u), .028 + .022 * Math.cos(t));
  });
  for (const z of [.851, .874]) fabric(k, m.linen, 40, 1, (u, v) =>
    fold(2.858 * (u - .5), z + .011 * Math.sin(12 * u) + .008 * v, .052));

  const scarf = (u: number, v: number, loft: number) =>
    fold((u - .5) * 2.83, 1.457 + .571 * v + .004 * Math.cos(u * 20), .017 + loft);
  k.tone(.76, () => fabric(k, m.linen, 48, 10, (u, v) => scarf(u, v, 0)));
  for (const v of [.012, .964]) {
    fabric(k, m.walnut, 48, 1, (u, t) => scarf(u, v + .019 * t, .002));
    fabric(k, m.gold, 48, 1, (u, t) => scarf(u, v + .008 + .006 * t, .003));
  }
  // Raised cocoa diamonds in staggered rows on the pale woven runner.
  for (let j = 0; j < 6; ++j) for (let i = 0; i < 31; ++i) {
    const a = (i + .73 + .5 * (j % 2)) / 32, b = .13 + .146 * j;
    const diamond = (u: number, v: number): Vec3 => {
      const l = Math.abs(u - .5) * 2, r = .038 * (1.04 - l);
      return scarf(a + .015 * (u - .5), b + r * (v - .5) * 2, .006 + .005 * (1 - l));
    };
    k.tone(.83, () => fabric(k, i % 3 ? m.grey : m.olive, 2, 1, diamond));
  }
}

function bed(k: Studio) {
  const { m, box, disc, place, rod } = k;
  const { cushion } = furniture(k);
  const { nightstand, water } = guestService(k);
  // Long-grain wings and a stitched, softly folded centre panel.
  fitting(k, m.wenge, 0, 1.46, .016, 3.411, 2.92, .094);
  for (let i = 0; i < 9; ++i) {
    const x = (i - 4) * .238;
    box(m.linen, x, 1.218, .101, .233, 1.871, .088, .035);
    fitting(k, m.gold, x, 2.157, .107, .226, .008, .052);
  }
  for (const s of both) {
    const x = s * 1.373;
    fitting(k, m.walnut, x, 1.423, .076, .607, 2.841, .041);
    for (let j = -2; j <= 2; j++) fitting(k, m.wenge, x + j * .106, 1.445, .097, .007, 2.879, .008);
    fitting(k, m.gold, s * 1.089, 1.442, .112, .014, 2.872, .023);
    fitting(k, m.wenge, s * 1.692, 1.442, .112, .031, 2.87, .081);
    fitting(k, m.wenge, x, .084, .351, .431, .158, .46);
    box(m.walnut, x, .344, .368, .54, .424, .504, .045);
    box(m.wenge, x, .577, .361, .558, .046, .531, .018);
    for (const h of [.232, .441]) {
      fitting(k, m.wenge, x, h, .624, .482, .189, .018);
      fitting(k, m.gold, x, h + .023, .649, .13, .016, .036);
    }
    if (s < 0) nightstand(x);
    else {
      water(x + .083, .601, .411, .217);
      fitting(k, m.grey, x - .084, .607, .481, .137, .012, .121);
      k.turn(m.glass, x - .084, .615, .481, [[.027, 0], [.035, .01], [.041, .103], [.037, .103], [.032, .013]], 1, 12);
    }
    // Backlit rocker controls, swivel reading arm and fixed wall shade.
    fitting(k, m.piano, x, .797, .116, .343, .109, .039);
    for (let j = -2; j <= 2; ++j) {
      fitting(k, m.silver, x + j * .062, .794, .137, .052, .064, .009, -.119);
      fitting(k, j === 0 ? m.petal : m.wenge, x + j * .062, .809, .144, .021, .003, .004);
    }
    fitting(k, m.gold, x, 1.15, .117, .069, .181, .032);
    rod(m.silver, [x, 1.155, .11], [x, 1.155, .331], .021);
    disc(m.gold, x, 1.216, .33, .016, .132);
    lampshade(k, x, 1.257, .331, .155);
    const p = 1.05 * s;
    rod(m.gold, [p, 1.101, .143], [p - .055 * s, 1.179, .286], .024);
    rod(m.silver, [p - .047 * s, 1.208, .269], [p - .095 * s, 1.127, .331], .067);
    rod(m.glow, [p - .095 * s, 1.127, .331], [p - .098 * s, 1.121, .335], .046);
  }
  fitting(k, m.wenge, 0, .073, 1.166, 1.824, .146, 1.896);
  box(m.grey, 0, .213, 1.177, 1.996, .194, 2.037, .058);
  box(m.duvet, 0, .444, 1.165, 1.962, .321, 2.017, .081);
  box(m.silk, 0, .607, 1.171, 1.944, .101, 1.999, .047);
  for (const s of both) {
    place(.487 * s, .91, .341, s * .023, () => {
      cushion(m.silk, 0, .012, 0, .964, .558, .274, -.208, .031 * s, 14, m.linen);
      cushion(m.duvet, .024 * s, -.056, .178, .887, .438, .231, -.34, -.017 * s, 14);
    });
  }
  cushion(m.olive, 0, .853, .722, .868, .316, .173, -.318, .026, 13, m.linen);
  coverlet(k);
}

function mediaPier(k: Studio) {
  const { m, box } = k;
  // Projecting Macassar pier at the bay change, with a low, open AV shelf.
  fitting(k, m.wenge, 0, 1.46, 0, 1.439, 2.92, .247);
  for (let i = 0; i < 6; i++) {
    const x = .232 * (i - 2.5);
    fitting(k, m.wenge, x, 1.844, .139, .229, 2.152, .037);
  }
  television(k, 0, 1.411, .202, 1.211);
  fitting(k, m.wenge, 0, .053, .157, 1.436, .106, .51);
  fitting(k, m.wenge, 0, .133, .172, 1.477, .067, .528);
  for (const x of [-.707, 0, .707]) fitting(k, m.wenge, x, .47, .254, .044, .61, .373);
  for (const h of [.453, .777]) {
    box(m.wenge, 0, h, .172, 1.477, .042, .537, .011);
    fitting(k, m.gold, 0, h, .444, 1.472, .006, .009);
  }
  box(m.silver, .352, .515, .301, .488, .084, .212, .012);
  fitting(k, m.piano, .352, .519, .411, .464, .032, .011);
  fitting(k, m.petal, .547, .523, .418, .007, .005, .003);
  for (let i = 0; i < 3; i++) fitting(k, i === 1 ? m.linen : m.grey, -.363, .185 + .035 * i, .322, .419 - .021 * i, .034, .177);
}

function writingTable(k: Studio) {
  const { m, box, rod, disc, place } = k;
  const { diningChair } = furniture(k);
  // Polished slab with a waterfall end and a separate bank of drawers.
  box(m.wenge, 1.621, .742, .779, 1.992, .065, .684, .025);
  box(m.walnut, .917, .372, .766, .496, .674, .583, .023);
  for (let i = 0; i < 3; i++) {
    const h = .167 + .211 * i;
    fitting(k, m.wenge, .916, h, 1.061, .465, .195, .032);
    fitting(k, m.gold, .916, h + .019, 1.09, .114, .011, .027);
  }
  fitting(k, m.wenge, 2.535, .368, .776, .074, .735, .622);
  for (const x of [.826, 1.244]) fitting(k, m.wenge, x, .041, .767, .084, .08, .494);
  fitting(k, m.grey, 1.79, .78, .831, .92, .011, .456);
  place(1.789, .789, .822, -.12, () => {
    fitting(k, m.wenge, 0, .009, 0, .36, .018, .247);
    for (const s of both) {
      fitting(k, m.silk, .087 * s, .021, 0, .166, .008, .228, 0, -.016 * s);
      for (let i = 0; i < 8; i++) fitting(k, m.linen, .087 * s, .028, -.062 + i * .015, .135, .001, .002);
    }
    rod(m.gold, [.228, .006, -.066], [.245, .006, .093], .011);
    rod(m.piano, [.245, .006, .093], [.246, .006, .105], .006);
  });
  // Jointed task lamp and broad asymmetrical light bar.
  disc(m.wenge, .901, .79, .755, .131, .028, .121);
  rod(m.silver, [.905, .795, .753], [.84, 1.186, .738], .024);
  rod(m.gold, [.84, 1.19, .738], [1.13, 1.378, .782], .02);
  for (const [x, y, z] of [[.84, 1.19, .738], [1.13, 1.378, .782]])
    k.ball(m.silver, x, y, z, .021, .021, .021, 7);
  fitting(k, m.wenge, 1.254, 1.383, .781, .364, .048, .074, 0, -.051);
  fitting(k, m.glow, 1.254, 1.36, .786, .312, .012, .059, 0, -.051);
  furniture(k).teaCup(2.313, .777, .758);
  diningChair(1.891, 1.527, pi - .176, m.olive);
}

function lounge(k: Studio) {
  const { m, place, disc, rod, box } = k;
  const { sofa, armchair } = furniture(k);
  disc(m.wenge, 4.1, .016, 1.083, .313, .032);
  armchair(4.1, 1.083, .57, m.boucle, 1.063, m.linen);
  // The round side table and silk-shaded floor lamp share the north corner.
  disc(m.wenge, 3.251, .032, .76, .209, .064);
  k.turn(m.wenge, 3.251, 0, .76, [[.19, .057], [.222, .133], [.253, .488], [.272, .507]], 1, 23);
  disc(m.silver, 3.251, .511, .76, .274, .012, .274, 1, 23);
  disc(m.wenge, 3.251, .523, .76, .265, .012, .265, 1, 23);
  orchids(k, 3.241, .529, .752, .408);
  disc(m.wenge, 4.731, .023, .651, .179, .046);
  disc(m.gold, 4.731, .057, .651, .151, .03);
  rod(m.wenge, [4.731, .052, .651], [4.731, 1.714, .651], .044);
  lampshade(k, 4.731, 1.425, .651, .224);
  sofa(1.821, 6.677, pi, 2.236, m.boucle, [m.olive, m.linen]);
  box(m.wenge, 2.094, .22, 5.703, .847, .44, .542, .045);
  box(m.silver, 2.094, .442, 5.703, .839, .017, .531, .008);
  k.pane(2.094, .451, 5.703, .818, .516, true);
  orchids(k, 2.201, .452, 5.684, .273, false);
  place(1.811, 1.653, 7.179, pi, () => {
    // Three sand-coloured silk panels carrying an original reed study.
    for (let j = 0; j < 3; ++j) {
      const a = .511 * (j - 1);
      fitting(k, m.wenge, a, 0, 0, .495, .882, .042);
      fitting(k, m.gold, a, 0, .022, .47, .853, .008);
      fitting(k, m.silk, a, 0, .029, .452, .837, .013);
      for (let i = 0; i < 5; i++) {
        const n = i + j * 5, lean = .099 * Math.cos(n * .8);
        const x = a - .156 + .077 * i, top = .079 + .18 * Math.cos(.42 * n);
        fabric(k, i % 2 ? m.olive : m.grey, 1, 7, (u, v) =>
          [x + .005 * u + lean * Math.sin(v * pi), top - (top + .392) * v, .038 + i * .001]);
        k.ball(i % 3 ? m.grey : m.olive, x, top, .043 + i * .001, .015, .081, .003, 6, 0, lean * 5.1);
      }
    }
  });
}

export function sleepingRoom(k: Studio) {
  const { m, place } = k;
  place(5.371, 0, 4.012, pi / 2, () => bed(k));
  place(.459, 0, 4.467, -pi / 2, () => mediaPier(k));
  writingTable(k);
  lounge(k);

  // Six low drawers below the west window.
  place(.401, 0, 2.846, -pi / 2, () => {
    fitting(k, m.wenge, 0, .258, .185, 1.665, .504, .427);
    for (const s of both) for (let i = 0; i < 3; ++i) {
      const x = .411 * s, y = .13 + .149 * i;
      fitting(k, m.walnut, x, y, .408, .811, .142, .021);
      fitting(k, m.gold, x, y + .003, .43, .063, .012, .026);
    }
    fitting(k, m.shell, 0, .525, .188, 1.696, .038, .451);
  });
  const { robes } = guestFixtures(k, furniture(k));
  place(7.329, 0, 1.362, pi / 2, robes);
  fitting(k, m.wenge, 7.057, 2.775, 1.364, .579, .29, 1.346);
  for (const z of [2.06, 5.642]) {
    fitting(k, m.wenge, 5.404, 1.196, z, .081, 2.391, .061);
    fitting(k, m.gold, 5.357, 1.243, z, .016, 2.483, .009);
  }
}
