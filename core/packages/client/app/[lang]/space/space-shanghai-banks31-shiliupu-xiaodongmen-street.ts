import { length, type Face, type Point } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import type { Members } from './space-shanghai-tower-members';
import { bike } from './space-shanghai-banks31-shiliupu-dongye-court';
import { scooter } from './space-shanghai-banks31-shiliupu-scooter';
import { foot, street, type Street } from './space-shanghai-banks31-shiliupu-street-kit';

// Kerbs and drainage slots follow the street, independently of the old
// cadastral edges. Positive offset is towards the traffic lane.
function curb(k: Street, a: Point, b: Point, deep: boolean) {
  const { dark, roof, frame } = k;
  const g = shift(k.f, a[0], a[1], Math.atan2(b[1] - a[1], b[0] - a[0]));
  const w = length(a, b);
  k.pavingBlock(g, roof, w / 2, foot + .033, -.083, w, .209);
  const n = Math.ceil(w / 1.261);
  for (let i = 0; i < n; i++) {
    const u = i * w / n;
    box(g, dark, u + .017, foot + .032, -.076, .018, .011, .184);
    if (!deep) continue;
    box(g, roof, u + .013, foot + .003, -1.469, .023, .012, 2.54);
    if (i % 7 !== 3) continue;
    box(g, dark, u + .474, foot + .009, -.541, .721, .027, .422);
    for (let j = -4; j <= 4; j++) box(g, frame, u + .474 + j * .069, foot + .029, -.543, .031, .03, .396);
  }
  if (!deep) return;
  for (const x of [-1.883, -1.112]) box(g, roof, w / 2, foot + .004, x, w, .011, .035);
}

function hydrant(k: Street, f: Face, red: Members) {
  const { dark } = k;
  const base = f(0, foot);
  red.strut(base, f(0, .974), .244, 10);
  dark.strut(base, f(0, .247), .357, 10);
  for (const y of [.344, .923]) red.strut(f(0, y), f(0, y + .069), .297, 10);
  red.strut(f(-.244, .703), f(.248, .703), .151, 8);
  red.strut(f(0, .704), f(0, .704, .289), .176, 8);
  for (const s of [-1, 1]) box(f, dark, .237 * s, .708, 0, .041, .173, .167);
  box(f, red, 0, .701, .286, .149, .145, .07);
  box(f, red, 0, .973, 0, .21, .103, .203);
  box(f, dark, 0, 1.047, 0, .083, .086, .091);
}

function utility(k: Street, f: Face) {
  const { frame, dark, roof } = k;
  k.pavingBlock(f, roof, 0, .314, 0, 1.167, .758);
  box(f, dark, 0, .888, 0, 1.023, 1.243, .552);
  box(f, frame, 0, 1.527, 0, 1.112, .09, .651);
  for (const s of [-1, 1]) {
    box(f, frame, s * .247, .911, .281, .472, 1.098, .043);
    box(f, dark, s * .083, .875, .331, .033, .17, .054);
    for (let i = 0; i < 6; i++) box(f, dark, s * .247, 1.184 + .038 * i, .306, .36, .021, .009);
  }
}

function crossing(k: Street, f: Face) {
  // Narrow pedestrian signal at the southern corner. The pole and box
  // fit on the curved pavement, away from the gateway axis.
  const { frame, dark } = k;
  k.pavingBlock(f, k.roof, 0, .43, 0, .427, .427);
  frame.strut(f(0, .33), f(0, 3.913), .13, 8);
  box(f, dark, 0, 3.157, .154, .392, .881, .267);
  for (let j = 0; j < 2; j++) {
    const y = 2.959 + .391 * j;
    const m = j ? k.roof : k.add(k.finish('Crossing indicator', 0x248b60, .145, .426, 1.042));
    const p = (i: number) => f(.134 * Math.cos(i * Math.PI / 6), y + .134 * Math.sin(i * Math.PI / 6), .306);
    for (let i = 0; i < 12; i++) m.triangle(f(0, y, .306), p(i), p(i + 1));
    box(f, dark, 0, y + .157, .328, .371, .051, .176);
  }
}

