import { IcosahedronGeometry } from 'three';
import { between, block, front, length, offsetPoint, panel, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import type { MaterialFactory } from './space-shanghai-geometry';
import { regentGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Jiyang No. 1, the long block by the bend in the west courtyard path.
// https://www.openstreetmap.org/way/862247323
// https://m.fang.com/xiaoqu/sh/1210764776.html (estate photo, recessed stairs,
// pale panels, red roofs with white dormers and mature planting)
// https://www.pudong.gov.cn/zwgk/ghj_gkml_zdgz_jzdtgs/2026/166/356235.html
// Six floors and 2.8 m storeys are based on the estate's Xiying Road section.
// Estimate the four stair bays from the aerial roofline. No lift assumed.
const way = 862247323;
const ground = .26, pitch = 2.8, eaves = 17.411, peak = 19.793;

function expand(p: Plan, amount: number) {
  const loop = [p[p.length - 1], ...p, p[0]];
  return p.map((_, i) => offsetPoint(loop, i + 1, -amount));
}

function court(lots: Lot, material: MaterialFactory) {
  const { outline, g, group, finish } = block('Jiyang west court bend', [-2031, 9574], lots, material);
  const m = {
    wall: new Members(g, exteriorFinish(finish('Cream stucco', 0xe8ddc4, .029, .815, .072), 'dash')),
    sand: new Members(g, finish('Salmon panels', 0xc38b6e, .046, .781, .064)),
    roof: new Members(g, exteriorFinish(finish('Red pantiles', 0x963e34, .057, .694, .052), 'tile')),
    silver: new Members(g, finish('White painted frames', 0xdedfd8, .271, .448, .063)),
    iron: new Members(g, finish('Slate grey', 0x3c4c53, .208, .461, .057)),
    glass: new Members(g, regentGlass(finish('Sliding lights', 0x7898a5, .212, .199))),
    warm: new Members(g, finish('Lamplight', 0xffd89e, .018, .519, 1.129)),
    cool: new Members(g, finish('Kitchen lamps', 0xd4e2e8, .022, .467, 1.041)),
    leaf: new Members(g, finish('Courtyard foliage', 0x597344, .025, .846, .036)),
  };
  const p = outline(way);
  g.extrude({ points: p }, -.558, ground + .558, m.iron.material);
  g.extrude({ points: expand(p, .106) }, ground + 6 * pitch, .189, m.wall.material);
  g.extrude({ points: expand(p, .446) }, ground + 6 * pitch + .189, eaves - ground - 6 * pitch - .189, m.silver.material);
  return { g, m, p, group };
}
type Court = ReturnType<typeof court>;

function face(p: Plan, index: number) {
  const a = p[index], b = p[(index + 1) % p.length];
  const at = front(a, b), span = length(a, b);
  const f: Face = (x, y, d = 0) => at(x - span / 2, y, d);
  return { f, span };
}

function sheet(m: Members, f: Face, a: number, b: number, lo: number, hi: number, d = 0) {
  m.quad(f(b, lo, d), f(b, hi, d), f(a, hi, d), f(a, lo, d));
}

function opening(q: Court, f: Face, l: number, r: number, lo: number, hi: number, seed: number, bay: boolean, door: boolean) {
  const { m } = q;
  const lit = door || (seed * 29 + Math.floor(seed / 11)) % 43 < 17;
  const back = lit ? (bay ? -.128 : -.478) : -.23, d = bay ? .647 : -.139;
  const light = !door && seed % 5 < 2 ? m.cool : m.warm;
  // Continuous jambs and sills separate the reflected surface from the
  // interior. Split the occupied rooms into a lamp and a drawn curtain.
  sheet(m.iron, f, l, r, lo, hi, back);
  if (lit) {
    const split = l + (r - l) * (.51 + .122 * (seed % 4));
    sheet(light, f, l + .052, split, lo + .038, hi - .038, back + .051);
    sheet(seed % 3 ? m.wall : m.sand, f, split - .041, r, lo, hi, back + .129);
    if (seed % 3 === 1) sheet(m.silver, f, l, r, hi - .353, hi, back + .194);
  }
  const front = bay ? d : 0, sill = bay ? d : .092;
  m.wall.quad(f(l, lo, back), f(l, hi, back), f(l, hi, front), f(l, lo, front));
  m.wall.quad(f(r, hi, back), f(r, lo, back), f(r, lo, front), f(r, hi, front));
  m.silver.quad(f(l, lo, back), f(l, lo, sill), f(r, lo, sill), f(r, lo, back));
  m.iron.quad(f(l, hi, front), f(l, hi, back), f(r, hi, back), f(r, hi, front));
  sheet(m.glass, f, l, r, lo, hi, d);
  const panes = bay ? 4 : r - l > 1.83 ? 3 : 2;
  const frame = seed % 7 < 2 ? m.iron : m.silver;
  for (let i = 1; i < panes; i++) {
    const u = l + i * (r - l) / panes;
    sheet(frame, f, u - .027, u + .027, lo, hi, d + .014);
  }
  if (r - l > 1.4) {
    sheet(frame, f, l, r, hi - .333, hi - .292, d + .021);
    if (!bay && !door) sheet(m.silver, f, l, r, lo - .058, lo, .092);
  }
}

function canopy({ m, g }: Court, f: Face, x: number) {
  for (let i = 0; i < 2; i++) {
    const top = ground - i * .139, bottom = i ? -.511 : .091;
    panel(g, f, [2.421 + .16 * i, top - bottom, 1.263 + .326 * i],
      [x, (top + bottom) * .5, .612 + i * .163], m.silver.material);
  }
  panel(g, f, [2.696, .153, 1.598], [x, 2.782, .738], m.wall.material);
  panel(g, f, [.739, .076, .126], [x, 2.697, 1.162], m.warm.material);
  for (const s of [-1, 1]) {
    const u = x + s * .967;
    m.iron.strut(f(u, ground), f(u, 2.702), .132);
    m.iron.strut(f(u, 2.22), f(u, 2.693, 1.14), .046);
    m.iron.strut(f(x + s * .096, 1.057, -.052), f(x + s * .096, 1.513, -.052), .043);
  }
}

function appliance({ g, m }: Court, f: Face, x: number, y: number) {
  panel(g, f, [.83, .56, .405], [x, y, .194], m.silver.material);
  sheet(m.iron, f, x - .337, x + .112, y - .203, y + .203, .406);
  for (let i = -2; i <= 2; i++) {
    const h = y + i * .071;
    sheet(m.silver, f, x - .337, x + .115, h, h + .022, .414);
  }
}

function balcony(q: Court, f: Face, l: number, r: number, y: number, seed: number) {
  const { m } = q;
  const d = .647;
  const mat = y < 4 ? m.sand : m.wall;
  sheet(mat, f, l, r, y, y + .979, d);
  sheet(mat, f, l, r, y + 2.577, y + pitch, d);
  mat.quad(f(l, y, d), f(l, y + pitch, d), f(l, y + pitch), f(l, y));
  mat.quad(f(r, y + pitch, d), f(r, y, d), f(r, y), f(r, y + pitch));
  if (y < 1) mat.quad(f(l, y), f(r, y), f(r, y, d), f(l, y, d));
  if (y > 14) mat.quad(f(l, y + pitch), f(l, y + pitch, d), f(r, y + pitch, d), f(r, y + pitch));
  sheet(m.silver, f, l, r, y + .887, y + .986, d + .033);
  if (y < 4) sheet(m.iron, f, l, r, y + .122, y + .151, d + .024);
  if (seed % 4 === 1 && y > 1) {
    for (const u of [l + .259, r - .259]) m.iron.strut(f(u, y + .696, d), f(u, y + .696, 1.642), .034);
    m.silver.strut(f(l + .143, y + .718, 1.578), f(r - .143, y + .718, 1.578), .037);
  }
}

type Kind = 'entry' | 'bay' | 'kitchen' | 'room';
type Window = [x: number, span: number, kind: Kind];
function facade(q: Court, side: number, windows: Window[]) {
  const { m } = q, { f, span } = face(q.p, side);
  for (let i = 0; i < 6; i++) {
    const y = ground + i * pitch;
    const tint = i === 0 || (side === 1 && i === 1) ? m.sand : m.wall;
    let start = 0;
    windows.forEach(([x, w, kind], j) => {
      const unit = 113 * side + i * 31 + j;
      const seed = (Math.imul(unit * (unit + 3), 0x45d9f3b) >>> 5) % 1373;
      const landing = kind === 'entry', door = landing && i === 0, bay = kind === 'bay';
      const l = x - w / 2, r = x + w / 2;
      const lo = y + (door ? 0 : bay ? .979 : kind === 'kitchen' ? 1.073 : landing ? .474 : .859);
      const hi = y + (bay ? 2.577 : landing && !door ? 1.536 : 2.316);
      sheet(tint, f, start, l, y, y + pitch);
      if (!bay) {
        if (!door) sheet(tint, f, l, r, y, lo);
        sheet(tint, f, l, r, hi, y + pitch);
      }
      opening(q, f, l, r, lo, hi, seed, bay, door);
      if (bay) balcony(q, f, l, r, y, seed);
      if (door) canopy(q, f, x);
      if (landing && !door) {
        for (const s of [-1, 1]) {
          const u = x + s * (w * .5 + .275);
          sheet(m.iron, f, u - .138, u + .138, y + .141, hi, .035);
        }
        sheet(m.wall, f, l - .483, r + .483, y + .14, lo + .017, .059);
      }
      if (kind === 'room' && i && seed % 6 === 2) appliance(q, f, x + .224, y + .447);
      if (i === 0 && kind === 'kitchen') {
        for (let u = l + .097; u < r; u += .197)
          sheet(m.iron, f, u - .014, u + .014, lo, hi, .042);
        sheet(m.iron, f, l, r, lo + .436, lo + .473, .046);
      }
      start = r;
    });
    sheet(tint, f, start, span, y, y + pitch);
  }
}

function street(q: Court) {
  const { p, m } = q;
  const { f, span } = face(p, 1);
  const north: Window[] = [], south: Window[] = [];
  const southSpan = length(p[5], p[6]);
  for (let i = 0; i < 4; i++) {
    const x = span * (i + .5) / 4, u = southSpan * (i + .5) / 4;
    north.push([x - 4.876, 1.516, 'room'], [x - 2.863, 1.198, 'kitchen'], [x, 1.834, 'entry'],
      [x + 2.863, 1.198, 'kitchen'], [x + 4.876, 1.516, 'room']);
    south.push([u - 4.46, 3.386, 'bay'], [u - 1.24, 1.854, 'room'],
      [u + 1.24, 1.854, 'room'], [u + 4.46, 3.386, 'bay']);
    for (const sign of [-1, 1]) {
      const v = x + sign * 1.863;
      m.silver.strut(f(v, ground, .043), f(v, 17.172, .043), .145);
    }
  }
  facade(q, 1, north);
  facade(q, 5, south);
  for (const i of [0, 2, 3, 4, 6, 7]) {
    const end = face(p, i);
    facade(q, i, i === 0 || i === 2 ? [[end.span * .57, 1.171, 'kitchen']] : []);
    if (i === 4 || i === 6) {
      for (let k = 0; k < 6; k++) {
        const y = ground + pitch * k + .36;
        sheet(m.sand, end.f, .012, end.span - .012, y, y + .044, .019);
        if (i === 6 && k % 2) appliance(q, end.f, end.span - 1.11, y + .681);
      }
    }
  }
  for (const side of [1, 5]) {
    const edge = face(p, side);
    for (let i = 0; i <= 4; i++) {
      const u = .299 + i * (edge.span - .598) / 4;
      m.silver.chain([edge.f(u, .032, .179), edge.f(u, .446, .078),
        edge.f(u, 17.019, .078), edge.f(u, eaves, .447)], .114);
    }
  }
}

function dormer({ g, m }: Court, f: Face, x: number) {
  const y = eaves + .148, h = y + 1.155;
  panel(g, f, [1.978, 1.155, 3.72], [x, y + .5775, -1.922], m.wall.material);
  m.silver.triangle(f(x - .989, h, -.062), f(x + .989, h, -.062), f(x, h + .638, -.062));
  sheet(m.iron, f, x - .702, x + .702, y + .227, h - .051, -.039);
  for (let i = 0; i < 7; i++) {
    const lo = y + .284 + i * .111;
    sheet(m.silver, f, x - .682, x + .682, lo, lo + .074, -.023);
  }
  for (const sign of [-1, 1]) {
    const u = x + sign * 1.164;
    const a = f(u, h - .054, .132), b = f(x, h + .726, .132);
    const c = f(u, h - .054, -3.854), d = f(x, h + .726, -5.479);
    if (sign === 1) m.roof.quad(a, c, d, b);
    else m.roof.quad(a, b, d, c);
    m.silver.strut(a, b, .153);
    m.silver.strut(a, c, .122);
  }
}

function attic(q: Court) {
  const { m, p } = q, e = expand(p, .468);
  const to = ([x, z]: Point, y: number): Vec3 => [x, y, z];
  const low = e.map(a => to(a, eaves));
  // Keep the projecting south ends. The two slopes share a straight
  // ridge, with short vertical cheeks where the end walls step out.
  const high = e.map(a => to(a, peak));
  const run = length(e[0], e[3]);
  high[7] = to(between(e[0], e[3], -length(e[7], e[0]) / run), peak);
  high[4] = to(between(e[3], e[0], -length(e[4], e[3]) / run), peak);
  for (const [a, b, c, d] of [[1, 0, 3, 2], [5, 4, 7, 6]]) {
    const course = (i: number, j: number, t: number, lip = 0): Vec3 => [
      low[i][0] + (high[j][0] - low[i][0]) * t, eaves + t * (peak - eaves) + lip,
      low[i][2] + (high[j][2] - low[i][2]) * t,
    ];
    for (let i = 0; i < 11; i++) {
      const u = i / 11, v = (i + 1) / 11;
      const l = course(a, b, u, .026), r = course(d, c, u, .026);
      m.roof.quad(course(a, b, u), l, r, course(d, c, u));
      m.roof.quad(l, course(a, b, v), course(d, c, v), r);
    }
    m.iron.strut(low[a], low[d], .131);
    m.silver.strut(low[a], high[b], .172);
    m.silver.strut(low[d], high[c], .172);
  }
  m.roof.strut(high[4], high[7], .226, 6);
  m.wall.triangle(low[0], high[0], low[1]);
  m.wall.triangle(low[2], high[3], low[3]);
  m.wall.triangle(low[4], high[4], low[5]);
  m.wall.triangle(low[6], high[7], low[7]);
  for (const [a, b] of [[3, 4], [7, 0]]) m.wall.quad(low[a], high[a], high[b], low[b]);
  const { f, span } = face(p, 1);
  for (let i = 0; i < 4; i++) dormer(q, f, span * (i + .5) / 4);
}

function garden({ m, p, g }: Court) {
  const { f } = face(p, 5);
  // Keep the pedestrian route open at the western bend. The continuous
  // tree line in the aerial is on the south side of this row.
  for (const [x, width, h] of [[5.616, 7.13, 6.17], [18.86, 8.36, 7.73], [40.267, 9.823, 5.415]]) {
    panel(g, f, [width, .912, 1.752], [x, -.059, 3.613], m.silver.material);
    panel(g, f, [width - .147, .247, 1.53], [x, .467, 3.613], m.leaf.material);
    const stem = x + Math.sin(x) * .725;
    m.iron.strut(f(stem, .359, 3.61), f(stem, h, 3.494), .214, 5);
    for (let j = 0; j < 6; j++) {
      const t = 2.394 * j + x, r = j === 0 ? .074 : 1.397;
      const tip = f(stem + r * Math.sin(t), h + (j === 0 ? 1.085 : .526 * Math.sin(4 * t)), 3.525 + r * Math.cos(t));
      if (j % 2) m.iron.strut(f(stem, h - 2.328, 3.561), tip, .111);
      const crown = new IcosahedronGeometry(1, 0).scale(1.954, 1.918 + .31 * Math.sin(t), 1.666).rotateY(t);
      crown.computeVertexNormals();
      g.add(crown, m.leaf.material, tip);
    }
  }
}

export const bankAG06: ShanghaiSite = {
  key: 'bankAG06', ways: [way],
  build(lots, material) {
    const q = court(lots, material);
    street(q);
    attic(q);
    garden(q);
    for (const batch of Object.values(q.m)) batch.flush();
    return q.group();
  },
};
