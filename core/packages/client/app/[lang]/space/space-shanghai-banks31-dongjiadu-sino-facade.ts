import { eaves, first, pitch, type Mansion } from './space-shanghai-banks31-dongjiadu-sino-plan';
import { cornice, lowWindow, pier, type Paint } from './space-shanghai-banks31-dongjiadu-sino-stone';
import { both, jamb } from './space-shanghai-banks31-dongjiadu-wharf';
import type { Face } from './space-shanghai-block';
import { box, panel, top, turn } from './space-shanghai-raffles-one-kit';
import { sheet } from './space-shanghai-residential';

// Behind the narrow returns, the two north cores share an open centre
// stack. Balconies have stone parapets, dark upper rails and full-depth
// slab returns. Alternate openings on the flanks stay flush.
// https://imgwcs2.soufunimg.com/viewimage/house/2019_04/05/f16ba0ca-75ad-4f65-bd7b-e49155c76c16/1400x1050.jpg
type Options = {
  count: number; balconies: number[]; depth: number; hero?: boolean;
  dark?: boolean; centre?: boolean; abuts?: boolean;
};
const brow = 2.686, ledge = .602;
function loggia(m: Paint, f: Face, y: number, w: number, depth: number, lower: boolean, internal: boolean) {
  const r = w / 2, d = depth + .031;
  panel(m.dark, 0, y + 1.551, .042, w, 2.847, f);
  if (!internal || lower) sheet(m.green, f, y + .215, y + brow, -r * .874, r * .874, .052, 0, 0, 2, 1);
  top(m.slate, -r, r, .031, d, y + .159, f);
  panel(lower ? m.slate : m.sand, 0, y + .418, d, w, .811, f);
  top(m.light, -r, r, d - .156, d + .017, y + .823, f);
  panel(m.bronze, 0, y + 1.078, d - .039, w, .059, f);
  m.dark.quad(f(-r, y + 2.947, .067), f(r, y + 2.947, .067),
    f(r, y + 2.947, d), f(-r, y + 2.947, d));
  if (lower) {
    for (let i = -3; i <= 3; i++)
      panel(m.bronze, i * w / 8, y + .962, d - .037, .029, .283, f);
    box(m.light, 0, y + .788, d, w + .108, .081, .146, f);
  }
}

function windowBay(m: Paint, f: Face, y: number, w: number, id: number, floor: number, hero: boolean) {
  const light = (id * 17 + floor * 7) % 13;
  const depth = hero ? .103 : .077;
  sheet(light < 2 ? m.green : m.glass, f, y + ledge, y + brow, -w / 2, w / 2, depth, id, floor, id + 1, floor + 1);
  if (w > 1.571) panel(m.bronze, 0, y + (ledge + brow) / 2, depth + .028, .053, brow - ledge, f);
  if (hero || floor < 4) panel(m.bronze, 0, y + 2.236, depth + .033, w, .048, f);
  if (hero && floor < 7) {
    box(m.light, 0, y + .587, depth + .032, w + .235, .089, .251, f);
    panel(m.slate, 0, y + .316, depth, w - .231, .321, f);
  }
}

