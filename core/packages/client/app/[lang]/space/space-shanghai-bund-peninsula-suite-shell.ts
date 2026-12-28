import { type Plan } from './space-shanghai-block';
import { bedroom, double, parlour, single, suiteDepth } from './space-shanghai-bund-peninsula-suite-openings';
import { both, pi, type Suite } from './space-shanghai-bund-peninsula-suite-kit';

function ceiling(k: Suite, x: number, z: number, w: number, d: number, high: number, tall = false) {
  const { box, m, coving, light } = k;
  coving(x, z, high - .036, w, d, m.plaster, .238, .072);
  coving(x, z, high - .08, w - .233, d - .233, m.ivory, .059, .039);
  coving(x, z, high - .097, w - .305, d - .305, m.brass, .02, .012);
  if (tall) {
    coving(x, z, high - .013, w - .527, d - .527, m.plaster, .071, .031);
    coving(x, z, high - .022, w - .621, d - .621, m.brass, .015, .018);
    for (const s of both) {
      box(m.ivory, x, high - .044, z + s * d * .261, w - .72, .088, .19);
      box(m.plaster, x + s * w * .268, high - .058, z, .158, .115, d - .73);
      for (const t of both) light(x + s * w * .39, z + t * d * .387, high);
    }
  } else {
    for (const s of both) light(x + s * (w * .293), z, high);
  }
}

export function shell(k: Suite, outline: Plan) {
  const { m, box, partition, plane, frame, deck, slab, floorBand } = k;
  const back = suiteDepth;
  const floor: Plan = outline.map(([x, z]) => [x * .994, .07 + .994 * z]);
  // The same continuous subfloor runs under the plinths and thresholds.
  // Keep all areas walkable with no false seam between contrasting finishes.
  slab(m.macassar, floor, -.142, .118);
  deck(m.parquet, floor, 0, true, .945);
  deck(m.ivory, [[-9.45, .124], [bedroom, .124], [bedroom, parlour], [-10.912, parlour],
  [-10.83, 4.047], [-9.415, 3.919]], double, false, .904);
  deck(m.ivory, [[bedroom, .148], [9.478, .148], [9.417, 3.815], [11.18, 3.749],
  [10.961, back], [bedroom, back]], single, false, .904);
  plane(m.ivory, -3.802, single, 9.65, 14.405, 4.215, .6, false);

  // Public rooms have two window tiers. Private rooms and the service strip
  // sit under the original upper guest floor with a separate lower ceiling.
  partition([bedroom, .213], [bedroom, back], single, [[6.298, 1.324], [9.51, 1.196]]);
  box(m.ivory, bedroom, (single + double) / 2, 3.872, .129, double - single, 7.408, 0, .94);
  partition([-10.955, parlour], [bedroom, parlour], double, [[2.47, 1.25], [10.955, 2.722, 2.893]]);
  partition([-3.37, 2.123], [-3.37, 6.143], double, [], m.macassar);
  box(m.plaster, -3.37, 5.096, 1.17, .305, 4.022, 1.929, 0, .6);
  box(m.plaster, -3.37, 5.096, 6.862, .305, 4.022, 1.445, 0, .6);
  for (const z of [2.139, 6.127]) {
    box(m.macassar, -3.37, 1.57, z, .367, 3.14, .215);
    box(m.brass, -3.37, 3.019, z, .392, .034, .261);
    box(m.brass, -3.37, .198, z, .388, .054, .277);
  }
  partition([-6.76, parlour], [-6.76, back], single);
  partition([-3.287, parlour], [-3.287, back], single, [[2.138, 1.11]]);
  partition([bedroom, 4.013], [10.994, 4.013], single, [[2.491, 1.147]]);
  partition([6.476, 4.013], [6.476, back], single, [[3.17, 1.221]]);
  partition([bedroom, 8.13], [6.476, 8.13], single);
  partition([-11.02, back], [10.963, back], single, [[11.02, 1.737, 2.621]]);
  for (const s of both) frame(s * .853, back - .045, -s * 1.39, () => {
    // Recessed back of the open two-leaf entry doors.
    const x = -s * .407;
    box(m.macassar, x, 1.288, 0, .815, 2.558, .069, 0, .58);
    for (const face of both) {
      k.border(m.brass, x, 1.299, face * .04, .687, 2.397, .017, .009);
      box(m.brass, x - s * .315, 1.063, face * .065, .063, .34, .058);
      box(m.brass, x - s * .258, 1.107, face * .106, .18, .024, .036);
    }
  });

  // Overmantel panels and fluted pilasters continue above the dado.
  frame(0, 7.476, pi, () => {
    for (const x of [-2.18, 0, 2.18]) {
      k.inset(x, 4.955, 0, 2.026, 3.295, m.plaster, m.ivory);
      k.border(m.brass, x, 4.955, .035, 1.882, 3.153, .016, .013);
    }
    box(m.macassar, 0, 3.137, 0, 6.557, .24, .134);
    box(m.brass, 0, 3.252, .068, 6.563, .023, .046);
  });
  // Chevron parquet ends in dark marble at the vestibule. Separate rugs in
  // the living and dining rooms leave the balcony and buffet routes clear.
  plane(m.tile, 0, .013, 9.642, 6.57, 4.085, .41);
  floorBand(m.nero, 0, .018, 9.642, 6.175, 3.773, .088);
  floorBand(m.brass, 0, .019, 9.642, 5.935, 3.536, .014);
  plane(m.tile, -5.018, .011, 9.642, 3.364, 4.017, .44);
  plane(m.marble, -8.847, .011, 9.647, 4.071, 4.019, .47);
  plane(m.nero, 6.393, .011, 2.079, 5.969, 3.801, .327);
  floorBand(m.marble, 6.458, .016, 2.077, 5.6, 3.456, .04);
  plane(m.carpet, 7.141, .01, 7.869, 7.557, 7.643, .507);
  plane(m.rug, -6.484, .013, 3.899, 5.591, 6.47, .381);
  floorBand(m.flax, -6.484, .018, 3.899, 5.231, 6.116, .047);
  plane(m.carpet, -.052, .013, 4.117, 5.706, 5.918, .442);
  floorBand(m.rug, -.052, .019, 4.117, 5.386, 5.616, .13);
  floorBand(m.plum, -.052, .02, 4.117, 5.061, 5.29, .023);
  // Book-matched double coves over the pair of hanging crystal lights.
  ceiling(k, -.039, 3.861, 6.193, 6.914, double, true);
  ceiling(k, -6.408, 3.861, 5.638, 6.914, double, true);
  ceiling(k, 6.366, 2.112, 5.461, 3.281, single);
  ceiling(k, 8.635, 7.855, 4.071, 7.189, single);
  ceiling(k, 4.892, 6.052, 2.699, 3.669, single);
  ceiling(k, 4.883, 9.917, 2.719, 3.09, single);
  ceiling(k, .011, 9.674, 6.167, 3.634, single);
  ceiling(k, -5.006, 9.67, 2.954, 3.636, single);
  ceiling(k, -8.819, 9.67, 3.651, 3.626, single);
}

