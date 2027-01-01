import { bayBase, bayCore } from './space-shanghai-banks31-dongjiadu-bay';
import { south, west, type Wing } from './space-shanghai-banks31-dongjiadu-bay-plan';
import { bayKit, baySill, setback, type BayKit } from './space-shanghai-banks31-dongjiadu-bay-skin';
import { both } from './space-shanghai-banks31-dongjiadu-wharf';
import { front, length, sides, type Face, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box, panel, top, turn } from './space-shanghai-raffles-one-kit';
import { sheet } from './space-shanghai-residential';

// Built elevations of the later phases. Look for the shallow step where
// the aluminium band passes each end loggia and the dark service screen
// on the short side. The earlier renderings gave these blocks a bow too.
// https://www.toshiba-airconditioning.com.cn/upload/case/61d69409411cb.jpg
// https://image.thepaper.cn/depository/image/13/890/147.jpg

function wall(k: BayKit, f: Face, b: Wing, l: number, r: number, out = 0, vent = false) {
  const w = r - l;
  if (w <= .001) return;
  const count = Math.max(1, Math.round(w / (vent ? 1.137 : 1.713)));
  const pitch = w / count;
  sheet(vent ? k.louvre : k.skin, f, baySill - .103, b.roof, l, r, out,
    0, 0, count, b.rows);
  // The neighbouring segment owns the post on the right. Adjacent
  // panels at equal setback must never emit a coincident strip.
  for (let j = 0; j < count; j++) {
    const x = l + pitch * j;
    sheet(k.post, f, baySill, b.roof, x - .029, x + .029, out + .048);
    if (!vent && j % 3 === 1)
      sheet(k.trim, f, baySill, b.roof, x + .032, x + .081, out + .063);
  }
}

function loggia(k: BayKit, f: Face, b: Wing, l: number, r: number, deep: boolean) {
  const depth = deep ? 1.676 : 1.086, h = b.roof - baySill;
  const out = .323;
  wall(k, f, b, l, r, -depth);
  const w = r - l, u = (l + r) / 2;
  // Actual reveals return the apartment glazing into the balcony.
  for (const s of both) {
    const edge = turn(f, u + s * w / 2, -depth * .5, s * Math.PI / 2);
    sheet(k.cap, edge, baySill, b.roof, -depth * .5, depth * .5, 0, 0, 0, 1, b.rows);
    box(k.post, u + s * w / 2, baySill + h / 2, .033, .083, h, .103, f);
  }
  for (let i = 0; i <= b.rows; i++) {
    const y = baySill + h * i / b.rows;
    top(k.trim, l, r, -depth - .019, out, y, f);
    k.post.quad(f(l, y - .323, -depth), f(r, y - .323, -depth),
      f(r, y - .323, out), f(l, y - .323, out));
    sheet(k.trim, f, y - .323, y, l, r, out);
    for (const s of both) {
      const end = turn(f, u + s * w / 2, out / 2, -s * Math.PI / 2);
      panel(k.trim, 0, y - .161, 0, out, .323, end);
      if (i < b.rows) panel(k.glass, 0, y + .559, 0, out, 1.109, end);
    }
    if (i === b.rows) continue;
    sheet(k.glass, f, y + .003, y + 1.123, l, r, out - .037);
    panel(k.post, u, y + 1.116, out - .011, w, .067, f);
    for (const sign of both) panel(k.post, u + sign * w / 6, y + .549, out - .022, .041, 1.121, f);
    if (i < 3) k.lamp.quad(f(u - .11, y - .334, -.751), f(u + .11, y - .334, -.751),
      f(u + .11, y - .334, -.543), f(u - .11, y - .334, -.543));
  }
}

