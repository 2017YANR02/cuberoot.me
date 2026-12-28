import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import type { MgmFrame } from './space-shanghai-west-mgm-frame';
import { board, callas, downlight, flat, lift, monitor, tau, vase, wall } from './space-shanghai-west-mgm-detail';
import { windows } from './space-shanghai-west-mgm-envelope';
import { chaise, clubSeat, cloudTable, rug } from './space-shanghai-west-mgm-salon';

function ceiling(k: Studio, f: MgmFrame) {
  const { m } = k;
  const { width: w, depth: d } = f;
  // Rebated timber cells with short inner rails beneath a porcelain soffit.
  flat(k, m.plaster, w / 2, 3.55, d / 2, w, d, false, .497);
  const dx = (w - .391) / 10, dz = (d - 1.307) / 5;
  for (let i = 0; i <= 10; ++i) {
    const x = .194 + dx * i;
    board(k, m.maple, x, 3.467, 5.757, .149, .166, d - .897);
    board(k, m.gold, x, 3.381, 5.757, .024, .011, d - .902);
    if (i === 10) continue;
    for (let j = 0; j < 5; ++j) {
      const z = 1.083 + (j + .5) * dz;
      for (const s of both) {
        board(k, m.maple, x + dx / 2 + (dx / 2 - .213) * s, 3.508, z, .08, .089, dz - .359);
        board(k, m.maple, x + dx / 2, 3.504, z + (dz / 2 - .201) * s, dx - .351, .093, .083);
      }
      if ((i + j) % 2 === 0) downlight(k, x + dx * .5, 3.55, z, .081);
    }
  }
  for (let j = 0; j <= 5; j++) {
    const z = 1.083 + j * dz;
    board(k, m.maple, w / 2, 3.473, z, w - .129, .146, .139);
    board(k, m.gold, w / 2, 3.391, z, w - .147, .018, .024);
    if (j === 0 || j === 5) board(k, m.glow, w / 2, 3.463, z + (j === 0 ? -.075 : .075), w - .173, .029, .034);
  }
}

function ceramicLamp(k: Studio, x: number, y: number, z: number, index: number) {
  const { m } = k;
  const mat = [m.aqua, m.satin, m.ruby][index];
  const s = [.969, 1.087, .882][index];
  k.disc(m.bronze, x, 3.353, z, .089, .147);
  k.rod(m.bronze, [x, 3.55, z], [x, y + .324 * s, z], .015);
  k.disc(m.gold, x, y + .329 * s, z, .071, .092);
  // A flaring cup rim surrounds a second folded crown, with porcelain and
  // light visible from the gallery as well as from beneath the counter.
  k.turn(mat, x, y, z, [[.288 * s, 0], [.33 * s, .029 * s], [.307 * s, .063 * s],
    [.238 * s, .124 * s], [.202 * s, .247 * s], [.123 * s, .289 * s],
    [.111 * s, .331 * s], [.047 * s, .332 * s]], 1, 32);
  k.disc(m.glow, x, y + .018, z, .282 * s, .024, .282 * s, 1, 22);
  k.ring(m.gold, x, y + .009, z, .303 * s, .012, .303 * s, false, 28);
  for (let i = 0; i < 20; ++i) {
    const t = tau * i / 20;
    const point = (r: number, h: number): [number, number, number] =>
      [x + r * s * Math.sin(t), y + h * s, z + r * s * Math.cos(t)];
    k.rod(m.gold, point(.24, .125), point(.201, .252), .004, .006, false);
  }
}

