import type { Face } from './space-shanghai-block';
import { box, cap } from './space-shanghai-bund-bfc-kit';
import { sheet } from './space-shanghai-residential';
import type { Members } from './space-shanghai-tower-members';
import type { Lane } from './space-shanghai-banks31-shiliupu-lane-kit';

export type Shop = Lane & { screen: Members };

function rolled(k: Shop, f: Face, w: number, i: number) {
  const h = 2.463, a = w / 2;
  const cover = i % 4 === 0 ? k.red : i % 4 === 1 ? k.roof : i % 4 === 2 ? k.screen : k.shutter;
  sheet(cover, f, .138, h + .026, -a, a, .107, 0, 0, w, h);
  const n = 21;
  for (let j = 1; j < n; j++) {
    const y = .138 + (h - .138) * j / n;
    sheet(k.iron, f, y, y + .018, -a, a, .123);
  }
  box(f, k.iron, 0, .223, .149, w + .029, .129, .088);
  box(f, k.iron, 0, 2.443, .137, w + .033, .135, .167);
  for (const s of [-1, 1]) {
    const x = w * s * .317;
    cap(f, k.roof, x, .453, .131, .308, .111, .061);
    k.iron.chain([f(x - .087, .483, .141), f(x - .087, .383, .214),
      f(x + .087, .383, .214), f(x + .087, .483, .141)], .026);
  }
}

function boarded(k: Shop, f: Face, w: number, i: number) {
  const n = Math.max(6, Math.ceil(w / .347)), width = w / n;
  for (let j = 0; j < n; j++) {
    const x = (j - n / 2) * width;
    const panel = i % 2 ? k.stain : (i + j) % 5 ? k.red : k.wood;
    sheet(panel, f, .165, 2.476, x, x + width - .018, .096);
  }
  for (const y of [.581, 1.941]) {
    box(f, i % 2 ? k.red : k.stain, 0, y, .117, w - .062, .143, .078);
    for (const s of [-1, 1]) {
      const x = w * s * .364;
      k.iron.strut(f(x, y, .139), f(x, y, .186), .054, 6);
    }
  }
  box(f, k.iron, .048, 1.17, .128, .314, .136, .098);
  box(f, k.roof, .098, 1.088, .187, .106, .177, .084);
}

export function threshold(k: Shop, f: Face, w: number, i: number, timber: boolean) {
  const a = w / 2;
  k.pavingBlock(f, k.brick, 0, .158, .228, w + .274, .521);
  sheet(k.iron, f, .137, 3.021, -a - .071, a + .071, .054);
  if (i % 5 === 1 || i % 5 === 4) boarded(k, f, w, i);
  else rolled(k, f, w, i);
  const oak = timber ? k.stain : k.iron;
  if (i % 6 === 3) sheet(k.shutter, f, 2.484, 3.02, -a, a, .091);
  else sheet(k.glass, f, 2.484, 3.02, -a, a, .091, 0, 0, w, .532);
  for (const y of [2.51, 3.027]) box(f, oak, 0, y, .142, w + .056, .086, .149);
  for (const s of [-1, 1]) {
    const u = s * (a + .041);
    box(f, oak, u, 1.621, .091, .098, 2.907, .172);
    if (timber) {
      box(f, k.iron, u, .309, .137, .207, .391, .274);
      cap(f, k.red, u, 2.836, .147, .217, .154, .253);
    }
  }
  const panels = Math.ceil(w / .522);
  for (let j = 1; j < panels; j++) {
    const x = j * w / panels - a;
    box(f, oak, x, 2.768, .118, .045, .478, .071);
  }
  if (!timber) return;
  for (let j = 0; j < panels; j++) {
    const x = (j + .5) * w / panels - a, r = w / panels * .319;
    k.stain.chain([f(x, 2.582, .124), f(x - r, 2.741, .124), f(x, 2.953, .124),
      f(x + r, 2.741, .124), f(x, 2.582, .124)], .029);
  }
}
