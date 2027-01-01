import { planPoint, type Face } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import type { Members } from './space-shanghai-tower-members';
import { topiary } from './space-shanghai-banks31-shiliupu-dongye-gate';
import type { Street } from './space-shanghai-banks31-shiliupu-street-kit';

function seal(k: Street, f: Face, ink: Members, x: number, y: number, width: number) {
  const { pier: rim, warm: inlay } = k;
  const points = [[-.34, -.5], [.34, -.5], [.5, -.34], [.5, .34], [.34, .5], [-.34, .5], [-.5, .34], [-.5, -.34]];
  const p = (i: number, d: number, r = width) => {
    const [a, b] = points[i % 8];
    return f(x + r * a, y + r * b, d);
  };
  for (let i = 0; i < 8; i++) {
    rim.quad(p(i, .09), p(i + 1, .09), p(i + 1, .116, width * .864), p(i, .116, width * .864));
    rim.quad(p(i, -.1), p(i + 1, -.1), p(i + 1, .09), p(i, .09));
    rim.triangle(f(x, y, -.1), p(i + 1, -.1), p(i, -.1));
    ink.triangle(f(x, y, .116), p(i, .116, width * .865), p(i + 1, .116, width * .865));
    inlay.strut(p(i, .133, width * .764), p(i + 1, .133, width * .764), width * .021);
  }
  const lines = [[-.269, .166, .229, .211], [-.207, .083, .254, .129],
    [.104, .101, .104, -.254], [.216, .131, .216, -.153],
    [-.061, .117, -.061, -.189], [-.224, .046, -.127, -.053, -.253, -.126],
    [-.216, -.099, -.102, -.151, -.162, -.22]];
  for (const line of lines) for (let i = 2; i < line.length; i += 2) {
    const t = (j: number) => f(x + line[j] * width, y + line[j + 1] * width, .156);
    inlay.strut(t(i - 2), t(i), width * .048);
  }
}

function raisedBed(k: Street, f: Face, ink: Members) {
  const rim = (r: number) => Array.from({ length: 30 }, (_, i) => {
    const a = i * Math.PI / 15;
    return planPoint(f, (2.832 + r) * Math.cos(a), (.978 + r) * Math.sin(a));
  });
  k.foundation(rim(.099), .416, k.pier);
  k.slab(rim(0), .298, .167, k.hedge);
  for (let i = 0; i < 44; i++) {
    const a = i * Math.PI / 22;
    const x = 2.508 * Math.cos(a), d = .746 * Math.sin(a);
    const r = .184 + .07 * Math.cos(i * 2.109);
    topiary(f, k.hedge, x, .459, d, r);
    for (let j = 0; j < 5; j++) {
      const g = shift(f, x, d, j * 2.397 + a);
      const h = .611 + j * .024 + .108 * Math.sin(j * 1.671 + a);
      k.hedge.triangle(g(-.064, .423), g(.052, .418), g(.13, h, .185));
      if (i % 3 && j % 2) {
        const m = i % 4 === 1 ? k.pier : ink;
        m.strut(g(.102, h - .103, .144), g(.147, h + .013, .197), .087, 5);
        m.triangle(g(.097, h + .023, .196), g(.154, h + .023, .257), g(.202, h + .023, .182));
      }
    }
  }
}

// Four bevelled red medallions grouped at the western mouth of the lane.
export function marker(k: Street, ink: Members) {
  const f = shift(k.f, -.637, 9.242, .129);
  const { pier: rim, warm } = k;
  raisedBed(k, f, ink);
  for (const [x, y, size] of [[-1.851, 1.483, .971], [-1.071, 2.214, .472],
    [-.736, .911, .732], [-.018, 1.429, .755]]) seal(k, f, ink, x, y, size);
  for (const [x, y, a, b] of [[-1.954, .38, -1.929, 1.19], [-.731, .303, -.734, .753],
    [-1.644, 1.749, -1.117, 2.114], [-1.427, 1.366, -.993, 1.039],
    [-.511, 1.069, -.163, 1.327]]) rim.strut(f(x, y), f(a, b), .178);
  for (const x of [.62, 1.399, 2.123]) rim.strut(f(x, .346), f(x, 1.119), .049);
  for (const y of [.752, 1.059]) box(f, rim, 1.379, y, 0, 2.073, .032, .069);
  k.sign(f, warm, '老太平弄', 1.375, 1.064, .054, 2.057, .419);
  k.sign(f, warm, 'LAOTAIPING ALLEY', 1.374, .752, .054, 2.025, .143);
}
