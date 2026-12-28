import { block, front, length, type Face } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { box, pane, shifted } from './space-shanghai-huangpu-street-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { plantMaterial, tree } from './space-shanghai-planting';
import { Members } from './space-shanghai-tower-members';

// 济阳一村内街转角，北侧长、南侧两头各收进约 3.8 米。
// https://www.openstreetmap.org/way/862247322
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214333/439059
// 航片北坡见三处白色老虎窗，南坡有三处突出。参照同小区北面实景的梯间横窗、窗套和雨篷。
// https://m.fang.com/xiaoqu/sh/1210764776.html
// https://www.pudong.gov.cn/zwgk/ghj_gkml_zdgz_jzdtgs/2026/166/356235.html
// 依同小区 19 号原楼剖面估算层数及层高，未借用门牌或拟建电梯。
// 屋面分水、封阳台、住户窗位、机架、夜灯及绿化位置据图估计。
const way = 862247322, grade = .26, storey = 2.8;
const floors = 6, eave = grade + storey * floors, rise = 2.96;
const signs = [-1, 1];

export const bankAG09: ShanghaiSite = {
  key: 'bankAG09', ways: [way],
  build(lots, material) {
    const { g, outline, finish, group } = block('Jiyang I stepped corner row', [-2004, 9595], lots, material);
    const p = outline(way);
    const south = front(p[1], p[2]), north = front(p[5], p[6]);
    const span = length(p[1], p[2]), back = length(p[5], p[6]);
    const cream = new Members(g, exteriorFinish(finish('Ivory render', 0xe4dfd0, .02, .81, .025), 'dash'));
    const brick = new Members(g, finish('Clay red apron', 0xa65945, .021, .79, .024));
    const tile = new Members(g, exteriorFinish(finish('Ridge tiles', 0x963d2d, .03, .72, .021), 'tile'));
    const glass = new Members(g, finish('Sash glass', 0x526374, .32, .26, .037));
    const zinc = new Members(g, finish('Pale metalwork', 0xc7c7bd, .31, .42, .029));
    const shade = new Members(g, finish('Deep reveals', 0x343839, .12, .62, .019));
    const gold = new Members(g, finish('Living room light', 0xffd59c, .08, .46, .91));
    const ice = new Members(g, finish('Cool interiors', 0xcfdee9, .072, .34, .67));
    const leaves = plantMaterial(finish('Lane trees', 0x597541, .014, .87, .008));

    g.extrude({ points: p }, -.635, grade + .635, shade.material);
    g.extrude({ points: p }, grade, 2 * storey, brick.material);
    g.extrude({ points: p }, grade + 2 * storey, (floors - 2) * storey, cream.material);

    // Short pitched returns keep the roof inside the notches at either end.
    // The northern slope continues over both returns up to their lower ridge.
    const axis = shifted(south, -.112, -5.66);
    const run = span / 2 + .414, reach = 6.037, peak = eave + rise;
    const outer = back / 2 + .39, join = 3.33, tip = .344;
    const lower = eave + (reach - join) * rise / reach;
    box(cream, axis, 0, eave - .128, 0, run * 2, .256, reach * 2);
    tile.strut(axis(-run, peak), axis(run, peak), .181, 8);
    for (const s of signs) {
      const a = axis(-s * run, eave, s * reach), b = axis(s * run, eave, s * reach);
      const c = axis(s * run, peak), d = axis(-s * run, peak);
      tile.quad(a, b, c, d, 0, 0, reach, run * 2);
      cream.triangle(b, axis(s * run, eave, -s * reach), c);
      zinc.strut(a, b, .141, 6);
      cream.chain([b, c, axis(s * run, eave, -s * reach)], .148);
      const x0 = s * run, x1 = s * outer;
      const left = Math.min(x0, x1), right = Math.max(x0, x1);
      box(cream, axis, (x0 + x1) / 2, eave - .112, -(reach + tip) / 2, outer - run, .224, reach - tip);
      const northEave = axis(x1, eave, -reach), shortEave = axis(x1, eave, -tip);
      const crest = axis(x1, lower, -join);
      tile.quad(axis(right, eave, -reach), axis(left, eave, -reach),
        axis(left, lower, -join), axis(right, lower, -join), 0, 0, 3, outer - run);
      tile.quad(axis(left, eave, -tip), axis(right, eave, -tip),
        axis(right, lower, -join), axis(left, lower, -join), 0, 0, 3, outer - run);
      cream.triangle(s > 0 ? shortEave : northEave, s > 0 ? northEave : shortEave, crest);
      tile.strut(axis(x0, lower, -join), crest, .17, 6);
      cream.chain([northEave, crest, shortEave], .138);
      zinc.strut(northEave, axis(x0, eave, -reach), .14, 6);
      for (let k = 1; k < 14; k++) {
        const t = k / 14, h = eave + rise * t, z = s * reach * (1 - t);
        const w = z < -join ? outer : run;
        tile.strut(axis(-w, h, z), axis(w, h, z), .041);
      }
    }

    function dormer(f: Face, x: number, vent: boolean) {
      const half = vent ? 1.071 : 1.574, depth = vent ? .12 : 1.337;
      const sill = vent ? eave + .38 : eave - .053;
      const top = sill + (vent ? 1.15 : .289), cap = top + .731;
      const rear = -.16 - (top - eave) * reach / rise;
      const a = f(x - half, top, depth), b = f(x + half, top, depth);
      const c = f(x, cap, depth), apex = f(x, cap, -.176 - (cap - eave) * reach / rise);
      const l = f(x - half, top, rear), r = f(x + half, top, rear);
      const base = f(x - half, sill, depth), end = f(x + half, sill, depth);
      cream.quad(base, end, b, a);
      cream.triangle(a, b, c);
      cream.quad(base, a, l, f(x - half, sill, rear));
      cream.quad(end, f(x + half, sill, rear), r, b);
      tile.quad(c, apex, l, a);
      tile.quad(b, r, apex, c);
      cream.chain([a, c, b], .143);
      if (!vent) return;
      box(cream, f, x, sill - .26, depth - .566, half * 2, .52, 1.132);
      pane(shade, f, x - .698, x + .698, sill + .174, top - .114, depth + .029);
      for (let j = 0; j < 6; j++) {
        const y = sill + .216 + .137 * j;
        pane(zinc, f, x - .685, x + .685, y, y + .074, depth + .074);
      }
      box(cream, f, x, sill + .129, depth + .005, 1.638, .083, .21);
      zinc.strut(f(x, sill + .14, depth + .092), f(x, top, depth + .092), .065);
    }

    function windowBay(f: Face, x: number, y: number, w: number, h: number, fill: Members, code: number) {
      const l = x - w / 2, r = x + w / 2;
      // Set small kitchen and stair lights flush. The wider frames have
      // a projecting sill and jambs with the rear face omitted at the wall.
      const depth = w < 1.4 ? .017 : .117;
      if (w >= 1.4) {
        const b = y - .059, t = y + h + .059;
        for (const side of signs) {
          const u = x + side * (w / 2 + .065);
          const a = side < 0 ? 0 : depth, c = side < 0 ? depth : 0;
          zinc.quad(f(u, b, a), f(u, b, c), f(u, t, c), f(u, t, a));
        }
        zinc.quad(f(l - .065, t, depth), f(r + .065, t, depth), f(r + .065, t), f(l - .065, t));
        zinc.quad(f(l - .065, b), f(r + .065, b), f(r + .065, b, depth), f(l - .065, b, depth));
      }
      pane(zinc, f, l - .065, r + .065, y - .059, y + h + .059, depth);
      pane(fill, f, l, r, y, y + h, depth + .01);
      if (code % 4 === 1) pane(shade, f, l, x, y, y + h * .78, depth + .024);
      if (fill === gold && code % 3 !== 1) pane(glass, f, x, r, y + h * .78, y + h, depth + .026);
      if (w > 1.1) {
        pane(zinc, f, x - .032, x + .032, y, y + h, depth + .046);
        pane(zinc, f, l, r, y + h * .78, y + h * .78 + .05, depth + .039);
      }
      if (code % 6 === 4) {
        const a = f(l - .08, y + h + .147, .02), b = f(r + .08, y + h + .147, .02);
        const c = f(r + .08, y + h + .071, .456), d = f(l - .08, y + h + .071, .456);
        zinc.quad(d, c, b, a);
        shade.strut(c, d, .05);
      }
    }

    function airConditioner(f: Face, x: number, y: number) {
      box(zinc, f, x, y, .22, .875, .549, .39);
      pane(shade, f, x - .343, x + .118, y - .211, y + .211, .423);
      for (let j = -1; j < 2; j++) {
        pane(zinc, f, x - .336, x + .115, y + j * .11, y + j * .11 + .022, .438);
      }
      for (const s of signs) shade.strut(f(x + .288 * s, y - .292), f(x + .288 * s, y - .292, .47), .051);
    }

    function balcony(x: number, y: number, floor: number, fill: Members, code: number) {
      const l = x - 1.466, r = x + 1.466;
      const low = y + .935, high = y + storey - .052, head = high - .344;
      box(zinc, south, x, y + .016, .587, 3.133, .148, 1.274);
      box(floor < 2 ? brick : cream, south, x, y + .51, .556, 3.042, .85, 1.193);
      const face = shifted(south, 0, 1.131);
      pane(fill, face, l, r, low, high);
      if (code % 3 === 0) pane(glass, face, r - .742, r, low, high, .012);
      if (code % 5 === 2) pane(shade, face, l, l + .72, low, head, .018);
      for (let j = 0; j <= 4; j++) {
        const u = l + j * (r - l) / 4;
        pane(zinc, face, u - .027, u + .027, low, high, .032);
      }
      pane(zinc, face, l, r, head, head + .046, .04);
      pane(zinc, face, l, r, low, low + .074, .05);
      for (const s of signs) {
        const u = s < 0 ? l : r;
        const a = s < 0 ? 0 : 1.131, b = s < 0 ? 1.131 : 0;
        glass.quad(south(u, low, a), south(u, low, b), south(u, high, b), south(u, high, a));
        zinc.quad(south(u + s * .018, head, a), south(u + s * .018, head, b),
          south(u + s * .018, head + .047, b), south(u + s * .018, head + .047, a));
      }
      if (code % 4 === 2) {
        for (const u of [l + .12, r - .12]) zinc.strut(face(u, head), face(u, head, .932), .037);
        for (const d of [.438, .922]) zinc.strut(face(l, head, d), face(r, head, d), .038);
      }
      if (!floor || (floor === 1 && code % 3 === 2)) {
        for (let j = 1; j < 15; j++) {
          const u = l + j * (r - l) / 15;
          pane(zinc, face, u - .016, u + .016, low, head, .126);
        }
        for (const v of [low, head]) zinc.strut(face(l, v, .106), face(r, v, .106), .049);
      }
    }

    // Broad stair landing windows and narrow side lights alternate with
    // paired service windows on the lane. The end bays turn the corner.
    const pitch = span / 3;
    for (let i = -1; i <= 1; i++) {
      const x = i * pitch;
      const stair = shifted(north, -x, .376);
      dormer(north, -x, true);
      dormer(south, x, false);
      box(brick, north, -x, grade + storey, .17, 4.674, 2 * storey, .412);
      box(cream, north, -x, grade + storey * 4, .17, 4.674, storey * 4, .412);
      for (const s of signs) {
        box(cream, stair, s * 2.296, (eave + grade) / 2, .026, .146, eave - grade, .19);
        zinc.strut(north(-x + s * 2.586, grade, .094), north(-x + s * 2.586, eave, .094), .134, 6);
        zinc.strut(south(x + s * 3.471, grade, .087), south(x + s * 3.471, eave, .087), .118, 6);
      }
      box(cream, stair, 0, eave - .095, .026, 5.011, .198, .478);
      box(cream, south, x, eave - .091, .604, 6.721, .182, 1.398);
      box(shade, stair, 0, grade + 1.12, .048, 1.713, 2.241, .153);
      for (const s of signs) {
        pane(glass, stair, .39 * s - .328, .39 * s + .328, grade + .676, grade + 1.893, .133);
        box(zinc, stair, s * .123, grade + 1.08, .19, .042, .412, .055);
      }
      pane(gold, stair, -.729, .729, grade + 1.979, grade + 2.136, .134);
      box(zinc, stair, 0, grade + 2.403, .625, 2.598, .162, 1.368);
      for (const u of [-1.151, 1.151]) {
        shade.strut(stair(u, grade + 1.856), stair(u, grade + 2.35, .797), .053);
      }
      box(zinc, stair, 1.048, grade + 1.257, .074, .236, .379, .156);
      pane(shade, stair, .981, 1.118, grade + 1.223, grade + 1.38, .164);
      box(gold, stair, 0, grade + 2.294, .768, .68, .057, .084);
      box(zinc, stair, 0, -.189, .683, 2.227, .898, 1.434);
      box(shade, stair, 0, -.232, 1.57, 2.268, .617, .374);
      box(zinc, stair, 0, -.313, 1.934, 2.334, .493, .36);
      box(shade, stair, 0, -.413, 2.28, 2.376, .342, .346);
      for (let level = 0; level < floors; level++) {
        const y = grade + storey * level;
        if (level) windowBay(stair, 0, y + .854, 2.245, .993, (level + i) % 3 ? shade : ice, 0);
        for (const s of signs) {
          const seed = ((i + 1) * 53 + level * 19 + 49 + s * (7 + level * (i + 4))) % 89;
          const room = seed % 13 < 3 ? gold : seed % 13 === 3 ? ice : seed % 7 === 3 ? shade : glass;
          const service = seed % 9 === 0 ? ice : seed % 9 === 1 ? gold : seed % 4 ? glass : shade;
          windowBay(stair, 1.776 * s, y + .761, .68, 1.482, glass, 0);
          windowBay(north, -x - 3.942 * s, y + .963, 1.438, 1.287, service, seed + 3);
          windowBay(north, -x - 5.723 * s, y + .963, 1.326, 1.287, glass, seed);
          balcony(x + 1.646 * s, y, level, room, seed);
          windowBay(south, x + 5.067 * s, y + .841, 1.957, 1.478, room, seed + 1);
          if (seed % 3 === 0) airConditioner(north, -x - 4.84 * s, y + .476);
          if (seed % 5 < 2) airConditioner(south, x + 5.193 * s, y + .417);
        }
      }
    }

    for (const j of [3, 7]) {
      const short = front(p[j], p[(j + 1) % p.length]);
      const end = j === 3 ? front(p[4], p[5]) : front(p[6], p[7]);
      const wall = j === 3 ? front(p[2], p[3]) : front(p[0], p[1]);
      const pipe = j === 3 ? 2.66 : -2.66;
      zinc.chain([wall(pipe, eave, .109), wall(pipe, .171, .109), wall(pipe, .016, .332)], .126, 6);
      for (let level = 0; level < floors; level++) {
        const y = grade + level * storey;
        windowBay(short, .071, y + .866, 1.858, 1.492, (level + j) % 4 ? glass : gold, level + j);
        pane(zinc, end, -2.402, 2.402, y, y + .051, .012);
        if (level % 2) box(shade, wall, pipe, y + .62, .073, .21, .057, .163);
        pane(zinc, wall, -3.162, 3.162, y, y + .043, .012);
      }
      zinc.strut(end(-1.929, grade, .097), end(-1.929, eave, .097), .124, 6);
    }
    function treeWell(f: Face, x: number, distance: number, height: number, radius: number) {
      box(brick, f, x, -.141, distance, 2.82, .933, 1.572);
      box(zinc, f, x, .337, distance, 2.906, .108, 1.647);
      box(shade, f, x, .395, distance, 2.558, .053, 1.369);
      tree(g, f(x, .31, distance), height, radius, shade.material, leaves);
    }
    treeWell(north, 7.2, 3.61, 7.46, 2.61);
    treeWell(south, 11.21, 4.44, 6.08, 2.28);
    for (const m of [cream, brick, tile, glass, zinc, shade, gold, ice]) m.flush();
    return group();
  },
};
