import { pair, pi, type Frame, type Lobby } from './space-shanghai-kempinski-lobby-kit';

const { sin, cos } = Math;

// Seen from the rear of the lounge the curved counter is on the right,
// with low seats down the middle and the revolving doors beyond.
function bar(k: Lobby) {
  const { m } = k;
  const f = k.frame(-23.84, -21.02, -pi / 2);
  f.box(m.wood, 0, 2.975, -.035, 11.78, 5.95, .18);
  f.box(m.lacquer, 0, 2.55, .097, 7.73, 5.1, .076);
  for (let j = 0; j < 7; j++) {
    const x = (j - 3) * 1.114;
    f.box(m.gold, x, 2.516, .348, .29, 5.032, .552);
    f.box(m.trim, x, 2.457, .631, .208, 4.84, .018);
    if (j === 6) break;
    const a = f.at(x + .557, .348);
    for (let level = 0; level < 4; ++level) {
      const y = .993 + level * .646, row = a.at(0, 0, 0, y);
      row.box(m.gold, 0, 0, 0, .843, .06, .515);
      row.box(m.light, 0, .039, .208, .802, .024, .083);
      if (level < 2) {
        for (let i = 0; i < 3; i++) {
          const material = [m.leaf, m.honey, m.bronze, m.lacquer][(i + 3 * j + level) % 4];
          const x = (i - 1) * .168, h = i === 1 ? .393 : .328;
          row.lathe(material, x, .034, [[.052, .03], [.052, .69 * h], [.023, .792 * h], [.023, h]], 6);
          row.disc(m.ecru, x, .155, .034, .054, .09, .054, 6);
        }
      } else {
        const color = [m.orchid, m.cream, m.leaf, m.red, m.honey, m.mist][j];
        row.disc(color, 0, .197, 0, .161, .331, .137, 9);
        row.disc(m.gold, 0, .38, 0, .145, .042, .147, 9);
        row.lamp(0, .277, .18);
      }
    }
    a.box(m.light, 0, 3.586, .124, .823, .028, .26);
  }
  f.box(m.dark, 0, .517, .473, 8.387, 1.034, .981);
  // Coffee station with three group heads, porcelain cups and a drip tray.
  const coffee = f.at(-2.217, .721, 0, 1.047);
  coffee.box(m.lacquer, 0, .245, 0, .85, .479, .46, .063);
  coffee.box(m.trim, 0, .327, .277, .826, .166, .144);
  coffee.box(m.gold, 0, .058, .284, .783, .022, .24);
  for (const x of [-.236, 0, .236]) {
    coffee.disc(m.dark, x, .231, .284, .059, .049, .067, 6);
    coffee.disc(m.milk, x, .117, .307, .047, .097, .062, 8);
  }
  const desk = f.at(0, 2.274);
  for (let i = 0; i < 20; ++i) {
    const a = (i - 10) * .474, b = a + .474;
    const z = (x: number) => -.0164 * x * x;
    for (const [lo, hi, push, mat] of [
      [0, .115, .194, m.gold], [.115, .846, .269, m.lacquer], [.846, 1.004, .315, m.weave],
      [1.004, 1.111, .437, m.dark],
    ] as const) {
      desk.quad(mat, [a, lo, push + z(a)], [b, lo, push + z(b)],
        [b, hi, push + z(b)], [a, hi, push + z(a)]);
    }
    desk.quad(m.dark, [a, 1.111, .437 + z(a)], [b, 1.111, .437 + z(b)],
      [b, 1.111, -.397 + z(b)], [a, 1.111, -.397 + z(a)]);
    desk.quad(m.wood, [b, 0, -.397 + z(b)], [a, 0, -.397 + z(a)],
      [a, 1.111, -.397 + z(a)], [b, 1.111, -.397 + z(b)]);
    for (const [v, w, d] of [[.115, .194, .269], [.846, .269, .315], [1.004, .315, .437]]) {
      desk.quad(m.bronze, [a, v, w + z(a)], [b, v, w + z(b)],
        [b, v, d + z(b)], [a, v, d + z(a)]);
    }
    desk.rod(m.gold, [a, .208, z(a) + .498], [b, .208, z(b) + .498], .044);
  }
  for (const sign of pair) {
    desk.box(m.dark, 4.753 * sign, .554, -.323, .105, 1.122, .908);
    desk.box(m.gold, 4.681 * sign, .513, .052, .031, 1.026, .093);
  }
  for (let i = 0; i < 8; i++) {
    const x = (i - 3.5) * 1.031;
    const stool = desk.at(x, 1.03 - .0164 * x * x, -.033 * x);
    stool.contact(.249);
    for (const sign of pair) {
      for (const side of pair) stool.rod(m.wood, [.213 * sign, .002, .194 * side],
        [.171 * sign, .743, .156 * side], .042);
      stool.rod(m.gold, [.19 * sign, .271, -.194], [.19 * sign, .271, .194], .022);
    }
    stool.rod(m.gold, [-.198, .263, -.184], [.198, .263, -.184], .026);
    stool.disc(m.indigo, 0, .768, 0, .278, .129, .299, 12, .884);
    stool.lathe(m.indigo, 0, 0, [[.288, .707], [.323, 1.033], [.281, 1.067],
      [.241, .819], [.254, .743]], 10, .867, -1.287, 2.574);
  }
  for (const x of [-3.741, -.796, .881, 2.065]) {
    const stem = desk.at(x, .14 - .0164 * x * x, 0, 1.111);
    stem.disc(m.trim, 0, .009, 0, .055, .018, .055, 8);
    stem.rod(m.trim, [0, .015, 0], [0, .112, 0], .01);
    stem.lathe(m.crystal, 0, 0, [[.014, .105], [.074, .163], [.059, .239]], 9);
  }
  // Long lens-shaped canopy with a crystal fringe over the counter.
  desk.disc(m.milk, 0, 5.471, -.838, 5.467, 2.138, 5.45, 52, .36);
  desk.lathe(m.gold, 0, -.838, [[5.5, 4.4], [5.5, 4.516]], 52, .36);
  desk.lathe(m.silk, 0, -.838, [[4.816, 3.57], [4.823, 4.4]], 48, .283);
  for (const y of [3.648, 3.955, 4.252]) {
    desk.lathe(m.light, 0, -.838, [[4.854, y], [4.854, y + .063]], 48, .283);
  }
  desk.disc(m.light, 0, 3.586, -.838, 4.82, .037, 4.82, 48, .283);
  for (let i = 0; i < 94; ++i) {
    const t = 2 * pi * i / 94, x = 4.897 * sin(t), z = 1.405 * cos(t) - .838;
    desk.rod(i % 4 ? m.crystal : m.gold, [x, 3.513 + .038 * sin(i), z], [x, 4.411, z], .03);
  }
  for (const x of [-3, 0, 3]) desk.lamp(x, 3.376, -.21);
}

