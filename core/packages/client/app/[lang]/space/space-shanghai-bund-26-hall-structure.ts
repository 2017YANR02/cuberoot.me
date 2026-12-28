import { arc, arch, bays } from './space-bund-yangtze-kit';
import { half, pi, rear, sides, stairHead, storey, type Frame, type Hall } from './space-shanghai-bund-26-hall-kit';

export function field(h: Hall, f: Frame, width: number, height: number, dark = false) {
  const { m } = h;
  f.box(dark ? m.dark : m.walnut, 0, 0, 0, width, height, .034);
  for (const s of sides) {
    f.box(dark ? m.walnut : m.dark, s * (width / 2 - .04), 0, .021, .042, height - .056, .025);
    f.box(dark ? m.walnut : m.dark, 0, s * (height / 2 - .049), .022, width - .112, .041, .022);
  }
}

function wainscot(h: Hall, f: Frame, span: number, high: boolean) {
  const { m } = h;
  const n = Math.round(span / 1.16), pitch = span / n;
  const y = high ? 1.16 : .89;
  f.box(m.dark, 0, y / 2, 0, span, y, .06);
  for (let i = 0; i < n; i++) {
    const x = pitch * (i - (n - 1) / 2);
    field(h, f.at(x, y / 2 + .047, .036), pitch - .066, y - .207);
  }
  f.box(m.dark, 0, .077, .049, span, .154, .075);
  f.box(m.walnut, 0, y, .057, span, .087, .096);
  f.box(m.brass, 0, y - .059, .058, span, .013, .056);
  f.box(m.dark, 0, y + .068, .046, span, .054, .178);
}

function floorAndWalls(h: Hall) {
  const { m, room: f } = h;
  const upper = f.at(0, storey, 0);
  // The shell's footprint stops at -.088 below the finished floor. Give
  // each walking surface its own thick slab without doubling the threshold.
  const depth = rear - .629;
  f.box(m.stone, 0, -.043, -rear + depth / 2, 15.46, .072, depth + .04);
  f.sheet(m.stone, 0, 0, -rear + depth / 2, 15.31, depth, -pi / 2, .43);
  f.box(m.plaster, 0, 5.418, -(stairHead + .436) / 2, 15.46, .348, stairHead - .436);
  upper.sheet(m.oak, 0, 0, -(stairHead + .437) / 2, 15.31, stairHead - .437, -pi / 2, .4);
  // An independent return ceiling at the back leaves the entire north
  // stair bay open, with a full 1.62 m landing before the turn.
  f.box(m.plaster, -1.885, 5.417, -10.971, 11.65, .352, 6.39);
  f.box(m.plaster, 0, 10.028, -7.29, 15.47, .151, 13.735);
  f.box(m.plaster, 0, 4.974, -rear - .054, 15.47, 10.06, .108);
  f.box(m.plaster, 3.915, 4.985, -10.972, .135, 10.08, 6.40);
  upper.box(m.plaster, -1.914, 2.168, -7.848, 11.788, 4.56, .163);
  for (const s of sides) {
    f.box(m.plaster, (half + .054) * s, 4.99, -7.289, .108, 10.06, 13.733);
    wainscot(h, f.at(s * half, 0, -4.18, s * pi / 2), 7.21, false);
    wainscot(h, upper.at(s * half, 0, -4.17, s * pi / 2), 7.182, true);
    if (s < 0) wainscot(h, f.at(-half, 0, -10.947, -pi / 2), 6.319, false);
  }
  // Ground-level stone inlay. Short side runs fit between the long strips.
  for (const [w, d, line, mat, y] of [
    [13.84, 8.614, .132, m.onyx, .003], [13.61, 8.384, .018, m.brass, .0035],
    [13.47, 8.244, .042, m.onyx, .0031],
  ] as const) for (const s of sides) {
    f.sheet(mat, 0, y, -5.49 + s * d / 2, w + line, line, -pi / 2);
    f.sheet(mat, s * w / 2, y, -5.49, line, d - line, -pi / 2);
  }
  for (const s of sides) {
    for (const [x, width] of [[-1.88, 11.34], [5.78, 3.46]]) {
      upper.sheet(m.dark, x, .003, -4.164 + s * 3.331, width, .097, -pi / 2);
      upper.sheet(m.brass, x, .0033, -4.164 + s * 3.248, width, .014, -pi / 2);
    }
  }
}

