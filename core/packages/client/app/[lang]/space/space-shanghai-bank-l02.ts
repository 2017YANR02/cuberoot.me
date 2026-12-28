import { heritageFinish } from './space-bund-heritage-finish';
import {
  block, counterclockwise, front, length, offsetPoint, panel, planPoint,
  type Face, type Plan,
} from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Xinhongyuan, northern fork at Zhoujiazui Road and Xinjian Road.
// https://m.fang.com/xiaoqu/photo/sh/1210032294.html
// Plates 1, 5–8 show the stepped stair cap, paired oriels, small open
// balconies and stone shopfront. The right-hand tower in Jiwu 1463033–34
// shows the two projecting pergolas and the opposite faces of the returns.
// https://sh.jiwu.com/loupan/155749.html
// Hongkou 77 block site plan dated 2021-04-21, north edge: two-storey base,
// paired recesses at the south entry. Bay sizes and shop depth estimated.
// https://www.shhk.gov.cn/shhk/dc2512e0-3bbe-45f8-a221-20aac6356c0f/8461e5bc-8718-4dba-913d-a03fa0206c4c/虹口区北外滩街道77街坊租赁住房项目方案公示公告附图.pdf
const way = 611987580;
const floors = 16, base = 7.41, storey = 2.754, eaves = base + floors * storey;
const signs = [-1, 1] as const;

function inset(plan: Plan, amount: number) {
  const ring = [plan[plan.length - 1], ...plan, plan[0]];
  return plan.map((_, i) => offsetPoint(ring, i + 1, amount));
}

