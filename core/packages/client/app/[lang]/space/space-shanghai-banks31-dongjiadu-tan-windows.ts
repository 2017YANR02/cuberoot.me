import { first, pitch, roof, type House } from './space-shanghai-banks31-dongjiadu-tan-plan';
import { both } from './space-shanghai-banks31-dongjiadu-wharf';
import type { Face } from './space-shanghai-block';
import { box, panel, turn } from './space-shanghai-raffles-one-kit';
import { sheet } from './space-shanghai-residential';
import type { Members } from './space-shanghai-tower-members';

export type Paint = Record<'brick' | 'apron' | 'coping' | 'dark' | 'metal' | 'grille' |
  'glass' | 'green' | 'rail' | 'door' | 'light' | 'ceiling', Members>;

function casement(m: Paint, f: Face, h: House, x: number, w: number, out: number, sill: number) {
  const left = x - w / 2, right = x + w / 2, hi = roof(h), low = first;
  const bays = w > 3.74 ? 4 : w > 1.913 ? 3 : 2;
  sheet(m.glass, f, low, hi, left, right, out, 0, 0, bays, h.levels - 1);
  for (let j = 0; j < h.levels - 1; j++) {
    const y = low + pitch * j;
    panel(m.brick, x, y + sill / 2 - .169, out + .029, w + .02, sill + .369, f);
    if (w > 1.7 && j < 9) panel(m.dark, x, y + sill + .052, out + .043, w + .028, .081, f);
  }
  panel(m.brick, x, hi - .156, out + .036, w + .028, .334, f);
}

// Projecting bays have bronze spandrels and glazed returns, visible
// above Zhonghua Road. The lower sills catch the shadow of the lintel.
// https://img1.soufunimg.com/viewimage/agents/2012_11/11/10/60/34/sh/houseinfo/000162891700/1400x1050.jpg
function bay(m: Paint, f: Face, h: House, x: number, w: number, out: number) {
  const lo = first, hi = roof(h), u = w / 2, a = turn(f, x, 0, 0);
  sheet(m.glass, a, lo, hi, -u, u, out, 0, 0, w < 3.5 ? 3 : 4, h.levels - 1);
  box(m.dark, 0, lo - .088, out / 2, w + .074, .224, out + .073, a);
  box(m.metal, 0, hi - .031, out / 2, w + .127, .195, out + .154, a);
  for (const s of both) {
    const r = turn(a, u * s, out / 2, -s * Math.PI / 2);
    sheet(m.glass, r, lo, hi, -out / 2, out / 2, 0, 0, 0, 1, h.levels - 1);
    panel(m.dark, 0, (hi + lo) / 2, out + .015, .067, hi - lo, turn(a, s * (u - .036), 0, 0));
    for (let j = 0; j < h.levels - 1; j++)
      panel(m.dark, 0, lo + .189 + pitch * j, .01, out + .052, .611, r);
  }
  for (let j = 0; j < h.levels - 1; j++) {
    const y = lo + j * pitch;
    panel(m.dark, 0, y + .189, out + .042, w + .065, .611, a);
    panel(m.apron, 0, y + .239, out + .063, w + .078, .272, a);
    if (j < 7) {
      box(m.metal, 0, y + .48, out + .015, w + .087, .073, .158, a);
      panel(m.dark, 0, y + 2.404, out + .026, w, .058, a);
    }
  }
}

function loggia(m: Paint, f: Face, h: House, x: number, w: number, depth: number, phase: number) {
  const a = turn(f, x, 0, 0), r = w / 2;
  const hi = roof(h);
  sheet(m.green, a, first, hi, -r, r, .115, 0, 0, 4, h.levels - 1);
  for (const s of both) {
    box(m.brick, s * (r + .055), (hi + first) * .5, .133, .193, hi - first, .368, a);
    panel(m.dark, s * r * .54, (hi + first) * .5, .147, .064, hi - first, a);
  }
  box(m.coping, 0, hi - .053, depth / 2, w + .231, .256, depth + .164, a);
  for (let j = 0; j < h.levels - 1; j++) {
    const y = first + pitch * j;
    const t = .147, floor = y + t, rail = floor + 1.096;
    const width = r + .087;
    m.ceiling.quad(a(-width, y - t), a(width, y - t), a(width, y - t, depth), a(-width, y - t, depth));
    m.apron.quad(a(-width, floor, depth), a(width, floor, depth), a(width, floor), a(-width, floor));
    panel(m.brick, 0, y, depth, 2 * width, t * 2, a);
    panel(m.coping, 0, y + .116, depth + .021, 2 * width + .053, .058, a);
    sheet(m.rail, a, floor - .012, rail, -r, r, depth - .061, 0, j, 3, j + 1);
    panel(m.dark, 0, rail, depth, w + .03, .077, a);
    const enclosed = (j * 17 + phase) % 23 < (h.lantern !== undefined ? 17 : 7);
    if (enclosed) sheet(m.glass, a, rail + .027, y + pitch - .129, -r, r, depth - .057, 0, j, 4, j + 1);
    for (const s of both) {
      const end = turn(a, s * width, depth * .5, -s * Math.PI * .5);
      panel(m.brick, 0, y, 0, depth, t * 2, end);
      sheet(m.rail, end, floor, enclosed ? y + pitch - .126 : rail, -.48 * depth, .48 * depth, -.072);
      panel(m.dark, 0, rail, -.045, depth - .013, .077, end);
      if (j < 9 || enclosed)
        panel(m.dark, r * s / 3, (floor + rail) / 2, depth - .039, .045, rail - floor, a);
    }
  }
}

