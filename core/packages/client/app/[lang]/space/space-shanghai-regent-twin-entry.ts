import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import type { GuestFixtures } from './space-bund-regent-interiors-guest';
import type { Furniture } from './space-bund-regent-interiors-furniture';
import { amenities } from './space-bund-regent-interiors-amenities';

// The door lines up with the corridor at local z -2.90. The raised
// timber frame, jambs and closer belong only to the room side.
export function entry(k: Studio, swing = 0) {
  const { m, box } = k;
  const centre = -1.72;
  box(m.washed, -2.324, 1.519, -2.85, .139, 3.038, .1);
  box(m.washed, .603, 1.519, -2.85, 3.584, 3.038, .1);
  box(m.washed, centre, 2.731, -2.85, 1.078, .612, .1);
  for (const s of both) {
    box(m.wenge, centre + s * .537, 1.189, -2.835, .054, 2.378, .13);
    box(m.bronze, centre + s * .522, 1.185, -2.765, .018, 2.37, .018);
    box(m.smoke, centre + s * .498, 1.18, -2.884, .03, 2.36, .023);
  }
  box(m.wenge, centre, 2.395, -2.832, 1.13, .071, .134);
  box(m.smoke, centre, .005, -2.844, 1.022, .01, .109);
  leaf(k, centre, swing);
  luggageStand(k);
}

function leaf(k: Studio, centre: number, swing: number) {
  const { m, box, rod, disc, tube, place } = k;
  // The hinge is on the room side. Opening the leaf to pi/2 keeps the
  // passage beside the luggage stand clear.
  const c = Math.cos(swing), s = Math.sin(swing);
  const x = centre - .505 + .038 * s, z = -2.793 - .038 * c;
  place(x, 0, z, swing, () => {
    box(m.walnut, .505, 1.185, 0, 1.01, 2.341, .049, .016);
    box(m.wenge, .505, 1.167, -.026, .995, 2.274, .011);
    box(m.walnut, .416, 1.169, -.036, .793, 2.263, .012);
    for (const x of [.82, .964]) box(m.bronze, x, 1.166, -.038, .019, 2.28, .014);
    tube(m.gold, [[.899, .876, -.031], [.899, .92, -.076], [.899, 1.075, -.089],
      [.899, 1.225, -.074], [.899, 1.261, -.031]], .016, 12);
    for (const y of [.216, 1.083, 2.123]) {
      disc(m.bronze, .004, y, .038, .013, .126);
      for (const s of both) box(m.gold, .015 + s * .028, y, .029, .033, .071, .008);
    }
    // Interior veneer, viewer, latch, dead bolt and swing guard.
    box(m.oak, .504, 1.184, .026, .911, 2.228, .014);
    for (const x of [.055, .948]) box(m.gold, x, 1.18, .034, .009, 2.199, .005);
    for (const y of [.081, 2.272]) box(m.bronze, .5, y, .034, .898, .009, .005);
    rod(m.gold, [.516, 1.53, -.058], [.516, 1.53, .043], .038);
    rod(m.smoke, [.516, 1.53, .044], [.516, 1.53, .049], .021);
    box(m.bronze, .893, 1.074, .038, .086, .305, .015, .006);
    for (const y of [1.025, 1.156]) rod(m.gold, [.893, y, .044], [.893, y, .083], .042);
    box(m.gold, .825, 1.025, .09, .185, .024, .031, .009);
    box(m.wenge, .893, 1.156, .085, .013, .049, .017, .005);
    rod(m.bronze, [.915, 1.396, .021], [.915, 1.396, .076], .019);
    disc(m.gold, .915, 1.394, .075, .012, .045);
    // Surface-mounted closer with two linked arms fixed back to the head.
    box(m.bronze, .196, 2.273, .064, .293, .064, .058, .011);
    disc(m.gold, .114, 2.324, .071, .023, .049);
  });
  box(m.bronze, centre + .537, 1.396, -2.764, .036, .089, .042);
  for (const dx of [.525, .548]) rod(m.gold, [centre + dx, 1.39, -2.741], [centre + dx, 1.498, -2.732], .012);
  rod(m.bronze, [centre + .524, 1.499, -2.732], [centre + .55, 1.499, -2.732], .013);
  // Two constant-length arms meet at the inward intersection of their arcs.
  const ax = x + .114 * c - .071 * s, az = z + .114 * s + .071 * c;
  const bx = centre - .013, bz = -2.759;
  const dx = bx - ax, dz = bz - az, d = Math.hypot(dx, dz);
  const run = (.31 ** 2 - .267 ** 2 + d * d) / (2 * d);
  const lift = Math.sqrt(.31 ** 2 - run ** 2);
  const u = ax + (run * dx - lift * dz) / d, v = az + (run * dz + lift * dx) / d;
  box(m.gold, bx, 2.387, bz, .053, .036, .047);
  rod(m.bronze, [ax, 2.344, az], [u, 2.354, v], .017);
  rod(m.bronze, [u, 2.358, v], [bx, 2.382, bz], .017);
  disc(m.gold, u, 2.356, v, .014, .029);
}

