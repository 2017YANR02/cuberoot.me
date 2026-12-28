import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import { chandelier, flowerWindow, inkVoile, lanternField } from './space-shanghai-mandarin-yong-screens';
import { roundTable, teaTable } from './space-shanghai-mandarin-yong-table';
import { plane, outline, peg, trim } from './space-shanghai-mandarin-yong-work';

function alcove(k: Studio) {
  const { m, place, turn } = k;
  place(-2.9, 0, 11.54, 0, () => {
    // The curved joinery stops well short of a full turn. The 2.55 m
    // opening faces the approach to give access around the round table.
    const from = 2.184, sweep = 4.537;
    turn(m.wenge, 0, 0, 0, [[1.72, 0], [1.74, .12], [1.734, .161],
      [1.634, .161], [1.634, 0]], 1, 42, sweep, from);
    turn(m.maple, 0, 0, 0, [[1.713, .143], [1.713, 1.361], [1.661, 1.361],
      [1.661, .143]], 1, 42, sweep, from);
    turn(m.walnut, 0, 0, 0, [[1.755, 1.316], [1.754, 1.376], [1.619, 1.376],
      [1.619, 1.316], [1.755, 1.316]], 1, 42, sweep, from);
    for (const h of [.188, 1.263])
      turn(m.gold, 0, h, 0, [[1.72, 0], [1.72, .019]], 1, 42, sweep, from);
    for (let i = 0; i <= 52; ++i) {
      const a = from + i * sweep / 52;
      const end = !i || i === 52;
      place(1.703 * Math.sin(a), 0, 1.703 * Math.cos(a), -a, () => {
        if (end) trim(k, m.walnut, 0, .689, -.017, .054, 1.378, .145);
        else trim(k, m.maple, 0, .728, .019, .043, 1.069, .026);
      });
    }
  });
  roundTable(k, -2.9, 11.54, .803, 6, 'booth');
}

function cellar(k: Studio) {
  const { m, place, turn } = k;
  place(5.513, 0, 9.888, pi / 2, () => {
    // Recessed cabinet set back from the edge of the tea bench.
    trim(k, m.wenge, 0, 1.539, 0, 2.197, 3.078, .081);
    outline(k, m.walnut, 0, 1.639, .188, 2.2, 2.88, .083, .376);
    outline(k, m.gold, 0, 1.64, .376, 2.166, 2.845, .014, .014);
    trim(k, m.walnut, 0, .424, .192, 2.069, .848, .374);
    for (let i = 0; i < 5; i++) {
      const h = .862 + i * .485;
      trim(k, m.maple, 0, h, .202, 2.056, .036, .348);
      trim(k, m.glow, 0, h - .023, .089, 1.975, .013, .022);
      if (i === 4) break;
      for (let j = -3; j <= 3; j++) {
        const x = j * .254;
        turn((j + i) % 3 ? m.tea : m.piano, x, h + .018, .22,
          [[.055, 0], [.055, .216], [.021, .261], [.021, .343]], 1, 7);
        turn(m.linen, x, h, .22, [[.056, .07], [.056, .185]], 1, 7);
        peg(k, j % 2 ? m.gold : m.bronze, x, h + .36, .22, .024, .035, 6);
      }
    }
    k.pane(0, 1.883, .381, 2.009, 2.039);
    trim(k, m.bronze, 0, 1.9, .386, .029, 2.124, .026);
  });
}

