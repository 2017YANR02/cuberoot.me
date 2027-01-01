import { front, length, type Face, type Point } from './space-shanghai-block';
import { box, cap, shift } from './space-shanghai-bund-bfc-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { office } from './space-shanghai-banks31-shiliupu-kit';
import { streetArch } from './space-shanghai-banks31-shiliupu-xiaodongmen-arch';
import { arch, disk, historic, type Historic } from './space-shanghai-banks31-shiliupu-xiaodongmen-kit';
import { renjiPlan } from './space-shanghai-banks31-shiliupu-xiaodongmen-plan';

const cornice = renjiPlan.top;
const anchor: Point = [-616.1, 2918.6];

function flourish(k: Historic, f: Face, y: number, size: number) {
  const g = shift(f, 0, .192);
  disk(g, k.trim, y, .044, size * .42, 10);
  for (let i = 0; i < 6; i++) {
    const t = Math.PI / 3 * i;
    const p = (r: number, a: number) => g(size * r * Math.cos(a), y + size * r * Math.sin(a), .079);
    k.relief.quad(p(.13, t), p(.63, t - .448), p(1, t), p(.63, t + .448));
  }
}

function cartouche(k: Historic, f: Face) {
  const { trim, relief } = k;
  // The two street-level views show a blank rectangular panel BELOW
  // a shield and a pair of mirrored foliage scrolls. No tenant name.
  box(f, trim, 0, 14.564, .172, 3.154, .974, .143);
  box(f, trim, 0, 15.44, .169, .847, 1.024, .157);
  const p = (x: number, y: number) => f(x, y, .254);
  relief.quad(p(-.282, 15.514), p(.282, 15.514), p(.327, 15.822), p(-.327, 15.822));
  relief.triangle(p(-.282, 15.514), p(0, 15.349), p(.282, 15.514));
  for (const s of [-1, 1]) {
    box(f, relief, s * 1.002, 15.481, .188, 1.128, .922, .133);
    const point = (x: number, y: number) => f(x * s, y, .272);
    trim.strut(point(.051, 15.113), point(.402, 15.236), .044);
    trim.chain([point(.514, 15.973), point(.763, 15.623), point(1.017, 15.351),
      point(1.454, 15.029)], .072, 5);
    const spiral = (x: number, y: number, radius: number, start: number, dir: number) => {
      const points = Array.from({ length: 11 }, (_, i) => {
        const t = start + dir * .682 * i, r = radius * (1 - .073 * i);
        return point(x + r * Math.cos(t), y + r * Math.sin(t));
      });
      trim.chain(points, .052, 4);
    };
    spiral(1.213, 15.707, .35, -2.153, -1);
    spiral(1.318, 15.271, .198, -1.718, 1);
    spiral(.741, 15.333, .214, .61, -1);
    const flower = shift(f, s * 1.207, .093);
    flourish(k, flower, 15.727, .128);
  }
}

function crown(k: Historic, f: Face, w: number) {
  const { trim, relief, pier } = k;
  // The recessed centre rises past the balusters and ends in a flat
  // tablet. Its lower arris follows an arch over the middle stair light.
  box(f, pier, 0, 13.393, -.098, 5.023, 1.354, .431);
  box(f, relief, 0, 14.307, -.132, 4.456, 1.168, .556);
  box(f, pier, 0, 15.467, -.074, 3.485, 1.281, .469);
  for (const s of [-1, 1]) box(f, trim, s * 1.826, 14.863, .014, .508, .179, .646);
  box(f, trim, 0, 16.128, -.073, 3.884, .229, .696);
  cartouche(k, f);
  arch(f, trim, cornice, .071, 4.513, .943, .318, .214, 20);
  arch(f, relief, cornice, .241, 4.659, 1.027, .131, .168, 20);
  for (const s of [-1, 1]) {
    const end = w * .5 - .355;
    const [l, r] = [2.487, end - .21];
    box(f, trim, s * (l + r) / 2, 13.731, -.053, r - l + .157, .175, .319);
    for (let j = 0; j < 9; j++) {
      const x = s * (l + (j + .5) / 9 * (r - l));
      trim.strut(f(x, 12.877), f(x, 13.674), .099, 5);
      relief.strut(f(x, 13.014), f(x, 13.385), .161, 6);
    }
    for (const x of [end, 2.494]) {
      box(f, pier, x * s, 13.462, -.02, .563, 1.192, .568);
      box(f, trim, x * s, 14.079, -.02, .699, .142, .652);
      box(f, relief, x * s, 14.214, -.019, .376, .168, .457);
    }
    const g = shift(f, s * 1.919, .059);
    disk(g, trim, 15.116, .057, .292);
    arch(g, relief, 15.116, .063, .282, .141, .072, .099, 14, true);
  }
}

