import { front, length, type Face } from './space-shanghai-block';
import { both, jamb, type Wharf } from './space-shanghai-banks31-dongjiadu-wharf';
import { box, panel, turn } from './space-shanghai-raffles-one-kit';
import { sheet } from './space-shanghai-residential';
import type { Members } from './space-shanghai-tower-members';

// Arch-Exist, The Cool Docks: the pool frontage has arched end windows and
// timber doors. On the plaza side the flanking bays carry balconies and a
// pair of illuminated round-crested gables. See the plates 18, 23 and 26.
const pi = Math.PI;
export function arc(m: Members, f: Face, x: number, y: number, z: number,
  r: number, h: number, thickness: number, segments: number, sweep = pi) {
  const pt = (j: number, offset: number) =>
    f(x + (r + offset) * Math.cos(sweep * j / segments), y + (h + offset) * Math.sin(sweep * j / segments), z);
  for (let i = 0; i < segments; i++)
    m.quad(pt(i, 0), pt(i, thickness), pt(i + 1, thickness), pt(i + 1, 0));
}

function portal(m: Wharf['m'], e: Face, pool: boolean) {
  box(m.pale, 0, .261, .201, 3.43, .249, .468, e);
  if (pool) {
    for (const side of both) {
      const x = side * .414;
      box(m.wood, x, 1.83, .1, .813, 2.91, .147, e);
      for (const y of [.861, 2.51])
        box(m.wood, x, y, .19, .695, .796, .069, e);
      for (const y of [1.03, 2.44]) panel(m.iron, side * .744, y, .241, .28, .081, e);
      for (const y of [.562, 1.186, 2.199, 2.812]) panel(m.bronze, x, y, .231, .576, .027, e);
      arc(m.bronze, e, side * .178, 1.69, .236, .074, .092, .036, 10, 2 * pi);
    }
  } else {
    sheet(m.shop, e, .394, 3.26, -.844, .844, .158, 1, 0, 3, 1);
    panel(m.iron, 0, 1.816, .194, .084, 2.84, e);
    panel(m.iron, 0, 2.89, .194, 1.706, .073, e);
  }
  for (const side of both) {
    const x = side * 1.294;
    jamb(m.iron, e, side * .87, .314, 3.31, .103, .202);
    jamb(m.ochre, e, x, .351, 3.534, .731, .284);
    box(m.pale, x, .703, .21, .768, .671, .385, e);
    for (const y of [1.113, 3.098])
      panel(m.pale, x, y, .303, .561, .335, e);
    box(m.pale, x, 3.39, .2, .812, .156, .36, e);
    panel(m.ochre, x, 4.37, .433, .376, .766, e);
  }
  box(m.pale, 0, 4.27, .154, 3.36, 1.43, .519, e);
  box(m.ochre, 0, 4.307, .398, 1.565, .539, .147, e);
  box(m.pale, 0, 3.554, .289, 3.479, .194, .506, e);
  panel(m.light, 0, 3.489, .547, 3.277, .049, e);
  box(m.pale, 0, 5.077, .184, 3.472, .188, .683, e);
  // Tympanum, carved scrolls and a central rosette above the door.
  const infill = (i: number) => e(1.195 * Math.cos(i * pi / 14), 5.1 + .621 * Math.sin(i * pi / 14), .19);
  for (let i = 0; i < 14; i++) m.ochre.triangle(e(0, 5.1, .19), infill(i), infill(i + 1));
  for (const x of [-.476, 0, .476]) {
    const y = 4.306, w = x === 0 ? .242 : .18;
    m.pale.quad(e(x - w, y, .481), e(x, y - .19, .481), e(x + w, y, .481), e(x, y + .19, .481));
  }
  arc(m.pale, e, 0, 5.1, .361, 1.155, .597, .169, 14);
  arc(m.light, e, 0, 5.1, .369, 1.083, .524, .065, 14);
  for (const side of both) {
    arc(m.pale, e, .52 * side, 5.244, .271, .177, .118, .069, 8);
    arc(m.ochre, e, 1.464 * side, 5.199, .277, .172, .13, .091, 9, 2 * pi);
  }
  arc(m.bronze, e, 0, 5.4, .294, .093, .115, .098, 10, 2 * pi);
}

function roundWindow(m: Wharf['m'], f: Face) {
  const r = 1.118, y = 3.444, d = .092;
  sheet(m.shop, f, .294, y, -r, r, d, 0, 0, 2, 1);
  const pt = (i: number) => f(r * Math.cos(i * pi / 14), y + r * Math.sin(i * pi / 14), d);
  for (let i = 0; i < 14; i++) m.shop.triangle(f(0, y, d), pt(i), pt(i + 1), 1, 1, 1 + Math.cos(i * pi / 14),
    1 + .35 * Math.sin(i * pi / 14), 1 + Math.cos((i + 1) * pi / 14), 1 + .35 * Math.sin((i + 1) * pi / 14));
  arc(m.iron, f, 0, y, .118, r, r, .102, 14);
  arc(m.pale, f, 0, y, .157, r + .1, r + .1, .146, 14);
  for (const side of both) {
    jamb(m.pale, f, side * (r + .18), .26, y, .157, .168);
    box(m.iron, side * 1.694, 3.071, .164, .186, .344, .254, f);
    panel(m.light, side * 1.694, 3.067, .303, .127, .253, f);
  }
  for (const h of [1.876, y]) panel(m.iron, 0, h, .121, r * 2, .072, f);
  panel(m.iron, 0, 2.395, .119, .072, 4.147, f);
  box(m.pale, 0, 5.598, .111, 4.349, .249, .586, f);
  panel(m.light, 0, 5.474, .429, 4.314, .047, f);
}

