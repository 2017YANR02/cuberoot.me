import { front, length, planPoint, type Point } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import { sheet } from './space-shanghai-residential';
import type { Pavilion } from './space-shanghai-banks31-shiliupu-gucheng-kit';
import {
  balconyTop, forecourt, galleryLevel, hall, lookout, room, type Surface,
} from './space-shanghai-banks31-shiliupu-gucheng-levels';
import { foundationBottom } from './space-shanghai-banks31-shiliupu-kit';

export function picture(k: Pavilion, a: Point, b: Point, y: number, top: number, blinds: number[] = [], door = -1) {
  const { dark, frame, pane, pier } = k;
  const f = front(planPoint(k.f, ...a), planPoint(k.f, ...b));
  const w = length(a, b), n = Math.round(w / 1.367);
  const sill = door < 0 ? .186 : .029, h = top - y - sill;
  box(f, pier, 0, y + sill * .5, 0, w, sill, .159);
  box(f, dark, 0, top - .047, 0, w, .094, .104);
  sheet(pane, f, y + sill, top, -w / 2, w / 2, 0, 0, 0, n, 1);
  for (let i = 0; i <= n; i++) {
    const u = w * (i / n - .5);
    const jamb = i === door || i === door + 1;
    box(f, dark, u, top - h / 2, 0, jamb ? .064 : .029, h, .058);
    if (i === n) continue;
    if (blinds.includes(i)) {
      const drop = h * (.579 + .084 * (i % 4)), width = w / n;
      box(f, pier, u + width / 2, top - drop / 2, -.136, width - .041, drop, .022);
      box(f, frame, u + width / 2, top - drop, -.136, width - .025, .053, .046);
    }
    if (i === door) {
      for (const v of [0, .051]) frame.strut(f(u + .197, y + 1.613, .117 - v), f(u + .197, y + .751, .117 - v), .042, 6);
      box(f, dark, u + w / (n * 2), y + 2.357, 0, w / n, .082, .093);
    }
  }
}

export function dining(k: Pavilion, x: number, d: number, y: number, turn: number, light = true) {
  const { pier, dark, timber, red, warm } = k, f = shift(k.f, x, d, turn);
  box(f, timber, 0, y + .755, 0, .879, .067, .768);
  box(f, dark, 0, y + .056, 0, .523, .112, .508);
  dark.strut(f(0, y + .092), f(0, y + .759), .103, 6);
  for (const side of [-1, 1]) {
    const u = side * .678;
    box(f, pier, u, y + .452, 0, .436, .084, .499);
    box(f, timber, u + .201 * side, y + .678, 0, .059, .476, .481);
    for (const a of [-1, 1]) for (const b of [-1, 1]) {
      timber.strut(f(u + a * .201, y, b * .206), f(u + a * .163, y + .453, b * .161), .038);
    }
  }
  if (light) {
    red.strut(f(.227, y + .774, -.116), f(.227, y + 1.021, -.116), .033, 6);
    box(f, warm, .227, y + 1.062, -.116, .169, .112, .156);
  }
}

function shade(k: Pavilion, u: number, d: number) {
  const { pier, timber, dark, f } = k, y = forecourt + 2.371;
  timber.strut(f(u, forecourt, d), f(u, y + .245, d), .081, 6);
  const edge = (i: number, h: number) => f(u + 1.167 * Math.cos(i * Math.PI / 4), h, d + 1.167 * Math.sin(i * Math.PI / 4));
  const peak = f(u, y + .283, d);
  for (let i = 0; i < 8; i++) {
    pier.triangle(peak, edge(i + 1, y), edge(i, y));
    pier.triangle(f(u, y + .249, d), edge(i, y - .036), edge(i + 1, y - .036));
    pier.quad(edge(i, y - .097), edge(i, y), edge(i + 1, y), edge(i + 1, y - .097));
    dark.strut(f(u, y + .206, d), edge(i, y - .052), .022);
  }
}

