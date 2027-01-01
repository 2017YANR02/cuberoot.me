import type { Face } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import { sheet } from './space-shanghai-residential';
import type { Members } from './space-shanghai-tower-members';
import { handLetter } from './space-shanghai-banks31-shiliupu-letters';
import { recess } from './space-shanghai-banks31-shiliupu-gongheyuan-kit';
import type { Street } from './space-shanghai-banks31-shiliupu-street-kit';

// The 2026 photograph shows orange bracketed piers, a three-step entrance,
// vertical platform lift and dark framed transom windows.
function entry(k: Street, f: Face, orange: Members, width: number) {
  const { dark, frame, lobby, warm } = k;
  const h = width / 2;
  sheet(lobby, f, .571, 3.668, -h, h, .059, 0, 0, 3, 1);
  for (const x of [-h + .061, 0, h - .061])
    box(f, dark, x, 2.142, .089, .11, 3.136, .122);
  for (const y of [.619, 2.909, 3.68])
    box(f, dark, 0, y, .114, width, .084, .147);
  for (const s of [-1, 1]) {
    box(f, dark, s * h * .711, 3.31, .11, .078, .769, .129);
    frame.strut(f(s * .154, 1.116, .223), f(s * .154, 1.82, .223), .041, 6);
    for (const y of [1.181, 1.78]) frame.strut(f(s * .154, y, .087), f(s * .154, y, .221), .033);
    box(f, orange, s * h * .556, 1.589, .166, .843 * h, .102, .034);
    for (let j = 0; j < 4; j++)
      box(f, warm, s * h * (.267 + .165 * j), 1.59, .191, .108, .039, .028);
    box(f, warm, h * s * .519, 3.728, 1.122, .241, .071, .232);
  }
}

function platform(k: Street, f: Face) {
  const { frame, dark, pier } = k;
  k.pavingBlock(f, dark, 0, .263, -.451, 1.398, 2.274);
  k.pavingBlock(f, frame, 0, .315, -.473, 1.327, 2.116);
  for (const s of [-1, 1]) {
    const x = .627 * s;
    box(f, frame, x, .93, .516, .13, 1.398, .186);
    box(f, dark, x, .763, -.452, .094, .889, 1.947);
    box(f, pier, x, .771, -.455, .109, .802, 1.818);
    box(f, frame, x, 1.228, -.481, .142, .059, 1.956);
  }
  box(f, dark, 0, .978, .568, 1.262, 1.013, .079);
  box(f, frame, 0, .96, .613, 1.184, .933, .072);
  box(f, pier, 0, .962, .656, 1.089, .815, .034);
}

function lettering(k: Street, f: Face, gold: Members, pearl: Members, x: number) {
  for (const [i, word] of ['东', '厢', '荟'].entries()) {
    const u = x + (i - 1) * .965;
    for (const [m, d, v] of [[k.dark, .391, -.022], [gold, .426, .009]] as const) {
      if (word === '东') k.sign(f, m, word, u, 4.271 + v, d, .648, .707);
      else if (word === '厢' || word === '荟') handLetter(m, f, word, u, 4.271 + v, d, .699, .737);
    }
  }
  [...'小东门街道社区综合为老服务中心'].forEach((word, i) => {
    const u = x + 2.541 + i * .283;
    if (word === '社' || word === '门' || word === '为')
      handLetter(pearl, f, word, u, 3.973, .396, .25, .62);
    else k.sign(f, pearl, word, u, 3.973, .396, .241, .237);
  });
}

export function careCentre(k: Street, f: Face, w: number, orange: Members, pearl: Members, gold: Members) {
  const { frame, dark, pier, lobby } = k;
  const h = w / 2, n = 9, step = (w - .448) / n;
  box(f, orange, 0, 4.31, -.822, w + .136, 1.113, 2.341);
  box(f, frame, 0, 4.861, -.799, w + .142, .06, 2.369);
  for (let i = -10; i <= 10; i++)
    box(f, k.pier, w * i / 21, 4.308, .35, .015, 1.107, .013);
  for (let i = 0; i <= n; i++) {
    const u = (i - n / 2) * step;
    k.pavingBlock(f, orange, u, 3.779, -.579, .552, .619);
    orange.strut(f(u, 3.448, -.425), f(u, 3.801, .174), .235);
    if (i === n) break;
    const bay = shift(f, u + step / 2, -recess);
    if (i < 3) entry(k, bay, orange, step);
    else {
      k.pavingBlock(bay, i === 3 ? pier : orange, 0, 1.291, .46, step + .022, 1.36);
      box(bay, pier, 0, 1.284, .656, step + .05, .093, 1.079);
      sheet(lobby, bay, 1.311, 3.749, -step / 2, step / 2, .085, 0, 0, 3, 1);
      for (const s of [-1, 0, 1]) box(bay, dark, s * step * .478, 2.509, .118, .084, 2.399, .149);
      box(bay, dark, 0, 3.167, .122, step, .078, .157);
      box(bay, k.warm, 0, 3.756, 1.146, .914, .061, .189);
    }
  }
  k.pavingBlock(f, pier, 0, .572, -1.171, w, 1.677);
  const stairs = 4 * step - 1.421;
  for (let i = 0; i < 2; i++)
    k.pavingBlock(f, pier, -h + 1.673 + stairs / 2, .436 - i * .138, -.192 + i * .286,
      stairs, .318);
  platform(k, shift(f, .869 - h, 0));
  lettering(k, f, gold, pearl, -h + 2.313 * step);
}
