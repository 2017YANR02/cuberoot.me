import { DoubleSide } from 'three';
import { between, block, front, length, offsetPoint, panel, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { MaterialFactory } from './space-shanghai-geometry';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Jingbin, plot 10-2, community building 7 on the west side of Jiming Road.
// https://www.openstreetmap.org/way/1269024713
// https://m.thepaper.cn/newsDetail_forward_20726287 (plan, oblique aerial and retail study)
// https://www.shzjy.com/Project/Info/10198 (garden facade in photograph 7)
// https://www.sohu.com/a/738400650_120044982 (Huixuan Market, Houtan branch)
// Use the flat stone end, three floors and ribbed garden elevation in the
// built photograph. Estimate heights, east setback, shop fit-out and plant.
const way = 1269024713;
const ground = .28, second = 4.92, terrace = 9.75, cap = 14.33;

function inset(p: Plan, depth: number): Plan {
  const loop = [p[p.length - 1], ...p, p[0]];
  return p.map((_, i) => offsetPoint(loop, i + 1, depth));
}

function market(lots: Lot, factory: MaterialFactory) {
  const { g, group, finish, outline } = block('Jingbin community market', [-2618, 9299], lots, factory);
  const m = {
    stone: new Members(g, exteriorFinish(finish('Pale stone', 0xe6e5df, .068, .58, .121), 'cladding')),
    sand: new Members(g, exteriorFinish(finish('Courtyard paving', 0xd5cfc4, .04, .66, .084), 'square')),
    dark: new Members(g, finish('Blackened metal', 0x272a30, .375, .347, .031)),
    zinc: new Members(g, finish('Fluted aluminium', 0x535c66, .41, .332, .101)),
    wood: new Members(g, finish('Bronze fittings', 0xb29170, .298, .417, .202)),
    pane: new Members(g, curtain(finish('Recessed windows', 0x40566a, .385, .204), 'laminate')),
    clear: new Members(g, architecturalGlass(finish('Display glazing', 0x708c99, .15, .177))),
    warm: new Members(g, finish('Amber lamps', 0xffd59c, .055, .39, 1.76)),
    cool: new Members(g, finish('Market lights', 0xcfdee9, .044, .34, 1.454)),
    leaf: new Members(g, finish('Sedum roof', 0x647345, .019, .823, .053)),
  };
  m.leaf.material.side = DoubleSide;
  const p = outline(way);
  const upper = [p[0], between(p[0], p[1], .788), p[3], p[4]];
  const slab = (ring: Plan, low: number, high: number, mat: Members) =>
    g.extrude({ points: ring }, low, high - low, mat.material);
  slab(p, -.56, ground, m.sand);
  slab(inset(p, 3.77), ground, terrace - .3, m.dark);
  slab(inset(p, .15), second - .28, second, m.sand);
  slab(inset(p, .11), terrace - .385, terrace, m.sand);
  slab(inset(upper, 1.38), terrace, cap - .797, m.dark);
  slab(inset(upper, .051), cap - 1.013, cap - .713, m.sand);
  g.extrude({ points: inset(upper, .01), holes: [inset(upper, .34)] }, cap - .764, .76, m.zinc.material);
  slab(inset(upper, 1.45), cap - .734, cap - .529, m.leaf);
  return { p, upper, m, g, group };
}
type Market = ReturnType<typeof market>;

// Measure u from the left-hand corner for each street elevation.
function elevation(a: Point, b: Point): Face {
  const at = front(a, b), half = length(a, b) / 2;
  return (u, y, d = 0) => at(u - half, y, d);
}
function sheet(m: Members, f: Face, a: number, b: number, lo: number, hi: number, d: number) {
  m.quad(f(b, lo, d), f(b, hi, d), f(a, hi, d), f(a, lo, d));
}

// Dark recessed jambs and projecting heads are visible even from the river.
function windowBay({ g, m }: Market, f: Face, a: number, b: number, lo: number, hi: number, seed: number,
  room?: 'entry' | 'display' | 'blind') {
  const { pane, dark, zinc } = m;
  const n = Math.max(2, Math.round((b - a) / 1.29)), d = -.363;
  if (room === 'blind') {
    const light = seed % 2 ? m.warm : m.cool;
    const stop = lo + .386 + (seed % 3) * .267;
    sheet(m.clear, f, a, b, lo, hi, d);
    sheet(m.wood, f, a, b, lo, hi, -1.141);
    for (const x of [a, b]) panel(g, f, [.093, hi - lo, .835], [x, (lo + hi) / 2, -.749], m.dark.material);
    const mid = a + (b - a) * (.61 + .14 * Math.sin(seed));
    sheet(light, f, a + .17, mid, lo + .353, hi - .227, -1.098);
    sheet(m.sand, f, mid + .133, b - .128, lo + .213, hi - .227, -1.089);
    for (let y = hi - .15; y > stop; y -= .153)
      zinc.strut(f(a + .095, y, -.698), f(b - .095, y, -.698), .128, 4, .093);
    dark.strut(f(a, stop, -.686), f(b, stop, -.686), .129, 4, .108);
  } else if (room) {
    const light = room === 'entry' ? m.warm : m.cool;
    sheet(m.clear, f, a, b, lo, hi, d);
    sheet(m.wood, f, a, b, lo, hi, -3.006);
    for (const x of [a, b])
      panel(g, f, [.123, hi - lo, 2.726], [x, (hi + lo) / 2, -1.703], zinc.material);
    const mid = (a + b) / 2;
    sheet(light, f, a + .203, b - .203, hi - .632, hi - .321, -2.964);
    for (let j = 0; j < 3; j++) {
      const z = -1.094 - j * .747;
      light.strut(f(a + .296, hi - .246, z), f(b - .296, hi - .246, z), .106, 4, .072);
    }
    if (room === 'entry') {
      sheet(zinc, f, mid - 1.39, mid + 1.39, lo, hi - .442, -2.99);
      for (const sign of [-1, 1]) {
        const x = mid + .121 * sign;
        m.wood.strut(f(x, lo + .548, d + .14), f(x, hi - 1.172, d + .14), .052);
        for (const y of [lo + .611, hi - 1.266]) m.wood.strut(f(x, y, d + .038), f(x, y, d + .14), .039);
      }
    } else {
      panel(g, f, [b - a - .626, .866, .89], [mid, lo + .433, -1.883], dark.material);
      for (let k = 0; k < 3; k++) {
        panel(g, f, [b - a - .455, .06, .94], [mid, lo + .886 + k * .361, -1.883], m.sand.material);
        for (let j = 0; j < 7; j++) {
          const x = mid + (j - 3) * (b - a - .433) / 7;
          const tint = (j + k) % 3 === 0 ? m.leaf : k === 2 ? m.wood : zinc;
          sheet(tint, f, x - .184, x + .184, lo + .916 + k * .361, lo + 1.151 + k * .361, -1.582);
        }
      }
    }
  } else {
    const v = Math.floor(lo / 4.8);
    pane.quad(f(b, lo, d), f(b, hi, d), f(a, hi, d), f(a, lo, d),
      seed + n, v, seed, v + 1);
  }
  for (const x of [a, b]) panel(g, f, [.101, hi - lo, .452], [x, (hi + lo) / 2, -.157], dark.material);
  for (const y of [lo, hi]) zinc.strut(f(a, y, -.109), f(b, y, -.109), .566, 4, .081);
  for (let k = 1; k < n; k++) {
    const u = a + k * (b - a) / n;
    dark.strut(f(u, lo, d + .053), f(u, hi, d + .053), .114, 4, .087);
  }
  dark.strut(f(a, hi - .91, d + .047), f(b, hi - .91, d + .047), .114, 4, .085);
}

// Triangular folds let the direction of the sun pick out the metal ribs.
// Shorten the ribs over openings, leaving the recessed reveals unobstructed.
function ribs({ m }: Market, f: Face, a: number, b: number, lo: number, hi: number) {
  const n = Math.round((b - a) / .153);
  for (let i = 0; i < n; i++) {
    const x = a + i * (b - a) / n, z = a + (i + 1) * (b - a) / n;
    const mid = (x + z) * .5;
    m.zinc.quad(f(mid, lo, .058), f(mid, hi, .058), f(x, hi, -.039), f(x, lo, -.039));
    m.dark.quad(f(z, lo, -.039), f(z, hi, -.039), f(mid, hi, .058), f(mid, lo, .058));
  }
}

function garden(q: Market) {
  const { m, p, g } = q;
  const f = elevation(p[4], p[0]), w = length(p[4], p[0]);
  const { dark, zinc, warm, stone } = m;
  const pier = 13.22, spine = 19.829;
  // Full-height north end has a blind stone face over the service doors.
  sheet(dark, f, 0, w, second, cap, -1.203);
  sheet(dark, f, 0, w, ground, second, -3.412);
  sheet(stone, f, 0, .942, ground, second, .007);
  for (const [a, b] of [[2.465, 4.87], [8.958, 10.887]]) sheet(dark, f, a, b, ground, second, -.098);
  sheet(m.sand, f, 0, pier, second, cap, -.023);
  // Alternating joints in the eleven stone courses at the blank end.
  for (let j = 0; j < 11; j++) {
    const u = j * pier / 11;
    for (let y = second - .483 + (j % 2) * .38; y < cap; y += .764) {
      sheet(stone, f, u + .009, u + pier / 11 - .009, Math.max(second, y), Math.min(y + .746, cap), .007);
    }
  }
  for (const [a, b] of [[.942, 2.465], [4.87, 8.958], [10.887, pier]]) {
    sheet(zinc, f, a, b, 3.178, second, -.065);
    sheet(zinc, f, a, b, ground, ground + .056, -.065);
    for (let j = 0; j < 10; j++) {
      const y = second - .094 - j * .107;
      dark.strut(f(a, y, -.018), f(b, y, -.018), .097, 4, .073);
    }
    windowBay(q, f, a, b, ground + .056, 3.178, Math.round(38 + a));
    panel(g, f, [b - a + .217, .082, 1.09], [(a + b) / 2, 3.237, .403], zinc.material);
  }

  const opening = (a: number, b: number, low: number, high: number, seed: number, ribbed: boolean) => {
    const sill = low + .069, head = low + (low === ground ? 2.86 : 2.54);
    if (ribbed) {
      ribs(q, f, a, b, head, high);
      sheet(dark, f, a, b, low, sill, -.038);
    } else if (low === ground) {
      sheet(dark, f, a, b, head, high, -.037);
      sheet(zinc, f, a, b, low, sill, -.029);
      zinc.strut(f((a + b) / 2, head, -.033), f((a + b) / 2, high, -.033), .043);
    } else {
      sheet(stone, f, a, b, head, high, .007);
      sheet(zinc, f, a, b, low, sill, -.029);
    }
    const occupied = low === second ? a < 16 || (a > 26 && a < 33) : a > 38;
    const room = low === ground
      ? ribbed ? 'entry' : a < 24 || a > 35 ? 'display' : undefined
      : occupied ? 'blind' : undefined;
    windowBay(q, f, a, b, sill, head, Math.round(seed), room);
    if (low !== ground) return;
    panel(g, f, [b - a + .19, .101, 1.16], [(a + b) / 2, head + .02, .414], zinc.material);
    warm.strut(f(a + .226, head - .043, .58), f(b - .226, head - .043, .58), .074, 4, .048);
  };

  for (const [lo, hi] of [[ground, second], [second, terrace], [terrace, cap]]) {
    const x = lo === ground ? spine - .126 : spine - 1.548;
    opening(pier, x, lo, hi, 108 + lo, true);
    ribs(q, f, x, spine, lo, hi);
    const pitch = (w - spine) / 5;
    for (let j = 0; j < 5; j++) {
      const a = spine + pitch * j, b = a + pitch;
      const l = a + (lo === terrace ? 1.599 : j === 0 ? 1.719 : .492);
      const r = b - (lo === terrace ? .57 : .319);
      if (lo === terrace) {
        ribs(q, f, a, l, lo, hi);
        ribs(q, f, r, b, lo, hi);
      } else {
        sheet(stone, f, a, l, lo, hi, .007);
        sheet(stone, f, r, b, lo, hi, .007);
      }
      opening(l, r, lo, hi, 223 + 12 * j, lo === terrace);
    }
  }
  zinc.strut(f(0, cap, .014), f(w, cap, .014), .193, 4, .109);
  panel(g, f, [w, .631, 3.439], [w / 2, -.219, 1.67], m.sand.material);
  panel(g, f, [spine - pier, .201, 1.446], [(spine + pier) / 2, .18, .727], m.sand.material);
  for (const [a, b] of [[1.46, 12.57], [21.6, 37.6], [39.5, 45.71]]) {
    panel(g, f, [b - a, .676, 1.43], [(a + b) / 2, -.155, 2.02], m.sand.material);
    panel(g, f, [b - a - .124, .235, 1.287], [(a + b) / 2, .251, 2.02], m.leaf.material);
    for (let j = 0; j < (b - a - .679) / .289; j++) {
      const x = a + .323 + .289 * j, z = 2.02 + Math.sin(j * 1.593) * .416;
      for (let k = 0; k < 7; k++) {
        const angle = k * 2.396 + j, h = .538 + .189 * Math.sin(angle * 7.3);
        const c = Math.cos(angle), s = Math.sin(angle);
        m.leaf.triangle(f(x - s * .098, .361, z + c * .098), f(x + c * .315, h, z + s * .305),
          f(x + s * .098, .361, z - c * .098));
      }
    }
  }
}

// Illuminated shelves set back from the Jiming Road glass. In the market
// photo the ceiling is black, with white track lights over warm timber bays.
function shop(q: Market, f: Face, x: number, w: number, n: number) {
  const { g, m } = q;
  const food = n === 1 || n === 2, door = n === 1 || n === 5;
  const lamp = food ? m.cool : m.warm;
  const a = x - w / 2, b = x + w / 2;
  sheet(m.clear, f, a, b, ground, 3.966, door ? -.869 : -.386);
  sheet(m.dark, f, a, b, ground, second, -3.714);
  sheet(m.wood, f, a, b, 2.414, 3.448, -3.68);
  sheet(lamp, f, a + .28, b - .28, 3.231, 3.34, -3.646);
  if (n !== 3) {
    const lightWidth = food ? 1.24 : 1.69;
    for (const sign of [-1, 1]) {
      const c = x + sign * (food ? 2.1 : 1.39);
      sheet(lamp, f, c - lightWidth / 2, c + lightWidth / 2, 1.347, food ? 2.919 : 2.543, -3.629);
      for (let k = 0; k < 5; k++) {
        const y = 1.661 + k * .233;
        m.wood.strut(f(c - lightWidth / 2, y, -3.453), f(c + lightWidth / 2, y, -3.453), .337, 4, .052);
      }
    }
  }
  for (let j = 0; j <= 4; j++) {
    const u = a + (b - a) * j / 4;
    m.dark.strut(f(u, ground, -.32), f(u, 3.99, -.32), .148, 4, .071);
    if (door) m.dark.strut(f(u, ground, -.809), f(u, 3.91, -.809), .158, 4, .081);
    if (j === 4 || (door && (j === 1 || j === 2))) continue;
    const c = u + w / 8;
    panel(g, f, [w / 4 - .17, .936, .866], [c, ground + .463, -2.505], m.wood.material);
    for (let k = 0; k < 3; k++) {
      const y = ground + .96 + k * .279;
      panel(g, f, [w / 4 - .133, .045, .92 - k * .173], [c, y, -2.505], m.zinc.material);
      if (food) {
        for (let t = -2; t <= 2; t++) {
          const tint = (t + j + k) % 3 === 0 ? m.leaf : k === 1 ? m.sand : m.wood;
          sheet(tint, f, c + .274 * t - .115, c + .274 * t + .115, y + .023, y + .23, -2.12 - k * .086);
        }
      }
    }
    lamp.strut(f(u + .176, 3.631, -1.662), f(u + w / 4 - .176, 3.631, -1.662), .117, 4, .061);
  }
  if (door) {
    for (const u of [a, b]) panel(g, f, [.136, 3.704, 1.022], [u, 2.132, -.474], m.zinc.material);
    for (const side of [-1, 1]) m.wood.strut(f(x + .144 * side, 1.087, -.738), f(x + .144 * side, 2.095, -.738), .058);
    for (let j = 0; j < 2; j++) {
      const h = ground + .565 - j * .138;
      panel(g, f, [w + .154, h, .695], [x, h / 2 - .565, .339 + j * .688], m.sand.material);
    }
    panel(g, f, [w + .308, .168, 2.034], [x, 3.695, .652], m.dark.material);
    lamp.strut(f(a, 3.636, 1.667), f(b, 3.636, 1.667), .062, 4, .059);
  }
}

function street(q: Market) {
  const { m, g, p, upper } = q;
  const f = elevation(p[1], p[2]), w = length(p[1], p[2]);
  const pitch = w / 6;
  sheet(m.dark, f, 0, w, 3.965, second, -.06);
  sheet(m.dark, f, 0, w, terrace - .883, terrace, -.06);
  for (let i = 0; i < 6; i++) {
    const x = (i + .5) * pitch;
    shop(q, f, x, pitch - .385, i);
    windowBay(q, f, x - pitch / 2 + .17, x + pitch / 2 - .17, second, terrace - .881, 71 + i * 5,
      i === 1 || i === 2 || i === 4 ? 'blind' : undefined);
    if (i === 2 || i === 4) {
      for (let j = -6; j <= 6; j++) m.wood.strut(f(x + .518 * j, second, -.002), f(x + .518 * j, terrace - .824, -.002), .264, 4, .101);
    }
  }
  for (let i = 0; i <= 6; i++) {
    const x = i * pitch;
    panel(g, f, [.463, terrace - ground + .32, .713], [x, (terrace + ground + .32) / 2, -.109], m.zinc.material);
    for (const s of [-1, 0, 1]) m.dark.strut(f(x + s * .135, ground, .26), f(x + s * .135, terrace + .323, .26), .057);
  }
  const back = elevation(upper[1], upper[2]), span = length(upper[1], upper[2]);
  sheet(m.dark, back, 0, span, terrace, cap, -.534);
  for (let i = 0; i < 8; i++) {
    const a = span * i / 8, b = a + span / 8;
    if (i === 3 || i === 4) {
      ribs(q, back, a, b, terrace, cap);
    } else {
      sheet(m.stone, back, a, b, terrace + 2.86, cap, .009);
      sheet(m.stone, back, a, a + .901, terrace, terrace + 2.86, .009);
      windowBay(q, back, a + .901, b, terrace, terrace + 2.86, 212 + i * 4);
    }
  }
}

function ends(q: Market) {
  const { p, m, upper } = q;
  for (const [a, b, c, d] of [[p[0], p[1], upper[0], upper[1]], [p[3], p[4], upper[2], upper[3]]]) {
    for (const [lo, hi] of [[ground, second], [second, terrace], [terrace, cap]]) {
      const u = lo === terrace ? c : a, v = lo === terrace ? d : b;
      const f = elevation(u, v), span = length(u, v);
      const count = Math.round(span / 6.57), pitch = span / count;
      sheet(m.dark, f, 0, span, lo, hi, -.519);
      for (let i = 0; i < count; i++) {
        const l = i * pitch, r = l + pitch;
        const head = hi - (lo === ground ? 1.292 : 1.687);
        if (i === 1 || i === count - 2) {
          sheet(m.stone, f, l, r, lo, hi, .009);
        } else {
          sheet(m.stone, f, l, l + .867, lo, hi, .009);
          sheet(m.stone, f, r - .912, r, lo, hi, .009);
          sheet(m.zinc, f, l + .867, r - .912, head, hi, -.012);
          windowBay(q, f, l + .867, r - .912, lo, head, 372 + i * 7);
        }
      }
    }
  }
  const f = elevation(p[2], p[3]), span = length(p[2], p[3]);
  sheet(m.stone, f, 0, span, ground, terrace, .009);
}

function roof(q: Market) {
  const { p, g, m } = q;
  const edge = elevation(p[4], p[0]);
  for (const [f, width, y, depth] of [
    [edge, 13.22, cap, -.12],
    [elevation(p[1], p[2]), length(p[1], p[2]), terrace, -.376],
  ] as const) {
    const count = Math.round(width / 1.67), high = y + (y === cap ? .617 : 1.105);
    sheet(m.clear, f, 0, width, y, high, depth);
    m.dark.strut(f(0, high, depth), f(width, high, depth), .084);
    for (let j = 0; j <= count; j++) m.dark.strut(f(width * j / count, y, depth), f(width * j / count, high, depth), .059);
  }
  // North plant room, louvred intake and service cabinets above the planted roof.
  const y = cap - .71;
  for (const [u, d, width, depth] of [
    [15.163, -18.59, 1.156, 13.6],
    [25.278, -24.793, 19.03, 1.196],
    [35.364, -29.93, 1.117, 11.473],
  ]) {
    panel(g, edge, [width, .17, depth], [u, y + .118, d], m.sand.material);
  }
  panel(g, edge, [7.938, 2.052, 3.317], [14.279, y + 1.026, -10.926], m.stone.material);
  panel(g, edge, [4.101, 2.779, 3.69], [18.883, y + 1.3895, -10.519], m.dark.material);
  for (let i = 0; i < 20; i++) {
    const h = y + .209 + .127 * i;
    m.zinc.strut(edge(16.814, h, -8.64), edge(20.971, h, -8.64), .166, 4, .064);
  }
  for (const [u, v, count] of [[12.3, -16.8, 5], [36.9, -31.64, 3]]) {
    panel(g, edge, [2.52, .267, count * 1.396], [u, y + .136, v - (count - 1) * .698], m.sand.material);
    for (let i = 0; i < count; i++) {
      const d = v - i * 1.396;
      panel(g, edge, [2.01, 1.071, 1.216], [u, y + .797, d], m.zinc.material);
      panel(g, edge, [2.087, .124, 1.267], [u, y + 1.351, d], m.sand.material);
      for (const sign of [-1, 1]) for (let k = 0; k < 7; k++) {
        const h = y + .4 + .134 * k;
        m.dark.strut(edge(u + sign * 1.012, h, d - .503), edge(u + sign * 1.012, h, d + .503), .073, 4, .066);
      }
      for (const x of [u - .5, u + .5]) {
        for (let j = 0; j < 10; j++) {
          const at = (t: number) => edge(x + .371 * Math.cos(t), y + 1.424, d + .371 * Math.sin(t));
          m.dark.triangle(edge(x, y + 1.424, d), at((j + 1) * Math.PI / 5), at(j * Math.PI / 5));
        }
        for (const du of [-.226, -.113, 0, .113, .226]) {
          const span = Math.sqrt(.371 ** 2 - du ** 2);
          m.zinc.strut(edge(x + du, y + 1.44, d - span), edge(x + du, y + 1.44, d + span), .028);
        }
      }
    }
  }
}

export const bankS06: ShanghaiSite = {
  key: 'bankS06', ways: [way],
  build(lots, material) {
    const q = market(lots, material);
    garden(q);
    street(q);
    ends(q);
    roof(q);
    for (const batch of Object.values(q.m)) batch.flush();
    return q.group();
  },
};
