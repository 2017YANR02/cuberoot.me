import { between, block, front, length, offsetPoint, panel, wall, type Face, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { plantMaterial, tree } from './space-shanghai-planting';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// 济阳一村西南沿河一排，三处浅色老虎窗对应三个单元。保留原河岸斜向
// 轮廓。片区实景示米色墙、红坡顶、带晒架的封阳台及单元间的窄墙垛。
// https://www.openstreetmap.org/way/862247303
// https://m.fang.com/xiaoqu/sh/1210764776.html
// 同小区西营路 170 弄 19 号公示剖面为六层，层高 2.8 米。只参考现状，
// 本栋门牌未核实，开间、屋面构造及树高按航拍和邻楼外观估计。
// https://www.pudong.gov.cn/zwgk/ghj_gkml_zdgz_jzdtgs/2026/166/356235.html
const way = 862247303;
const base = .26, storey = 2.8, eave = 17.48, ridge = 19.95;

export const bankAG07: ShanghaiSite = {
  key: 'bankAG07', ways: [way],
  build(lots, material) {
    const { g, finish, outline, group } = block('Jiyang south riverside row', [-2028, 9744], lots, material);
    const plan = outline(way);
    const [sw, nw, ne, se] = plan;
    // The front row of loggias occupies the last metre of the footprint.
    const body = [between(sw, nw, .081), nw, ne, between(se, ne, .081)];
    const south = front(body[3], body[0]), north = front(nw, ne);
    const west = front(body[0], nw), east = front(ne, body[3]);
    const step = length(body[3], body[0]) / 3;
    const cream = new Members(g, exteriorFinish(finish('Sand render', 0xe4dbc1, .038, .811, .045), 'dash'));
    const rose = new Members(g, exteriorFinish(finish('Ochre render', 0xa9654f, .027, .791, .03), 'dash'));
    const red = new Members(g, exteriorFinish(finish('Red pantiles', 0x963b2b, .044, .735, .028), 'tile'));
    const iron = new Members(g, finish('Dark reveals', 0x404249, .213, .563, .013));
    const zinc = new Members(g, finish('Metalwork', 0xbfc3bc, .313, .473, .04));
    const glass = new Members(g, curtain(finish('Apartment glass', 0x495f72, .318, .225), 'apartment'));
    const amber = new Members(g, finish('Lamplight', 0xffd69e, .042, .614, .549));
    const cool = new Members(g, finish('Kitchen light', 0xc2d7e5, .064, .534, .38));
    const leaf = new Members(g, plantMaterial(finish('Riverbank foliage', 0x91ad78, .016, .922, .016)));

    const box = (m: Members, f: Face, u: number, y: number, d: number, w: number, h: number, t: number) =>
      panel(g, f, [w, h, t], [u, y, d], m.material);
    function pane(m: Members, f: Face, l: number, r: number, b: number, t: number, d: number,
      cell = 0, row = 0, cols = 1) {
      m.quad(f(r, b, d), f(r, t, d), f(l, t, d), f(l, b, d), cell + cols, row, cell, row + 1);
    }
    function window(f: Face, u: number, b: number, w: number, h: number, d: number, row: number, bay: number, cols: number) {
      const l = u - w / 2, r = u + w / 2, t = b + h;
      const k = Math.floor(Math.abs(Math.sin(bay * 51 + row * 31) * 9353)) % 53;
      const sash = k % 6 === 1 ? iron : zinc;
      pane(iron, f, l - .063, r + .063, b - .05, t + .062, d);
      pane(glass, f, l, r, b, t, d + .014, bay * 5, row, cols);
      if (k < 14) {
        const extent = w * (.39 + .028 * k);
        pane(k % 3 ? amber : cool, f, k % 2 ? l : r - extent, k % 2 ? l + extent : r,
          b + .057, t - .088, d + .029);
      } else if (k % 5 === 0) pane(zinc, f, l, r, t - h * .034 * (k % 13 + 2), t, d + .028);
      for (let j = 0; j <= cols; j++) {
        const at = l + j * w / cols;
        pane(sash, f, at - .027, at + .027, b, t, d + .045);
      }
      if (h > 1.28 && k % 4) pane(sash, f, l, r, t - .326, t - .28, d + .051);
      if (f === south || f === west || f === east) {
        const reach = d > .8 ? 1.026 : d + .098;
        cream.quad(f(l - .055, b, d), f(l - .055, t, d), f(l - .055, t, reach), f(l - .055, b, reach));
        cream.quad(f(r + .055, b, reach), f(r + .055, t, reach), f(r + .055, t, d), f(r + .055, b, d));
      }
      if (row === 0) {
        for (let j = 1; j < cols * 3; j++) {
          const x = l + w * j / (cols * 3);
          pane(iron, f, x - .014, x + .014, b, t, d + .105);
        }
        pane(iron, f, l - .023, r + .023, b + .427, b + .468, d + .11);
      }
      // Project the sill over the recess. The underside overhang remains
      // visible in the low western view, especially on the river facade.
      const a = l - .103, c = r + .103, y = b - .023;
      cream.quad(f(a, y, d - .045), f(a, y, d + .146), f(c, y, d + .146), f(c, y, d - .045));
      pane(cream, f, a, c, y - .092, y, d + .146);
      cream.quad(f(a, y - .092, d + .146), f(a, y - .092, d - .045), f(c, y - .092, d - .045), f(c, y - .092, d + .146));
    }
    function condenser(f: Face, u: number, y: number) {
      box(zinc, f, u, y, .2, .783, .552, .318);
      pane(iron, f, u - .329, u + .106, y - .216, y + .216, .364);
      for (let j = -2; j <= 2; j++) pane(zinc, f, u - .327, u + .103, y + j * .075, y + j * .075 + .024, .372);
      for (const sign of [-1, 1]) iron.strut(f(u + sign * .246, y - .297), f(u + sign * .246, y - .297, .38), .047);
      zinc.strut(f(u + .371, y - .092, .2), f(u + .543, y - .181), .049);
    }

    g.extrude({ points: plan }, -.53, base + .53, iron.material);
    wall(g, body, base, base + storey * 2, rose.material);
    wall(g, body, base + storey * 2, eave - .203, cream.material);
    const border = [body[3], ...body, body[0]];
    const lip = body.map((_p, i) => offsetPoint(border, i + 1, -.342));
    g.extrude({ points: lip }, eave - .203, .203, cream.material);
    const pt = ([x, z]: Point, y: number): Vec3 => [x, y, z];
    const [a, b, c, d] = lip.map(p => pt(p, eave));
    const w = pt(between(lip[0], lip[1], .5), ridge), e = pt(between(lip[2], lip[3], .5), ridge);
    red.quad(d, e, w, a);
    red.quad(b, w, e, c);
    cream.triangle(b, a, w);
    cream.triangle(d, c, e);
    red.strut(w, e, .196, 8);
    red.chain([a, w, b], .123, 6);
    red.chain([d, e, c], .123, 6);
    zinc.strut(b, c, .16);
    zinc.strut(a, d, .16);
    for (let row = 1; row < 11; row++) {
      const t = row / 11;
      const course = (start: Vec3, end: Vec3): Vec3 => [
        start[0] + (end[0] - start[0]) * t, eave + (ridge - eave) * t + .002, start[2] + (end[2] - start[2]) * t,
      ];
      red.strut(course(a, w), course(d, e), .026);
      red.strut(course(b, w), course(c, e), .026);
    }

    // Three broad light-coloured caps on the south pitch sit opposite
    // smaller red-roofed vents over the stair landings.
    function dormer(f: Face, u: number, span: number, roof: Members) {
      const cap = span / 2, shoulder = eave + .873, peak = shoulder + (span > 3 ? .71 : .423);
      const at = (x: number, y: number, depth: number) => f(u + x, y, depth);
      box(cream, f, u, eave + .437, -.968, span, .874, 2.312);
      cream.triangle(at(-cap, shoulder, .191), at(cap, shoulder, .191), at(0, peak, .191));
      const p = at(0, peak + .029, .317), q = at(0, peak + .029, -3.885);
      for (const side of [-1, 1]) {
        const r = at(side * (cap + .118), shoulder, .317), s = at(side * (cap + .118), shoulder, -2.116);
        const under = ([x, y, z]: Vec3): Vec3 => [x, y - .046, z];
        if (side === 1) {
          roof.quad(p, r, s, q);
          cream.quad(under(q), under(s), under(r), under(p));
        } else {
          roof.quad(q, s, r, p);
          cream.quad(under(p), under(r), under(s), under(q));
        }
        cream.chain([p, r, s], .113);
      }
      roof.strut(p, q, .11);
      const half = Math.min(cap * .466, .708);
      pane(iron, f, u - half, u + half, eave + .128, shoulder - .052, .206);
      for (let j = 0; j < 5; j++) pane(zinc, f, u - half, u + half, eave + .19 + .135 * j, eave + .225 + .135 * j, .231);
    }

    for (let unit = 0; unit < 3; unit++) {
      const x = (unit - 1) * step;
      const back = (1 - unit) * length(nw, ne) / 3;
      const seed = unit * 11 + 23;
      dormer(south, x, 4.49, cream);
      dormer(north, back, 1.916, red);
      // Recessed balcony glass and the staircase returns split the long
      // walls into the three bays visible from the southern waterway.
      for (const side of [-1, 1]) {
        box(cream, south, x + side * 2.411, 8.734, .49, .225, 16.948, 1.103);
        box(cream, north, back + side * 1.465, 8.762, .181, .157, 17.004, .437);
        const down = x + side * 2.748;
        zinc.chain([south(down, .065, .199), south(down, .282, .097), south(down, 17.028, .097), south(down, eave, .34)], .114, 6);
      }
      box(cream, south, x, 8.734, .881, .176, 16.948, .266);
      box(cream, south, x, 17.136, .473, 5.16, .279, 1.326);
      for (let n = 0; n < 6; n++) {
        const y = base + n * storey;
        box(n < 2 ? rose : cream, south, x, y + .448, .901, 4.72, .823, .217);
        box(cream, south, x, y + .038, .513, 5.022, .162, 1.173);
        box(cream, south, x, y + 2.602, .482, 4.741, .322, 1.117);
        for (const side of [-1, 1]) {
          const room = seed + (side > 0 ? 0 : 4);
          window(south, x + side * 1.214, y + .89, 2.085, 1.537, .864, n, room, 3);
          window(south, x + side * 4.788, y + .948, 2.028, 1.401, .032, n, room + 1, 3);
          window(north, back - side * 3.143, y + 1.273, 1.269, 1.058, .033, n, room + 2, 2);
          window(north, back - side * 5.431, y + 1.014, 1.752, 1.32, .033, n, room + 3, 2);
          if ((n * 3 + room) % 5 < 2) condenser(south, x + side * 3.268, y + 1.123);
          if (n && (room + n) % 4 === 0) {
            const mid = x + side * 1.214;
            for (const post of [mid - .834, mid + .834]) {
              iron.chain([south(post, y + .457, 1), south(post, y + .829, 1.75), south(post, y + .829, .976)], .028);
            }
            for (const d of [1.346, 1.738]) zinc.strut(south(mid - .973, y + .829, d), south(mid + .973, y + .829, d), .033);
          }
        }
        if (n > 0) window(north, back, y - .055, 1.703, 1.318, .05, n, seed + 8, 3);
      }

      // North-facing entrances under individual concrete canopies.
      box(iron, north, back, 1.417, .054, 1.904, 2.325, .152);
      box(zinc, north, back, .062, .777, 2.715, .394, 1.554);
      box(zinc, north, back, -.029, 1.72, 2.76, .316, .398);
      box(cream, north, back, 2.711, .762, 2.857, .224, 1.634);
      box(amber, north, back, 2.574, .65, .756, .054, .128);
      for (const side of [-1, 1]) {
        const u = back + side * .431;
        pane(glass, north, u - .377, u + .377, .765, 2.19, .14, seed * 5, 0);
        pane(amber, north, u - .377, u + .377, 2.285, 2.501, .14);
        zinc.strut(north(u - side * .249, 1.118, .177), north(u - side * .249, 1.55, .177), .033);
        for (const y of [1.061, 1.888]) iron.strut(north(u - .39, y, .159), north(u + .39, y, .159), .031);
        box(cream, north, back + side * 1.057, 1.416, .143, .217, 2.34, .349);
        iron.strut(north(back + side, 3.404), north(back + side, 2.79, 1.339), .052);
      }
    }
    for (const side of [-1, 1]) {
      const f = side < 0 ? west : east;
      const u = side * 3.536;
      for (let n = 0; n < 6; n++) {
        const y = base + storey * n;
        window(f, u, y + 1.284, 1.131, 1.133, .032, n, side > 0 ? 62 : 63, 2);
        if ((n + side) % 3 === 0) condenser(f, u - side * 1.27, y + .84);
      }
      box(cream, f, 0, 5.862, .032, 11.891, .117, .085);
      zinc.chain([f(-u, .078, .208), f(-u, .251, .091), f(-u, 16.94, .091), f(-u, 17.41, .281),
        f(-side * 6.289, eave, .314)], .117, 6);
      pane(iron, f, -.51, .51, eave + .244, eave + .972, .359);
      for (let k = 0; k < 5; k++) pane(zinc, f, -.51, .51, eave + .306 + .135 * k, eave + .34 + .135 * k, .372);
    }

    // The continuous belt of mature crowns is on the river side. Leave
    // the alley at the north and the end-wall footpaths unobstructed.
    for (const [x, z, h, r] of [[-13.27, 5.13, 6.57, 2.84], [10.64, 6.285, 8.06, 3.349]]) {
      box(zinc, south, x, -.086, z, 6.179, .61, 1.903);
      box(iron, south, x, .221, z, 5.921, .067, 1.681);
      tree(g, south(x, .243, z), h, r, iron.material, leaf.material);
      for (let j = 0; j < 16; j++) {
        const mid = x - 2.55 + .34 * j, height = .77 + .167 * Math.cos(3 * j + x);
        for (const side of [-1, 1]) {
          const depth = z + .41 * side;
          leaf.quad(south(mid - .195, .241, depth), south(mid - .265, height, depth - .31 * side),
            south(mid + .265, height, depth + .31 * side), south(mid + .195, .241, depth), .002, .995, .445, .005);
        }
      }
    }
    for (const m of [cream, red, iron, zinc, glass, amber, cool, leaf]) m.flush();
    return group();
  },
};
