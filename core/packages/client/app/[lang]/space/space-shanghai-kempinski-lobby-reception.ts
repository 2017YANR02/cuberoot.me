import { pair, pi, type Frame, type Lobby } from './space-shanghai-kempinski-lobby-kit';
import type { Vec3 } from './space-state';

const { cos, sin } = Math;

export function planter(k: Lobby, f: Frame, size = 1) {
  const { m, batch } = k;
  const H = .71 * size;
  f.contact(.434 * size);
  f.lathe(m.stone, 0, 0, [[.29 * size, 0], [.384 * size, H * .31],
    [.431 * size, H], [.36 * size, H]], 14);
  f.disc(m.dark, 0, H * .935, 0, .399 * size, .058, .397 * size, 12);
  for (let i = 0; i < 25; i++) {
    const t = i * 2.4;
    const v = f.at(0, 0, t);
    const high = (.531 + .497 * (.5 + .5 * sin(t * 3.73))) * size;
    const w = (.34 + .257 * cos(t * 2.66)) * size;
    const root = v.p(0, H * .88, .055), tip = v.p(.051, H + high, w);
    const mid = v.p(.044, H + high * .707, w * .45);
    for (const side of pair) {
      const lip = v.p(side * size * .103, H + high * .61, w * .653);
      batch(m.leaf).triangle(root, side > 0 ? lip : mid, side > 0 ? mid : lip);
      batch(m.leaf).triangle(tip, side > 0 ? mid : lip, side > 0 ? lip : mid);
    }
  }
}

// The tall fuchsia flowers rise above the compact scarlet and cerise
// bouquets in black vases. A folded pedestal twists under the glass top.
function centrepiece(k: Lobby) {
  const { m, frame } = k;
  const f = frame(-8.713, -14.23);
  f.contact(.81);
  for (let i = 0; i < 8; ++i) {
    const t = pi * i / 4, a = t + pi / 4;
    const at = (r: number, t: number, h: number): Vec3 => [r * cos(t), h, r * sin(t)];
    f.quad(i % 2 ? m.lacquer : m.wood, at(.677, t, .014), at(.696, t + .687, .995),
      at(.696, a + .687, .995), at(.677, a, .014));
  }
  f.disc(m.bronze, 0, 1, 0, .919, .077, 1.128, 36);
  f.disc(m.dark, 0, 1.063, 0, 1.211, .072, 1.211, 44);
  f.lathe(m.gold, 0, 0, [[1.215, 1.033], [1.215, 1.051]], 44);
  for (let i = 0; i < 8; ++i) {
    const a = 2 * pi * i / 7, large = i === 7;
    const v = large ? f : f.at(.788 * cos(a), .788 * sin(a), a);
    const h = large ? .817 : .337 + .093 * sin(i * 2.1);
    v.lathe(i % 3 === 0 ? m.bronze : m.lacquer, 0, 0, [[.129, 1.098],
      [.186, 1.105 + h * .41], [.172, 1.082 + h], [.158, 1.1 + h]], 12);
    v.disc(m.dark, 0, 1.068 + h, 0, .162, .03, .16, 10);
    for (let j = 0; j < (large ? 19 : 9); ++j) {
      const t = j * 2.4, q = Math.sqrt(j / (large ? 19 : 9));
      const x = cos(t) * q * (large ? .522 : .253), z = sin(t) * q * (large ? .522 : .253);
      const y = 1.1 + h + (large ? 1.015 - q * .477 : .25 - q * .124) + .051 * sin(t * 4.2);
      v.rod(m.leaf, [x * .19, 1.046 + h, z * .19], [x, y, z], large ? .018 : .012);
      if (large) {
        v.ball(m.orchid, x, y, z, .113, .134, .106, 6, t, .17);
        v.ball(m.bloom, x - .014, y - .077, z + .076, .087, .081, .083, 5);
      } else {
        v.ball(i % 3 === 1 ? m.orchid : m.bloom, x, y, z, .12, .109, .118, 5);
      }
    }
  }
}

// Fluted glass on a weighted base. A narrow waist and a curling rim
// preserve the negative space between the individual blown glass stems.
function glassFlowers(k: Lobby, f: Frame, warm: boolean) {
  const { m } = k;
  f.disc(m.bronze, 0, 1.155, 0, .343, .068, .343, 16, .63);
  f.disc(m.lacquer, 0, 1.209, 0, .255, .057, .263, 16, .54);
  for (let j = 0; j < 6; j++) {
    const x = (j - 2.5) * .081, z = .063 * cos(j * 2.44);
    const y = 1.888 + .129 * sin(j * 5.363);
    const vase = f.at(x, z, j * 1.753);
    const points: Vec3[] = [[0, 1.235, 0], [.034, 1.43, .066],
      [.021, 1.566, .08], [-.048, y - .16, .016], [-.067, y, .011]];
    vase.stroke(warm ? m.red : m.honey, points, .049, .049, 5);
    vase.lathe(warm ? m.red : m.honey, -.067, .011, [[.021, y - .121],
      [.033, y - .059], [.093, y], [.087, y + .022]], 7);
    vase.ball(m.gold, -.067, y + .007, .013, .039, .034, .037, 5);
  }
}