export function liftLanding(k: Suite) {
  const { m, box, plane, light, partition, disc, inset, frame, arc, rod } = k;
  const mid = -2.44, w = 10.606, near = suiteDepth + .062, d = 2.544, z = near + d * .5;
  plane(m.carpet, mid, 0, z, w, d, .344);
  plane(m.ivory, mid, 3.038, z, w, d, .41, false);
  box(m.macassar, mid, -.066, z, w, .096, d);
  partition([mid - w * .5, near + d], [mid + w * .5, near + d], 3.04);
  for (const s of both) {
    partition([mid + s * w * .5, near], [mid + s * w * .5, near + d], 3.04);
    frame(mid + s * (w * .5 - .09), z, s * pi / 2, () => {
      inset(0, 1.348, 0, 1.744, 2.413, m.walnut, m.brass);
      box(m.plaster, 0, 1.38, .028, 1.37, 2.078, .031);
      for (let j = -2; j <= 2; j++) {
        const h = 1.126 - .172 * Math.abs(j);
        box(m.nero, j * .195, 1.108, .048, .131, h, .016);
        box(m.brass, j * .195, 1.133 + h * .5, .055, .127, .043, .027);
      }
    });
    box(m.plum, mid, .006, z + s * .936, w - .185, .009, .081);
    box(m.flax, mid, .006, z + s * .861, w - .189, .009, .024);
  }
  for (const s of both) {
    const x = s * 1.422;
    box(m.nero, x, 1.622, near + .028, .206, .797, .048);
    box(m.brass, x, 1.622, near + .063, .186, .776, .024);
    box(m.shade, x, 1.617, near + .115, .148, .565, .125);
    for (const t of both) box(m.bronze, x, 1.617 + t * .277, near + .108, .162, .04, .139);
  }
  for (let i = 0; i < 6; i++) light(mid + (i - 2.5) * 1.741, z, 3.038);
  frame(mid, near + d - .075, pi, () => {
    for (let j = -1; j <= 1; j++) {
      const x = j * 3.142;
      for (const s of both) {
        const u = x + s * .37;
        box(m.bronze, u, 1.161, .022, .738, 2.316, .045, 0, .38);
        k.border(m.brass, u, 1.153, .049, .647, 2.034, .014, .009);
        // Bronze relief rising in a sunburst on each lift door.
        for (let i = -2; i <= 2; i++)
          rod(m.brass, [u, .503, .055], [u + .106 * i, 1.867 - .069 * Math.abs(i), .055], .013, .011, false);
        box(m.nero, x + s * .859, 1.214, .02, .212, 2.432, .147, 0, .61);
        box(m.brass, x + s * .788, 1.16, .103, .019, 2.321, .016);
      }
      box(m.nero, x, 2.385, .031, 1.911, .11, .153);
      box(m.brass, x, 2.318, .067, 1.49, .028, .059);
      // The fan-shaped mechanical indicator reads from the landing.
      arc(m.bronze, x, 2.473, .074, .349, .335, 21);
      arc(m.brass, x, 2.473, .082, .35, .022, 21);
      for (let i = 1; i < 14; i++) {
        const t = i * pi / 14;
        const r = (l: number): [number, number, number] => [x + l * Math.cos(t), 2.473 + l * Math.sin(t), .09];
        rod(m.ivory, r(.258), r(.302), .018, .009, false);
      }
      rod(m.lamp, [x, 2.478, .095], [x - .121, 2.715, .095], .022, .009, false);
      box(m.brass, x, .017, .132, 1.54, .028, .164);
      if (j < 1) {
        box(m.bronze, x + 1.576, 1.13, .039, .143, .448, .064);
        for (const s of both) disc(m.lamp, x + 1.576, 1.135 + s * .08, .083, .029, .048, .013, 1, 8);
      }
    }
  });
}