function porch(k: Pavilion) {
  const { brick, f, pier, dark } = k;
  k.layer(room, brick, room[4] - foundationBottom);
  const g = shift(f, 25.819, room[3], 0);
  // The stone door surround sits behind the first row of red piers.
  box(g, dark, 0, forecourt + 1.212, .035, 1.468, 2.436, .103);
  for (const s of [-1, 1]) {
    box(g, pier, s * .763, forecourt + 1.292, .107, .189, 2.614, .208);
    box(g, brick, s * .758, forecourt + .237, .153, .29, .464, .34);
    box(g, pier, s * .756, forecourt + 2.401, .149, .304, .174, .289);
  }
  box(g, pier, 0, forecourt + 2.617, .164, 1.964, .173, .296);
  box(g, pier, 0, forecourt + 2.793, .164, 2.127, .184, .372);
  box(g, dark, 0, forecourt + 2.688, .316, .919, .218, .101);
  k.layer([24.589, 27.513, 4.399, 12.013, forecourt], k.timber, .354);
}

export function teaRooms(k: Pavilion) {
  const { layer, f, brick, red, timber } = k;
  const top = balconyTop - .661;
  layer([hall[0], hall[1], hall[2], hall[3], forecourt], brick, forecourt - foundationBottom);
  layer([hall[0], hall[1], hall[2] + 2.148, hall[3], top], brick, top - forecourt);
  picture(k, [hall[0], hall[2]], [hall[1], hall[2]], forecourt, top, [0], 2);
  for (const u of [18.081, 24.587]) box(f, brick, u, 1.853, -.798, .177, 3.325, 2.218);
  porch(k);

  const main: Surface = [18.308, 24.844, -5.775, 4.97, balconyTop];
  const wing: Surface = [24.817, 31.431, 3.406, 9.896, balconyTop];
  layer(main, red, .659);
  layer(wing, red, .651);
  const high = lookout - .624, low = galleryLevel - .717;
  picture(k, [18.626, -5.492], [24.056, -5.492], balconyTop, high);
  picture(k, [24.056, -5.492], [24.056, 3.738], balconyTop, high, [2, 3]);
  picture(k, [18.626, .574], [18.626, -5.492], balconyTop, high);
  picture(k, [24.056, 3.738], [31.163, 3.738], balconyTop, low, [0, 3]);
  picture(k, [31.163, 3.738], [31.163, 9.622], balconyTop, low, [2]);
  picture(k, [31.163, 9.622], [24.911, 9.622], balconyTop, low, [0]);
  layer([18.578, 24.163, 4.126, 4.591, high], brick, high - balconyTop);
  layer([24.836, 25.034, 4.435, 9.63, low], brick, low - balconyTop);
  for (const d of [-4.1, -1.553, 1.355]) dining(k, 21.273, d, balconyTop, d * .037);
  dining(k, 19.643, 1.472, balconyTop, Math.PI / 2);
  for (const d of [4.965, 7.4]) for (const u of [26.787, 29.853]) dining(k, u, d, balconyTop, .011 * d);

  const bank: Point[] = [[17.887, -5.861], [24.562, -5.861], [26.133, -5.363], [27.532, -4.171],
    [28.386, -2.821], [28.889, -1.357], [28.889, 4.552], [24.68, 4.552], [24.68, 5.463],
    [17.887, 5.463], [17.887, .342], [14.311, .342], [14.458, -1.226],
    [14.861, -2.748], [15.689, -4.176], [16.779, -5.253]];
  const site = bank.map(p => planPoint(f, ...p));
  k.foundation(site, forecourt - .078, brick);
  k.slab(site, forecourt - .081, .081, timber);
  for (let i = 0; i < 6; i++) k.rail(bank[i], bank[i + 1], forecourt, forecourt, .938);
  for (let i = 11; i < bank.length; i++) k.rail(bank[i], bank[(i + 1) % bank.length], forecourt, forecourt, .938);
  for (const d of [-.984, 1.597]) {
    dining(k, 27.302, d, forecourt, -.094, false);
    shade(k, 27.302, d);
  }
  dining(k, 21.464, -3.487, forecourt, -.274);
}