function reveal(h: Hall) {
  const { m, room: f } = h;
  const upper = f.at(0, storey, 0);
  // Three side-by-side lights sit between the two original portals. The
  // existing display cards stand behind the new single clear glass layer.
  for (const x of bays.slice(1, 4)) {
    f.sheet(m.glass, x, 2.33, -.314, 1.599, 3.776);
    f.box(m.stone, x, .226, -.627, 1.705, .471, .186);
    f.box(m.ivory, x, .466, -.684, 1.81, .067, .373);
    f.box(m.dark, x, 4.237, -.624, 1.742, .107, .249);
    f.box(m.iron, x, 4.109, -.504, 1.565, .048, .121);
    for (const s of sides) {
      f.box(m.cast, x + s * .759, 2.331, -.484, .049, 3.729, .349);
      f.box(m.dark, x + s * .814, 2.365, -.687, .097, 3.782, .105);
    }
  }
  for (const s of sides) {
    f.box(m.plaster, s * 1.245, 2.646, -.605, .924, 5.36, .203);
    f.box(m.plaster, s * 4.089, 2.642, -.598, 1.623, 5.366, .194);
    f.box(m.plaster, s * 7.584, 2.61, -.727, .194, 5.361, .089);
    f.box(m.dark, s * 6.28, 3.944, -.759, 2.647, .171, .154);
    for (const p of sides) f.box(m.walnut, s * 6.28 + p * 1.274, 2.006, -.74, .129, 4.035, .103);
    f.box(m.plaster, s * 6.28, 4.625, -.598, 2.871, 1.345, .231);
  }
  f.box(m.plaster, 0, 4.752, -.604, 6.658, 1.111, .199);
  // A second face and pair of pull handles for the south doors left shut.
  for (const s of sides) {
    const u = -6.28 + s * .58;
    field(h, f.at(u, 1.416, -.706, pi), 1.12, 2.649, true);
    f.box(m.brass, u - .485 * s, 1.331, -.794, .032, .617, .04);
    for (const y of [1.074, 1.594]) f.box(m.brass, u - .485 * s, y, -.761, .036, .03, .087);
    // The back plates belong to the inward-turning leaves, not the jamb.
    // Match the standing shell's pivot and its 65 mm lower vertical datum.
    const leaf = f.at(6.28 + s * 1.207, -.065, -.638, 1.433 * s);
    const plate = leaf.at(-.598 * s, 0, -.066, pi);
    for (const [y, height] of [[.413, .363], [1.488, 1.612], [2.561, .366]]) {
      plate.box(m.cast, 0, y, .004, .995, height, .027);
      plate.box(m.iron, 0, y, .018, .948, height - .047, .012);
      plate.box(m.cast, 0, y, .027, .897, height - .097, .017);
    }
    for (const y of [1.135, 1.895]) plate.box(m.cast, .507 * s, y, .047, .063, .085, .104);
    plate.rod(m.brass, [.507 * s, 1.084, .086], [.507 * s, 1.945, .086], .033, true);
  }
  // The second-floor heads meet the shell's exact fanlight spring line.
  // Clear casements below keep the street view. Only the upper fan carries
  // the suggested leaded colour motif described in the restoration account.
  const spring = 8.332 - 5.665;
  for (const x of bays) {
    upper.mould(m.glass, arch(x, -.017, spring, .826), -.306);
    for (const [r0, r1, back, t, mat] of [
      [.769, .853, -.673, .243, m.dark], [.841, .926, -.702, .108, m.walnut],
      [.915, .953, -.714, .068, m.dark], [.859, .872, -.709, .026, m.brass],
    ] as const) {
      upper.mould(mat, [...arc(x, spring, r0), ...arc(x, spring, r1).reverse()], back, t);
      for (const s of sides)
        upper.box(mat, x + s * (r0 + r1) / 2, spring / 2, back + t / 2, r1 - r0, spring + .008, t);
    }
    upper.box(m.dark, x, spring, -.466, 1.61, .078, .26);
    upper.box(m.brass, x, spring - .011, -.606, 1.598, .014, .027);
    upper.box(m.dark, x, .064, -.501, 1.613, .132, .218);
    for (let i = 0; i < 4; i++) {
      const t = (i - 1.5) * pi / 4, sn = Math.sin(t), cs = Math.cos(t);
      const diamond = (w: number, h: number): [number, number][] =>
        [[-w, 0], [0, h], [w, 0], [0, -h]].map(([u, v]) =>
          [x + sn * (.588 + v) + cs * u, spring + cs * (.588 + v) - sn * u]);
      upper.mould(m.cast, diamond(.075, .149), -.356, .022);
      upper.mould(i % 3 ? m.onyx : m.light, diamond(.057, .123), -.362, .031);
    }
  }
  for (const s of sides) {
    for (const [x, w] of [[1.245, .887], [4.385, 2.181], [7.382, .562]])
      upper.box(m.plaster, s * x, 2.2, -.536, w, 4.47, .211);
  }
  upper.box(m.plaster, 0, 3.987, -.536, 15.356, .992, .211);
  // Fill only the over-arch spandrels without an overlapping window plane.
  for (const x of bays) {
    const profile: [number, number][] = [
      [x - .836, spring + .89], [x + .836, spring + .89],
      ...arc(x, spring, .836).reverse(),
    ];
    upper.mould(m.plaster, profile, -.642, .205);
  }
}