export function table(k: Lobby, f: Frame, tea: boolean) {
  const { m } = k;
  f.contact(.483);
  const r = tea ? .549 : .413;
  for (let i = 0; i < 3; i++) {
    const leg = f.at(0, 0, i * pi * 2 / 3);
    leg.box(m.bronze, 0, .226, .74 * r, .063, .452, .073);
  }
  f.disc(m.gold, 0, .479, 0, r, .063, r, 20);
  f.disc(m.dark, 0, .518, 0, r - .035, .025, r - .035, 20);
  f.disc(m.bronze, .022, .603, -.05, .08, .145, .045, 8);
  for (const x of [-.04, .026]) f.ball(m.bloom, x, .723, -.048, .067, .052, .064, 5);
  if (tea) {
    for (const sign of pair) {
      const x = .296 * sign;
      f.disc(m.cream, x, .541, .046, .115, .022, .124, 12);
      f.disc(m.milk, x, .593, .046, .047, .082, .067, 10);
      f.disc(m.wood, x, .635, .046, .058, .004, .058, 10);
      const arc = Array.from({ length: 7 }, (_, j) => {
        const t = (j / 6 - .5) * 3.44;
        return f.p(x + sign * (.052 + .037 * cos(t)), .599 + .028 * sin(t), .046);
      });
      k.batch(m.milk).chain(arc, .009);
      f.lathe(m.gold, x, .046, [[.067, .628], [.068, .635]], 10);
      f.rod(m.gold, [x - .076, .555, -.026], [x + .011, .555, -.052], .009);
    }
    f.disc(m.gold, 0, .557, .258, .157, .048, .19, 12, .667);
    f.rod(m.gold, [0, .564, .258], [0, .876, .258], .012, .012, 6);
    f.disc(m.milk, 0, .746, .258, .126, .017, .136, 12, .789);
    f.ball(m.gold, 0, .877, .258, .018, .017, .018, 5);
    for (const sign of pair) {
      f.disc(m.straw, sign * .077, .605, .256, .052, .048, .057, 8);
      f.disc(m.milk, sign * .077, .635, .256, .053, .012, .053, 8);
      f.disc(sign > 0 ? m.bloom : m.honey, sign * .063, .778, .256, .043, .047, .044, 8);
      f.ball(m.bloom, sign * .063, .81, .256, .017, .015, .017, 5);
    }
  }
}

