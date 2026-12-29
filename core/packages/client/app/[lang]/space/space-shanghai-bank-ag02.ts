import { IcosahedronGeometry } from 'three';
import { between, block, front, length, panel, type Face } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Second row south of Dezhou Road. Four north dormers in the image, with
// both end bays stopping halfway up the depth of the OSM outline.
// https://www.openstreetmap.org/way/862247330
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214332/439058
// The section at 19 Lane 170 Xiying Road in this estate gives the pitch,
// projecting south balconies and six floors. No lift is assumed here.
// https://www.pudong.gov.cn/zwgk/ghj_gkml_zdgz_jzdtgs/2026/166/356235.html
// https://m.fang.com/xiaoqu/strategy/sh/1210764776.html
const way = 862247330;
const grade = .26, floors = 6, pitch = 2.8, eave = grade + floors * pitch + .54;
const peak = grade + 19.91, apron = .99;

export const bankAG02: ShanghaiSite = {
  key: 'bankAG02', ways: [way],
  build(lots, material) {
    const { g, outline, finish, group } = block('Jiyang I, Dezhou Road second row', [-2048, 9522], lots, material);
    const plan = outline(way);
    const [re, ne, se, sw, nw, rw, backW, backE] = plan;
    const wall = new Members(g, exteriorFinish(finish('Sand render', 0xe9dfc6, .04, .86, .022), 'dash'));
    const rose = new Members(g, exteriorFinish(finish('Red base', 0x9e5548, .05, .82, .016), 'dash'));
    const roof = new Members(g, exteriorFinish(finish('Tile roof', 0x903d32, .06, .73, .011), 'tile'));
    const trim = new Members(g, finish('Painted metal', 0xd8d5c6, .24, .45, .024));
    const iron = new Members(g, finish('Ironwork and reveals', 0x424345, .18, .63, .009));
    const glass = new Members(g, curtain(finish('Sliding sashes', 0x4e606d, .24, .25, .001), 'apartment'));
    const warm = new Members(g, finish('Warm curtains', 0xffd59c, .03, .67, .57));
    const cool = new Members(g, finish('Pale blinds', 0xcfdee9, .03, .65, .31));
    const leaves = new Members(g, finish('Courtyard foliage', 0x49643e, .02, .94, .015));

    const bodyE = between(se, ne, apron / length(ne, se));
    const bodyW = between(sw, nw, apron / length(nw, sw));
    const body = [re, ne, bodyE, bodyW, nw, rw, backW, backE];
    g.extrude({ points: plan }, -.78, grade + .78, iron.material);
    g.extrude({ points: body }, grade, 2 * pitch, rose.material);
    g.extrude({ points: body }, grade + 2 * pitch, eave - grade - 2 * pitch, wall.material);
    const south = front(bodyE, bodyW), north = front(backW, backE);
    const span = length(backW, backE), bay = span / 4;
    const half = length(se, sw) / 2, r = span / 2;
    const outward = front(se, sw);
    const box = (f: Face, m: Members, x: number, y: number, z: number, w: number, h: number, d: number) =>
      panel(g, f, [w, h, d], [x, y, z], m.material);
    const sheet = (f: Face, m: Members, l: number, b: number, w: number, h: number, z: number,
      u = 0, v = 0, n = 1) => m.quad(f(l + w, b, z), f(l + w, b + h, z),
      f(l, b + h, z), f(l, b, z), u, v, u + n, v + 1);

    function sash(f: Face, x: number, y: number, z: number, w: number, h: number, n: number, seed: number) {
      const a = x - w / 2;
      const key = Math.imul(seed ^ 113, 0x9e3779b1);
      const lit = (Math.imul(key ^ (key >>> 14), 0x85ebca6b) >>> 8) % 31;
      const room = lit < 7 ? warm : lit < 10 ? cool : glass;
      sheet(f, iron, a - .07, y - .047, w + .14, h + .107, z);
      sheet(f, glass, a, y, w, h, z + .018, seed * 3, Math.floor(y / pitch), n);
      if (room !== glass) {
        const left = seed % n === 0 ? w / n : .054;
        const right = seed % 3 === 0 && n > 2 ? w / n : .08;
        sheet(f, room, a + left, y, w - left - right, h - .294, z + .045);
      } else if (seed % 4 === 0) {
        sheet(f, trim, a + seed % n * w / n, y + h * .43, w / n, h * .56, z + .047);
      }
      for (let j = 0; j <= n; j++) {
        sheet(f, trim, a + w * j / n - .025, y, .05, h, z + .062);
      }
      sheet(f, trim, a, y + h - .32, w, .044, z + .066);
      sheet(f, trim, a - .075, y - .053, w + .15, .083, z + .078);
      trim.quad(f(a - .075, y + .03, z + .078), f(a + w + .075, y + .03, z + .078),
        f(a + w + .075, y + .03, z), f(a - .075, y + .03, z));
    }

    function aircon(f: Face, x: number, y: number) {
      box(f, trim, x, y, .228, .845, .514, .339);
      sheet(f, iron, x - .317, y - .174, .538, .36, .411);
      for (let i = -1; i <= 1; i++) sheet(f, trim, x - .317, y - .012 + i * .089, .538, .024, .42);
    }

    for (let j = 0; j < 4; j++) {
      const centre = bay * (j - 1.5);
      const core = -centre;
      // The short landing windows are offset half a storey from the flats.
      box(north, wall, core, 8.82, .12, 2.51, 17.09, .412);
      box(north, rose, core, 3.05, .283, 2.55, 5.58, .161);
      for (let k = 0; k < floors - 1; k++) {
        sash(north, core, grade + 2.81 + k * pitch, .413, 1.56, 1.39, 3, 45 * j + 13 * k + 208);
      }
      box(north, iron, core, 1.46, .39, 1.99, 2.41, .151);
      sheet(north, glass, core - .832, .54, 1.664, 1.81, .481, 5 * j, 2, 2);
      box(north, trim, core, 1.45, .532, .098, 2.35, .089);
      box(north, trim, core, 2.677, .868, 2.73, .15, 1.82);
      box(north, warm, core, 2.564, .91, .95, .099, .264);
      box(north, trim, core, -.176, .74, 2.59, .83, 1.43);
      box(north, iron, core, -.27, 1.677, 2.81, .648, .47);
      const downpipe = core + 1.611;
      trim.chain([north(downpipe, .07, .251), north(downpipe, .35, .126),
        north(downpipe, eave - .37, .126), north(downpipe, eave, .32)], .116, 6);
      for (const side of [-1, 1]) {
        const u = core + 1.198 * side;
        iron.chain([north(u, .21, .45), north(u, 1.076, .45), north(u, 1.076, 1.275),
          north(u, .88, 1.86), north(u, .01, 1.86)], .042);
        iron.strut(north(u, .204, 1.275), north(u, 1.076, 1.275), .041);
      }

      for (const s of [-1, 1]) {
        const x = centre + s * 4.265;
        const drain = x - s * 1.98;
        trim.strut(south(drain, .18, .097), south(drain, eave - .18, .097), .101, 6);
        for (const edge of [x - 1.787, x + 1.787]) {
          box(south, wall, edge, 8.71, .515, .123, 16.92, 1.08);
        }
        for (let k = 0; k < floors; k++) {
          const y = grade + pitch * k;
          const seed = 195 + j * 71 + k * 13 + s * 19;
          const render = k < 2 ? rose : wall;
          // The middle windows sit behind the enclosed end loggias.
          sash(south, centre + s * 1.214, y + .91, .057, 1.84, 1.56, 3, seed);
          box(south, render, x, y + .51, .517, 3.54, 1.02, 1.132);
          box(south, trim, x, y + 2.702, .503, 3.58, .196, 1.132);
          const open = seed % 7 === 0 && k > 0;
          sash(south, x, y + 1.055, open ? .094 : .933, 3.424, 1.523, 4, seed + 8);
          if (open) {
            iron.strut(south(x - 1.79, y + 1.18, 1.002), south(x + 1.79, y + 1.18, 1.002), .051);
            for (let i = -6; i <= 6; i++) sheet(south, iron, x + i * .26, y + 1, .025, .18, 1.002);
          }
          if (seed % 4 === 1) {
            for (const side of [-1, 1]) {
              const u = x + side * 1.53;
              iron.strut(south(u, y + .79, 1.012), south(u, y + 1.082, 1.82), .042);
            }
            for (const d of [1.45, 1.79]) {
              trim.strut(south(x - 1.55, y + 1.07, d), south(x + 1.55, y + 1.07, d), .036);
            }
          }
          if (seed % 3 === 0) aircon(south, centre + s * 1.44, y + .48);
          sash(north, core + s * 2.579, y + 1.401, .052, 1.182, .979, 2, seed + 43);
          sash(north, core + s * 4.833, y + .986, .059, 1.929, 1.4, 2, seed + 75);
        }
      }
    }

    // Follow the short end walls and the two returns of the stepped plan.
    for (const [i, a] of body.entries()) {
      if (i === 2 || i === 6) continue;
      const b = body[(i + 1) % body.length], f = front(a, b), span = length(a, b);
      box(f, trim, 0, eave - .075, .113, span + .35, .192, .34);
      for (let k = 1; k < floors; k++) sheet(f, trim, -span / 2, grade + k * pitch, span, .058, .026);
      if (i === 1 || i === 3) {
        for (let k = 0; k < floors; k++) {
          const y = grade + k * pitch;
          sash(f, 0, y + .94, .07, 2.47, 1.52, 3, 131 * i + k);
          if ((i + 2 * k) % 3 === 2) aircon(f, i === 1 ? 1.45 : -1.45, y + .48);
        }
      }
    }
    for (const s of [-1, 1]) {
      const edge = s * (half - 1.61);
      for (let k = 0; k < floors; k++) {
        sash(south, edge, grade + .938 + k * pitch, .056, 2.104, 1.524, 3, 91 + 11 * s + k);
      }
    }

    // The front skirt extends along the whole row. Each clipped rear
    // corner has a short hip and a vertical triangular gable above it.
    const w = half + .3, end = r + .29, z = -5.84, back = -11.73;
    const p = outward;
    roof.quad(p(-w, eave, .334), p(w, eave, .334), p(end, peak, z), p(-end, peak, z));
    roof.quad(p(end, eave, back), p(-end, eave, back), p(-end, peak, z), p(end, peak, z));
    roof.strut(p(-end, peak, z), p(end, peak, z), .174, 7);
    // Shallow laps follow the pitch across the clipped hips.
    for (let row = 1; row < 12; row++) {
      const t = row / 12, y = eave + t * (peak - eave), x = w + t * (end - w);
      const frontZ = .334 + t * (z - .334), rearZ = back + t * (z - back);
      roof.strut(p(-x, y, frontZ), p(x, y, frontZ), .042);
      roof.strut(p(-end, y, rearZ), p(end, y, rearZ), .042);
    }
    for (const s of [-1, 1]) {
      const q = p(s * w, eave, .334), t = p(s * w, eave, z);
      const u = p(s * end, peak, z), v = p(s * end, eave, back);
      const base = p(s * end, eave, z);
      if (s > 0) {
        roof.triangle(q, t, u);
        wall.triangle(base, v, u);
        wall.triangle(t, base, u);
      } else {
        roof.triangle(t, q, u);
        wall.triangle(v, base, u);
        wall.triangle(base, t, u);
      }
      roof.chain([q, u, v], .131, 6);
      trim.chain([q, t, base, v], .154);
    }
    box(outward, trim, 0, eave - .108, -.42, 2 * w, .218, 1.49);
    box(outward, trim, 0, eave - .09, back + .16, 2 * end, .181, .49);
    for (let i = 0; i < 4; i++) {
      const x = bay * (i - 1.5);
      for (const s of [-1, 1]) {
        const depth = s > 0 ? .154 : back + .176;
        const a = p(x - s * 1.23, eave + .79, depth), b = p(x + s * 1.23, eave + .79, depth);
        const c = p(x, eave + 1.571, depth), d = p(x, eave + 1.571, depth - s * 3.69);
        const l = p(x - s * 1.23, eave, depth), h = p(x + s * 1.23, eave, depth);
        const l2 = p(x - s * 1.23, eave + .79, depth - s * 1.995);
        const h2 = p(x + s * 1.23, eave + .79, depth - s * 1.995);
        wall.quad(l, h, b, a);
        wall.triangle(a, b, c);
        wall.triangle(l, a, l2);
        wall.triangle(b, h, h2);
        roof.quad(a, c, d, l2);
        roof.quad(c, b, h2, d);
        trim.chain([a, c, b], .114);
        const f = s > 0 ? outward : north;
        sheet(f, iron, s * x - .404, eave + .137, .808, .545, .217);
        for (let k = 0; k < 4; k++) sheet(f, trim, s * x - .404, eave + .192 + .138 * k, .808, .033, .239);
      }
    }

    // Planted pockets along the apartment fronts, leaving the northern
    // landings and the shared access lane between the parallel rows clear.
    for (const [j, x] of [-23.8, -8.8, 5.12, 20.92].entries()) {
      const h = [4.33, 5.2, 6.1, 4.8][j], z = 2.91 + (j % 2) * .69;
      box(outward, wall, x, -.351, z, 3.43, .636, 1.857);
      box(outward, leaves, x, .025, z, 3.243, .135, 1.669);
      iron.strut(p(x, -.07, z), p(x, h * .783, z), .166, 6);
      for (let k = 0; k < 6; k++) {
        const angle = 2.4 * k + j * .73;
        const scale = .76 + h * .048 + k * .026;
        const centre = p(x + Math.cos(angle) * (1.03 - k * .12), h * (.495 + k * .072),
          z + Math.sin(angle) * (1.04 - k * .124));
        g.add(new IcosahedronGeometry(scale, 0).scale(1.14, 1.012, .962).rotateY(angle), leaves.material, centre);
      }
    }
    for (const m of [wall, rose, roof, trim, iron, glass, warm, cool, leaves]) m.flush();
    return group();
  },
};
