import { printSign } from './space-bund-chen-square-inscriptions';
import { eastWing } from './space-shanghai-banks31-dongjiadu-gutai-east';
import { eastTop, eastWay } from './space-shanghai-banks31-dongjiadu-gutai-plan';
import { both, jamb } from './space-shanghai-banks31-dongjiadu-wharf';
import { streetBlock, type StreetBlock } from './space-shanghai-banks31-dongjiadu-zhongshan';
import { front, localFace, scaled, sides, type Face, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box, panel, top } from './space-shanghai-raffles-one-kit';
import { sheet } from './space-shanghai-residential';

// No. 969 Zhongshan South Road. OSM supplies three different outlines at
// consecutive heights, with rounded returns above the straight ground plan.
const base = 289656294, middle = 289656297, upper = 289656302;
const roof = 86.4, lobby = 6.4;
const joint = (i: number) => i >= 1 && i <= 3;

function revolvingDoor(k: StreetBlock, f: Face) {
  const { m } = k;
  for (const side of both) {
    box(m.stone, side * 5.849, 2.809, .246, 2.038, 5.823, .662, f);
    for (const x of [4.883, 5.31]) {
      box(m.trim, side * x, 2.263, .522, .237, 4.299, .243, f);
      panel(m.bronze, side * (x + .121), 2.247, .652, .041, 4.226, f);
    }
    panel(m.lamp, side * 3.193, 1.526, .129, 2.991, .112, f);
    jamb(m.iron, f, side * 3.197, .177, 4.177, .134, .177);
  }
  box(m.stone, 0, 5.207, .273, 12.057, 2.084, .66, f);
  box(m.trim, 0, 4.223, .52, 11.166, .239, .285, f);
  printSign(k.g, f, k.font, '谷泰滨江大厦', [0, 5.282, .717], 7.021, .954, m.bronze.material);
  const door = (i: number, y: number, r: number) =>
    f(r * Math.cos(i * Math.PI / 12), y, .146 + r * Math.sin(i * Math.PI / 12));
  for (let j = 0; j < 12; j++) {
    m.door.quad(door(j, .176, 1.66), door(j, 3.864, 1.66), door(j + 1, 3.864, 1.66), door(j + 1, .176, 1.66));
    m.bronze.quad(door(j, 3.862, 1.731), door(j, 4.151, 1.731), door(j + 1, 4.151, 1.731), door(j + 1, 3.862, 1.731));
    if (j % 3 === 0) m.iron.strut(door(j, .147, 1.665), door(j, 3.884, 1.665), .122);
  }
  box(m.trim, 0, 4.124, 1.608, 10.749, .176, 3.237, f);
  for (const x of [-3.136, -1.578, 0, 1.578, 3.136]) box(m.lamp, x, 4.018, 2.471, .163, .076, .143, f);
}

function podium(k: StreetBlock, p: Plan) {
  const { m } = k;
  k.footing(p, .171);
  sides(p, (a, b, i, w) => {
    if (joint(i)) return;
    const e = front(a, b), n = Math.ceil(w / 3.719);
    sheet(m.door, e, .169, lobby, -w / 2, w / 2, 0, 0, 0, n * 2, 2);
    for (let j = 0; j < n; j++) {
      const x = w * (j / n - .5) + .525;
      if (i !== 10 || Math.abs(x) > 6.67)
        jamb(m.stone, e, x, .133, lobby, 1.056, .427);
    }
    panel(m.stone, 0, 5.696, .175, w, 1.422, e);
    if (i === 10) revolvingDoor(k, e);
    else panel(m.bronze, 0, 4.522, .106, w, .158, e);
  });
}

function windows(k: StreetBlock, p: Plan, bottom: number, count: number, zone: number) {
  const { m } = k, hi = bottom + 3.2 * count;
  sides(p, (a, b, i, w) => {
    const f = front(a, b), n = Math.max(1, Math.round(w / 3.586));
    const rounded = (zone === 1 && i >= 6 && i <= 9) || (zone === 2 && i >= 8 && i <= 10);
    const finish = zone === 0 ? m.stone : m.trim;
    const from = zone === 0 && joint(i) ? eastTop : bottom;
    const skipped = Math.round((from - bottom) / 3.2);
    sheet(m.glass, f, from, hi, -w / 2, w / 2, 0, i * 63, zone * 12 + skipped, i * 63 + n * 2, zone * 12 + count);
    const width = rounded ? .191 : Math.min(1.314, w / n * .385);
    for (let j = 0; j <= n; j++) {
      const u = (j / n - .5) * (w - width);
      jamb(finish, f, u, from, hi, width, rounded ? .086 : .217);
    }
    for (let j = skipped; j < count; j++) {
      const y = bottom + j * 3.2;
      panel(finish, 0, y + .593, .125, w, 1.402, f);
      panel(m.roof, 0, y + 1.241, .159, w, .155, f);
    }
  });
  k.slab(scaled(p, 1.019), hi - .318, .317, m.trim);
  k.slab(scaled(p, 1.031), hi - .324, .119, m.roof);
}

function pyramid(k: StreetBlock) {
  const { m } = k;
  const f = localFace(-.935, -.327, -.751);
  const low = roof + 3.865, height = 13.225, half = 10.148;
  box(m.plant, 0, roof + 1.763, 0, 15.483, 3.697, 14.752, f);
  box(m.roof, 0, low - .34, 0, 16.742, .41, 15.993, f);
  top(m.iron, -7.797, 7.797, -7.311, 7.311, low - .108, f);
  const tip = f(0, low + height);
  const p = [f(-half, low, -half), f(half, low, -half), f(half, low, half), f(-half, low, half)];
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % 4];
    m.trim.strut(a, tip, .519);
    m.trim.strut(a, b, .473);
    // Two directions of bars follow the roof slopes. Their intersections
    // remain on the triangular plane, leaving the outline open to the sky.
    for (let j = 1; j < 8; j++) {
      const t = j / 8;
      const x = a[0] + (b[0] - a[0]) * t, z = a[2] + (b[2] - a[2]) * t;
      const point = (end: typeof a, t: number): typeof a =>
        [end[0] + (tip[0] - end[0]) * t, end[1] + height * t, end[2] + (tip[2] - end[2]) * t];
      m.trim.strut([x, low, z], point(a, t), .204);
      m.trim.strut([x, low, z], point(b, 1 - t), .204);
    }
    const root = f(i === 0 || i === 3 ? -6.647 : 6.647, roof, i < 2 ? -6.647 : 6.647);
    m.roof.strut(root, a, .541);
    m.lamp.strut([a[0], a[1] + .461, a[2]], [tip[0], tip[1] + .461, tip[2]], .119, 3);
  }
  box(m.lamp, 0, low + height + .033, 0, .351, .351, .351, f);
}

export const gutaiSite: ShanghaiSite = {
  key: 'dongjiaduGutai', ways: [base, middle, upper, eastWay],
  build(lots, material, font) {
    const k = streetBlock('Gutai Riverside Tower', [227, 4408.2], lots, material, font, 0xd8d5d0);
    const p = k.outline(base);
    eastWing(k, p);
    podium(k, p);
    windows(k, p, lobby, 8, 0);
    windows(k, k.outline(middle), 32, 12, 1);
    windows(k, k.outline(upper), 70.4, 5, 2);
    pyramid(k);
    return k.complete();
  },
};