function vestibule(k: Studio) {
  const { m, place } = k;
  // Closed doors towards the as yet unmodelled LG lift passage. Leave
  // the door leaves and jambs distinct from the surrounding wall.
  place(-5.6, 0, 16, -pi / 2, () => {
    for (const s of both) {
      trim(k, m.walnut, s * .451, 1.378, 0, .897, 2.752, .094);
      outline(k, m.gold, s * .451, 1.379, .052, .774, 2.593, .012, .011);
      trim(k, m.gold, .128 * s, 1.234, .131, .022, .74, .028);
      for (const y of [.941, 1.527]) trim(k, m.bronze, .128 * s, y, .087, .026, .023, .091);
      trim(k, m.bronze, s * .943, 1.396, 0, .081, 2.791, .183);
      trim(k, m.washed, s * 1.317, 2.1, 0, .671, 4.2, .146);
    }
    trim(k, m.washed, 0, 3.493, 0, 1.966, 1.474, .14);
    trim(k, m.bronze, 0, 2.795, .012, 1.968, .079, .158);
  });
  trim(k, m.walnut, 0, 3.72, 14.346, 11.203, .991, .249);
  trim(k, m.gold, 0, 3.214, 14.34, 11.132, .026, .225);
  for (const s of both) {
    trim(k, m.washed, s * 3.547, 1.614, 14.341, 4.102, 3.233, .278);
    trim(k, m.walnut, s * 1.498, 1.605, 14.341, .109, 3.214, .366);
    trim(k, m.gold, s * 1.436, 1.605, 14.34, .021, 3.213, .289);
    trim(k, m.wenge, s * 3.561, .072, 14.487, 4.043, .144, .029);
  }
  // Thin stone returns and face panels let the reception wall pick up
  // the local wash without inheriting the deep occlusion of its corners.
  for (const s of both) {
    plane(k, m.washed, s * 3.554, 1.686, 14.484, 3.916, 3.02, 'front', .797);
    trim(k, m.gold, s * 3.554, 3.152, 14.493, 3.91, .012, .021);
    trim(k, m.bronze, s * 4.165, 1.666, 14.496, .014, 2.973, .023);
    place(s * 3.553, 0, 14.192, pi, () =>
      plane(k, m.washed, 0, 1.65, 0, 3.906, 3.021, 'front', .825));
  }
  place(5.547, 0, 16.042, pi / 2, () => {
    plane(k, m.washed, 0, 1.734, 0, 3.026, 3.294, 'front', .656);
    flowerWindow(k, 0, 1.768, .049, 1.801, 2.514);
  });
  // Stone name pier and a small elm host stand, proud of a recessed toe.
  trim(k, m.wenge, -2.98, .072, 15.043, 1.168, .144, .47);
  trim(k, m.maple, -2.98, .575, 15.043, 1.312, .872, .572);
  for (let i = -9; i <= 9; ++i)
    trim(k, m.walnut, -2.98 + .066 * i, .575, 15.336, .022, .86, .021);
  trim(k, m.gold, -2.98, 1.016, 15.043, 1.336, .027, .587);
  trim(k, m.shale, -2.98, 1.053, 15.043, 1.402, .051, .63);
  trim(k, m.wenge, -3.154, 1.09, 15.12, .365, .023, .281);
  trim(k, m.boucle, -3.148, 1.103, 15.12, .329, .004, .252);
  trim(k, m.bronze, -3.13, 1.111, 15.16, .137, .011, .011);
  for (let i = -3; i <= 3; ++i) {
    trim(k, m.maple, 1.377 * i, 2.104, 17.608, 1.36, 4.211, .087);
    trim(k, m.gold, 1.377 * i + .686, 2.108, 17.587, .013, 4.197, .104);
  }
  for (const s of both) flowerWindow(k, 2.91 * s, 1.979, 17.515, 1.206, 2.871);
  trim(k, m.wenge, 0, .057, 17.507, 11.199, .114, .117);
  trim(k, m.walnut, 0, 3.468, 16.048, 11.2, .131, 3.166);
  for (let i = -2; i <= 2; ++i) {
    peg(k, m.bronze, 2.029 * i, 3.394, 16.038, .095, .023);
    peg(k, m.glow, 2.029 * i, 3.379, 16.038, .071, .012);
  }
}

