import type { Face } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import type { Street } from './space-shanghai-banks31-shiliupu-street-kit';

export function alleyPlate(k: Street) {
  const f = shift(k.f, -4.037, 10.872, .037);
  const blue = k.add(k.finish('Lane marker enamel', 0x185992, .152, .413, .261));
  const { frame, dark } = k;
  k.pavingBlock(f, dark, 0, .392, 0, .244, .24);
  frame.strut(f(0, .301), f(0, 3.449), .111, 8);
  for (const s of [1, -1]) {
    const side = shift(f, 0, 0, s === 1 ? 0 : Math.PI);
    box(side, frame, 0, 3.175, .076, 1.784, .613, .068);
    box(side, blue, 0, 3.262, .116, 1.771, .405, .041);
    k.sign(side, k.warm, '老太平弄', 0, 3.254, .157, 1.039, .247);
    k.sign(side, dark, 'Laotaiping Alley', 0, 2.962, .126, .866, .101);
    for (const t of [-1, 1]) {
      k.sign(side, k.warm, '209', .704 * t, 3.181, .158, .17, .095);
      k.sign(side, dark, t === s ? 'E' : 'W', .706 * t, 2.962, .123, .079, .098);
    }
    k.sign(side, k.warm, '东', .705 * s, 3.353, .156, .164, .149);
  }
}

function seat(k: Street, f: Face) {
  const { dark, bronze, pier } = k;
  for (const x of [-.781, .727]) {
    k.pavingBlock(f, dark, x, .523, .037, .089, .421);
    box(f, pier, x, .544, 0, .136, .076, .587);
    dark.strut(f(x, .449, -.126), f(x, .971, -.361), .07);
    bronze.strut(f(x, .594, .23), f(x, .817, .193), .063);
    bronze.strut(f(x, .789, .227), f(x, .843, -.347), .112, 6, .063);
  }
  for (let i = 0; i < 5; i++)
    box(f, bronze, 0, .594, (i - 2) * .106, 1.793, .066, .093);
  for (const s of [-1, 1])
    bronze.strut(f(-.91, .889 + s * .057, -.304), f(.91, .889 + s * .057, -.304), .087);
}

export function respite(k: Street) {
  const f = shift(k.f, -2.047, 3.946, Math.PI / 2);
  seat(k, f);
  k.pavingBlock(f, k.dark, -1.63, 1.014, .039, .74, .422);
  for (const s of [-1, 1]) {
    const u = -1.63 + .181 * s;
    box(f, s === 1 ? k.frame : k.hedge, u, .542, .271, .336, .759, .045);
    box(f, k.bronze, u, .777, .299, .229, .093, .041);
    box(f, k.pier, u, .511, .293, .169, .124, .023);
  }
  box(f, k.bronze, -1.629, 1.036, .035, .788, .068, .507);
  const g = shift(k.f, -.752, 13.684, -.026145);
  for (let i = 0; i < 84; i++)
    box(g, k.bronze, 22.203 + .388 * i, .165, -.646, .381, .022, .211);
}
