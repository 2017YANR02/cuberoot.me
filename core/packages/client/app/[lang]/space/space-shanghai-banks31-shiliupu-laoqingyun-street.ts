import { front, length, planPoint, type Face, type Point } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import {
  hallPlan, jinglaoAxis, laoqingyunKey, sideShop, silverPin,
} from './space-shanghai-banks31-shiliupu-laoqingyun-plan';
import { stoneLions } from './space-shanghai-banks31-shiliupu-laoqingyun-lions';
import { street, type Street } from './space-shanghai-banks31-shiliupu-street-kit';

const local = ([x, z]: Point): Point => [x - silverPin[0], z - silverPin[1]];
const level = .084;

function channel(k: Street, a: Point, b: Point) {
  const f = front(planPoint(k.f, ...b), planPoint(k.f, ...a)), w = length(a, b);
  const count = Math.ceil(w / 1.016);
  const width = w / count;
  for (let i = 0; i < count; i++) {
    const u = (i + .5 - count / 2) * width;
    const g = shift(f, u, 0);
    box(g, k.roof, 0, .022, -.092, width - .015, .153, .231);
    if (i % 6 === 2) {
      box(g, k.dark, 0, .093, -.411, .79, .019, .337);
      for (let j = -4; j <= 4; j++) box(g, k.roof, j * .091, .103, -.411, .047, .024, .317);
    }
    if (i > 0) box(g, k.roof, -width / 2, level, -1.995, .019, .013, 3.578);
  }
  for (let i = 1; i <= 5; i++) {
    // Stop at each slanted sidewalk return beside the alley.
    const d = .719 * i;
    box(f, k.roof, -.086 * d, level - .002, -d, w - .148 * d, .011, .017);
  }
}

function pole(k: Street, f: Face) {
  const { roof, dark, pier } = k;
  k.pavingBlock(f, roof, 0, .364, 0, .397, .385);
  roof.strut(f(0, .286), f(0, 10.232), .258, 9);
  for (const y of [7.151, 9.078]) {
    box(f, dark, 0, y, 0, .112, .072, 2.114);
    box(f, dark, 0, y - .029, 0, .292, .181, .301);
    for (const s of [-1, 1]) {
      dark.strut(f(0, y - .592, .124 * s), f(0, y, .826 * s), .049);
      for (const u of [.336, .657, .932]) {
        const d = u * s;
        dark.strut(f(0, y, d), f(0, y + .213, d), .051);
        for (const h of [.089, .16]) pier.strut(f(0, y + h, d), f(0, y + h + .054, d), .116, 6);
      }
    }
  }
  for (let i = 0; i <= 2; i++) box(f, dark, 0, 1.482 + .432 * i, 0, .286, .082, .289);
  box(f, k.roof, 0, 1.82, .158, .491, .639, .372);
  box(f, dark, 0, 1.831, .333, .384, .536, .072);
  box(f, pier, 0, 1.836, .367, .364, .516, .048);
  box(f, dark, 0, 1.851, .401, .163, .052, .025);
  dark.chain([f(-.191, 2.062, .148), f(-.147, 3.179, .089), f(-.137, 6.783, .042),
    f(-.139, 7.263, -.272)], .046);
}

// The power lines cross the lane overhead, well above the gate.
// Their sag is measured between two posts, never between the walls.
function wires(k: Street) {
  const a = [-11.767, .808], b = [13.468, 5.804];
  for (const [x, z] of [a, b]) pole(k, shift(k.f, x, z));
  for (const [h, n] of [[7.362, 4], [9.289, 6]]) {
    for (let j = 0; j < n; j++) {
      const d = (j < n / 2 ? -1 : 1) * [.336, .657, .932][j % (n / 2)];
      const path = Array.from({ length: 13 }, (_, i) => {
        const t = i / 12, sag = (.562 + .147 * Math.cos(j * 1.83 + h * .76)) * 4 * t * (1 - t);
        return k.f(a[0] * (1 - t) + b[0] * t, h - sag, a[1] * (1 - t) + b[1] * t + d);
      });
      k.dark.chain(path, j ? .027 : .044);
    }
  }
}

export const silverStreet = street(laoqingyunKey, 'shiliupuJinglaoStreet', [sideShop], silverPin, k => {
  k.island([[-12.567, -2.631], [-2.623, -.706], [-2.237, -.191], [-2.237, 4.253],
    [-2.735, 4.763], [-12.432, 2.298], [-12.728, 1.726]], level);
  k.island([[2.681, .204], [14.501, 2.456], [14.544, 6.994], [14.062, 7.863],
    [2.748, 5.701], [2.218, 5.048], [2.218, .951]], level);
  channel(k, [-12.432, 2.298], [-2.735, 4.763]);
  channel(k, [2.748, 5.701], [14.062, 7.863]);
  stoneLions(k, front(local(hallPlan[4]), local(hallPlan[5])));
  wires(k);
}, jinglaoAxis);
