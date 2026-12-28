import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import { furniture } from './space-bund-regent-interiors-furniture';
import { guestService } from './space-bund-regent-interiors-service';
import { cloth, trim } from './space-shanghai-mandarin-suite-detail';

function kettle(k: Studio) {
  const { m, turn, disc, tube } = k;
  turn(m.silver, 0, 0, 0,
    [[.067, 0], [.083, .024], [.085, .08], [.076, .16], [.063, .193], [.065, .2], [.041, .214], [.003, .218]], 1, 16);
  disc(m.piano, 0, .206, 0, .064, .019);
  disc(m.piano, 0, .008, 0, .09, .015);
  tube(m.piano, [[-.044, .184, 0], [-.1, .188, 0], [-.13, .14, 0], [-.133, .064, 0], [-.117, .035, 0]], .012, 10);
  tube(m.silver, [[.07, .151, 0], [.082, .175, 0], [.097, .195, 0]], .014, 5);
}

export function minibar(k: Studio) {
  const { m, box, turn, place, disc } = k;
  const { bottle, wineGlass } = furniture(k);
  const { teaBowl, teaPot, water } = guestService(k);
  // The bar faces the window, opposite the open bath. Two staggered
  // translucent storage fronts sit between the open liquor shelves.
  box(m.walnut, .741, 1.241, 6.235, 1.392, 2.482, .076);
  box(m.grey, .737, 1.607, 6.181, 1.29, 1.67, .031);
  for (const x of [.103, 1.403]) trim(k, m.walnut, x, 1.251, 5.881, .083, 2.502, .697);
  box(m.wenge, .755, .423, 5.881, 1.236, .844, .602);
  for (const x of [.453, 1.05]) {
    box(m.walnut, x, .451, 5.568, .579, .75, .039);
    trim(k, m.gold, x, .702, 5.541, .156, .016, .027);
  }
  trim(k, m.shale, .752, .859, 5.863, 1.211, .049, .648);
  trim(k, m.shale, .752, .915, 6.143, 1.211, .071, .041);
  for (const y of [1.417, 1.622, 2.027, 2.381]) {
    trim(k, m.walnut, .754, y, 5.978, 1.243, .038, .404);
    if (y <= 2.03) trim(k, m.glow, .755, y - .023, 6.101, 1.152, .011, .022);
  }
  for (const [x, y, w, h] of [[1.077, 1.519, .531, .169], [.575, 1.824, .329, .368]]) {
    trim(k, m.wenge, x, y, 5.817, w, h, .025);
    trim(k, m.frost, x, y, 5.799, w - .028, h - .026, .017);
  }
  for (let i = 0; i < 10; i++) trim(k, m.wenge, .756, 2.356, 5.799 + .036 * i, 1.218, .018, .012);
  place(.768, 2.047, 5.973, 0, () => {
    turn(m.aqua, 0, 0, 0, [[.077, 0], [.121, .062], [.156, .086], [.169, .111], [.158, .114], [.109, .07], [.05, .013]], .806, 22);
    turn(m.gold, 0, .001, 0, [[.081, 0], [.127, .063], [.121, .063], [.004, .008]], .806, 22);
  });
  bottle(.855, 1.642, 5.958, .314);
  wineGlass(1.054, 1.642, 5.951);
  wineGlass(1.187, 1.642, 5.972);
  turn(m.silver, .281, 1.642, 5.947, [[.059, 0], [.079, .157], [.076, .165], [.063, .179], [.005, .182]], 1, 14);
  disc(m.wenge, .281, 1.838, 5.947, .014, .024);
  place(.309, .884, 5.77, .185, () => kettle(k));
  place(.426, .884, 6.003, pi, () => {
    trim(k, m.walnut, 0, .008, 0, .397, .017, .238);
    teaPot(.059, .017, -.018, -.51);
    teaBowl(-.118, .017, -.046);
    teaBowl(-.084, .017, .061);
  });
  water(.933, .884, 5.781, .232);
  box(m.wenge, .726, .943, 5.771, .297, .117, .205, .01);
  trim(k, m.gold, .726, .968, 5.664, .038, .012, .012);
  // Capsule machine with arched housing, chrome dispensing spout and grate.
  place(1.173, .884, 5.947, pi, () => {
    box(m.piano, 0, .146, 0, .177, .284, .354, .056);
    box(m.silver, .001, .128, .167, .148, .217, .06, .019);
    box(m.piano, 0, .223, .208, .146, .093, .082, .019);
    disc(m.silver, 0, .172, .224, .019, .033);
    box(m.piano, 0, .016, .222, .187, .032, .174, .008);
    for (let i = -3; i < 4; i++) trim(k, m.silver, .019 * i, .033, .242, .007, .004, .111);
    trim(k, m.silver, 0, .289, .013, .031, .011, .14);
  });
}