export function lobby(k: Studio) {
  const { m } = k;
  trim(k, m.wenge, 0, -.102, 13.08, 11.345, .19, 9.2);
  plane(k, m.shale, 0, 0, 13.08, 11.29, 9.2, 'up', .349);
  for (const s of both) trim(k, m.gold, s * 1.326, .002, 13.08, .015, .005, 9.2);
  for (const z of [8.532, 14.367, 17.43]) trim(k, m.gold, 0, .003, z, 11.2, .005, .018);
  trim(k, m.wenge, 0, 2.086, 17.672, 11.332, 4.25, .122);
  plane(k, m.wenge, 0, 4.211, 13.08, 11.333, 9.34, 'down', .591);
  for (const s of both) {
    const end = s === -1 ? 14.36 : 17.678;
    trim(k, m.washed, 5.653 * s, 2.102, (8.48 + end) / 2, .143, 4.215, end - 8.48);
    trim(k, m.wenge, 5.559 * s, .067, (8.48 + end) / 2, .073, .134, end - 8.48);
    for (const z of [8.708, 11.29, 14.125]) {
      trim(k, m.maple, s * 5.39, 2.09, z, .414, 4.22, .357);
      trim(k, m.gold, s * 5.174, 2.09, z, .021, 4.21, .066);
    }
    for (let j = 0; j < 8; ++j)
      trim(k, m.bronze, 5.561 * s, .317 + .419 * j, 11.426, .018, .011, 5.85);
    k.place(5.569 * s, 0, 11.426, pi / 2 * s, () =>
      plane(k, m.washed, 0, 1.92, 0, 5.761, 3.628, 'front', .76));
    trim(k, m.maple, 5.25 * s, 3.974, 11.406, .697, .512, 5.929);
    trim(k, m.glow, 4.896 * s, 4.05, 11.416, .019, .031, 5.737);
  }
  vestibule(k);
  cellar(k);
  alcove(k);
  teaTable(k);
  lanternField(k);
}

function privateRoom(k: Studio) {
  const { m, place } = k;
  // A glazed return to the private room, beside the open 1.74 m doorway.
  place(-6.4, 0, 4.6, -pi / 2, () => {
    for (const s of both) {
      trim(k, m.walnut, s * .951, 1.99, 0, .162, 4.12, .241);
      trim(k, m.gold, s * .86, 1.49, 0, .024, 2.98, .207);
      trim(k, m.shale, s * 2.455, .334, 0, 2.851, .668, .192);
      trim(k, m.walnut, s * 2.455, 3.656, 0, 2.856, 1.106, .19);
      k.pane(s * 2.455, 1.889, 0, 2.858, 2.445);
      flowerWindow(k, s * 2.454, 1.888, .087, 1.156, 2.444);
      trim(k, m.gold, s * 2.455, .671, .003, 2.87, .022, .208);
    }
    trim(k, m.walnut, 0, 3.571, 0, 2.083, 1.201, .254);
    trim(k, m.gold, 0, 2.977, .005, 1.864, .037, .264);
  });
  trim(k, m.shale, -12.523, 2.077, 4.59, .133, 4.225, 7.876);
  for (let i = -3; i <= 3; ++i)
    trim(k, m.gold, -12.449, 2.018, 4.6 + i * 1.084, .024, 4.031, .018);
  // Gilded openwork relief against a bookmatched stone inset. Reuse the
  // pierced casement motif at a larger scale on the solid side of the room.
  place(-12.419, 0, 4.58, -pi / 2, () => {
    for (const s of both) {
      plane(k, m.washed, s * .611, 1.992, 0, 1.219, 2.488, 'front', .49);
      trim(k, m.glow, 1.378 * s, 1.95, .006, .022, 2.734, .096);
      for (let i = 0; i < 5; ++i)
        trim(k, m.maple, (1.501 + .089 * i) * s, 1.986, .005, .041, 2.876, .102);
    }
    flowerWindow(k, 0, 1.993, .049, 2.497, 2.518);
  });
  trim(k, m.wenge, -9.453, .384, 8.072, 4.529, .766, .533);
  trim(k, m.shell, -9.453, .793, 8.072, 4.642, .053, .589);
  for (let j = -3; j <= 3; ++j) {
    const x = -9.453 + j * .629;
    trim(k, m.maple, x, .413, 7.782, .619, .652, .061);
    trim(k, m.gold, x, .619, 7.738, .146, .017, .035);
  }
  inkVoile(k, -9.462, 8.302, pi, 3.364, 1.43, .925);
  roundTable(k, -9.45, 4.58, 1.116, 8, 'marble');
  chandelier(k, -9.45, 4.58, .753, 2.416);
}