function luggageStand(k: Studio) {
  const { m, box, rod, tube, place } = k;
  // A small luggage stand opposite the hanging cupboard. The aisle stays
  // clear with a case on the webbing and the telescopic handle folded in.
  place(-2.297, 0, -.774, -pi / 2, () => {
    box(m.walnut, 0, 1.517, .012, 1.213, 2.266, .042, .016);
    box(m.mirror, 0, 1.761, .042, 1.086, 1.673, .018, .007);
    for (const s of both) {
      box(m.gold, s * .548, 1.753, .052, .012, 1.72, .014);
      box(m.wenge, .525 * s, .209, .21, .056, .412, .4, .022);
      box(m.bronze, 0, .402, .211 + .165 * s, 1.115, .055, .042);
      box(m.glow, 0, .373, .211 + .165 * s, .994, .009, .021);
    }
    for (let i = -3; i <= 3; ++i) box(m.walnut, .136 * i, .426, .212, .097, .019, .383);
    place(.103, .4355, .2, -.035, () => {
      box(m.smoke, 0, .117, 0, .61, .238, .324, .081);
      box(m.bronze, 0, .128, 0, .615, .019, .332, .009);
      for (let i = -5; i <= 5; ++i) {
        box(m.bronze, .044 * i, .235, 0, .018, .012, .277, .005);
      }
      for (const s of both) {
        for (const y of [.047, .185]) {
          rod(m.wenge, [-.313, y, s * .115], [-.313, y, s * .148], .048);
          rod(m.gold, [-.313, y, s * .149], [-.313, y, s * .154], .019);
        }
        box(m.walnut, .119 * s, .128, .176, .046, .047, .032, .007);
        box(m.bronze, .303, .069, .113 * s, .037, .039, .029);
      }
      rod(m.walnut, [.313, .074, -.125], [.313, .074, .125], .028);
      tube(m.wenge, [[-.123, .128, .179], [-.104, .128, .2],
        [.104, .128, .2], [.123, .128, .179]], .012, 10);
      box(m.gold, 0, .244, .012, .077, .006, .045, .002);
    });
    box(m.wenge, .438, 1.003, .072, .207, .116, .025, .01);
    for (const i of [-1, 0, 1]) box(m.gold, .438 + .06 * i, 1.003, .088, .049, .079, .011);
  });
}

function shower(k: Studio) {
  const { m, box, rod, disc, tube, place, pane } = k;
  const { pump } = amenities(k);
  // Broad opening to the rain shower. The movable leaf parks inward along
  // the right-hand return. Neither this nor the WC has glass across its path.
  box(m.jade, 1.579, .019, -2.109, 1.46, .038, 1.34);
  box(m.jade, 1.576, 1.319, -2.755, 1.459, 2.641, .102);
  box(m.jade, 2.268, 1.322, -2.102, .095, 2.645, 1.343);
  box(m.jade, .804, 1.321, -2.099, .101, 2.643, 1.346);
  box(m.bronze, 1.544, .041, -2.482, 1.088, .006, .054);
  for (let j = 0; j < 17; ++j) box(m.smoke, 1.544 + .061 * (j - 8), .045, -2.482, .047, .002, .018);
  box(m.bronze, 1.534, .033, -1.436, 1.382, .035, .061);
  box(m.bronze, 1.534, 2.501, -1.438, 1.373, .031, .041);
  for (const x of [1.789, 2.208]) {
    box(m.bronze, x, 1.263, -1.446, .023, 2.44, .033);
  }
  pane(2, 1.267, -1.442, .402, 2.437);
  place(1.77, 0, -1.454, pi / 2 - .061, () => {
    pane(-.44, 1.259, 0, .863, 2.393);
    for (const s of both) {
      box(m.bronze, -.438, 1.26 + s * 1.2, 0, .873, .016, .019);
      rod(m.gold, [-.674, .984, .062 * s], [-.674, 1.328, .062 * s], .019);
    }
    for (const y of [1.015, 1.296]) rod(m.gold, [-.674, y, -.063], [-.674, y, .063], .016);
  });
  for (const y of [.295, 1.311, 2.272]) {
    disc(m.gold, 1.769, y, -1.441, .019, .08);
    box(m.bronze, 1.764, y, -1.487, .021, .068, .066);
  }
  // Ceiling arm, wide rain head, discrete outlets and a wall-mounted
  // hand spray. The valve and hose are on the open side of the glass.
  disc(m.bronze, 1.296, 2.405, -2.064, .021, .397);
  disc(m.gold, 1.296, 2.214, -2.064, .191, .033, .191, .94, 24);
  disc(m.smoke, 1.296, 2.195, -2.064, .174, .011, .174, 1, 24);
  for (let i = 0; i < 29; ++i) {
    const a = 2.399963 * i, r = .029 * Math.sqrt(i);
    disc(m.gold, 1.296 + Math.cos(a) * r, 2.186, -2.064 + r * Math.sin(a), .0058, .008, .0058, 1, 6);
  }
  for (const y of [.907, 2.057]) rod(m.bronze, [1.121, y, -2.708], [1.121, y, -2.593], .032);
  rod(m.gold, [1.121, .865, -2.593], [1.121, 2.103, -2.593], .021);
  box(m.bronze, 1.121, 1.654, -2.559, .148, .038, .094, .015);
  rod(m.bronze, [1.175, 1.531, -2.537], [1.175, 1.768, -2.488], .028);
  rod(m.gold, [1.175, 1.791, -2.513], [1.175, 1.776, -2.47], .118);
  rod(m.smoke, [1.175, 1.776, -2.47], [1.175, 1.774, -2.464], .094);
  box(m.bronze, 1.235, .933, -2.675, .243, .128, .071, .012);
  for (const s of both) {
    const x = 1.233 + .057 * s;
    rod(m.gold, [x, .931, -2.652], [x, .931, -2.576], .055);
    rod(m.wenge, [x, .931, -2.591], [x + .036 * s, .967, -2.587], .013);
  }
  tube(m.bronze, [[1.272, .903, -2.606], [1.337, .531, -2.473], [1.163, .215, -2.425],
    [1.016, .312, -2.425], [1.023, .748, -2.436], [1.175, 1.536, -2.537]], .011, 22);
  box(m.jade, 1.768, 1.093, -2.592, .607, .051, .227, .016);
  box(m.glow, 1.731, 2.437, -2.635, .878, .017, .043);
  box(m.bronze, 1.731, 2.461, -2.652, .899, .049, .127);
  for (let i = 0; i < 3; ++i) pump(1.595 + i * .16, 1.1185, -2.574, .216 - i * .013, i === 1 ? m.bronze : m.wenge);
}

