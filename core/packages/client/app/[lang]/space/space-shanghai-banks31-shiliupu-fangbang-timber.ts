import type { Face } from './space-shanghai-block';
import { box, cap, shift } from './space-shanghai-bund-bfc-kit';
import { sheet } from './space-shanghai-residential';
import type { FangbangHouse } from './space-shanghai-banks31-shiliupu-fangbang-plan';
import { threshold, type Shop } from './space-shanghai-banks31-shiliupu-fangbang-shutter';

function panel(k: Shop, f: Face, w: number, i: number, y: number, gallery: boolean) {
  const a = w / 2, h = y + 2.31;
  const wood = i % 4 === 0 ? k.red : k.stain;
  sheet(k.iron, f, y, h, -a, a, .054);
  const n = Math.max(4, Math.round(w / .457));
  for (let j = 0; j < n; j++) {
    const left = w * (j / n - .5), right = left + w / n;
    const closed = i % 4 === 2 && (j === 0 || j === n - 1);
    const color = closed ? wood : k.glass;
    sheet(color, f, y + .529, h - .056, left + .023, right - .019, .076, 0, 0, w / n, 1.721);
    sheet(wood, f, y + .054, y + .478, left + .023, right - .019, .081);
    sheet(k.red, f, y + .101, y + .426, left + .079, right - .082, .112);
    if (j > 0) box(f, wood, left, y + 1.149, .098, .048, 2.277, .061);
    if (closed) {
      for (let z = .683; z < 2.171; z += .213)
        sheet(k.iron, f, y + z, y + z + .037, left + .052, right - .052, .129);
    }
  }
  for (const l of [.026, .516, 1.821, 2.311]) box(f, wood, 0, y + l, .098, w + .061, .089, .092);
  for (const s of [-1, 1]) box(f, wood, s * a, y + 1.153, .114, .113, 2.408, .148);
  if (!gallery) box(f, k.stain, 0, y - .133, .164, w + .331, .209, .402);
}

function bracket(k: Shop, f: Face, y: number, out: number) {
  const seat = y - .127;
  box(f, k.stain, 0, seat, out / 2, .173, .197, out);
  k.red.strut(f(0, y - .736, .134), f(0, seat - .081, out - .124), .108);
  cap(f, k.stain, 0, seat - .186, .184, .18, .381, .317);
  box(f, k.red, 0, seat + .081, out - .126, .302, .104, .396);
}

function balcony(k: Shop, f: Face, w: number, y: number) {
  box(f, k.stain, 0, y, .424, w, .181, .931);
  box(f, k.iron, 0, y - .058, .893, w + .031, .047, .076);
  const n = Math.round(w / .302);
  for (const dy of [.212, .871, 1.042]) box(f, k.stain, 0, y + dy, .821, w, .071, .104);
  for (let j = 0; j <= n; j++) {
    const u = (j / n - .5) * (w - .081);
    box(f, j % 2 ? k.red : k.stain, u, y + .579, .827, .051, .949, .06);
    if (j % 2 === 1) {
      const d = (w - .081) / n;
      k.stain.strut(f(u - d + .026, y + .214, .812), f(u, y + .85, .812), .055);
      if (j < n) k.stain.strut(f(u, y + .85, .812), f(u + d - .026, y + .214, .812), .055);
    }
  }
  for (const s of [-1, 1]) {
    const x = s * (w / 2 - .051);
    for (const dy of [.212, .871, 1.042]) box(f, k.stain, x, y + dy, .428, .111, .073, .819);
    box(f, k.stain, x, y + .572, .433, .073, .833, .075);
  }
}

export function timber(k: Shop, f: Face, w: number, h: FangbangHouse) {
  const n = h.bays, step = w / n, gallery = h.shop === 'rail';
  const sill = gallery ? 3.759 : 3.961;
  const roof = h.eave, column = h.seed % 2 ? k.stain : k.red;
  const floor = 3.604;
  for (let j = 0; j < n; j++) {
    const g = shift(f, (j + .5 - n / 2) * step, 0);
    threshold(k, g, step - .511, j + h.seed, true);
    panel(k, g, step - .613, j + h.seed, sill, gallery);
    if (roof > 9) panel(k, g, step - .737, j + h.seed + 1, 7.162, false);
    bracket(k, g, roof - .031, .831);
    if (!gallery) bracket(k, g, floor - .102, .576);
    box(g, k.stain, 0, 3.279, .094, step - .114, .399, .21);
    box(g, k.red, 0, 3.259, .171, step - .326, .277, .092);
  }
  for (let j = 0; j <= n; j++) {
    const g = shift(f, (j / n - .5) * (w - .311), 0);
    box(g, column, 0, roof / 2, .087, .243, roof, .324);
    k.pavingBlock(g, k.brick, 0, .437, .141, .332, .371);
    for (const y of [3.032, roof - .636]) cap(g, k.stain, 0, y, .112, .331, .178, .401);
    bracket(k, g, roof - .042, .867);
    if (gallery) bracket(k, g, floor, .903);
  }
  if (gallery) balcony(k, f, w - .071, floor);
  else box(f, k.slate, 0, floor, .239, w + .019, .145, .617);
  if (roof > 9) box(f, column, 0, 6.709, .124, w, .208, .322);
  box(f, k.slate, 0, roof, .403, w + .073, .155, 1.027);
  box(f, column, 0, roof - .091, .882, w + .058, .197, .069);
  const rafters = Math.ceil(w / .399);
  for (let j = 0; j < rafters; j++) {
    const u = ((j + .5) / rafters - .5) * w;
    box(f, k.wood, u, roof - .189, .754, .083, .107, .392);
  }
}
