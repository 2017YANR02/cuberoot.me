import { front, length, planPoint, type Face, type Plan, type Point } from './space-shanghai-block';
import { box, cap, shift } from './space-shanghai-bund-bfc-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { office } from './space-shanghai-banks31-shiliupu-kit';
import { arch, disk, historic, tympanum, type Historic } from './space-shanghai-banks31-shiliupu-xiaodongmen-kit';
import { bankPlan } from './space-shanghai-banks31-shiliupu-xiaodongmen-plan';
import { order } from './space-shanghai-banks31-shiliupu-xiaodongmen-order';

const anchor: Point = [-623.1, 2890.6];
const roof = bankPlan.top;

function lantern(k: Historic, f: Face) {
  const { relief, trim } = k;
  const g = shift(f, 0, -1.373);
  // The open bays expose the sky between the column shafts.
  const ring = (r: number): Plan => Array.from({ length: 8 }, (_, i) => {
    const t = Math.PI * (.125 + i / 4);
    return planPoint(g, r * Math.cos(t), r * Math.sin(t));
  });
  k.slab(ring(1.737), 16.146, .681, k.pier);
  k.slab(ring(1.821), 16.739, .217, trim);
  k.slab(ring(1.667), 16.936, .16, relief);
  for (const [x, z] of ring(1.344)) {
    trim.strut([x, 17.063, z], [x, 17.287, z], .528, 8);
    relief.strut([x, 17.273, z], [x, 18.319, z], .317, 10);
    trim.strut([x, 18.287, z], [x, 18.53, z], .418, 8);
    relief.strut([x, 18.487, z], [x, 18.626, z], .564, 8);
  }
  k.slab(ring(1.658), 18.594, .155, k.pier);
  k.slab(ring(1.738), 18.708, .214, trim);
  k.slab(ring(1.82), 18.903, .138, relief);
  const p = (i: number, a: number) => {
    const t = Math.PI * i / 8, r = 1.691 * Math.cos(a);
    return g(Math.cos(t) * r, 19.029 + .756 * Math.sin(a), Math.sin(t) * r);
  };
  for (let i = 0; i < 16; i++) {
    for (let j = 0; j < 4; j++) {
      const a = Math.PI * .1 * j, b = a + Math.PI * .1;
      k.pier.quad(p(i, a), p(i, b), p(i + 1, b), p(i + 1, a));
    }
    trim.triangle(p(i, Math.PI * .4), g(0, 19.79), p(i + 1, Math.PI * .4));
  }
  for (const t of [0, 1, 2, 3]) {
    const h = shift(g, 0, 0, t * Math.PI / 2);
    tympanum(shift(h, 0, 1.407), k.pier, 18.944, 1.728, .656, .113);
    arch(h, relief, 19.021, 1.412, 1.538, .527, .14, .176);
  }
}

function bevel(k: Historic, f: Face, w: number) {
  const { trim, relief, plinth, sash, gold } = k;
  // A 2022 view after the tenant moved out shows the oculus and small
  // sash below the crest. Do not put the former vertical sign over them.
  for (const s of [-1, 1]) {
    const x = s * (w / 2 - .141);
    cap(f, relief, x, 8.264, .125, .366, 16.289, .291);
    for (let i = 1; i < 17; i++) sheet(plinth, f, i * .76, i * .76 + .022, x - .182, x + .182, .273);
    box(f, trim, x, 13.606, .185, .529, .228, .398);
    box(f, trim, x, 16.287, .196, .5, .256, .414);
  }
  for (let i = 0; i < 7; i++) box(f, k.pier, 0, .127 + .672 * i, .043, w - .577, .646, .16);
  box(f, plinth, 0, .077, .137, w, .672, .292);
  box(f, trim, 0, 4.648, .119, w + .032, .358, .328);
  box(f, relief, 0, 4.938, .169, w + .132, .166, .512);
  k.window(f, 0, 6.392, 1.459, 2.305, 2);
  arch(f, trim, 8.991, .059, 1.566, .424, .173, .173);
  disk(f, k.glass, 10.811, .071, .739, 24);
  arch(f, sash, 10.811, .066, 1.415, .707, .107, .073, 24, true);
  arch(f, trim, 10.811, .041, 1.584, .791, .174, .152, 24, true);
  for (const s of [-1, 1]) {
    const g = shift(f, .959 * s, .131);
    disk(g, trim, 11.716, .048, .216);
    arch(g, relief, 11.716, .061, .237, .119, .076, .067, 12, true);
    box(g, relief, 0, 11.273, .039, .179, .518, .151);
  }
  box(f, trim, 0, 11.847, .061, 1.979, .096, .259);
  k.eaves(f, w, 13.449, true);
  k.sign(f, gold, '1783', 0, 13.891, .095, 1.398, .392);
  box(f, trim, 0, 14.225, .111, w, .117, .284);
  arch(f, trim, 15.361, .109, 2.331, .944, .164, .124, 20);
  disk(f, sash, 15.336, .128, .781, 24);
  arch(f, relief, 15.336, .117, 1.51, .755, .134, .149, 24, true);
  arch(f, gold, 15.336, .128, 1.261, .63, .031, .035, 24, true);
  // The remnant seal is shown as a small relief with a radiating border.
  for (const y of [15.098, 15.218, 15.398, 15.573]) {
    const w = y > 15.5 ? .336 : .666;
    box(f, gold, 0, y, .16, w, .049, .047);
  }
  for (const u of [-.287, 0, .287]) box(f, gold, u, 15.296, .179, .062, .533, .041);
  box(f, gold, 0, 14.987, .159, .914, .074, .052);
  box(f, gold, 0, 15.665, .156, .192, .137, .036);
  box(f, k.pier, 0, 16.42, -.914, w + .014, .598, 2.081);
  lantern(k, f);
}

function service(k: Historic, f: Face) {
  const g = shift(f, -2.415, -9.735);
  box(g, k.pier, 0, roof + .725, 0, 6.493, 1.412, 3.417);
  box(g, k.roof, 0, roof + 1.518, 0, 6.919, .178, 3.721);
  box(g, k.trim, 0, roof + 1.376, 0, 6.623, .151, 3.51);
  for (const x of [-2.142, 0, 2.142]) {
    sheet(k.dark, g, 16.653, 17.214, x - .734, x + .734, 1.727);
    for (let j = 0; j < 4; j++) {
      const y = 16.693 + j * .141;
      sheet(k.roof, g, y, y + .062, x - .749, x + .749, 1.749);
    }
  }
}

export const nanshiBank: ShanghaiSite = {
  key: bankPlan.key, ways: [bankPlan.way],
  build(lots, material, font) {
    const base = office('Renmin Road 1 Nanshi branch', anchor, lots, material, font, 0xcfc8b9, 0x474644);
    const k = historic(base, 0xbea37b, 0xe1d9c6);
    const p = bankPlan.ring(k.outline(bankPlan.way));
    const [sw, , , , c, east, south] = p;
    const back = p.slice(0, 5);
    k.body(p, roof);
    const street = front(south, sw);
    order(k, street, length(south, sw), true);
    order(k, front(c, east), length(c, east), false);
    bevel(k, front(east, south), length(east, south));
    for (let i = 1; i < back.length; i++) {
      const u = back[i - 1], v = back[i];
      k.party(front(u, v), length(u, v), roof, [1.29, 6.316, 10.263, 13.607], Math.round(length(u, v) / 3.428));
    }
    service(k, street);
    return k.complete();
  },
};