function stairs(h: Hall) {
  const { room: f, m } = h;
  const n = 16, rise = storey / (2 * n), run = .295;
  const end = stairHead + run * n;
  const landing = (end + rear) / 2;
  f.box(m.stone, 5.808, storey / 2 - .131, -landing, 3.645, .262, rear - end);
  for (const s of sides) {
    const x = s > 0 ? 6.751 : 4.855;
    const h0 = s > 0 ? 0 : storey / 2;
    const z0 = s > 0 ? -stairHead : -end;
    for (let i = 1; i <= n; i++) {
      const y = h0 + i * rise, z = z0 - s * (i - .5) * run;
      f.box(m.stone, x, y - .102, z, 1.695, .204, run + .007);
      f.box(m.brass, x, y - .016, z + s * (run / 2 + .008), 1.693, .027, .02);
      for (const d of [.034, .065]) f.sheet(m.cast, x, y + .002, z + s * (run / 2 - d), 1.596, .009, -pi / 2);
    }
    f.rod(m.plaster, [x, h0 - .119, z0], [x, h0 + storey / 2 - .119, z0 - s * run * n], 1.69, false, .171);
    const side = s > 0 ? half - .031 : 4.015;
    // Narrow marble string courses follow the tread noses and continue
    // round the half landing. Do not extend them across the open well.
    for (const [y, h, width, mat] of [
      [.136, .453, .071, m.onyx], [.407, .042, .088, m.stone],
      [1.254, .062, .084, m.walnut], [1.201, .018, .081, m.brass],
    ] as const)
      f.rod(mat, [side, h0 + y, z0], [side, h0 + y + storey / 2, z0 - s * run * n], width, false, h);
    // A wall rail and a freestanding scroll rail climb with each flight.
    for (const edge of sides) {
      const r = x - edge * s * .768;
      const a = z0 - s * .065;
      for (const [y, width, mat] of [[.924, .031, m.cast], [.993, .069, m.walnut]] as const)
        f.rod(mat, [r, h0 + y, a], [r, h0 + y + (n - 1) * rise, a - s * run * (n - 1)], width, true);
      for (let i = 0; i < n; i++) {
        const y = h0 + rise * (i + 1), z = a - s * run * i;
        if (edge < 0) {
          if (i % 5 === 0) f.rod(m.cast, [r, y + .796, z], [r + s * .139, y + .707, z], .032, true);
          continue;
        }
        f.box(m.cast, r, y + .41, z, .031, .852, .031);
        if (i === 0 || i === n - 1) {
          f.box(m.dark, r, y + .428, z, .105, .872, .105);
          f.ball(m.brass, r, y + .909, z, .073, .086, .073);
          for (const up of [.046, .746, .851]) f.box(m.brass, r, y + up, z, .127, .034, .127);
        } else {
          for (const dy of [.147, .663]) f.disc(m.brass, r, y + dy, z, .042, .059, 6, .027);
          const v = z - s * run / 2;
          f.rod(m.cast, [r, y + .18, z], [r, y + .478, v], .024);
          f.rod(m.cast, [r, y + .478, v], [r, y + .752, z], .024);
        }
      }
    }
  }
  // Returns close the well on the landing and at the gallery edge.
  f.box(m.dark, 5.805, 3.223, -12.432, .384, .884, .101);
  f.box(m.brass, 5.805, 3.672, -12.432, .391, .046, .12);
  for (const [y, h, width, mat] of [
    [.219, .439, .073, m.onyx], [.459, .042, .088, m.stone],
    [1.251, .062, .084, m.walnut], [1.199, .018, .081, m.brass],
  ] as const) {
    f.box(mat, 5.81, storey / 2 + y, -rear + .031, 3.573, h, width);
    for (const x of [4.015, half - .031])
      f.box(mat, x, storey / 2 + y, -landing, width, h, rear - end + .013);
  }
  for (const [y, width, mat] of [[.924, .031, m.cast], [.993, .069, m.walnut]] as const) {
    const x = 4.855 + .768, y0 = storey - rise + y;
    f.rod(mat, [x, y0, -stairHead - run + .065], [x, storey + y, -7.743], width, true);
    f.rod(mat, [x, storey + y, -7.743], [5.786, storey + y, -7.743], width, true);
  }
  f.box(m.dark, 5.662, storey + .52, -7.739, .114, 1.047, .119);
  f.ball(m.brass, 5.662, storey + 1.069, -7.739, .075, .086, .075);
  f.box(m.walnut, 6.671, storey + 1.024, -7.734, 1.947, .072, .087);
  for (const y of [.083, .924]) f.box(m.cast, 6.672, storey + y, -7.734, 1.939, .055, .059);
  for (let i = 0; i < 12; i++) f.box(m.cast, 5.756 + i * .164, storey + .537, -7.734, .023, .931, .026);
  // The inaccessible triangular space beneath the two flights is closed.
  f.box(m.plaster, 4.879, 1.357, -10.975, 1.819, 2.773, 6.299);
  f.box(m.plaster, 4.879, 3.977, -7.866, 1.811, 2.588, .123);
  f.at(5.817, 0, -7.809, -pi / 2).mould(m.plaster,
    [[0, .017], [4.667, .017], [4.667, 2.786], [0, 5.451]], -.075, .104);
  f.box(m.onyx, 4.873, .151, -7.799, 1.853, .312, .098);
  const side = f.at(4.998, 0, -7.811);
  wainscot(h, side, 1.556, false);
  side.box(m.walnut, 0, 1.681, .038, .998, .513, .084);
  side.box(m.brass, 0, 1.681, .078, .934, .449, .021);
  side.box(m.onyx, 0, 1.681, .088, .914, .43, .013);
  side.text(m.ivory, '2F', -.304, 1.682, .1, .144, .102);
  side.text(m.ivory, '扬子厅', .05, 1.682, .1, .337, .104);
  side.rod(m.ivory, [.29, 1.62, .103], [.394, 1.733, .103], .013);
  side.box(m.ivory, .366, 1.736, .103, .076, .014, .014);
  side.box(m.ivory, .397, 1.705, .103, .014, .061, .014);
}