function ceiling(k: Studio) {
  const { m } = k;
  plane(k, m.plaster, -3.051, 4.175, 4.57, 19.115, 8.009, 'down', .546);
  for (const x of [-11.996, -6.453, -1.829, 1.829, 5.969]) {
    trim(k, m.walnut, x, 3.972, 4.588, .193, .429, 7.836);
    for (const s of both) trim(k, m.glow, x + s * .103, 4.027, 4.588, .014, .039, 7.52);
  }
  for (const z of [1.22, 7.963]) {
    trim(k, m.walnut, -3.017, 3.812, z, 18.916, .208, .193);
    trim(k, m.gold, -3.017, 3.703, z, 18.91, .015, .115);
  }
  for (const z of [1.747, 4.631, 7.352]) {
    peg(k, m.bronze, 0, 4.146, z, .108, .069);
    peg(k, m.glow, 0, 4.105, z, .089, .018);
  }
}

export function dining(k: Studio) {
  const { m } = k;
  trim(k, m.wenge, -3.053, -.097, 4.6, 19.093, .19, 7.759);
  plane(k, m.oak, -3.05, 0, 4.6, 19.07, 7.76, 'up', .353);
  trim(k, m.shale, -6.4, .003, 4.6, .22, .008, 7.755);
  trim(k, m.washed, 6.449, 2.077, 4.59, .133, 4.222, 7.883);
  for (const z of [1.214, 4.353, 7.978]) {
    trim(k, m.walnut, 6.272, 2.07, z, .244, 4.18, .298);
    trim(k, m.gold, 6.146, 2.065, z, .012, 4.158, .037);
  }
  k.place(6.361, 0, 4.59, pi / 2, () => {
    plane(k, m.washed, 0, 2.056, 0, 7.624, 3.975, 'front', .79);
  });
  // The main aisle remains open under the transom. Stone backing steps
  // into the private dining room without crossing that doorway.
  for (const [lo, hi] of [[-12.572, -1.497], [1.497, 6.442]]) {
    trim(k, m.washed, (lo + hi) / 2, 2.082, 8.48, hi - lo, 4.188, .142);
    k.place((lo + hi) / 2, 0, 8.396, pi, () => {
      plane(k, m.washed, 0, 2.056, 0, hi - lo - .123, 3.818, 'front', .813);
    });
    const midpoint = lo < 0 ? -3.57 : 3.57;
    k.place(midpoint, 0, 8.566, 0, () => {
      plane(k, m.washed, 0, 2.052, 0, 3.891, 3.944, 'front', .756);
      for (let i = -2; i <= 2; ++i)
        trim(k, m.bronze, i * .846, 1.933, .012, .013, 3.691, .023);
      for (let i = 1; i < 5; ++i)
        trim(k, m.bronze, 0, i * .768, .009, 3.891, .011, .022);
    });
    trim(k, m.walnut, (lo + hi) / 2, .078, 8.393, hi - lo, .16, .054);
  }
  trim(k, m.maple, 0, 3.708, 8.483, 3.062, 1.054, .236);
  for (const s of both) {
    trim(k, m.walnut, s * 1.513, 1.606, 8.48, .146, 3.235, .243);
    trim(k, m.gold, s * 1.43, 1.597, 8.48, .024, 3.208, .199);
    trim(k, m.gold, s * 1.314, .002, 4.6, .012, .005, 7.742);
    inkVoile(k, s * 1.829, 6.333, -pi / 2, 2.174, 1.15 + s);
    inkVoile(k, s * 1.829, 2.389, -pi / 2, 1.826, 3.5 + s);
    roundTable(k, s * 3.57, 6.32, .798, 6, 'linen');
    roundTable(k, s * 3.57, 2.32, .635, 4, s === -1 ? 'linen' : 'dish');
    chandelier(k, s * 3.57, 6.32, .547, 2.526);
    chandelier(k, s * 3.57, 2.32, .431, 2.748);
  }
  privateRoom(k);
  ceiling(k);
}