function collectorWall(k: Studio) {
  const { m } = k;
  const bays = 16, pitch = .513;
  board(k, m.bronze, 0, 1.681, .009, 8.851, 3.357, .161);
  wall(k, m.aqua, 0, 1.942, .098, 8.587, 2.696);
  board(k, m.maple, 0, .332, .234, 8.541, .665, .437);
  board(k, m.walnut, 0, .059, .456, 8.541, .118, .009);
  for (let j = 0; j <= 4; ++j) {
    const y = .659 + j * .639;
    board(k, m.maple, 0, y, .302, 8.286, .048, .394);
    board(k, m.gold, 0, y - .006, .511, 8.286, .023, .024);
    if (j !== 0) board(k, m.glow, 0, y - .031, .292, 8.155, .016, .033);
    if (j === 4) continue;
    for (let i = 0; i < bays; ++i) {
      const x = (i + .5 - bays / 2) * pitch;
      // The silhouettes are repeated within each shelf, as in the hotel's
      // white-on-celadon display. Each lip has an open, recessed neck.
      k.tone(.93 + .06 * Math.cos(i * 1.003), () => {
        vase(k, j === 1 ? m.silk : m.satin, x, y + .024, .321, j === 3 ? .446 : .465, j % 2, 11);
      });
    }
  }
  for (let i = 0; i <= bays; i++) {
    const x = (i - bays / 2) * pitch;
    board(k, m.bronze, x, 1.939, .439, .017, 2.574, .053);
    board(k, m.gold, x, 1.939, .474, .007, 2.501, .022);
  }
  for (const s of both) {
    board(k, m.maple, 4.214 * s, 1.678, .258, .171, 3.353, .492);
    board(k, m.glow, 4.116 * s, 1.93, .388, .019, 2.497, .038);
    board(k, m.shell, 4.876 * s, 1.683, .088, .883, 3.355, .246);
    for (let j = 0; j < 5; ++j) board(k, m.gold, s * (4.531 + .149 * j), 1.677, .216, .022, 3.35, .021);
  }
}

function registration(k: Studio, f: MgmFrame) {
  k.place(f.width / 2, 0, f.depth - .183, pi, () => {
    const { m } = k, z = 2.294;
    collectorWall(k);
    board(k, m.bronze, 0, .092, z, 7.918, .183, .603);
    board(k, m.glow, 0, .164, z + .339, 7.998, .038, .044);
    k.box(m.maple, 0, .635, z, 8.082, .908, .716, .061);
    board(k, m.shell, 0, 1.128, z, 8.121, .081, .778);
    board(k, m.gold, 0, 1.066, z + .37, 8.074, .038, .024);
    for (let j = -23; j <= 23; ++j) {
      const x = j * .166;
      board(k, j % 4 === 0 ? m.gold : m.walnut, x, .625, z + .36, .012, .769, .013);
    }
    for (let j = -5; j <= 5; ++j) {
      const x = j * .667;
      board(k, m.walnut, x, .635, z + .369, .612, .656, .017);
      wall(k, m.maple, x, .635, z + .381, .591, .637, 0, .18);
    }
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * 2.417;
      ceramicLamp(k, x, [2.043, 2.231, 2.129][i], z, i);
      monitor(k, x + .026, 1.17, z - .086, pi + .139 * (i - 1));
      board(k, m.walnut, x - .379, 1.177, z + .082, .33, .018, .283);
      board(k, m.silk, x - .379, 1.188, z + .079, .261, .004, .234);
      board(k, m.piano, x + .448, 1.227, z + .194, .168, .119, .083, -.292);
      board(k, m.aqua, x + .447, 1.24, z + .239, .127, .079, .006, -.292);
    }
    for (const s of both) {
      const x = s * 3.637;
      callas(k, x, 1.171, z - .043, .481, 3);
      board(k, m.bronze, 4.469 * s, .811, z + .77, .036, 1.591, .035);
      k.disc(m.bronze, 4.469 * s, .027, z + .77, .144, .043);
      board(k, m.maple, 4.469 * s, 1.521, z + .777, .295, .442, .022);
      for (let j = 0; j < 5; ++j) board(k, m.gold, 4.469 * s, 1.615 - .041 * j, z + .79, .16, .01, .005);
    }
  });
}