export function loungeChair(k: Lobby, f: Frame, blue: boolean) {
  const { m } = k;
  f.contact(.443);
  f.disc(m.bronze, 0, .097, 0, .316, .193, .315, 10);
  f.disc(m.ecru, 0, .303, .024, .373, .236, .397, 14, .956);
  f.disc(m.ecru, 0, .43, .037, .366, .107, .367, 14, .903);
  const tone = blue ? m.wood : m.taupe;
  f.lathe(tone, 0, 0, [[.326, .169], [.428, .166], [.471, .597], [.465, .787],
    [.433, .815], [.377, .813], [.345, .453], [.324, .413]], 14, .941, 1.459, 3.365);
  f.ball(blue ? m.indigo : m.straw, 0, .646, -.196, .214, .194, .089, 7, -.227, -.18);
}

function sofa(k: Lobby, f: Frame) {
  const { m } = k;
  const couch = f.at(0, 1.02);
  const start = pi - .879, sweep = 1.758;
  // A crescent settee uses two radial upholstery profiles. Its outer
  // ends turn back to the seat so nothing is open at the armrests.
  const profile: [number, number][] = [
    [1.98, .009], [2.073, .11], [2.138, .769], [2.096, .88], [1.913, .914],
    [1.828, .827], [1.778, .482], [1.31, .474], [1.251, .412], [1.265, .113], [1.32, .009],
  ];
  couch.lathe(m.ecru, 0, 0, profile, 18, 1, start, sweep);
  couch.lathe(m.taupe, 0, 0, [[1.898, .906], [1.914, .922], [1.939, .916]], 18, 1, start, sweep);
  couch.lathe(m.taupe, 0, 0, [[1.254, .403], [1.247, .419], [1.26, .428]], 18, 1, start, sweep);
  for (const x of [-.59, -.07, .49]) {
    const seat = couch.at(0, 0, x);
    seat.at(0, -1.631).contact(.736);
    seat.box(x < 0 ? m.indigo : m.straw, .072, .685, -1.64, .441, .44, .175, .068, -.276, -.157);
  }
}

function shade(k: Lobby, f: Frame) {
  const { m } = k;
  f.contact(.226);
  f.disc(m.bronze, 0, .272, 0, .236, .544, .196, 12);
  f.disc(m.cream, 0, .553, 0, .321, .05, .321, 14);
  f.lathe(m.lacquer, 0, 0, [[.096, .578], [.127, .642], [.106, .758], [.031, 1.004]], 10);
  f.disc(m.light, 0, 1.142, 0, .226, .29, .215, 13);
  f.lamp(0, 1.121, .257);
}

export function lounge(k: Lobby) {
  const { frame } = k;
  bar(k);
  for (const [x, z, turn] of [[-16.32, -7.234, -.179], [-16.341, -13.39, pi - .27],
    [-15.121, -21.18, .544], [-16.817, -28.1, -.456]]) {
    const nest = frame(x, z, turn);
    const main = z < -10 && z > -27;
    table(k, nest, main);
    sofa(k, nest.at(0, -.889));
    for (const s of pair) loungeChair(k, nest.at(s * .796, .991, pi - s * .619), s > 0);
    shade(k, nest.at(1.853, -.425));
  }
  for (const [x, z] of [[-11.735, -5.019], [-12.279, -21.012], [-11.95, -29.863]]) {
    const nook = frame(x, z, -.19);
    table(k, nook, false);
    for (const sign of pair) loungeChair(k, nook.at(0, sign * .998, sign > 0 ? pi : .14), sign > 0);
  }
}
