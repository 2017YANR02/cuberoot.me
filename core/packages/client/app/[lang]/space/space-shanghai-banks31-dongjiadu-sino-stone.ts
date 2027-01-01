import type { Material } from 'three';
import { both } from './space-shanghai-banks31-dongjiadu-wharf';
import type { block, Face } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { box, panel, turn } from './space-shanghai-raffles-one-kit';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

export type Site = ReturnType<typeof block>;
export type Paint = ReturnType<typeof limestone>;
export function limestone({ g, finish }: Site, warm: boolean) {
  const batch = (m: Material) => new Members(g, m);
  return {
    sand: batch(exteriorFinish(finish('Limestone', warm ? 0xc9aa90 : 0xcebaa5, .056, .708, .087), 'cladding')),
    base: batch(exteriorFinish(finish('Ground ashlar', warm ? 0x9c7965 : 0xa18269, .082, .658, .079), 'cladding')),
    light: batch(finish('Cornice', warm ? 0xe4ceb4 : 0xdfcfbb, .065, .658, .071)),
    slate: batch(finish('Stone reveals', warm ? 0xa28977 : 0xb69c83, .046, .738, .063)),
    dark: batch(finish('Recess', 0x453b38, .076, .764, .057)),
    bronze: batch(finish('Bronze', 0x684b39, .436, .396, .098)),
    gold: batch(finish('Pale brass', 0xbc9461, .551, .371, .094)),
    vent: batch(exteriorFinish(finish('Service louvres', 0x726459, .218, .571, .058), 'louvre')),
    glass: batch(curtain(finish('Window panes', 0x596676, .351, .253, .001), 'apartment')),
    green: batch(curtain(finish('Balcony glazing', 0x546467, .322, .269, .001), 'residence')),
    shop: batch(curtain(finish('Lobby glazing', 0x4a5d60, .393, .223, .002), 'entrance')),
    lamp: batch(finish('Lanterns', 0xffd59a, .121, .393, 1.479)),
  };
}

export function finish(k: Site, m: Paint) {
  for (const batch of Object.values(m)) batch.flush();
  return k.group();
}

// Projecting teeth below the continuous returns are clearest on the
// lower facade over the shop fronts and behind the lobby trees.
// https://www.sunac.com.cn/upload/img/2019-07-16/d487a0a8-ccf4-40f4-886a-387bf8da7347.jpg
export function cornice(m: Paint, f: Face, w: number, y: number, teeth: boolean, extension = .334) {
  const g = turn(f, 0, extension, 0);
  box(m.slate, 0, y - .218, -.164, w + .146, .211, .51, g);
  box(m.light, 0, y - .113, -.092, w + .203, .108, .527, g);
  box(m.base, 0, y - .041, -.052, w + .241, .063, .632, g);
  box(m.light, 0, y + .081, -.115, w + .295, .196, .734, g);
  if (!teeth) return;
  const n = Math.max(1, Math.floor(w / .359));
  panel(m.base, 0, y - .236, .104, w, .135, g);
  for (let i = 0; i < n; i++) {
    const x = ((i + .5) / n - .5) * w;
    box(m.light, x, y - .235, .106, .137, .122, .094, g);
  }
}

// One stretch of stepped stone pilasters shared across upper floors.
// Lower piers have a darker base and narrow block joints in relief.
export function pier(m: Paint, f: Face, x: number, lo: number, hi: number, w: number, depth: number, lower: boolean) {
  const h = hi - lo, y = (lo + hi) / 2;
  box(lower ? m.base : m.sand, x, y, depth * .491, w, h, depth, f);
  panel(lower ? m.slate : m.light, x, y, depth + .013, w - .157, h - .061, f);
  box(m.light, x, hi - .141, depth / 2, w + .142, .139, depth + .156, f);
  box(m.slate, x, lo + .182, depth / 2, w + .084, .297, depth + .109, f);
  if (!lower) return;
  for (let a = lo + .667; a < hi - .289; a += .634)
    panel(m.base, x, a, depth + .039, w - .088, .018, f);
}

export function lantern(m: Paint, f: Face, x: number, y: number, depth: number, small = false) {
  const g = turn(f, x, depth, 0), l = small ? .379 : .608;
  box(m.bronze, 0, y, .048, .157, l * 3.102, .081, g);
  box(m.lamp, 0, y, .171, .21, 2 * l, .22, g);
  for (const s of both) {
    box(m.bronze, 0, y + l * s, .159, .289, .09, .34, g);
    box(m.bronze, .108 * s, y, .284, .023, 2 * l, .019, g);
    for (const t of both)
      m.bronze.strut(g(0, y + s * l, .294), g(t * .104, y, .294), .017);
  }
}

export function lowWindow(m: Paint, f: Face, span: number, y: number, h: number, n: number) {
  const r = span / 2;
  sheet(m.shop, f, y, y + h, -r, r, .058, 0, 0, n, 1);
  for (const s of both) {
    box(m.base, 0, y + h * (.5 + s * .5), .109, span + .202, .158, .294, f);
    box(m.slate, r * s, y + h / 2, .096, .162, h, .259, f);
  }
  for (let i = 1; i < n; i++)
    panel(m.bronze, span * (i / n - .5), y + h / 2, .107, .074, h, f);
  panel(m.bronze, 0, y + h * .771, .111, span, .074, f);
}