function crest(m: Wharf['m'], f: Face, w: number, base: number) {
  const half = w / 2, h = base + 1.297;
  const tip = (i: number) => f(.598 * Math.cos(pi * i / 12), h + .597 * Math.sin(pi * i / 12), .085);
  const rear = (i: number) => f(.598 * Math.cos(pi * i / 12), h + .597 * Math.sin(pi * i / 12), -.772);
  const left = f(-half, base, .085), right = f(half, base, .085);
  const backL = f(-half, base, -.772), backR = f(half, base, -.772);
  m.blue.quad(left, right, tip(0), tip(12));
  m.blue.quad(backR, backL, rear(12), rear(0));
  m.slate.quad(left, tip(12), rear(12), backL);
  m.slate.quad(tip(0), right, backR, rear(0));
  for (let i = 0; i < 12; i++) {
    m.blue.triangle(f(0, h, .085), tip(i), tip(i + 1));
    m.blue.triangle(f(0, h, -.772), rear(i + 1), rear(i));
    m.slate.quad(tip(i + 1), tip(i), rear(i), rear(i + 1));
  }
  arc(m.pale, f, 0, h, .118, .55, .55, .147, 12);
  arc(m.light, f, 0, h, .133, .476, .476, .068, 12);
  for (const side of both) {
    m.pale.strut(f(side * .55, h, .166), f(side * half, base, .166), .135);
    m.light.strut(f(side * .482, h - .106, .201), f(side * half, base - .149, .201), .067);
    box(m.pale, side * (half + .196), base, .174, .54, .122, .276, f);
  }
}

function balconyWing(m: Wharf['m'], f: Face, w: number) {
  box(m.blue, 0, 4.68, -.576, w, 9.25, 1.267, f);
  crest(m, f, w, 9.305);
  for (const y of [1.81, 5.84]) {
    sheet(m.glass, f, y - 1.066, y + 1.068, -.689, .689, .107, 0, 0, 2, 1);
    panel(m.iron, 0, y, .135, .095, 2.12, f);
    panel(m.iron, 0, y + .528, .138, 1.381, .074, f);
    box(m.pale, 0, y + 1.094, .094, 1.598, .108, .22, f);
  }
  for (const y of [1.97, 4.771, 7.58]) panel(m.red, 0, y, .087, w, .176, f);
  box(m.ochre, 0, 3.483, .456, 2.633, .284, .927, f);
  box(m.pale, 0, 4.578, .874, 2.638, .143, .174, f);
  for (let i = -4; i <= 4; i++) {
    const x = i * .285;
    m.pale.strut(f(x, 3.591, .873), f(x, 4.553, .873), Math.abs(i) === 4 ? .202 : .103);
  }
  for (const side of both) {
    box(m.pale, side * 1.187, 4.579, .498, .18, .147, .84, f);
    box(m.light, side * 1.604, 2.711, .147, .135, .254, .13, f);
  }
}

export function hall(k: Wharf, way: number) {
  const { m } = k, p = k.outline(way);
  const width = length(p[0], p[3]), depth = length(p[0], p[1]), wing = 4.245;
  const east = front(p[0], p[3]), west = front(p[2], p[1]);
  k.g.extrude({ points: p }, -.362, .591, m.ochre.material);
  for (const f of [east, west]) {
    const pool = f === east, half = width / 2, inner = half - wing;
    sheet(m.shop, f, .213, 8.18, -half, half, 0, 0, 0, 21, 2);
    for (let j = -7; j <= 7; j++)
      panel(m.iron, j * 1.11, 4.119, .036, .073, 7.892, f);
    for (const h of [1.87, 3.457, 4.969, 6.308, 7.374])
      panel(m.iron, 0, h, .052, width, h === 4.969 ? .211 : .081, f);
    for (const x of [-5.48, 0, 5.48]) portal(m, turn(f, x, 0, 0), pool);
    for (const side of both) {
      const e = turn(f, side * (inner + wing / 2), 0, 0);
      if (pool) {
        box(m.blue, 0, 2.957, -.371, wing, 5.492, .836, e);
        roundWindow(m, e);
      } else balconyWing(m, e, wing);
      for (const x of [2.74, 8.22]) jamb(m.blue, f, x * side, 5.031, 8.19, .53, .108);
    }
    box(m.iron, 0, 8.211, .126, width + .413, .236, .539, f);
    const eave = (x: number) => f(x, 8.302, .434);
    const ridge = (x: number) => f(x, 10.064, -depth / 2);
    m.slate.quad(eave(-half), eave(half), ridge(half), ridge(-half), 0, 0, width, depth / 2);
    for (let j = 1; j < 53; j++) {
      const x = width * (j / 53 - .5);
      m.iron.strut(eave(x), ridge(x), .087, 3);
    }
  }
  box(m.slate, 0, 10.114, -depth / 2, width + .44, .201, .261, east);
  for (const f of [front(p[1], p[0]), front(p[3], p[2])]) {
    sheet(m.blue, f, .212, 8.316, -depth / 2, depth / 2, 0, 0, 0, depth, 8.104);
    const left = f(-depth / 2, 8.306), right = f(depth / 2, 8.306), tip = f(0, 10.105);
    m.blue.triangle(left, right, tip);
    m.pale.chain([left, tip, right], .207);
    for (const x of [-3.9, 0, 3.9]) for (const y of [1.946, 6.035]) {
      sheet(m.glass, f, y - .93, y + .93, x - .651, x + .651, .098, 0, 0, 2, 1);
      box(m.ochre, x, y - .997, .109, 1.497, .173, .248, f);
    }
  }
}
