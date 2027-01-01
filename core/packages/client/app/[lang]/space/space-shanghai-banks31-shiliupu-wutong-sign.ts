import type { Face } from './space-shanghai-block';
import { box } from './space-shanghai-bund-bfc-kit';
import { handStrokes } from './space-shanghai-banks31-shiliupu-letters';
import type { Street } from './space-shanghai-banks31-shiliupu-street-kit';

// The shared house sign font has 路, 西 and 东. Draw only the missing
// parts of the Wutong street plate in its blue field.
const wood = [
  [.553, 8.34, 4.57, 8.34], [2.648, 11.665, 2.648, .572],
  [2.446, 8.246, 1.722, 6.027, .37, 3.909], [2.691, 7.514, 4.361, 5.364],
];
const wu = [
  ...wood, [4.89, 10.917, 11.579, 10.917], [7.25, 10.697, 6.303, 5.696],
  [5.249, 8.326, 10.197, 8.326, 10.197, 5.653], [4.292, 5.643, 11.799, 5.643],
  [5.462, .436, 5.462, 4.033, 10.729, 4.033, 10.729, .458], [5.468, .944, 10.723, .944],
];
const tong = [
  ...wood, [5.062, .562, 5.062, 10.841, 11.346, 10.841, 11.346, 1.116, 10.884, .734, 9.73, .741],
  [6.146, 8.574, 10.28, 8.574], [6.616, 3.079, 6.616, 6.723, 9.785, 6.723, 9.785, 3.299],
  [6.696, 3.693, 9.753, 3.693],
];

export function wutongSign(k: Street, f: Face) {
  const blue = k.add(k.finish('Blue enamel', 0x155389, .192, .445, .097));
  const white = k.add(k.finish('Street lettering', 0xf0ede3, .069, .596, .221));
  const { roof } = k;
  k.pavingBlock(f, roof, 0, .431, 0, .211, .213);
  roof.strut(f(0, .257), f(0, 3.109), .103, 7);
  box(f, roof, 0, 2.989, .059, 2.217, .696, .112);
  box(f, blue, 0, 3.092, .123, 2.181, .449, .069);
  box(f, white, 0, 2.758, .121, 2.179, .21, .071);
  handStrokes(white, f, wu, -.414, 3.103, .164, .313, .512);
  handStrokes(white, f, tong, 0, 3.103, .164, .313, .512);
  k.sign(f, white, '路', .437, 3.103, .165, .307, .294);
  k.sign(f, blue, 'WUTONG RD', 0, 2.762, .165, .878, .118);
  for (const s of [-1, 1]) {
    const x = .909 * s;
    k.sign(f, white, s < 0 ? '西' : '东', x, 3.108, .165, .147, .148);
    k.sign(f, blue, s < 0 ? 'W' : 'E', x, 2.762, .166, s < 0 ? .133 : .087, .116);
  }
}