export const fangbangStreet = street('shiliupuRenji', 'shiliupuFangbangStreet',
  [495101833, 495102640], [-615.29, 2906.24], k => {
    const red = k.add(k.finish('Hydrant red', 0xab3729, .157, .425, .087));
    const a: Point = [27.887, -4.787], b: Point = [26.116, -11.194];
    const c: Point = [20.506, -30.056];
    k.island([[2.952, -3.181], [2.552, -5.157], [19.68, -5.271], [21.971, -6.966],
      [18.196, -21.416], [3.871, -20.931], [2.019, -29.387], c, b, a, [26.956, -3.128]]);
    curb(k, a, b, true);
    curb(k, b, c, true);
    curb(k, [3.013, -3.173], [26.956, -3.128], false);
    k.tree(24.236, -9.193, 1.716, 1.441, 8.313, -1.836, 2.186);
    k.tree(19.213, -25.331, 1.722, 1.483, 9.493, -1.832, 2.472);
    k.lamp(22.418, -19.257, -1.846, 6.794);
    hydrant(k, shift(k.f, 26.533, -4.781, -1.661), red);
    for (const [i, d] of [-11.371, -12.33, -13.224].entries()) {
      const g = shift(k.f, 24.739 - i * .329, d, -.373 + i * .227);
      bike(k, g);
    }
    const p: Point = [30.123, 4.391], q: Point = [35.827, 17.437];
    k.island([[4.216, 3.074], [28.49, 3.097], p, q, [27.149, 19.921],
      [9.293, 20.719], [9.041, 16.656], [25.966, 14.776], [22.762, 6.434], [4.378, 4.187]]);
    curb(k, [28.434, 3.106], [4.259, 3.087], false);
    curb(k, q, p, true);
    crossing(k, shift(k.f, 31.604, 10.462, -1.803));
    scooter(k, shift(k.f, 32.265, 13.782, -1.93), k.bronze, true);
    scooter(k, shift(k.f, 32.027, 15.083, -.921), k.roof, false);
    utility(k, shift(k.f, 31.756, 17.754, -.288));
  }, [-631.6, 2907.8, Math.atan2(-3.2, 33.7)]);

export const lianyiStreet = street('shiliupuLianyi', 'shiliupuLianyiStreet',
  [495101843], [-554.3, 3023.9], k => {
    const red = k.add(k.finish('Enamel red', 0xad4034, .163, .437, .082));
    const blue = k.add(k.finish('Enamel blue', 0x2f5f78, .231, .384, .102));
    const a: Point = [-8.235, 12.728], b: Point = [23.574, 8.426], c: Point = [36.91, 6.873];
    k.island([[-8.235, -1.716], [35.627, -1.314], c, b, a]);
    curb(k, a, b, true);
    curb(k, b, c, true);
    for (const x of [0, 3.814, 7.628, 11.441, 15.255, 19.069, 22.883, 26.696])
      box(k.f, k.roof, x, foot + .002, 3.268, .021, .013, 6.477);
    k.tree(-.792, 6.946, 2.547, 1.886, 10.744, -.144, 3.99);
    k.tree(27.274, 4.389, 2.183, 1.593, 9.853, -.107, 3.11);
    k.lamp(2.511, 9.714, -.137, 6.613);
    k.lamp(33.639, 6.397, -.116, 6.813);
    hydrant(k, shift(k.f, 18.616, 8.119, -.147), red);
    utility(k, shift(k.f, 31.461, 6.039, -.132));
    for (const [x, d, a, paint] of [[5.11, 9.036, -.335, k.frame], [7.631, 8.811, .337, red],
      [22.148, 6.444, -.229, blue], [24.286, 6.782, .357, k.bronze]] as const)
      scooter(k, shift(k.f, x, d, a), paint, x < 6 || x > 23);
  }, [-552.4, 3033.8, Math.atan2(-25.5, -7.9)]);
