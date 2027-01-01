import { front, length, planPoint, type Face, type Plan } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import { sheet } from './space-shanghai-residential';
import type { Members } from './space-shanghai-tower-members';
import { handLetter } from './space-shanghai-banks31-shiliupu-letters';
import { street, type Street } from './space-shanghai-banks31-shiliupu-street-kit';
import { axis, schoolKey, schoolPin, schoolWay } from './space-shanghai-banks31-shiliupu-zixia-kit';

function pickets(k: Street, run: Plan) {
  const { frame, dark, pier } = k;
  const points = run.map(([x, d]) => planPoint(k.f, x, d));
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i], w = length(a, b), f = front(b, a);
    k.pavingBlock(f, pier, 0, .572, 0, w + .116, .369);
    box(f, k.roof, 0, .598, 0, w + .124, .099, .412);
    for (const h of [.786, 1.874, 2.047]) box(f, dark, 0, h, 0, w + .034, .067, .078);
    const n = Math.ceil(w / 2.733);
    for (let j = 0; j <= n; j++) {
      if (j === n && i !== points.length - 1) break;
      const u = (j / n - .5) * w;
      box(f, pier, u, 1.21, 0, .287, 1.983, .301);
      box(f, frame, u, 2.223, 0, .349, .092, .389);
    }
    const posts = Math.ceil(w / .198);
    for (let j = 0; j < posts; j++) {
      const u = ((j + .5) / posts - .5) * w;
      dark.strut(f(u, .607), f(u, 2.098 + .076 * Math.cos(2 * Math.PI * u * n / w)), .041);
    }
  }
}

function schoolName(k: Street, f: Face, red: Members) {
  const { pier, frame, dark, warm } = k;
  k.pavingBlock(f, pier, 0, 2.265, -.266, 9.227, .755);
  box(f, frame, 0, 2.318, -.266, 9.335, .126, .838);
  box(f, dark, 0, .423, -.217, 9.353, .557, .803);
  box(f, frame, 0, 2.161, .174, 8.979, .113, .115);
  box(f, warm, 0, 2.109, .206, 8.907, .042, .105);
  k.sign(f, dark, '上海市黄浦区', -2.491, 1.84, .139, 2.394, .241);
  [...'紫霞幼儿园'].forEach((ch, i) => {
    const x = (i - 2) * 1.388;
    if (ch === '紫' || ch === '霞' || ch === '幼' || ch === '儿')
      handLetter(red, f, ch, x, 1.237, .16, .751, ch === '霞' ? .381 : .467);
    else k.sign(f, red, ch, x, 1.237, .166, .685, .697);
  });
  k.pavingBlock(f, k.roof, 0, .48, .657, 9.447, 1.181);
  box(f, k.hedge, 0, .554, .628, 9.266, .207, 1.023);
}

function lodge(k: Street, f: Face, blue: Members) {
  const { lobby, frame, pier, roof } = k;
  k.pavingBlock(f, pier, 0, 3.396, -3.284, 6.433, 6.569);
  box(f, roof, 0, 3.508, -3.226, 6.792, .247, 6.891);
  box(f, frame, 0, 3.203, -3.176, 6.787, .396, 6.882);
  for (let i = 0; i < 4; i++) {
    const side = shift(shift(f, 0, -3.286, i * Math.PI / 2), 0, i % 2 ? 3.217 : 3.287);
    const lo = i === 1 ? .286 : 1.018;
    sheet(lobby, side, lo, 2.986, -2.743, 2.743, .049, 0, 0, 6, 1);
    for (const x of [-2.759, -1.379, 0, 1.379, 2.759])
      box(side, frame, x, (lo + 2.964) / 2, .083, .101, 2.995 - lo, .128);
    box(side, frame, 0, 2.53, .106, 5.627, .076, .151);
    k.pavingBlock(side, roof, 0, .278, .256, 5.746, .697);
  }
  box(f, blue, 2.943, 2.767, .203, .584, .432, .114);
  k.sign(f, k.warm, '195', 2.939, 2.769, .288, .481, .226);
}

function pavement(k: Street) {
  const { f, roof, frame, dark } = k;
  const a = planPoint(f, 35.718, -16.518), b = planPoint(f, 37.727, 11.881);
  const g = front(a, b), span = length(a, b);
  k.pavingBlock(g, dark, 0, .014, .146, span, .349);
  k.pavingBlock(g, roof, 0, .192, 0, span, .219);
  const n = 23;
  for (let i = 0; i < n; i++) {
    const x = span * ((i + .5) / n - .5);
    box(g, roof, x, .151, -3.508, .023, .016, 6.832);
    if (i % 7 === 3) {
      box(g, dark, x, .169, -.446, .579, .035, .343);
      for (let j = -3; j <= 3; j++)
        box(g, frame, x + .078 * j, .188, -.446, .021, .033, .354);
    }
  }
  for (const d of [-12.619, -4.711, 11.357]) k.tree(33.377 + d * .054, d, 1.941, 2.109, 5.937);
  k.lamp(35.469, 8.264, -Math.PI * .459, 5.913);
}

export const zixiaGate = street(schoolKey, 'shiliupuZixiaGate', [schoolWay], schoolPin, k => {
  const { f, pier, frame, dark } = k;
  const red = k.add(k.finish('School lettering', 0x923842, .149, .467, .189));
  const blue = k.add(k.finish('Street numbers', 0x285997, .166, .375, .169));
  const east = shift(f, 28.707, 4.043, -Math.PI / 2);
  schoolName(k, shift(east, 7.743, 0), red);
  lodge(k, shift(east, -6.882, 0), blue);
  box(east, pier, 0, 3.426, -.828, 7.684, .397, 3.602);
  box(east, frame, 0, 3.619, -.791, 7.784, .127, 3.716);
  for (const x of [-3.333, 3.355]) {
    k.pavingBlock(east, pier, x, 3.441, -.453, .439, .483);
    box(east, dark, x, .507, -.451, .475, .665, .523);
    k.pavingBlock(east, dark, x * .838, 1.148, -.416, .287, .49);
  }
  for (let i = -2; i <= 2; i++)
    box(east, k.warm, 1.354 * i, 3.231, -.852, .158, .053, 1.18);
  pickets(k, [[23.842, -12.111], [28.622, -12.238], [28.622, -8.199]]);
  pickets(k, [[28.531, 13.852], [28.576, 16.021], [-1.252, 20.379], [-13.913, 14.522], [-11.331, 12.577]]);
  pavement(k);
}, axis);