function elevation(k: BayKit, f: Face, b: Wing, w: number, sunny: boolean, main: boolean) {
  const half = w / 2;
  let l = -half, r = half;
  if (main) {
    const width = b.loggia * (sunny ? 1 : .679);
    l += width + .208;
    r -= width + .208;
    for (const s of both) {
      const u = (r + width / 2) * s;
      const edge = u + s * (width / 2 + .104);
      loggia(k, f, b, u - width / 2, u + width / 2, sunny);
      sheet(k.post, f, baySill - .11, b.roof, edge - .104, edge + .104, .019);
    }
    if (!sunny && w > 37) {
      const mid = b.screen * .471;
      // Looking over the pond, the north balconies are divided by
      // full-height strips of glazing. Leave their dark soffits open.
      const span = r - mid, gap = span * .218;
      for (const s of both) {
        const x = s * (mid + span * .511);
        const a = x - gap, c = x + gap;
        wall(k, f, b, s < 0 ? l : mid, a);
        loggia(k, f, b, a, c, false);
        wall(k, f, b, c, s < 0 ? -mid : r);
      }
      wall(k, f, b, -mid, mid, -.069, true);
    } else {
      wall(k, f, b, l, r);
    }
  } else if (b.way === 501429427 && w > 16) {
    // The short side over the oval lobby has three paired vertical
    // mullions in a deep bronze frame. It has no continuous end balcony.
    const bay = w / 4;
    for (let i = 0; i < 4; i++) wall(k, f, b, l + i * bay, l + (i + 1) * bay, -.093);
    for (const i of [-1, 0, 1]) {
      box(k.trim, i * bay, (b.roof + baySill) / 2, .042, .751, b.roof - baySill, .271, f);
      panel(k.post, i * bay, (b.roof + baySill) / 2, .183, .072, b.roof - baySill, f);
    }
  } else if (w > 9) {
    const at = sunny ? l + b.screen : r - b.screen;
    wall(k, f, b, l, at, sunny ? -.059 : 0, sunny);
    wall(k, f, b, at, r, sunny ? 0 : -.059, !sunny);
    sheet(k.trim, f, baySill, b.roof, at - .116, at + .116, .078);
  } else {
    wall(k, f, b, l, r, 0, true);
  }
  const pitch = (b.roof - baySill) / b.rows;
  for (let j = 0; j <= b.rows; j++) {
    const y = baySill + pitch * j;
    const rib = !main && b.way === 501429427 && w > 16;
    sheet(k.trim, f, y - (rib ? .537 : .327), y, l, r, .099);
    sheet(k.post, f, y - (rib ? .603 : .372), y - (rib ? .539 : .328), l, r, .111);
    if (!main) continue;
    const edge = half - .104;
    for (const s of both) panel(k.trim, s * edge, y - .164, .099, .208, .327, f);
  }
}

// Roof photographs show two return ducts on the south slabs, but three
// separate service rooms and a longitudinal corridor on the river block.
function ducts(k: BayKit, f: Face, y: number, side: number) {
  const h = y + .714;
  box(k.louvre, 1.132 * side, h, -4.89, 7.256, 1.298, 1.498, f);
  box(k.trim, 1.132 * side, h + .661, -4.89, 7.299, .09, 1.607, f);
  box(k.louvre, side * 5.771, h, -1.047, 2.031, 1.294, 9.166, f);
  box(k.trim, side * 5.792, h + .661, -1.067, 2.098, .09, 9.377, f);
  for (const s of both) {
    const x = s * 2.766;
    k.post.chain([f(x, h + .887, -3.397), f(x, h + .887, -6.273),
      f(x - 1.936 * side, h + .887, -6.273), f(x - 1.936 * side, y + .044, -6.273)], .167);
  }
  for (let i = -4; i <= 4; i++) panel(k.post, side * 1.132 + .843 * i, h, -4.127, .068, .983, f);
}

