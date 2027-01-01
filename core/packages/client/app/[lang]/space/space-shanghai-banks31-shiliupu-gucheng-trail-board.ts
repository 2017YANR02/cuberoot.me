import { box, shift } from './space-shanghai-bund-bfc-kit';
import { sheet } from './space-shanghai-residential';
import { handLetter, handStrokes } from './space-shanghai-banks31-shiliupu-letters';
import type { Street } from './space-shanghai-banks31-shiliupu-street-kit';
import { disk } from './space-shanghai-banks31-shiliupu-xiaodongmen-kit';

const fitness = [
  [[2.818, 11.527, 1.46, 8.032, .231, 6.338], [1.748, 8.202, 1.748, .406],
    [2.886, 9.619, 4.851, 9.619, 3.224, 6.167, 5.029, 6.167, 4.282, 3.126, 2.504, .657],
    [3.008, 4.519, 4.658, 2.326, 6.332, 1.114, 8.727, .751, 11.817, .863],
    [5.818, 10.303, 10.769, 10.303, 10.769, 6.893, 5.686, 6.893], [5.183, 8.588, 11.789, 8.588],
    [5.754, 5.344, 11.192, 5.344], [5.323, 3.841, 11.618, 3.841], [8.132, 11.651, 8.132, 1.862]],
  [[5.561, 11.789, 4.896, 10.409], [2.478, 4.073, 2.478, 10.247, 9.388, 10.247, 9.388, .913, 8.716, .553, 6.739, .741],
    [2.585, 8.188, 9.347, 8.188], [2.668, 6.32, 9.422, 6.32], [.567, 4.045, 9.328, 4.614],
    [11.147, 6.156, 8.671, 3.993, 5.334, 2.246, .636, .723]],
];

// The stainless frame, green map and title follow the park's walking
// trail notice. The small printed rules and the QR codes are omitted.
export function trailBoard(k: Street) {
  const f = shift(k.f, 9.717, 5.953, Math.PI + .317);
  const { frame, dark } = k;
  const enamel = k.add(k.finish('Trail map enamel', 0x26716a, .108, .556, .149));
  const pier = k.add(k.finish('Trail panel', 0xb7c9bd, .309, .527, .101));
  for (const s of [-1, 1]) {
    const x = s * .797;
    frame.strut(f(x, -.367), f(x, 2.017), .077, 8);
    frame.strut(f(x, 1.969), f(x, 2.042), .111, 8);
    box(f, frame, 0, 1.367 + .506 * s, 0, 1.576, .038, .079);
  }
  box(f, pier, 0, 1.367, 0, 1.551, 1.02, .051);
  handLetter(dark, f, '古', -.449, 1.739, .041, .076);
  k.sign(f, dark, '城公园竹海市民', -.125, 1.74, .039, .546, .066);
  fitness.forEach((glyph, j) => handStrokes(dark, f, glyph, .194 + .079 * j, 1.741, .041, .075, .434));
  k.sign(f, dark, '步道', .398, 1.74, .041, .144, .066);
  k.sign(f, dark, '人民路333号', .109, 1.662, .039, .251, .037);
  k.sign(f, dark, '01B-YY003', .533, 1.661, .041, .211, .029);
  const icon = shift(f, -.594, 0);
  disk(icon, enamel, 1.806, .042, .021, 10);
  enamel.chain([icon(-.063, 1.766, .047), icon(-.008, 1.782, .047), icon(.028, 1.718, .047),
    icon(.065, 1.742, .047)], .013, 4);
  enamel.chain([icon(-.066, 1.627, .049), icon(0, 1.731, .049), icon(.057, 1.691, .049),
    icon(.013, 1.632, .049)], .018, 4);
  sheet(frame, f, 1.113, 1.527, .139, .676, .033);
  const park = [[.19, 1.421], [.376, 1.418], [.499, 1.393], [.542, 1.371],
    [.585, 1.308], [.632, 1.18], [.209, 1.186], [.19, 1.421]];
  const point = ([x, y]: number[]) => f(x, y, .061);
  dark.chain(park.map(point), .0083, 4);
  for (let j = 0; j < 15; j++) {
    const p = (i: number) => f(.378 + .139 * Math.cos(i * Math.PI / 7.5),
      1.318 + .066 * Math.sin(i * Math.PI / 7.5), .046);
    enamel.triangle(f(.378, 1.316, .046), p(j), p(j + 1));
  }
  enamel.quad(f(.462, 1.261, .044), f(.391, 1.232, .044), f(.543, 1.203, .044), f(.576, 1.24, .044));
  for (const [a, b, x, y] of [[.241, 1.421, .313, 1.283], [.218, 1.19, .442, 1.404],
    [.313, 1.283, .477, 1.241], [.377, 1.425, .538, 1.478]]) {
    dark.strut(f(a, b, .058), f(x, y, .058), .006, 4);
  }
  disk(shift(f, .313, 0), pier, 1.282, .064, .023, 10);
  for (let i = 0; i < 15; i++) {
    const y = 1.084 + .034 * i;
    const length = .536 + .111 * Math.pow(Math.sin(i * 7.341), 2);
    for (let j = 0; j < 6; j++) {
      const x = -.639 + length * j / 6;
      sheet(i % 4 ? k.roof : dark, f, y, y + .007, x, x + length / 6 - .011, .036);
    }
  }
  for (const s of [-1, 1]) for (let j = 0; j < 3; j++) {
    const w = .388 + s * .119;
    sheet(enamel, f, .959 + .038 * j, .973 + .038 * j, w - .084, w + .084, .041);
  }
}