// Closing the collar, cuffs, lapels and belt against the same irregular
// drape lets the robe read correctly from the side of the closet entrance.
export function bathrobe(k: Studio, x: number, y: number, z: number, yaw: number) {
  const { m, box, tube } = k;
  k.place(x, y, z, yaw, () => {
    tube(m.silver, [[0, -.064, 0], [0, -.018, 0], [.021, .006, 0], [.013, .031, 0], [-.01, .035, 0], [-.018, .012, 0]], .004, 9);
    tube(m.walnut, [[-.206, -.126, 0], [-.102, -.102, 0], [0, -.058, 0], [.102, -.102, 0], [.206, -.126, 0]], .014, 8);
    const waist = (v: number) => .213 + .03 * Math.cos(v * pi * 2) - .047 * Math.exp(-(((v - .426) * 17) ** 2));
    cloth(k, m.silk, 23, 11, (u, v) => {
      const a = 2 * pi * u;
      return [Math.sin(a) * (waist(v) + .009 * Math.sin(8 * a)),
        -.072 - 1.129 * v - .045 * Math.sin(a) ** 2 * (1 - v) - .012 * v * Math.cos(a * 7),
        (.083 + .011 * Math.sin(a * 9 + v * 2)) * Math.cos(a)];
    });
    for (const s of both) {
      box(m.silk, .193 * s, -.342, .018, .134, .475, .148, .062, .087, -.192 * s);
      tube(m.linen, [[.029 * s, -.073, .042], [.165 * s, -.126, .061], [.127 * s, -.235, .098], [-.004 * s, -.49, .095]], .023, 7);
    }
    k.disc(m.linen, 0, -.556, 0, .155, .069, .099, 1, 16);
    box(m.silk, .01, -.564, .114, .061, .069, .049, .017);
    for (const s of both) box(m.linen, .046 * s, -.664, .116, .047, .239, .023, .009, -.06, .211 * s);
  });
}

export function dressingRoom(k: Studio) {
  const { m, box, tube, rod } = k;
  box(m.walnut, .088, 1.231, 7.893, .057, 2.462, 3.217);
  box(m.grey, .127, 1.432, 7.871, .034, 1.906, 1.158);
  box(m.walnut, .765, 1.241, 9.454, 1.309, 2.482, .086);
  // Full-height paired rails straddle the luggage stand. The entrance from
  // the hall stays entirely clear between the two end panels.
  for (const z of [6.564, 9.125]) {
    trim(k, m.walnut, .746, 2.154, z, 1.275, .043, .599);
    trim(k, m.wenge, .746, 2.111, z + (z > 7 ? -.283 : .283), 1.259, .064, .047);
    trim(k, m.glow, .761, 2.117, z + (z > 7 ? -.221 : .221), 1.206, .012, .029);
    rod(m.silver, [.111, 1.971, z], [1.419, 1.971, z], .023);
    for (const x of [.129, 1.395]) {
      rod(m.silver, [x, 1.969, z], [x, 2.146, z], .016);
      k.disc(m.silver, x, 2.125, z, .026, .018);
    }
  }
  bathrobe(k, .476, 1.962, 6.564, -pi / 2);
  for (const x of [.384, .44, .493, .785, .856]) {
    tube(m.silver, [[x, 1.878, 9.12], [x, 1.957, 9.125], [x, 1.99, 9.11], [x, 1.989, 9.139], [x, 1.959, 9.143]], .004, 7);
    tube(m.walnut, [[x, 1.786, 8.918], [x, 1.812, 9.021], [x, 1.889, 9.121], [x, 1.817, 9.224], [x, 1.786, 9.33]], .013, 7);
    rod(m.walnut, [x, 1.786, 8.918], [x, 1.786, 9.33], .016);
  }
  trim(k, m.shale, .369, .738, 7.949, .492, .047, 1.835);
  trim(k, m.walnut, .377, .364, 7.053, .451, .729, .038);
  trim(k, m.walnut, .377, .364, 8.845, .451, .729, .038);
  for (let i = 0; i < 3; i++) {
    trim(k, m.walnut, .387, .166 + i * .217, 7.525, .439, .19, .899);
    trim(k, m.wenge, .607, .175 + i * .217, 7.525, .017, .031, .819);
  }
  // Iron, side control dial and the thin cord returning to its cradle.
  box(m.satin, .381, .827, 8.663, .231, .128, .121, .045);
  k.ball(m.aqua, .338, .911, 8.66, .088, .106, .052, 10, 0, -.51);
  tube(m.satin, [[.267, .893, 8.663], [.281, .987, 8.663], [.357, 1.023, 8.663], [.431, .867, 8.663]], .012, 8);
  tube(m.silk, [[.442, .842, 8.649], [.492, .762, 8.586], [.349, .772, 8.524], [.401, .779, 8.47], [.325, .771, 8.543]], .006, 8);
  // In-room safe and key pad face the clear aisle.
  trim(k, m.walnut, 1.074, 1.078, 6.526, .6, .056, .514);
  box(m.piano, 1.081, 1.257, 6.536, .515, .297, .404, .018);
  trim(k, m.wenge, 1.081, 1.247, 6.747, .473, .263, .024);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++)
    trim(k, m.silver, 1.126 + j * .037, 1.29 - .026 * i, 6.764, .029, .019, .01);
  trim(k, m.silver, .976, 1.248, 6.771, .098, .031, .043);
}