function doorToRoom(h: Hall) {
  const { room, m } = h;
  const f = room.at(3.959, storey, -4.978, -pi / 2);
  for (const [x, width] of [[-2.672, 3.451], [1.874, 1.855]]) {
    f.box(m.plaster, x, 2.148, 0, width, 4.464, .188);
    wainscot(h, f.at(x, 0, -.092, pi), width - .026, true);
    wainscot(h, f.at(x, 0, .092), width - .026, true);
  }
  f.box(m.plaster, 0, 3.544, 0, 1.914, 1.644, .186);
  for (const s of sides) {
    f.box(m.dark, .959 * s, 1.395, 0, .155, 2.834, .391);
    f.box(m.brass, s * .913, 1.407, .201, .019, 2.81, .019);
    f.box(m.walnut, 0, 2.832, .149 * s, 2.241, .214, .13);
    f.box(m.brass, 0, 2.753, .218 * s, 2.019, .033, .028);
    const leaf = f.at(s * .854, 0, -.144, s * 1.41);
    leaf.box(m.dark, -.427 * s, 1.361, 0, .861, 2.689, .078);
    for (const t of sides) {
      const side = leaf.at(-.427 * s, 0, .044 * t, t < 0 ? pi : 0);
      field(h, side.at(0, .468, 0), .695, .662);
      field(h, side.at(0, 1.817, 0), .695, 1.482);
      leaf.ball(m.brass, -.756 * s, .945, .086 * t, .054);
    }
  }
  f.box(m.dark, 0, 3.228, .124, 1.061, .341, .084);
  f.box(m.brass, 0, 3.228, .167, 1.012, .292, .019);
  f.box(m.dark, 0, 3.228, .178, .979, .264, .012);
  f.text(m.brass, '扬子厅', 0, 3.228, .19, .621, .176);
}

export function architecture(h: Hall) {
  floorAndWalls(h);
  reveal(h);
  stairs(h);
  doorToRoom(h);
}