export const bankL02: ShanghaiSite = {
  key: 'bankL02', ways: [way],
  build(lots, material) {
    const { g, group, outline, finish } = block('Xinhongyuan north tower', [-657, -304], lots, material);
    const ceramic = heritageFinish(finish('Pale ceramic', 0xd2c3af, .024, .78, .023), 'slate');
    const stone = heritageFinish(finish('Rose granite', 0x8b7165, .074, .62, .014), 'granite');
    const cream = finish('Limestone', 0xe3d8c4, .08, .62, .045);
    const zinc = finish('Roof zinc', 0x868887, .43, .51, .014);
    const frame = finish('Forest frames', 0x233b3b, .36, .47, .008);
    const lamp = finish('Canopy light', 0xffdfa0, .09, .37, 1.07);
    const tracery = new Members(g, frame);
    const metal = new Members(g, zinc);
    const windows = [
      new Members(g, heritageFinish(finish('Jade', 0x417273, .22, .31, .025), 'window')),
      new Members(g, heritageFinish(finish('Curtains', 0x75938d, .16, .35, .061), 'window')),
      new Members(g, heritageFinish(finish('Apartments', 0x766c5c, .12, .36, .61), 'window')),
      new Members(g, heritageFinish(finish('Shops', 0x455e5d, .16, .29, .55), 'display')),
    ];

    // The two street corners determine the orientation of the recessed V.
    // Reconstruct its shorter returns behind the projecting glazed bays.
    const ring = counterclockwise(outline(way));
    const start = ring.reduce((i, p, j) => p[1] < ring[i][1] ? j : i, 0);
    const tower = [...ring.slice(start), ...ring.slice(0, start)];
    const axis = front(tower[0], tower[5]);
    tower[1] = planPoint(axis, 3.13, -3.257);
    tower[2] = planPoint(axis, 2.58, -.922);
    tower[3] = planPoint(axis, -2.58, -.922);
    tower[4] = planPoint(axis, -3.13, -3.257);
    const faces = tower.map((p, i) => front(p, tower[(i + 1) % tower.length]));
    const spans = tower.map((p, i) => length(p, tower[(i + 1) % tower.length]));

    // Clipped street corners leave room for pavement along both roads.
    const basePlan: Plan = [
      [-23.84, 13.35], [-13.04, -2.7], [-9.13, -5.38], [-4.94, -6.32],
      [4.94, -6.32], [9.13, -5.38], [14.03, -2.73], [23.53, 13.36],
      [23.28, 15.91], [10.03, 24.25], [4.44, 24.25], [4.22, 22.82],
      [-4.22, 22.82], [-4.44, 24.25], [-10.01, 24.25], [-23.63, 15.91],
    ];
    const plinth = basePlan.map(([x, d]) => planPoint(axis, -x, -d));
    g.extrude({ points: plinth }, -.475, base + .445, stone);
    g.extrude({ points: inset(plinth, -.155) }, 3.593, .19, zinc);
    g.extrude({ points: inset(plinth, -.248) }, base - .155, .203, stone);
    g.extrude({ points: inset(plinth, .141) }, base + .022, .077, zinc);
    const parapet = inset(plinth, -.043);
    g.extrude({ points: parapet, holes: [inset(plinth, .176)] }, base + .017, .365, stone);
    g.extrude({ points: inset(plinth, -.091), holes: [inset(plinth, .207)] }, base + .354, .091, zinc);
    g.extrude({ points: tower }, base - .171, eaves - base + .171, ceramic);
    g.extrude({ points: inset(tower, -.136) }, eaves - .136, .209, cream);
    g.extrude({ points: inset(tower, .157) }, eaves + .032, .073, zinc);

    // One switch for all the facets of each room, independent of mesh order.
    function occupancy(seed: number) {
      const n = (seed * 277 + seed * seed * 17 + 93) % 1013;
      return n < 224 ? 2 : n < 477 ? 1 : 0;
    }

    function sash(f: Face, x: number, y: number, w: number, h: number,
      panes: number, shade: number, depth = .113) {
      const l = x - w / 2, r = x + w / 2, lo = y - h / 2, hi = y + h / 2;
      const corners = (b: number, d: number) => [
        f(l - b, lo - b, d), f(r + b, lo - b, d), f(r + b, hi + b, d), f(l - b, hi + b, d),
      ];
      const rim = corners(.058, -.018), glass = corners(0, depth);
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4;
        tracery.quad(rim[i], rim[j], glass[j], glass[i]);
      }
      const bar = .054, pitch = (w + bar) / panes;
      for (let i = 0; i < panes; i++) {
        const a = l + i * pitch, b = a + pitch - bar;
        windows[shade].quad(f(b, lo, depth), f(b, hi, depth), f(a, hi, depth), f(a, lo, depth));
        if (i) tracery.quad(f(a - bar, lo, depth), f(a, lo, depth),
          f(a, hi, depth), f(a - bar, hi, depth));
      }
    }

    // Small rail-fronted galleries, occasionally with a glazed upper part.
    function gallery(f: Face, mid: number, w: number, seed: number) {
      const d = 1.046;
      for (let i = 0; i < floors; i++) {
        const floor = base + storey * i, tone = occupancy(seed + 23 * i);
        sash(f, mid, floor + 1.397, w - .26, 2.234, 2, tone);
        panel(g, f, [w, .217, d + .093], [mid, floor + .101, d / 2], ceramic);
        const enclosed = (i * 7 + seed) % 9 < 3;
        const left = mid - w * .5 + .038, right = mid + w * .5 - .038;
        const cap = floor + 1.163;
        const low = floor + .192, top = enclosed ? floor + storey : cap;
        const glass = windows[enclosed ? tone : 0];
        glass.quad(f(right, low, d), f(right, top, d), f(left, top, d), f(left, low, d));
        for (const s of signs) {
          const a = mid + s * (w / 2 - .038), b = s > 0 ? 0 : d, c = d - b;
          glass.quad(f(a, low, b), f(a, top, b), f(a, top, c), f(a, low, c));
          metal.strut(f(a, cap, -.032), f(a, cap, d + .021), .057);
        }
        metal.strut(f(left - .021, cap, d), f(right + .021, cap, d), .066);
        metal.strut(f(mid, low - .043, d), f(mid, top + .023, d), .052);
      }
    }

    // The two projecting windows have a three-facet front. Their small
    // returns are solid tile, so the broad floor bands continue to the wall.
    function oriel(f: Face, x: number, w: number, depth: number, seed: number) {
      const a = x - w / 2, b = x + w / 2, bevel = Math.min(.612, w * .238);
      const pts = [[b, -.065], [b, depth - .447], [b - bevel, depth],
        [a + bevel, depth], [a, depth - .447], [a, -.065]].map(([u, d]) => planPoint(f, u, d));
      g.extrude({ points: pts }, base + .038, eaves - base - .075, ceramic);
      g.extrude({ points: inset(pts, -.072) }, eaves - .171, .216, cream);
      for (let j = 1; j <= 3; j++) {
        const outer = front(pts[j], pts[j + 1]), span = length(pts[j], pts[j + 1]);
        for (let i = 0; i < floors; i++) {
          sash(outer, 0, base + i * storey + 1.501, span - .136, 1.916,
            j === 2 ? 2 : 1, occupancy(seed + 61 * i), .082);
        }
      }
    }

    function condenser(f: Face, u: number, h: number) {
      panel(g, f, [.748, .522, .419], [u, h, .185], cream);
      const fan = (j: number) => {
        const a = j * Math.PI / 4;
        return f(u + Math.cos(a) * .196, h + Math.sin(a) * .196, .406);
      };
      for (let j = 0; j < 8; j++) metal.triangle(f(u, h, .39), fan(j), fan(j + 1));
    }

    // North stair shaft with a taller hood, a blank pier, a thin vertical
    // glass strip and small square lights on the other side.
    const core = faces[2];
    panel(g, core, [4.905, 48.028, 6.11], [0, 31.424, -2.261], ceramic);
    panel(g, core, [5.574, .294, 6.911], [0, 55.536, -2.194], cream);
    panel(g, core, [4.238, .373, 5.758], [0, 55.8135, -2.366], zinc);
    const landing: Face = (x, y, d = 0) => core(x, y, d + .794);
    for (const x of [-1.047, .691]) {
      panel(g, landing, [.109, 47.361, .191], [x, 31.342, .049], cream);
    }
    for (let i = 0; i <= floors; i++) {
      const h = base + storey * i + 1.409;
      sash(landing, -.178, h, 1.451, 2.172, 2, i % 4 === 0 ? 2 : 0);
      sash(landing, 1.518, h + .251, 1.015, .827, 1, occupancy(424 + 3 * i));
      panel(g, landing, [1.531, .078, .162], [-.178, h + .152, .095], frame);
    }

    for (const s of signs) {
      const wing = s === 1 ? 0 : 4;
      const street = faces[wing], half = spans[wing] / 2;
      gallery(street, s * (1.194 - half), 2.126, 71 + 13 * s);
      oriel(street, s * (3.614 - half), 2.389, .893, 145 + s * 34);
      oriel(street, s * (6.513 - half), 2.977, 1.087, 571 + s * 45);
      for (const [j, u] of [.116, 2.335, 4.932, 8.214, 9.063].entries()) {
        const w = j === 3 ? .29 : .208;
        panel(g, street, [w, 45.987, .547], [s * (u - half), 30.397, .171], cream);
      }
      // Openings above the window stacks are actual holes against the sky.
      panel(g, street, [2 * half + .227, .465, .724], [0, eaves + .231, .198], ceramic);
      for (const u of [.145, 2.335, 4.932, 8.177]) {
        panel(g, street, [.392, 1.539, .637], [s * (u - half), eaves + 1.082, .168], ceramic);
      }
      panel(g, street, [2 * half + .321, .404, .671], [0, 53.394, .129], ceramic);
      panel(g, street, [2 * half + .402, .137, .747], [0, 53.636, .143], cream);

      const side = s === 1 ? 15 : 5, end = s === 1 ? 14 : 6, flank = faces[side], corner = faces[end];
      const dir = -s, width = spans[end];
      // The corner windows turn onto the south face on a single cantilever.
      // Miter the outer corner against the two real, slightly different angles.
      const u = dir * (4.517 - spans[side] / 2), v = dir * (width / 2 - 4.826);
      const a = planPoint(flank, u, .591), c = planPoint(corner, v, .591);
      const knee = s === 1 ? 15 : 6;
      const b = offsetPoint([tower[knee - 1], tower[knee], tower[(knee + 1) % tower.length]], 1, -.591);
      const wrap = counterclockwise([a, b, c, planPoint(corner, v, -.129), planPoint(flank, u, -.129)]);
      g.extrude({ points: wrap }, base + .085, eaves - base - .147, ceramic);
      g.extrude({ points: inset(wrap, -.068) }, eaves - .137, .231, cream);
      const longLight = dir === 1 ? front(a, b) : front(b, a);
      const shortLight = dir === 1 ? front(b, c) : front(c, b);
      // On the short ends the side gallery is offset from the large strip
      // windows. The outer shear wall carries three projecting upper fins.
      gallery(flank, dir * -2.002, 3.156, 184 + 23 * s);
      for (const u of [-3.748, -.272, 7.981]) {
        panel(g, flank, [.208, 44.208, .415], [dir * u, 29.422, .132], ceramic);
      }
      for (let i = 0; i < floors; i++) {
        const floor = base + i * storey, h = floor + 1.584, seed = 53 * i + 617 + s * 81;
        const tone = occupancy(seed);
        sash(longLight, 0, h, length(a, b) - .231, 1.612, 4, tone);
        sash(shortLight, 0, h, length(b, c) - .216, 1.612, 4, tone);
        sash(flank, dir * 1.548, h, 3.154, 1.505, 3, occupancy(seed + 19));
        sash(flank, dir * 6.854, h, 1.886, 1.613, 2, occupancy(seed + 31));
        if (i % 5 !== 3) {
          condenser(flank, dir * 5.132, h - .668);
        }
        if (i >= floors - 3) {
          panel(g, flank, [6.623, .262, .816], [dir * 4.992, floor + storey - .172, .294], ceramic);
        }
      }
      panel(g, flank, [.109, 43.981, .136], [dir * 4.606, 29.469, .047], cream);

      // Roof lattice spans out from the raised end wall. Light can pass
      // through all the open bays at the two corners.
      const center = dir * 4.712;
      panel(g, flank, [5.255, 3.106, .371], [center, 52.885, -4.742], ceramic);
      for (const side of signs) {
        panel(g, flank, [.217, 3.012, .256], [center + 2.381 * side, 52.887, -.211], zinc);
        panel(g, flank, [.327, .344, 6.698], [center + 2.473 * side, 54.423, -1.861], cream);
      }
      for (const d of [-5.024, 1.315]) {
        panel(g, flank, [5.374, .379, .368], [center, 54.419, d], ceramic);
      }
      for (let j = 0; j < 9; j++) {
        panel(g, flank, [4.875, .171, .131], [center, 54.357, -4.323 + j * .621], zinc);
      }

      // Two south-facing returns, each separated from the middle bay by
      // a deep slot. The bands carry around the full casement corners.
      const slot = faces[s === 1 ? 13 : 7], inside = faces[s === 1 ? 11 : 9];
      for (const j of [4.961, 9.442]) {
        panel(g, corner, [.264, 44.085, .384], [dir * (width / 2 - j), 29.464, .105], ceramic);
      }
      const line = dir * (width / 2 - 9.773);
      panel(g, corner, [.105, 43.975, .129], [line, 29.468, .049], cream);
      panel(g, inside, [.092, 43.872, .135], [dir * 1.654, 29.465, .036], zinc);
      for (let i = 0; i < floors; i++) {
        const seed = 713 + 87 * i + s * 157, h = base + 1.561 + i * storey;
        sash(corner, dir * (width / 2 - 7.204), h, 3.961, 1.585, 4, occupancy(seed + 1));
        sash(corner, -dir * 4.922, h, 2.481, 1.56, 2, occupancy(seed + 5));
        sash(slot, .058, h, 2.231, 1.522, 2, occupancy(seed + 9));
        sash(inside, 0, h - .106, 1.761, 1.507, 2, occupancy(seed + 18));
        sash(faces[10], s * 1.948, h, 3.538, 1.627, 3, occupancy(seed + 11));
        panel(g, faces[10], [3.658, .148, .347], [s * 1.941, h - .931, .118], ceramic);
        if ((i + s) % 5 !== 2) condenser(corner, line - dir * .459, h - .637);
      }
    }
    panel(g, faces[10], [.206, 44.208, .442], [0, 29.437, .094], cream);
    panel(g, faces[10], [8.751, .232, 4.986], [0, eaves + .165, -1.803], ceramic);
    // Roof service housings sit behind the stair cap and below its ridge.
    for (const s of signs) {
      panel(g, core, [3.325, 1.694, 2.331], [s * 2.472, 52.324, -9.332], zinc);
      for (let j = 0; j < 6; j++) {
        panel(g, core, [2.992, .093, .108], [s * 2.472, 51.92 + j * .197, -8.134], frame);
      }
    }

    // Glazed two-storey street frontage. No commercial name is assumed.
    plinth.forEach((p, i) => {
      const q = plinth[(i + 1) % plinth.length], f = front(p, q), w = length(p, q);
      if (w < 2.81) return;
      const count = i === 11 ? 3 : Math.max(1, Math.round(w / 3.511)), pitch = (w - .445) / count;
      for (let j = 0; j < count; j++) {
        const x = (j - (count - 1) / 2) * pitch;
        const door = (i === 3 || i === 11) && j === Math.floor(count / 2);
        const shade = i < 7 || door || (i + j) % 3 !== 0 ? 3 : 0;
        sash(f, x, 1.482, pitch - .302, door ? 3.174 : 2.706, 2, shade, .083);
        sash(f, x, 5.147, pitch - .394, 2.022, 3, occupancy(i * 31 + 71 * j), .069);
        if (door) {
          // From the recessed threshold down to world street level (-1 m).
          panel(g, f, [pitch + .55, .317, .722], [x, -.266, .288], stone);
          panel(g, f, [pitch + .765, .189, .501], [x, -.321, .848], stone);
          for (const s of signs) {
            panel(g, f, [.069, .761, .173], [x + s * .146, 1.131, .138], cream);
            panel(g, f, [.157, 3.396, .426], [x + s * (pitch / 2 + .035), 1.467, .201], zinc);
            panel(g, f, [.089, .527, .066], [x + s * (pitch / 2 + .035), 2.147, .421], lamp);
          }
          panel(g, f, [pitch - .172, .081, .125], [x, 2.456, .092], frame);
        }
        if (j) panel(g, f, [.192, 3.934, .312], [x - pitch / 2, 1.769, .106], stone);
      }
      if (i <= 6 || i === 11) {
        const overhang = i === 3 || i === 11 ? 1.717 : .487;
        panel(g, f, [w - .16, .172, overhang], [0, 3.318, overhang / 2 - .088], zinc);
        panel(g, f, [w - .331, .057, .086], [0, 3.216, overhang - .164], lamp);
        panel(g, f, [w - .256, .093, .117], [0, 6.994, .047], frame);
      }
    });
    for (const batch of [metal, tracery, ...windows]) batch.flush();
    return group();
  },
};
