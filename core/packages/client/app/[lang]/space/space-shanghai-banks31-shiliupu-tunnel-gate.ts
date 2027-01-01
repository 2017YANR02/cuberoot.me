import type { Face } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import { exteriorFinish } from './space-shanghai-finishes';
import type { Members } from './space-shanghai-tower-members';
import { handLetter } from './space-shanghai-banks31-shiliupu-letters';
import { foot, type Street } from './space-shanghai-banks31-shiliupu-street-kit';

function inscription(k: Street, f: Face, material: Members, relief: number, offset: number) {
  for (const [s, u, h, span] of [['上海隧道科技馆', .227, 1.969, .529], ['复兴东路隧道管理中心', .013, 1.266, .398]] as const) {
    [...s].forEach((ch, i) => {
      const x = u + (i - (s.length - 1) / 2) * span + offset;
      const y = h - offset, size = span * .752;
      if (ch === '科' || ch === '技' || ch === '兴' || ch === '管')
        handLetter(material, f, ch, x, y, relief, size, ch === '管' ? .437 : .465);
      else k.sign(f, material, ch, x, y, relief, size * .953, size);
    });
  }
}

function polishedGranite(k: Street, f: Face) {
  const { dark, pier } = k;
  const stone = k.add(exteriorFinish(k.finish('Red granite', 0x865043, .163, .318, .053), 'cladding'));
  const letter = k.add(k.finish('Brushed steel', 0xe3d7c3, .587, .329, .172));
  k.pavingBlock(f, stone, 0, 2.421, 0, 4.849, .311);
  for (let i = 0; i < 3; i++) {
    const y = .536 + i * .747;
    for (let j = -2; j <= 2; j++)
      box(f, stone, j * .961, y, .182, .953, .738, .098);
  }
  for (const y of [.911, 1.657])
    box(f, pier, 0, y, .203, 4.825, .011, .023);
  inscription(k, f, dark, .248, .022);
  inscription(k, f, letter, .281, 0);
  box(f, dark, -2.121, 2.198, .237, .487, .331, .069);
  box(f, letter, -2.121, 2.198, .281, .456, .307, .054);
  k.sign(f, dark, '268', -2.121, 2.249, .32, .257, .111);
  k.sign(f, dark, '中华路', -2.121, 2.114, .321, .369, .091);
  k.pavingBlock(f, pier, 2.684, 2.786, .079, .557, .643);
  k.pavingBlock(f, pier, 3.738, 2.397, .279, 1.736, .397);
  box(f, pier, 3.786, 2.446, .282, 1.778, .148, .533);
  box(f, pier, 2.684, 2.809, .076, .742, .131, .844);
  box(f, dark, 2.684, 2.695, .066, .589, .068, .701);
  box(f, pier, 2.684, .411, .077, .666, .529, .764);
}

function drive(k: Street, f: Face) {
  const { frame, dark, pier } = k;
  const a = shift(f, -11.262, .038);
  const post = (u: number, w: number) => {
    k.pavingBlock(a, frame, u, 2.373, 0, w, .458);
    box(a, dark, u, .203, 0, w + .076, .211, .557);
    box(a, frame, u, 2.381, 0, w + .056, .079, .518);
    box(a, dark, u, 1.439, .228, w * .612, .491, .059);
    box(a, k.warm, u, 1.533, .269, w * .429, .055, .082);
  };
  post(0, .362);
  post(8.638, .279);
  for (let i = 0; i < 7; i++) {
    const u = .246 + i * .249;
    box(a, dark, u, .284, 0, .134, .268, .543);
    for (const s of [-1, 1]) {
      frame.strut(a(u, .353, s * .241), a(u, 1.629, s * .133), .037);
      if (i === 6) continue;
      for (const side of [-1, 1]) {
        const depth = .121 * side;
        frame.strut(a(u, 1.069 + s * .584, depth), a(u + .249, 1.069 - s * .584, depth), .039);
      }
    }
    frame.strut(a(u, 1.626, -.135), a(u, 1.626, .135), .036);
  }
  box(a, dark, 1.921, .911, 0, .32, 1.458, .521);
  box(a, frame, 1.921, 1.402, .254, .261, .326, .054);
  box(a, k.warm, 1.921, 1.604, .268, .219, .054, .069);
  for (const x of [2.113, 7.954]) {
    const p = shift(a, x, 1.632);
    k.pavingBlock(p, dark, 0, .294, 0, .362, .37);
    frame.strut(p(0, .28), p(0, 1.056), .174, 10);
    pier.strut(p(0, .884), p(0, .966), .181, 10);
    box(p, dark, 0, 1.068, 0, .158, .044, .161);
  }
  box(a, dark, 4.375, foot + .012, -.761, 8.459, .023, .257);
  for (let i = 0; i < 57; i++)
    box(a, frame, .264 + i * .146, foot + .029, -.761, .037, .026, .262);
}

function pavers(k: Street, f: Face) {
  const { roof, dark } = k;
  for (let j = 0; j < 7; j++) {
    const z = .502 + .341 * j;
    for (let i = 0; i < 10; i++) {
      const x = -2.273 + .557 * i - .276 * (j % 2);
      box(f, roof, x, foot + .009, z, .548, .022, .334);
    }
    box(f, dark, -2.919, foot + .026, z, .139, .063, .333);
  }
}

export function tunnelGate(k: Street) {
  const f = shift(k.f, -17.124, -41.773, Math.PI / 2);
  polishedGranite(k, f);
  drive(k, f);
  pavers(k, f);
}