function wc(k: Studio, guest: GuestFixtures) {
  const { m, box, place, rod, disc, turn } = k;
  box(m.washed, -1.106, 1.321, -2.107, .116, 2.643, 1.396);
  box(m.jade, -.152, .009, -2.12, 1.819, .018, 1.345);
  box(m.inkWash, -.168, 1.29, -2.779, 1.793, 2.584, .055);
  place(-.524, .008, -2.381, 0, guest.toilet);
  box(m.bronze, -.526, 1.122, -2.742, .206, .123, .021, .01);
  for (const s of both) box(m.gold, -.526 + .047 * s, 1.119, -2.728, .08, .07, .013, .005);
  // Stack two frosted sliding panels against the hand-basin end.
  box(m.bronze, -.147, .026, -1.442, 1.81, .016, .063);
  box(m.bronze, -.147, 2.502, -1.442, 1.81, .029, .076);
  for (const j of [0, 1]) {
    const x = .302 - .086 * j, z = -1.46 + .041 * j;
    box(m.frost, x, 1.271, z, .868, 2.419, .013);
    for (const s of both) box(m.bronze, x + .441 * s, 1.265, z, .018, 2.434, .026);
    for (const y of [.21, 2.301]) box(m.gold, x, y, z + .007, .859, .015, .012);
  }
  rod(m.gold, [-.192, .916, -1.348], [-.192, 1.317, -1.348], .019);
  for (const y of [.947, 1.285]) rod(m.bronze, [-.192, y, -1.419], [-.192, y, -1.348], .018);
  box(m.mirror, .741, 1.504, -2.13, .019, 1.606, 1.04);
  box(m.jade, .483, .738, -2.129, .535, .129, .941, .034);
  turn(m.satin, .444, .797, -2.119, [[.109, 0], [.141, .012], [.185, .091],
    [.179, .107], [.157, .109], [.124, .054], [.018, .047]], 1.089, 22);
  disc(m.bronze, .444, .846, -2.119, .022, .009);
  disc(m.gold, .668, .926, -2.118, .027, .252);
  box(m.gold, .586, 1.038, -2.119, .21, .021, .035, .007);
  box(m.gold, .672, 1.063, -2.119, .032, .048, .03);
  rod(m.bronze, [-1.046, .683, -2.091], [-.902, .683, -2.091], .023);
  rod(m.gold, [-.906, .683, -2.097], [-.906, .683, -1.918], .018);
  rod(m.duvet, [-.906, .683, -2.064], [-.906, .683, -1.941], .117);
}

export function bathroom(k: Studio, f: Furniture, guest: GuestFixtures) {
  const { box, m, place } = k;
  box(m.washed, .573, 2.733, -2.134, 3.467, .312, 1.361);
  box(m.walnut, .572, 2.547, -1.438, 3.476, .114, .108);
  f.spotlight(-.53, 2.577, -2.075, .84);
  f.spotlight(1.857, 2.577, -2.262, .76);
  shower(k);
  wc(k, guest);
  place(2.304, 0, -.673, pi / 2, guest.robes);
  // Use the same bookmatched stone basins and suspended mirror plane as
  // the upper rooms, directly behind the upholstered ends of the beds.
  guest.bathScreen(m.jade);
}
