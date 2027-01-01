import { planPoint, type Face, type Plan } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import { topiary } from './space-shanghai-banks31-shiliupu-dongye-gate';
import { handLetter } from './space-shanghai-banks31-shiliupu-letters';
import type { Street } from './space-shanghai-banks31-shiliupu-street-kit';

function plate(k: Street, f: Face, northbound: boolean) {
  const { dark, frame, warm } = k;
  const m = northbound ? k.add(k.finish('North-south enamel', 0x1f7859, .141, .417, .271))
    : k.add(k.finish('East-west enamel', 0x155b93, .133, .411, .265));
  const title = northbound ? '中华路' : '复兴东路';
  const line = northbound ? 'Zhonghua Rd' : 'Fuxing E Rd';
  k.pavingBlock(f, dark, 0, .448, 0, .273, .282);
  frame.strut(f(0, .417), f(0, 3.411), .124, 8);
  for (const s of [-1, 1]) {
    const g = shift(f, 0, 0, s === 1 ? 0 : Math.PI);
    box(g, frame, 0, 3.161, .076, 1.991, .673, .087);
    box(g, m, 0, 3.246, .133, 1.953, .46, .046);
    [...title].forEach((ch, i) => {
      const x = .347 * (i - (title.length - 1) / 2);
      if (ch === '兴') handLetter(warm, g, ch, x, 3.247, .182, .264, .566);
      else k.sign(g, warm, ch, x, 3.247, .182, .26, .258);
    });
    k.sign(g, dark, line, 0, 2.924, .157, 1.01, .12);
    for (const t of [-1, 1]) {
      const direct = t === s;
      const letter = northbound ? (direct ? 'N' : 'S') : (direct ? 'E' : 'W');
      const zh = northbound ? (direct ? '北' : '南') : (direct ? '东' : '西');
      k.sign(g, dark, letter, t * .839, 2.925, .144, .113, .104);
      k.sign(g, warm, zh, t * .839, 3.239, .179, .174, .174);
    }
  }
}

function garden(k: Street, f: Face) {
  const { pier, hedge } = k;
  const arc = (r: number): Plan => Array.from({ length: 24 }, (_, i) => {
    const a = i * Math.PI / 12, s = Math.sin(a), c = Math.cos(a);
    return planPoint(f, (4.673 + r) * c, (.987 + r) * s - .489 * c * c);
  });
  k.foundation(arc(.192), .462, pier);
  k.slab(arc(.036), .412, .232, hedge);
  for (let i = 0; i < 11; i++) {
    const x = (i - 5) * .788;
    topiary(f, hedge, x, .718, .294 * Math.cos(i * 2.418) - .021 * x * x, .509 - .079 * Math.cos(i * 2.399));
  }
}

function bench(k: Street, f: Face) {
  const { dark, bronze } = k;
  for (let j = 0; j < 5; j++)
    box(f, bronze, 0, .634, (j - 2) * .096, 2.167, .061, .083);
  for (const x of [-.767, .767]) {
    k.pavingBlock(f, dark, x, .581, 0, .084, .443);
    box(f, dark, x, .594, 0, .129, .072, .534);
    dark.strut(f(x, .497, -.132), f(x, 1.061, -.316), .071);
    dark.strut(f(x, .483, .205), f(x, .821, .152), .054);
    dark.strut(f(x, .816, .172), f(x, .876, -.264), .064);
  }
  for (let j = 0; j < 3; j++) box(f, bronze, 0, .858 + .094 * j, -.197 - .036 * j, 2.169, .085, .072);
}

export function dadongmenCorner(k: Street) {
  const { f, dark, frame, pier } = k;
  plate(k, shift(f, 28.714, 35.184, -1.441), true);
  plate(k, shift(f, 11.329, 42.453, .574), false);
  for (const [x, d] of [[29.558, 36.933], [29.236, 39.421], [28.81, 42.06], [27.325, 44.928],
    [24.986, 46.619], [22.452, 47.992], [19.741, 47.491]]) {
    const g = shift(f, x, d);
    k.pavingBlock(g, pier, 0, .322, 0, .364, .335);
    dark.strut(g(0, .31), g(0, .915), .169, 8);
    for (const h of [.69, .847]) frame.strut(g(0, h), g(0, h + .081), .177, 8);
    box(g, dark, 0, .933, 0, .167, .031, .162);
  }
  garden(k, shift(f, 17.167, 40.512, .567));
  k.groveTree(17.173, 40.578, 7.356);
  garden(k, shift(f, 27.834, 26.835, -1.424));
  k.groveTree(27.833, 26.875, 6.368);
  bench(k, shift(f, 17.619, 42.467, .569));
  bench(k, shift(f, 29.428, 26.919, -1.426));
  bench(k, shift(f, 24.257, 8.026, 1.571));
}