function relief(k: Lobby, f: Frame) {
  const { m } = k;
  f.box(m.wood, 0, 2.37, 0, 19.23, 4.73, .135);
  f.box(m.bronze, 0, 2.632, .092, 18.62, 3.79, .054);
  // Shallow waves radiate from three off-centre whorls in the cast wall.
  for (let i = 0; i < 11; ++i) {
    const phase = i / 10;
    let old: Vec3[] = [];
    for (let j = 0; j <= 56; j++) {
      const x = -9.23 + j * 18.46 / 56;
      const u = .6 * sin(.77 * x + phase * 2.26) + .27 * sin(.923 * x - .67);
      const y = 2.716 + .83 * (phase - .5) + 1.55 * u;
      const offset = .024 + .07 * (.5 + .5 * sin(x * .79 + 3 * phase));
      const p: Vec3[] = [[x, y - offset, .127], [x, y + .017, .268 + .042 * u],
        [x, y + offset, .13]];
      if (j) {
        f.quad(m.wood, old[0], p[0], p[1], old[1]);
        f.quad(i % 5 ? m.bronze : m.trim, old[1], p[1], p[2], old[2]);
      }
      old = p;
    }
  }
  for (const [x, y, r] of [[-6.09, 2.314, .88], [-1.49, 1.916, .554], [3.86, 3.03, 1.081]]) {
    for (let arm = 0; arm < 5; ++arm) {
      const pts: Vec3[] = [];
      for (let i = 0; i <= 15; i++) {
        const q = .076 + i / 17, t = 1.257 * arm + q * 4.753;
        pts.push([x + r * q * cos(t), y + r * q * sin(t), .324 - q ** 2 * .13]);
      }
      f.stroke(arm % 3 ? m.bronze : m.trim, pts, .047, .083);
    }
  }
  for (const h of [.726, 4.555]) f.box(m.gold, 0, h, .187, 18.9, .029, .117);
  f.box(m.dark, 0, 4.906, .453, 19.98, .247, 1.175);
  f.box(m.light, 0, 4.748, .917, 19.661, .075, .143);
  for (let i = -5; i <= 5; i++) f.lamp(i * 1.743, 4.478, 1.239);
}

function terminal(k: Lobby, f: Frame) {
  const { m } = k;
  f.box(m.lacquer, 0, 1.145, -.234, .238, .04, .208);
  f.box(m.bronze, 0, 1.257, -.247, .057, .197, .052);
  f.box(m.lacquer, 0, 1.421, -.24, .491, .291, .058, 0, -.133);
  f.box(m.indigo, 0, 1.425, -.274, .45, .255, .009, 0, -.133);
  f.box(m.gold, 0, 1.417, -.207, .076, .039, .01, 0, -.133);
  f.box(m.wood, -.277, 1.132, .178, .433, .016, .271);
  f.box(m.ecru, -.303, 1.144, .181, .301, .008, .192);
  f.rod(m.gold, [-.104, 1.15, .109], [-.083, 1.15, .249], .012);
  f.disc(m.bronze, .32, 1.149, .208, .083, .049, .084, 10);
  f.lathe(m.gold, .32, .208, [[.084, 1.173], [.061, 1.22], [.017, 1.238], [.02, 1.258]], 10);
}

export function reception(k: Lobby) {
  const { m, frame } = k;
  const back = frame(2.589, -20.602, pi / 2);
  back.box(m.stone, -.498, 3.28, -.211, 25.232, 6.56, .422);
  relief(k, back.at(0, 0));
  for (const sign of pair) {
    back.box(m.wood, sign * 10.253, 2.76, .117, 1.121, 5.52, .234);
    back.box(m.light, sign * 10.253, 3.059, .27, .093, 2.744, .054);
  }
  const desk = back.at(0, 2.134);
  desk.box(m.lacquer, 0, .13, 0, 17.92, .26, .812);
  desk.box(m.light, 0, .16, .421, 17.765, .126, .034);
  desk.box(m.gold, 0, .06, .447, 17.953, .043, .031);
  desk.box(m.wood, 0, .64, -.03, 18.07, .829, .839);
  for (let j = 0; j < 10; j++) {
    const f = desk.at((j - 4.5) * 1.818, 0);
    f.quad(j % 2 ? m.lacquer : m.dark, [-.909, .225, .4], [.909, .225, .4],
      [.909, 1.001, .564], [-.909, 1.001, .564]);
    f.box(m.bronze, .897, .611, .486, .012, .792, .019, 0, .203);
    f.lamp(0, .163, .576);
    f.contact(.852);
  }
  desk.box(m.bronze, 0, .984, .04, 18.29, .067, 1.128);
  desk.box(m.dark, 0, 1.067, .021, 18.34, .114, 1.222);
  for (const x of [-7.58, -4.421, -1.621, 1.51, 4.657, 7.75]) terminal(k, desk.at(x, 0, -.08));
  for (const x of [-5.826, 0, 5.876]) glassFlowers(k, desk.at(x, .012), x !== 0);
  centrepiece(k);
  planter(k, frame(.957, -9.51), 1.36);
  planter(k, frame(.521, -31.941), 1.22);
}