// The limestone bands run over two or three floors, while party walls
// and elevator stacks retain the full module height between the bands.
function ribbon(m: Paint, f: Face, width: number, t: Mansion, opts: Options) {
  const { count, depth, hero, centre, dark, balconies } = opts;
  const r = width / 2, step = width / count, h = eaves(t), base = first + 2 * pitch;
  const post = Math.min(.982, step * (hero ? .249 : .231));
  for (let j = 0; j <= count; j++) {
    const x = step * j - r;
    const heavy = j === 0 || j === count || j % 3 === 0;
    const w = post * (heavy ? 1.222 : .931);
    if ((j === 0 || j === count) && opts.abuts) continue;
    jamb(dark ? m.slate : m.sand, f, x, first, h - .127, w, depth + (heavy ? .018 : 0));
    if (heavy) {
      panel(m.light, x, (base + h) / 2, depth + .041, w * .631, h - base, f);
      box(m.light, x, h - .614, depth, w + .132, .257, .166, f);
    }
    panel(m.base, x, (base + first) / 2, depth + .048, w - .077, base - first, f);
  }
  for (let j = 0; j < count; j++) {
    const f1 = turn(f, (j + .5) * step - r, 0, 0);
    const balcony = balconies.includes(j), span = step - post * .829;
    for (let n = 1; n < t.floors; n++) {
      const y = first + (n - 1) * pitch;
      if (balcony) loggia(m, f1, y, span, depth - .065, n < 4, !!centre);
      else windowBay(m, f1, y, span - .178, j, n, !!hero);
      if (n === 1 || (n === 3 && hero))
        box(m.slate, 0, y + 2.826, depth * .477, span, .236, depth * .969, f1);
    }
  }
  for (let n = 5; n < t.floors - 1; n += 3) {
    const y = first + (n - 1) * pitch;
    box(m.slate, 0, y - .074, depth * .478, width + .135, .215, depth + .273, f);
    if (hero || n === 5)
      box(m.light, 0, y + .063, depth * .477, width + .241, .113, depth + .341, f);
  }
  cornice(m, f, width, base, !!hero, depth - .079);
}

function flank(m: Paint, f: Face, w: number, t: Mansion) {
  const h = eaves(t), r = w / 2, mid = w - 2 * 5.416;
  for (const s of both) {
    const g = turn(f, s * (r - 2.708), 0, 0);
    ribbon(m, g, 5.416, t, { count: 2, balconies: [], depth: .213, dark: true });
    lowWindow(m, g, 2.286, .914, 2.482, 2);
  }
  const n = Math.floor(mid / 2.132);
  for (let j = 0; j < n; j++) {
    const x = mid * ((j + .5) / n - .5);
    panel(m.slate, x, (h + first) / 2, .028, .033, h - first, f);
  }
  for (let j = 3; j < t.floors; j += 3)
    box(m.slate, 0, first + (j - 1) * pitch, .082, mid + .188, .192, .211, f);
  box(m.base, 0, 1.053, .087, mid, 2.064, .207, f);
  for (const s of both) {
    const x = s * (mid / 2 - .404);
    pier(m, f, x, .064, first - .161, .713, .352, true);
    panel(m.vent, s * 1.323, 1.459, .245, 1.909, 1.068, f);
  }
}

// North entry volumes project out from the apartments. Keep their
// bedrooms and the narrow utility windows around the lift distinct.
export function upper(m: Paint, f: Face, w: number, i: number, t: Mansion) {
  const twin = t.cores.length === 2;
  if (t.flank.includes(i)) {
    flank(m, f, w, t);
    return;
  }
  if (i === t.south) {
    if (!twin) {
      ribbon(m, f, w, t, { count: t.outer, balconies: t.balcony, hero: true, depth: .679 });
      return;
    }
    const mid = Math.min(9.568, w * .174), wing = (w - mid) / 2;
    ribbon(m, f, mid, t, { count: 3, balconies: [1], depth: .478, centre: true, dark: true, abuts: true });
    for (const s of both) {
      const g = turn(f, s * (wing + mid) / 2, 0, 0);
      const balconies = t.balcony.map(j => s < 0 ? j : t.outer - 1 - j);
      ribbon(m, g, wing, t, { count: t.outer, balconies, depth: .724, hero: true });
    }
    return;
  }
  if (t.cores.includes(i)) {
    ribbon(m, f, w, t, { count: 6, balconies: [1, 4], depth: .571, hero: true });
  } else if (twin && i === 3) {
    ribbon(m, f, w, t, { count: 3, balconies: [1], depth: .409, centre: true, dark: true });
  } else if (w > 4.24) {
    ribbon(m, f, w, t, { count: Math.round(w / 2.54), balconies: [], depth: .223 });
  } else if (w > 2.192) {
    const h = eaves(t);
    const w1 = Math.min(1.041, w * .453);
    for (let n = 1; n < t.floors; n++) {
      const y = first + (n - 1) * pitch;
      panel(m.vent, 0, y + 1.697, .051, w1, 1.657, f);
    }
    box(m.base, 0, h - .548, .054, w + .086, .174, .133, f);
  }
}