function principal(k: Historic, f: Face, w: number) {
  const { trim, relief, plinth } = k;
  for (const s of [-1, 1]) {
    const x = s * w * .329;
    for (const u of [s * (w * .5 - .341), s * 2.375]) {
      cap(f, relief, u, 9.029, .103, .66, 7.536, .241);
      box(f, trim, u, 5.907, .094, .727, .339, .319);
      box(f, trim, u, 12.367, .113, .783, .253, .393);
      flourish(k, shift(f, u, 0), 11.802, .313);
      trim.strut(f(u + s * .194, 6.137, .237), f(u + s * .194, 11.463, .237), .069);
    }
    for (const y of [6.811, 10.043]) {
      k.window(f, x, y, 1.378, y > 8 ? 1.739 : 1.926);
      box(f, relief, x, y - .283, .082, 1.572, .357, .17);
      flourish(k, shift(f, x, -.062), y - .29, .221);
      for (const t of [-1, 1]) box(f, trim, x + t * .488, y - .284, .185, .518, .09, .095);
    }
    k.window(f, s * 1.638, 10.271, .474, 1.135, 1, false);
    k.window(f, s * 1.036, 8.135, .34, 1.103, 1, false);
  }
  k.window(f, 0, 6.698, .879, .997, 2, false);
  k.window(f, 0, 8.104, 1.561, 1.191, 3, false);
  k.window(f, 0, 10.247, .966, 1.123, 2, false);
  box(f, plinth, 0, 8.003, .194, 2.941, .133, .51);
  arch(f, trim, 9.359, .039, 1.61, .378, .142, .238);
  arch(f, relief, 9.411, .131, 1.847, .446, .116, .201);
  arch(f, trim, 5.122, .124, 2.911, .821, .165, .198);
  arch(f, relief, 5.151, .112, 3.129, .903, .071, .233);
  box(f, trim, 0, 5.927, .316, .297, .333, .178);
  k.eaves(f, w, cornice, true);
  crown(k, f, w);
}

function side(k: Historic, f: Face, w: number) {
  for (let i = 0; i < 7; i++) {
    const x = w * ((i + .5) / 7 - .5);
    for (const y of [6.691, 9.925]) {
      k.window(f, x, y, 1.176, 1.908, 2, i > 1);
      if (i === 0 || i > 4) continue;
      box(f, k.roof, x, y + 2.193, .491, 2.163, .1, 1.102);
      for (const s of [-1, 1]) k.dark.strut(f(x + s * .817, y + 1.643, .085), f(x + s * .817, y + 2.168, .882), .052);
    }
    box(f, k.relief, x, cornice + .478, -.058, 2.288, 1.003, .27);
    box(f, k.trim, x, cornice + .997, -.041, 2.36, .122, .292);
  }
  box(f, k.pier, 0, cornice + .351, -.181, w, .693, .247);
  k.eaves(f, w, cornice);
}

function lower(k: Historic, f: Face, w: number, bays: number) {
  // The shop was shuttered after acquisition. Retain the horizontal
  // fluting at street level without attributing the old tenant to it.
  for (let i = 0; i < bays; i++) {
    const x = w * ((i + .5) / bays - .5);
    const h = w / bays * .418;
    sheet(k.plinth, f, .289, 3.717, x - h, x + h, .051);
    for (let j = 0; j < 5; j++) {
      const y = .32 + j * .683;
      sheet(k.frame, f, y, y + .651, x - h, x + h, .066);
    }
    if (bays > 1 && i === Math.floor(bays / 2)) {
      box(f, k.dark, x, 1.537, .095, 1.428, 2.872, .106);
      for (const s of [-1, 1]) {
        box(f, k.roof, x + s * .35, 1.521, .156, .676, 2.709, .098);
        box(f, k.plinth, x + s * .726, 1.528, .113, .086, 2.893, .239);
      }
      box(f, k.trim, x, 3.016, .119, 1.793, .109, .381);
    }
    box(f, k.plinth, x, .152, .071, w / bays - .033, .298, .19);
    box(f, k.relief, x, 4.138, .104, w / bays - .028, .846, .241);
  }
  box(f, k.trim, 0, 4.681, .127, w, .217, .341);
  box(f, k.relief, 0, 5.047, .101, w, .151, .243);
}

export const renji: ShanghaiSite = {
  key: renjiPlan.key, ways: [renjiPlan.way],
  build(lots, material, font) {
    const base = office('Zhonghua Road 5 Renji', anchor, lots, material, font, 0xd9d4c9, 0x4a4844);
    const k = historic(base, 0xc8ac80, 0xe8dfcd);
    const p = renjiPlan.ring(k.outline(renjiPlan.way));
    const [nw, n, e, c, sw] = p;
    k.body(p, cornice);
    const main = front(e, c), towardGate = front(nw, n);
    principal(k, main, length(e, c));
    side(k, towardGate, length(nw, n));
    lower(k, main, length(e, c), 3);
    lower(k, towardGate, length(nw, n), 6);
    lower(k, front(n, e), length(n, e), 1);
    k.party(front(c, sw), length(c, sw), cornice, [1.187, 6.538, 9.778], 6);
    k.party(front(sw, nw), length(sw, nw), cornice, [1.21, 6.652, 9.984], 5);
    const top = shift(main, .812, -9.724);
    box(top, k.pier, 0, 14.126, 0, 5.623, 2.551, 5.457);
    box(top, k.roof, 0, 15.477, 0, 5.984, .181, 5.778);
    for (const x of [-1.351, 1.351]) k.window(shift(top, 0, 2.729), x, 13.727, 1.427, 1.138, 2, false);
    streetArch(k, anchor);
    return k.complete();
  },
};