function screen(k: Studio, x: number, z: number) {
  k.place(x, 0, z, pi / 2, () => {
    const { m } = k;
    for (const u of [-1.62, -.695, .695, 1.62]) {
      board(k, m.maple, u, 1.695, 0, .081, 3.39, .161);
      board(k, m.bronze, u, 1.695, .086, .042, 3.391, .019);
    }
    for (const h of [.067, .675, 2.549, 3.348]) board(k, m.bronze, 0, h, 0, 3.243, .073, .124);
    for (const s of both) {
      for (let j = 0; j < 6; j++) {
        const a = s * (.759 + .143 * j);
        board(k, m.gold, a, 1.693, 0, .019, 3.221, .039);
      }
      for (let j = 0; j < 5; j++) board(k, m.walnut, s * 1.167, .885 + .368 * j, .043, .91, .027, .027);
    }
    k.ring(m.bronze, 0, 1.581, 0, .653, .047, .767, true, 30);
    k.ring(m.gold, 0, 1.581, 0, .595, .012, .71, true, 30);
    board(k, m.maple, 0, .767, 0, .746, .08, .594);
    vase(k, m.aqua, 0, .807, 0, 1.016, 1, 22);
  });
}

function seating(k: Studio, x: number, z: number, s: number) {
  const { m } = k;
  rug(k, x, z, 5.703, 3.402, m.pearl);
  chaise(k, x - .069 * s, z - .847, .033 * s, 2.643, m.grey);
  clubSeat(k, x + s * 1.807, z + .269, s * 1.992, m.aqua);
  clubSeat(k, x - s * 1.845, z + .33, -s * 2.041, m.aqua);
  cloudTable(k, x - s * .277, z + .293, 1.17);
  cloudTable(k, x + s * .817, z + .193, .837);
  callas(k, x + s * .834, .428, z + .243, .409, 3);
  board(k, m.ochre, x - s * .297, .466, z + .309, .419, .024, .258);
  board(k, m.silk, x - s * .288, .483, z + .294, .369, .011, .24);
  for (const a of both) {
    const u = x + 2.312 * a, v = z - .933;
    k.disc(m.bronze, u, .038, v, .24, .055);
    k.disc(m.gold, u, .333, v, .026, .571);
    k.disc(m.shell, u, .617, v, .304, .051);
    vase(k, m.satin, u, .643, v, .379, 2, 14);
  }
}

// 57F public check-in and the lounge along the north curtain wall. The
// real dining rooms occupy other parts of this floor, outside this model.
export function skyLobby(k: Studio, f: MgmFrame) {
  const { width: w, depth: d } = f, h = 3.55;
  const { m } = k;
  // The opaque sill of the original tower hides the slab edge. Keep the
  // finish above Y=42.655 to stay in the sky lobby's single bake volume.
  board(k, m.walnut, w / 2, -.018, d / 2, w, .031, d);
  flat(k, m.oak, w / 2, 0, d / 2, w, d, true, .414);
  wall(k, m.shell, w / 2, h / 2, d, w, h, pi);
  for (const s of both) {
    const u = s < 0 ? 0 : w;
    wall(k, m.shell, u, h / 2, d / 2, d, h, s * pi / 2);
    board(k, m.bronze, u - s * .023, .064, d / 2, .046, .127, d);
    for (let j = 0; j < 8; ++j) board(k, m.gold, u - s * .019, 1.69, .397 + 1.369 * j, .031, 3.37, .024);
    screen(k, w / 2 + s * 5.982, d - 1.866);
    for (let i = 0; i < 2; ++i) lift(k, u - s * .07, 5.727 + 2.612 * i, s * pi / 2);
  }
  windows(k, f, h, false);
  ceiling(k, f);
  registration(k, f);
  // Inlaid rug on the guest side of the long reception counter.
  board(k, m.river, w / 2, .005, 6.523, 9.393, .012, 2.669);
  flat(k, m.river, w / 2, .012, 6.523, 9.393, 2.669, true, .278);
  for (const s of both) {
    for (let j = 0; j < 3; j++) {
      board(k, j === 1 ? m.gold : m.silk, w / 2, .014, 6.523 + s * (1.199 - .049 * j), 9.198, .003, .014);
      board(k, j === 1 ? m.gold : m.silk, w / 2 + s * (4.539 - .049 * j), .014, 6.523, .014, .003, 2.165);
    }
    seating(k, w / 2 + s * 4.769, 2.551, s);
  }
}
