import { box, shift } from './space-shanghai-bund-bfc-kit';
import { dining, picture } from './space-shanghai-banks31-shiliupu-gucheng-cafe';
import type { Pavilion } from './space-shanghai-banks31-shiliupu-gucheng-kit';
import {
  balconyTop, galleryLevel, roundel, westStep, westWalk,
} from './space-shanghai-banks31-shiliupu-gucheng-levels';
import { foundationBottom } from './space-shanghai-banks31-shiliupu-kit';

function brickBay(k: Pavilion) {
  const { f, dark, brick, limestone } = k;
  k.layer(roundel, brick, roundel[4] - foundationBottom);
  const g = shift(f, 17.452, .359, Math.PI);
  const p = (a: number, r: number, d: number) => g(Math.cos(a) * r, 2.417 + Math.sin(a) * r, d);
  const n = 28;
  for (let i = 0; i < n; i++) {
    const a = i * 2 * Math.PI / n, b = (i + 1) * 2 * Math.PI / n;
    const u = p(a, .49, .048), v = p(b, .49, .048);
    dark.triangle(g(0, 2.417, .048), u, v);
    limestone.quad(u, p(a, .584, .072), p(b, .584, .072), v);
    if (i % 2 === 0) limestone.strut(p(a, .529, .073), p(a, .619, .075), .052, 4);
  }
  for (const x of [16.236, 15.06]) {
    box(f, dark, x, 2.433, .356, 1.121, 1.893, .084);
    box(f, limestone, x, 1.479, .29, 1.165, .098, .319);
    box(f, k.lobby, x, 2.428, .305, 1.028, 1.758, .041);
  }
  box(f, limestone, 14.093, 1.052, 1.16, .417, .86, 1.117);
  for (let i = 0; i < 7; i++) box(f, dark, 13.876, .756 + .094 * i, 1.16, .036, .038, .926);
}

function roof(k: Pavilion) {
  const { f, layer, red, timber, rail, limestone, dark } = k;
  const y = galleryLevel, a = westWalk.a[0], b = westStep.b[0];
  layer([a, b, .054, 7.622, y - .063], red, .621);
  layer([a, b, .054, .739, y], timber, .071);
  layer([a, b, 4.413, 7.622, y], timber, .071);
  layer([a, b, .739, 4.413, y], limestone, .074);
  // The grey stone centre stays on the same line as the garden walk.
  // Raised edges on either side flank the four steps to the lookout.
  for (const s of [-1, 1]) {
    const d = 2.576 + s * (westWalk.width / 2 - .112);
    const w = westStep.a[0];
    box(f, limestone, w / 2, y + .094, d, w, .251, .259);
    rail([0, d], [w, d], y);
  }
  rail([.116, .171], [17.611, .171], y);
  rail([.116, 7.499], [17.579, 7.499], y);
  rail([.123, 4.451], [.123, 7.478], y);
  for (let i = 1; i < 10; i++) {
    const x = b * i / 10;
    box(f, dark, x, y - .364, .05, .019, .569, .012);
    box(f, red, x, y - .696, 3.89, .192, .141, 7.438);
  }
}

export function westGallery(k: Pavilion) {
  const { f, layer, dark, warm } = k;
  const high = galleryLevel - .69, low = balconyTop;
  brickBay(k);
  roof(k);
  layer([.34, 18.349, .269, 7.261, low], k.red, .656);
  picture(k, [.783, .574], [18.626, .574], low, high, [0, 3, 8]);
  picture(k, [17.946, 6.952], [.783, 6.952], low, high, [1, 4, 11]);
  picture(k, [.783, 6.952], [.783, .574], low, high, [0]);
  for (let i = 0; i < 6; i++) {
    const x = 2.283 + i * 2.812;
    for (const d of [1.662, 5.637]) {
      dining(k, x, d, low, (d - 3.76) * .05);
      dark.strut(f(x, high, d), f(x, 6.013, d), .021);
      box(f, warm, x, 6.013, d, .298, .077, .229);
    }
  }
}
