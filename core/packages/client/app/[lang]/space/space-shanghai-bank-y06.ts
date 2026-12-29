import { between, block, front, length, offsetPoint, panel, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import type { MaterialFactory } from './space-shanghai-geometry';
import { regentGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Northern T-shaped walk-up in the second row east of Jiyang Park.
// https://www.openstreetmap.org/way/862247062
// https://i.ifeng.com/c/8WMU9AtDG52 (T-shaped blocks, closed balconies and hip roofs)
// https://www.pudong.gov.cn/zwgk/ghj_gkml_zdgz_jzdtgs/2026/44/351356.html
// The plan for a nearby entrance shows the east recess on the T blocks.
// Borrow the 2.8 m storey and roof height, not the proposed lift.
// https://m.fang.com/xiaoqu/sh/1210756368.html (laundry frames, AC and sliding windows)
// The pattern of individual conversions and lit rooms is estimated.
const way = 862247062;
const base = .26, pitch = 2.8, eaves = 17.42, ridge = 19.47;

function offset(p: Plan, d: number) {
  const loop = [p[p.length - 1], ...p, p[0]];
  return p.map((_, i) => offsetPoint(loop, i + 1, d));
}

function walkup(lots: Lot, factory: MaterialFactory) {
  const { g, finish, outline, group } = block('Jiyang northern T court', [-2195, 9014], lots, factory);
  const m = {
    render: new Members(g, exteriorFinish(finish('Cream render', 0xe4dfd0, .035, .856, .056), 'dash')),
    ochre: new Members(g, finish('Oxide paint', 0xa65945, .019, .822, .042)),
    tile: new Members(g, exteriorFinish(finish('Fired tiles', 0x963d2d, .079, .717, .049), 'tile')),
    metal: new Members(g, finish('Pale metalwork', 0xc7c7bd, .279, .425, .066)),
    iron: new Members(g, finish('Iron grey', 0x494b4c, .215, .551, .051)),
    pane: new Members(g, finish('Shaded windows', 0x526374, .392, .225, .047)),
    glass: new Members(g, regentGlass(finish('Balcony glass', 0x93aab1, .198, .174))),
    lamp: new Members(g, finish('Living rooms', 0xffd59c, .028, .409, 1.135)),
    white: new Members(g, finish('Kitchen light', 0xcfdee9, .028, .419, .963)),
  };
  const p = outline(way);
  g.extrude({ points: p }, -.54, base + .54, m.iron.material);
  g.extrude({ points: offset(p, -.073) }, base + pitch * 6, .167, m.render.material);
  g.extrude({ points: offset(p, -.477) }, base + pitch * 6 + .167, eaves - base - pitch * 6 - .167, m.render.material);
  return { g, group, p, m };
}
type Walkup = ReturnType<typeof walkup>;

function sheet(m: Members, f: Face, a: number, b: number, lo: number, hi: number, d = 0) {
  m.quad(f(b, lo, d), f(b, hi, d), f(a, hi, d), f(a, lo, d));
}

function casement(m: Walkup['m'], f: Face, a: number, b: number, lo: number, hi: number, depth: number, n: number, seed: number) {
  const outer = seed % 5 === 2 ? m.iron : m.metal;
  for (let i = 0; i <= n; i++) {
    const x = a + i * (b - a) / n;
    const w = i === 0 || i === n ? .034 : .022;
    sheet(outer, f, x - w, x + w, lo, hi, depth + .011);
  }
  for (const y of [lo, hi - .054]) sheet(outer, f, a, b, y, y + .054, depth + .018);
  if (hi - lo > 1.3 && seed % 4 !== 1) {
    const y = hi - (seed % 3 === 1 ? .31 : .418);
    sheet(outer, f, a, b, y, y + .041, depth + .019);
  }
}

// The backing and four returns close the opening even when the balcony
// glass is transparent. The edges of a drawn curtain sit forward of the light.
function room({ m }: Walkup, f: Face, a: number, b: number, lo: number, hi: number, seed: number, entrance: boolean, lit: boolean) {
  const light = seed % 7 > 4 && !entrance ? m.white : m.lamp;
  const frame = -.154, back = lit ? -.688 : -.198;
  m.iron.quad(f(a, lo, back), f(a, hi, back), f(a, hi), f(a, lo));
  m.metal.quad(f(a, lo, back), f(a, lo), f(b, lo), f(b, lo, back));
  m.iron.quad(f(b, hi, back), f(b, lo, back), f(b, lo), f(b, hi));
  m.iron.quad(f(a, hi), f(a, hi, back), f(b, hi, back), f(b, hi));
  sheet(m.pane, f, a, b, lo, hi, back);
  if (lit) {
    const from = a + (b - a) * (.032 + (seed % 4) * .071);
    const to = b - (b - a) * (.024 + (seed % 3) * .141);
    sheet(light, f, from, to, lo + .031, hi - .043, back + .046);
    sheet(m.render, f, a, from + .036, lo, hi, back + .094);
    sheet(m.metal, f, to - .029, b, lo, hi, back + .079);
    if (!entrance && seed % 2) {
      const top = hi - .252 - (seed % 5) * .081;
      sheet(m.metal, f, a, b, top, hi, -.321);
      m.iron.strut(f(a, top, -.32), f(b, top, -.32), .028);
    }
    if (b - a > 2.4) {
      const x = (a + b) * .5;
      sheet(m.iron, f, x - .26, x + .32, lo, lo + .29, -.232);
      for (const sign of [-1, 1]) {
        const u = x + sign * .633;
        sheet(m.iron, f, u - .017, u + .017, hi - .443, hi, -.541);
        sheet(m.render, f, u - .136, u + .136, hi - .536, hi - .423, -.549);
      }
    }
  }
  sheet(m.glass, f, a, b, lo, hi, frame);
  casement(m, f, a, b, lo, hi, frame, Math.max(2, Math.round((b - a) / .745)), seed);
  m.metal.strut(f(a - .064, lo - .035, -.043), f(b + .064, lo - .035, -.043), .301, 4, .07);
}

function dryingFrame({ m }: Walkup, f: Face, a: number, b: number, y: number, d: number, seed: number) {
  const out = d + .87 + .09 * (seed % 4);
  for (const x of [a + .19, b - .19]) {
    m.iron.strut(f(x, y, d), f(x, y, out + .086), .034);
    m.metal.strut(f(x, y - .334, d), f(x, y, out - .207), .027);
  }
  for (const z of [out, out - .36]) m.metal.strut(f(a + .086, y + .022, z), f(b - .086, y + .022, z), .029);
  if (seed % 3) return;
  for (let i = 0; i < 3; i++) {
    const x = a + .47 + i * .533;
    const cloth = [m.metal, m.ochre, m.pane][(i + seed) % 3];
    const hem = y - (.629 + .091 * ((i + seed) % 4));
    cloth.quad(f(x, hem, out + .032), f(x + .373, hem + .066, out + .114),
      f(x + .399, y + .035, out + .012), f(x, y + .035, out + .012));
  }
}

function balcony(q: Walkup, f: Face, a: number, b: number, y: number, seed: number, main: boolean) {
  const { g, m } = q;
  const width = b - a, mid = (a + b) * .5, d = main ? .687 : .533;
  const lo = y + 1.019, hi = y + pitch - .154;
  const closed = seed % 9 !== 4;
  const wall = y < 1 ? m.metal : m.render;
  panel(g, f, [width, 1.019, d], [mid, y + .5095, d * .5], wall.material);
  panel(g, f, [width + .063, .112, d + .11], [mid, y + .063, d * .5], m.metal.material);
  panel(g, f, [width + .081, .154, d + .161], [mid, hi + .077, d * .5], m.render.material);
  m.metal.strut(f(a - .042, lo, d), f(b + .042, lo, d), .134, 4, .058);
  for (const side of [-1, 1]) {
    const x = side === -1 ? a : b;
    const end: Face = (u, h, out = 0) => f(x + side * out, h, d * .5 - side * u);
    if (closed) {
      sheet(m.glass, end, -d * .5, d * .5, lo, hi);
      casement(m, end, -d * .5, d * .5, lo, hi, 0, 1, seed);
    } else {
      sheet(wall, end, -d * .5, d * .5, lo, hi);
    }
  }
  if (closed) {
    sheet(m.glass, f, a, b, lo, hi, d);
    casement(m, f, a, b, lo, hi, d, main ? 5 : 4, seed + 2);
    if (seed % 5 === 1) {
      sheet(m.pane, f, a + .07, a + width * .398, lo + .022, hi - .044, d - .062);
    }
  }
  if (!main && (seed % 7 === 3 || seed % 9 === 0)) {
    const top = hi + .061, lip = hi - .284;
    m.pane.quad(f(a, lip, d + .69), f(b, lip, d + .69), f(b, top, d), f(a, top, d));
    sheet(m.pane, f, a, b, lip - .122, lip, d + .69);
    m.metal.strut(f(a, lip, d + .69), f(b, lip, d + .69), .043);
    for (const u of [a + .041, b - .041])
      m.iron.strut(f(u, hi - .713, d), f(u, lip, d + .69), .038);
  }
  if (seed % 3 !== 2 && y > 1) dryingFrame(q, f, a, b, lo - .141, d, seed);
}

function condenser({ g, m }: Walkup, f: Face, x: number, y: number, side: number) {
  panel(g, f, [.91, .069, .51], [x, y - .321, .245], m.iron.material);
  panel(g, f, [.839, .56, .365], [x, y, .234], m.metal.material);
  const fan = x - side * .12;
  const at = (i: number) => f(fan + .214 * Math.cos(i * Math.PI / 6), y + .214 * Math.sin(i * Math.PI / 6), .423);
  for (let i = 0; i < 12; i++) m.iron.triangle(f(fan, y, .423), at(i), at(i + 1));
  for (let j = -3; j <= 3; j++) {
    const h = y + j * .057;
    sheet(m.metal, f, fan - .21, fan + .21, h, h + .016, .437);
  }
  m.metal.chain([f(x + side * .41, y - .084, .213), f(x + side * .536, y - .084, .169),
    f(x + side * .591, y + .231, .043), f(x + side * .665, y + .332, 0)], .056);
}

function entry({ g, m }: Walkup, f: Face, x: number) {
  for (let i = 0; i < 2; i++) {
    const top = base - .006 - .153 * i, bottom = i === 0 ? top - .163 : -.54;
    panel(g, f, [2.169 + i * .221, top - bottom, 1.532 + .32 * i], [x, (top + bottom) / 2, .714 + i * .16], m.metal.material);
  }
  panel(g, f, [2.64, .178, 1.91], [x, 2.859, .916], m.render.material);
  for (const sign of [-1, 1]) {
    const u = x + sign * .918;
    panel(g, f, [.167, 2.54, .253], [u, 1.53, .102], m.iron.material);
    m.iron.strut(f(u, 2.252, .218), f(u, 2.78, 1.46), .068);
    m.metal.strut(f(x + .083 * sign, 1.1, -.073), f(x + .083 * sign, 1.57, -.073), .041);
    for (const y of [1.1, 1.57]) m.metal.strut(f(x + .083 * sign, y, -.073), f(x + .083 * sign, y, -.161), .031);
  }
  panel(g, f, [.78, .062, .196], [x, 2.742, 1.284], m.lamp.material);
  for (let i = -6; i <= 6; i++) {
    const u = x + .128 * i;
    m.iron.strut(f(u, base, -.131), f(u, base + 2.306, -.131), .019);
  }
}

type Opening = [centre: number, span: number, litFloors: number[], kind?: 'bay' | 'landing' | 'vent'];
function elevation(q: Walkup, index: number, windows: Opening[]) {
  const { m, p } = q;
  const a = p[index], b = p[(index + 1) % p.length];
  const w = length(a, b), at = front(a, b);
  const f: Face = (u, y, d = 0) => at(u - w * .5, y, d);
  for (let i = 0; i < 6; i++) {
    const floor = base + i * pitch;
    const wall = i < 2 && [0, 1, 3, 7].includes(index) ? m.ochre : i === 0 ? m.metal : m.render;
    let start = 0;
    windows.forEach(([centre, span, litFloors, kind], j) => {
      const seed = 183 + 47 * index + 19 * j + 11 * i;
      const landing = kind === 'landing', door = landing && i === 0;
      const bay = kind === 'bay';
      const width = door ? 1.653 : span;
      const l = centre - width * .5, r = centre + width * .5;
      const lo = floor + (door ? 0 : bay ? .981 : landing ? .274 : kind === 'vent' ? 1.337 : .838);
      const hi = floor + (door ? 2.306 : bay ? 2.587 : landing ? 1.743 : 2.33);
      const surround = landing ? m.ochre : wall;
      if (landing) {
        sheet(wall, f, start, 7.534, floor, floor + pitch);
        sheet(surround, f, 7.534, l, floor, floor + pitch);
      } else sheet(wall, f, start, l, floor, floor + pitch);
      if (!door) sheet(surround, f, l, r, floor, lo);
      sheet(surround, f, l, r, hi, floor + pitch);
      room(q, f, l, r, lo, hi, seed, door, door || litFloors.includes(i + 1));
      if (bay) balcony(q, f, l - .05, r + .05, floor, seed, index === 4);
      if (door) entry(q, f, centre);
      if (i === 0 && !door && !bay) {
        for (let u = l + .083; u < r; u += .13) m.iron.strut(f(u, lo, .037), f(u, hi, .037), .019);
        for (const y of [lo + .06, hi - .081]) m.iron.strut(f(l - .04, y, .036), f(r + .04, y, .036), .031);
      }
      start = r;
    });
    sheet(index === 3 ? m.ochre : wall, f, start, w, floor, floor + pitch);
    if (index === 5 && i !== 1) condenser(q, f, 6.52, floor + 1.145, -1);
    if (index === 3 && i !== 4) condenser(q, f, 5.855, floor + 1.271, 1);
    if (index === 0 && i % 3 !== 2) condenser(q, f, 3.439, floor + .596, -1);
    if (index === 7 && i % 2) condenser(q, f, 5.523, floor + .918, -1);
  }
  if ([0, 3, 5, 7].includes(index)) {
    const x = index === 5 ? w - 1.127 : .364;
    m.metal.chain([f(x, .092, .343), f(x, .251, .104), f(x, 16.923, .104), f(x, 17.384, .489)], .127, 6);
    for (const y of [1.03, 6.684, 12.27, 16.384])
      m.iron.strut(f(x, y - .026, .112), f(x, y + .026, .112), .164, 6);
  }
}

function roof({ g, m, p }: Walkup) {
  const e = offset(p, -.497);
  const w = between(e[0], e[7], .5), east = between(e[1], e[2], .5);
  const height = ([x, z]: Point, y: number): Vec3 => [x, y, z];
  const westHip = height(between(w, east, .168), ridge);
  const eastHip = height(between(w, east, .832), ridge);
  const central = between(w, east, .5);
  const knot = height(central, ridge);
  const southHip = height(between(between(e[4], e[5], .5), central, .229), ridge);
  const c = e.map(x => height(x, eaves));
  const end = [westHip, eastHip, eastHip, knot, southHip, southHip, knot, westHip];
  // The lips of the overlapping courses remain visible after export.
  // Rakes on both sides of a valley use the same endpoints and pitch.
  const row = (i: number, t: number, lip = 0): Vec3 => [
    c[i][0] + (end[i][0] - c[i][0]) * t, eaves + (ridge - eaves) * t + lip,
    c[i][2] + (end[i][2] - c[i][2]) * t,
  ];
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8;
    for (let k = 0; k < 10; k++) {
      const t = k / 10, upper = (k + 1) / 10;
      const left = row(i, t, .028), right = row(j, t, .028);
      m.tile.quad(row(i, t), left, right, row(j, t));
      if (k === 9 && end[i] === end[j]) m.tile.triangle(left, end[i], right);
      else m.tile.quad(left, row(i, upper), row(j, upper), right);
    }
    const valley = i === 3 || i === 6;
    (valley ? m.iron : m.ochre).strut(c[i], end[i], valley ? .091 : .162, 6);
    m.iron.strut(c[i], c[j], .103, 6);
  }
  m.ochre.chain([westHip, knot, eastHip], .197, 6);
  m.ochre.strut(knot, southHip, .187, 6);

  const f = front(p[4], p[5]);
  const sill = eaves + .291, top = eaves + 1.135;
  panel(g, f, [1.302, top - sill, 1.538], [0, (sill + top) * .5, -.931], m.render.material);
  m.render.triangle(f(-.651, top, -.162), f(.651, top, -.162), f(0, top + .409, -.162));
  sheet(m.iron, f, -.392, .392, sill + .243, top - .049, -.142);
  for (let i = 0; i < 6; i++) {
    const h = sill + .313 + i * .078;
    m.metal.strut(f(-.378, h, -.115), f(.378, h, -.115), .087, 4, .035);
  }
  for (const sign of [-1, 1]) {
    const x = sign * .805;
    const a = f(x, top - .057, -.031), b = f(0, top + .457, -.031);
    const aa = f(x, top - .057, -2.24), bb = f(0, top + .457, -2.24);
    if (sign === 1) m.tile.quad(a, aa, bb, b);
    else m.tile.quad(a, b, bb, aa);
    m.render.strut(a, b, .113);
    m.render.strut(a, aa, .116);
  }
}

export const bankY06: ShanghaiSite = {
  key: 'bankY06', ways: [way],
  build(lots, material) {
    const q = walkup(lots, material);
    elevation(q, 0, [[1.988, 1.312, [1, 4, 6]], [5.072, 1.507, [2, 3]], [7.514, .831, [3, 6], 'vent'],
      [9.946, 1.501, [2, 5]], [13.102, 1.336, [1, 4]]]);
    elevation(q, 1, [[4.968, .936, [1, 6], 'vent']]);
    elevation(q, 2, [[1.556, 2.402, [1, 2, 4, 6], 'bay']]);
    // Keep the canopy and intermediate landing clear of the east wing balcony.
    elevation(q, 3, [[2.504, 1.787, [2, 4]], [4.665, .924, [1, 3, 5], 'vent'], [8.538, 1.428, [3, 4, 6], 'landing']]);
    elevation(q, 4, [[2.36, 3.588, [2, 4, 6], 'bay'], [6.314, 3.629, [1, 2, 5], 'bay']]);
    elevation(q, 5, [[2.882, .885, [2, 4, 5], 'vent'], [5.023, 1.652, [3, 5, 6]]]);
    elevation(q, 6, [[1.56, 2.406, [2, 5], 'bay']]);
    elevation(q, 7, [[3.822, 1.455, [1, 2, 4]]]);
    roof(q);
    for (const batch of Object.values(q.m)) batch.flush();
    return q.group();
  },
};