function plant(k: BayKit, p: Plan, b: Wing) {
  const east = p.length === 6, compact = b.way === 501429424;
  const edge = east ? 0 : 3, depth = east ? 10.283 : 8.148;
  const width = length(p[edge], p[(edge + 1) % p.length]);
  const axis = turn(front(p[edge], p[(edge + 1) % p.length]), 0, -depth, 0);
  const { roof, plant: h } = b;
  const boundary = setback(p, -.135);
  k.slab({ xz: boundary, y: [roof - .276, roof + .091] }, k.concrete);
  k.slab({ xz: boundary, hole: setback(p, .097).reverse(), y: [roof + .086, roof + .923] }, k.alloy);
  if (compact) {
    bayCore(k, turn(axis, -4.06, 0, 0), roof, h, 12.678);
    ducts(k, turn(axis, -4.06, 0, 0), roof, -1);
  } else {
    for (const s of both) {
      const e = turn(axis, width * s * (east ? .249 : .294), s * .458, 0);
      bayCore(k, e, roof, h, east ? 13.688 : 11.251);
      if (!east) ducts(k, e, roof, s);
    }
  }
  if (east) {
    bayCore(k, turn(axis, .31, -1.846, 0), roof, h + .511, 10.519);
    const aisle = turn(axis, -.029, 6.875, 0);
    box(k.post, 0, roof + .233, .234, width - 3.134, .139, 2.146, aisle);
    box(k.trim, 0, roof + .312, .231, width - 3.194, .063, 1.892, aisle);
    for (const y of [roof + .547, roof + 1.351])
      box(k.post, 0, y, -.881, width - 3.318, .085, .097, aisle);
    for (let j = -9; j <= 9; j++) {
      box(k.post, j * 3.164, roof + .787, -.883, .093, 1.104, .103, aisle);
      if (j % 2 === 0) box(k.louvre, j * 3.164, roof + .916, -1.517, 2.812, 1.466, .974, aisle);
    }
    for (const side of both) {
      box(k.louvre, side * 23.679, roof + .911, -7.551, 5.442, 1.656, 2.297, axis);
      box(k.trim, side * 23.679, roof + 1.774, -7.561, 5.529, .197, 2.414, axis);
    }
  }
  if (!east && !compact) {
    const edge = width * .291;
    for (const s of both) {
      box(k.post, s * (edge - 7.493), roof + .171, -.03, .723, .199, 8.804, axis);
      box(k.trim, s * (edge - 7.493), roof + .369, 4.277, 3.12, .289, .321, axis);
      for (let j = 0; j < 4; j++)
        box(k.louvre, s * 5.156, roof + .688, j * 2.021 - 3.867, 1.48, 1.157, 1.786, axis);
    }
  }
  const arms = compact ? [8.474] : [-1, 1].map(s => width * s * (east ? .429 : .194));
  for (const u of arms) {
    box(k.post, u, roof + .579, .021, .941, 1.029, .864, axis);
    box(k.trim, u, roof + 1.11, -4.466, .247, .279, 9.187, axis);
    for (const dx of both) box(k.trim, u + dx * .207, roof + .862, -8.583, .076, .871, .149, axis);
    panel(k.lamp, u, roof + 1.041, .467, .171, .078, axis);
  }
}

function wing(k: BayKit, b: Wing) {
  const raw = k.outline(b.way);
  if (raw.length !== b.order.length) throw Error('Review Huangpu Bay outline ' + b.way);
  const p = b.order.map(i => raw[i]);
  bayBase(k, p, b.entry);
  const east = p.length === 6;
  sides(p, (a, c, j, w) => {
    const sunny = east ? j === 0 || j === 5 : j === 3 || j === 0;
    const main = east ? j === 0 || j === 2 : j === 1 || j === 3;
    elevation(k, front(a, c), b, w, sunny, main);
  });
  k.slab({ xz: p, y: [baySill - .298, baySill - .013] }, k.stone);
  plant(k, p, b);
}

export const baySouth: ShanghaiSite = {
  key: 'dongjiaduBaySouth', ways: south.map(b => b.way),
  build(lots, material) {
    const k = bayKit('Huangpu Bay river flats', [38, 3851], lots, material);
    for (const b of south) wing(k, b);
    return k.complete();
  },
};
export const bayWest: ShanghaiSite = {
  key: 'dongjiaduBayWest', ways: west.map(b => b.way),
  build(lots, material) {
    const k = bayKit('Huangpu Bay gardens', [-167, 3809], lots, material);
    for (const b of west) wing(k, b);
    return k.complete();
  },
};