// Long elevations face either the road or the central garden. The
// repeated pair of bays is handed around the nearest stair core.
export function living(m: Paint, f: Face, h: House, span: number, edge: number) {
  if (h.lantern === edge) {
    // A glass-fin roof feature is visible on both sides of the step
    // between the short and tall blocks. Keep its bay clear all the way
    // down the facade rather than covering protruding balconies.
    // https://p6.itc.cn/images01/20220403/2eb7957aafc1452a898e7298aab7ab14.jpeg
    const hi = roof(h);
    box(m.dark, 0, hi / 2 + 1.287, .545, 1.647, hi + 2.819, 1.151, f);
    sheet(m.green, f, first, hi, -.691, .691, 1.147, 0, 0, 2, h.levels - 1);
    for (let j = 0; j < h.levels - 1; j++) {
      panel(m.dark, 0, first + pitch * j + .267, 1.164, 1.422, .533, f);
      panel(m.metal, 0, first + pitch * j + .53, 1.191, 1.427, .081, f);
    }
    for (const s of both) {
      box(m.brick, s * .869, hi / 2 + .596, .809, .19, hi + 1.267, 1.631, f);
      box(m.metal, s * .733, hi + 1.534, 1.239, .088, 3.154, .124, f);
      const w = span / 2 - 1.025;
      living(m, turn(f, s * (1.025 + w / 2), 0, 0), h, w, edge + s);
    }
    sheet(m.rail, f, hi - .136, hi + 2.798, -.732, .732, 1.232, 0, 0, 3, 4);
    for (let j = 0; j <= 5; j++)
      box(m.metal, 0, hi + .539 * j, 1.271, 1.527, .069, .11, f);
    return;
  }
  const count = Math.max(1, Math.round(span / 7.321));
  const w = span / count;
  for (let i = 0; i < count; i++) {
    const a = turn(f, (i + .5) * w - span / 2, 0, 0);
    const code = h.way % 31 + edge * 3 + i * 7;
    const s = (h.faceTowardGarden ? 1 : -1) * ((edge + i) % 2 ? 1 : -1);
    if (w < 5.31) {
      if (code % 2) bay(m, a, h, 0, w - .643, .55);
      else loggia(m, a, h, 0, w - .284, 1.199, code);
      continue;
    }
    const width = w * (h.faceTowardGarden ? .459 : .406);
    const gap = .346, e = width + gap;
    loggia(m, a, h, s * (w * .5 - e * .5), width, 1.351 + (code % 3) * .146, code);
    bay(m, a, h, -s * e * .5, w - e - .434, code % 2 ? .618 : .766);
  }
}

// Typical brick gable: a narrow two-leaf window beside a half-level
// landing, then the wrapped end of a bay facing the living room.
// https://img3.soufunimg.com/viewimage/agents/2013_11/21/M07/08/DB/wKgFqVKNfHGIds8vAAINgs4vkLEAAN13wNvQxUAAg2a010/1400x1050.jpg
export function flank(m: Paint, f: Face, h: House, w: number, s: number) {
  const x = s * w * .013;
  const dark = h.way % 2 === 0;
  casement(m, f, h, x + s * .687, 1.317, .052, .925);
  if (dark) casement(m, f, h, x - s * .651, 1.107, .067, 1.252);
  bay(m, f, h, -s * (w / 2 - 1.308), 2.115, .512);
  for (const j of [3, 9, 15, 21, 27]) {
    if (j >= h.levels - 1) break;
    const y = first + pitch * j;
    box(m.metal, s * (w / 2 - .51), y, .171, .861, .167, .446, f);
  }
}

export function rear(m: Paint, f: Face, h: House, w: number, stair: boolean) {
  if (stair) {
    const x = w * .22;
    casement(m, f, h, x, 1.479, .057, .792);
    const hi = roof(h);
    box(m.apron, -.141, (hi + first) / 2, .047, .299, hi - first, .155, f);
    for (let j = 0; j < h.levels - 1; j++) {
      const y = first + j * pitch + 1.421;
      panel(m.grille, -x, y, .061, 1.102, .276, f);
      if (j > 3 && j % 3 === 1) panel(m.dark, -x, y + .617, .063, 1.047, .054, f);
    }
    return;
  }
  const n = Math.ceil(w / 4.913);
  for (let j = 0; j < n; j++) {
    const x = (j + .5) * w / n - w / 2;
    if (j === 0 && w > 7) bay(m, f, h, x, w / n * .711, .524);
    else casement(m, f, h, x, (j % 2 ? .643 : .531) * w / n, .043, .822 + (j % 2) * .21);
  }
}
