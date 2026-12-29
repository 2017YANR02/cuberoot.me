import { between, block, front, length, panel, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// The location inset on the No. 35 application shows No. 90, six floors
// and its stepped south frontage immediately north of the 91–92 slab.
// Use No. 35's section as a guide to the storey pitch and ridge height.
// https://www.pudong.gov.cn/zwgk/ghj_gkml_zdgz_jzdtgs/2026/44/351356/1edfc7deac894b218ff37b1061ed62ce.pdf
// The roof, enclosed balconies and finishes follow local renovation photos.
// https://news.xinmin.cn/2022/09/24/32236750.html
const way = 862247240;
const ground = .26, pitch = 2.8, floors = 6, deck = ground + pitch * floors;

export const bankY02: ShanghaiSite = {
  key: 'bankY02', ways: [way],
  build(lots, material) {
    const { g, outline, finish, group } = block('Jiyang estate, 90 Lane 550 Yaohua Road', [-2218, 9128], lots, material);
    const plan = outline(way), [nw, ne, se, sw] = plan;
    const width = length(nw, ne), depth = length(ne, se);
    const wall = new Members(g, exteriorFinish(finish('Cream render', 0xe4dfd0, .04, .85, .023), 'dash'));
    const oxide = new Members(g, exteriorFinish(finish('Red ochre render', 0xa65945, .03, .8, .017), 'dash'));
    const roof = new Members(g, exteriorFinish(finish('Pan tiles', 0x963d2d, .06, .7, .012), 'tile'));
    const trim = new Members(g, finish('Painted eaves', 0xf3f1e6, .11, .62, .024));
    const frame = new Members(g, finish('Aluminium', 0xc7c7bd, .43, .39, .014));
    const iron = new Members(g, finish('Recesses and rails', 0x414347, .26, .52, .005));
    const glass = new Members(g, curtain(finish('Home glazing', 0x526374, .22, .26, .002), 'apartment'));
    const warm = new Members(g, finish('Lamplit curtains', 0xffd59c, .03, .75, .47));
    const cool = new Members(g, finish('Cool blinds', 0xcfdee9, .04, .71, .28));

    // The front loggias occupy the last metre of the mapped building.
    const recess = 1.14;
    const right = between(se, ne, recess / depth), left = between(sw, nw, recess / depth);
    const core = [nw, ne, right, left];
    g.extrude({ points: plan }, -.79, .79 + ground, iron.material);
    g.extrude({ points: core }, ground, pitch * 2, oxide.material);
    g.extrude({ points: core }, ground + pitch * 2, pitch * 4, wall.material);
    g.extrude({ points: plan }, deck, .23, wall.material);

    function elevation(a: Point, b: Point) {
      const at = front(a, b), half = length(a, b) / 2;
      function box(m: Members, x: number, y: number, d: number, w: number, h: number, z: number) {
        panel(g, at, [w, h, z], [x, y, d], m.material);
      }
      function face(m: Members, l: number, r: number, lo: number, hi: number, d: number, u = 0, v = 0) {
        m.quad(at(r, lo, d), at(r, hi, d), at(l, hi, d), at(l, lo, d), u, v, u + 1, v + 1);
      }
      function rail(m: Members, l: number, r: number, y: number, d: number, size: number) {
        m.strut(at(l, y, d), at(r, y, d), size);
      }
      function lights(x: number, y: number, d: number, w: number, h: number, n: number, seed: number) {
        const l = x - w / 2, r = x + w / 2;
        const nRoom = Math.imul(seed, 0x9e3779b1);
        const shade = ((nRoom ^ (nRoom >>> 11)) >>> 0) % 37;
        const cover = (seed % 5) / 9;
        face(iron, l - .065, r + .065, y - .066, y + h + .065, d);
        for (let j = 0; j < n; j++) {
          const a = l + j * w / n, b = l + (j + 1) * w / n;
          const light = shade < 9 ? warm : shade < 13 ? cool : glass;
          const room = j === n - 1 && seed % 2 ? glass : light;
          const floor = Math.floor(y / pitch);
          face(room, a, b, y, y + h - .34, d + .014, seed + j, floor);
          face(room === glass || seed % 3 ? glass : room, a, b, y + h - .34, y + h, d + .02, seed + j, floor + 6);
          if (cover > 0 && j === seed % n) {
            face(frame, a, b, y + (h - .34) * (1 - cover), y + h - .34, d + .029);
          }
          if (room !== glass) {
            const fold = .053 + ((seed + j) % 4) * .04;
            face(frame, a, a + fold, y, y + h - .34, d + .032);
            face(iron, b - .053, b, y, y + (h - .34) * .86, d + .033);
          }
        }
        // Return the outer sill and jambs to the wall. The sash sits
        // forward of the blind, with a separate shallow transom above.
        for (const s of [-1, 1]) {
          const edge = x + s * (w / 2 + .023);
          const p = s < 0 ? d : d + .078, q = s < 0 ? d + .078 : d;
          frame.quad(at(edge, y, p), at(edge, y + h, p), at(edge, y + h, q), at(edge, y, q));
        }
        for (let j = 0; j <= n; j++) {
          const s = l + j * w / n;
          frame.strut(at(s, y, d + .055), at(s, y + h, d + .055), .048);
        }
        rail(frame, l - .03, r + .03, y + h, d + .056, .066);
        rail(frame, l - .03, r + .03, y + h - .34, d + .056, .044);
        box(trim, x, y - .046, d + .044, w + .21, .092, .25);
      }
      function condenser(x: number, y: number) {
        box(frame, x, y, .27, .83, .53, .35);
        face(iron, x - .33, x + .21, y - .206, y + .206, .45);
        for (let j = -2; j <= 2; j++) {
          face(frame, x - .33, x + .21, y + j * .078 - .01, y + j * .078 + .01, .464);
        }
        for (const s of [-.32, .32]) {
          iron.chain([at(x + s, y - .54), at(x + s, y - .29, .43), at(x + s, y - .29)], .036);
        }
        const dir = Math.sign(x);
        frame.chain([at(x + dir * .4, y, .23), at(x + dir * .53, y - .076, .2),
          at(x + dir * .575, y + .25, .14), at(x + dir * .575, y + .25)], .049, 5);
      }
      function drain(x: number) {
        frame.chain([at(x, .04, .12), at(x, deck - .25, .12), at(x, deck + .24, .38)], .115, 7);
        for (let i = 0; i < floors; i++) rail(iron, x - .09, x + .09, ground + .57 + i * pitch, .16, .036);
      }
      return { at, half, face, box, rail, lights, condenser, drain };
    }

    const south = elevation(right, left), north = elevation(nw, ne);
    const west = elevation(left, nw), east = elevation(ne, right);
    for (const end of [west, east]) {
      for (let j = 1; j < floors; j++) {
        const y = ground + j * pitch;
        end.face(frame, -end.half, end.half, y - .032, y + .032, .017);
      }
      for (const sign of [-1, 1]) {
        const x = sign * (end.half - .47);
        end.box(wall, x, 11.46, .038, .26, 11.15, .102);
        end.box(oxide, x, 3.045, .038, .26, 5.57, .102);
      }
      end.box(trim, 0, 5.86, .058, end.half * 2, .111, .15);
    }
    west.drain(4.5);
    east.drain(-4.5);
    for (const s of [-1, 1]) {
      const end = s < 0 ? west : east;
      north.drain(s * 8.46);
      south.drain(s * 8.45);
      const bay = s * 5.85, l = bay - 2.12, r = bay + 2.12;
      for (let i = 0; i < floors; i++) {
        const y = ground + i * pitch, render = i < 2 ? oxide : wall;
        const seed = 91 + 16 * i + 29 * s;
        end.lights(3.19 * s, y + .97, .057, 1.26, 1.45, 2, seed + 32);
        if ((i + s) % 3 !== 0) end.condenser(2.06 * s, y + .77);
        north.lights(s * 3.19, y + 1.22, .059, 1.35, 1.15, 2, seed + 9);
        north.lights(s * 6.41, y + .94, .059, 2.17, 1.5, 3, seed + 26);
        south.lights(s * 1.91, y + .87, .075, 2.29, 1.54, 3, seed + 11);
        if (i === 2 || i === 4 || (i === 5 && s < 0)) south.condenser(s * 1.51, y + .44);

        // The solid apron, corner returns and glazing follow different
        // depths. Some residents kept the open drying gallery.
        south.box(render, bay, y + .46, .545, 4.35, .92, 1.16);
        south.box(trim, bay, y + .058, .58, 4.48, .135, 1.27);
        for (const x of [l, r]) {
          south.box(render, x, y + 1.86, .54, .118, 1.88, 1.15);
        }
        if (i === (s > 0 ? 4 : 2)) {
          south.lights(bay, y + 1.055, .067, 3.48, 1.45, 4, seed);
          south.rail(iron, l, r, y + 1.18, 1.08, .059);
          for (let j = 0; j <= 14; j++) {
            const x = l + j * (r - l) / 14;
            iron.strut(south.at(x, y + .91, 1.08), south.at(x, y + 1.18, 1.08), .025);
          }
        } else {
          south.lights(bay, y + .976, 1.037, 4.1, 1.67, i % 3 === 2 ? 6 : 5, seed);
          south.box(render, bay, y + 2.73, 1.02, 4.12, .14, .22);
        }
        if (i === 0 || i === 1) {
          for (let j = 1; j < 22; j++) {
            const x = l + (r - l) * j / 22;
            iron.strut(south.at(x, y + .98, 1.215), south.at(x, y + 2.64, 1.215), .02);
          }
          for (const h of [1.03, 1.91, 2.62]) south.rail(iron, l, r, y + h, 1.215, .031);
        }
        if (i === 1 || i === 3 || (i === 5 && s > 0)) {
          for (const x of [l + .27, r - .27]) {
            frame.chain([south.at(x, y + .55, 1.11), south.at(x, y + .92, 2.01),
              south.at(x, y + .92, 1.1)], .039);
          }
          for (let j = 0; j < 4; j++) south.rail(frame, l + .27, r - .27, y + .94, 1.37 + j * .205, .03);
        }
      }
    }

    // North-facing half landings under a single attic dormer.
    north.box(oxide, 0, 8.61, .18, 2.91, 17.06, .49);
    for (const s of [-1, 1]) north.box(trim, s * 1.51, 8.63, .25, .142, 17.03, .57);
    for (let i = 0; i < floors - 1; i++) {
      const y = ground + pitch * (i + .5) + 1.24;
      north.lights(0, y, .475, 1.48, 1.48, 3, 42 + i * 7);
    }
    north.box(iron, 0, 1.41, .461, 1.95, 2.47, .11);
    for (const x of [-.446, .446]) {
      north.face(glass, x - .39, x + .39, .65, 2.29, .527, 13, 1);
      north.box(frame, x * .21, 1.34, .59, .037, .47, .057);
    }
    north.box(trim, 0, 2.658, .85, 2.77, .164, 1.78);
    north.box(warm, 0, 2.54, 1.28, .73, .08, .176);
    north.box(frame, 0, -.145, .91, 2.68, .758, 1.66);
    for (let i = 0; i < 3; i++) {
      north.box(frame, 0, -.227 - .08 * i, 1.904 + i * .328, 2.73, .598 - .16 * i, .328);
    }
    for (const s of [-1, 1]) {
      const x = s * 1.22;
      iron.chain([north.at(x, .19, .73), north.at(x, 1.06, .73), north.at(x, 1.06, 1.64),
        north.at(x, .624, 2.52), north.at(x, -.285, 2.52)], .054, 6);
      iron.strut(north.at(x, .15, 1.64), north.at(x, 1.06, 1.64), .05);
    }

    // Hipped clay roof. Its axis follows the surveyed west–east span.
    const at = front(between(ne, se, .5), between(nw, sw, .5));
    const a = width / 2 + .34, b = depth / 2 + .37, r = a - 4.73;
    const eave = deck + .35, peak = ground + 19.39;
    panel(g, at, [2 * a, .074, 2 * b], [0, deck + .215, 0], trim.material);
    for (const s of [-1, 1]) {
      const p = at(-s * a, eave, s * b), q = at(s * a, eave, s * b);
      const t = at(s * r, peak), u = at(-s * r, peak);
      roof.quad(p, q, t, u);
      roof.triangle(q, at(s * a, eave, -s * b), t);
      oxide.chain([p, u, at(-s * a, eave, -s * b)], .152, 6);
      trim.chain([at(-s * a, eave - .114, s * b), at(s * a, eave - .114, s * b),
        at(s * a, eave - .114, -s * b)], .236);
      const rows = Math.round((peak - eave) / .218);
      for (let j = 1; j < rows; j++) {
        const f = j / rows, y = eave + (peak - eave) * f;
        const x = s * (a + (r - a) * f), z = s * b * (1 - f);
        roof.chain([at(-x, y, z), at(x, y, z), at(x, y, -z)], .037);
      }
    }
    oxide.strut(at(-r, peak), at(r, peak), .167, 8);
    for (const s of [-1, 1]) {
      const w = s > 0 ? 2.03 : 1.24, z = s * (b - .22);
      const top = s > 0 ? 18.81 : 19.1, e = s > 0 ? 17.47 : 18.62;
      const p = at(-s * w, e, z), q = at(s * w, e, z), t = at(0, top, z);
      const back = at(0, top, s * b * (peak - top) / (peak - eave));
      trim.triangle(p, q, t);
      roof.triangle(q, back, t);
      roof.triangle(p, t, back);
      trim.chain([p, t, q], .098);
      if (s < 0) {
        trim.quad(at(w, eave, z), at(-w, eave, z), q, p);
        const left = at(w, eave, z), right = at(-w, eave, z);
        const foot = s * b * (peak - e) / (peak - eave);
        trim.triangle(left, p, at(w, e, foot));
        trim.triangle(q, right, at(-w, e, foot));
        roof.triangle(p, back, at(w, e, foot));
        roof.triangle(q, at(-w, e, foot), back);
        north.face(iron, -.355, .355, 17.69, 18.42, .181);
        for (let j = 0; j < 5; j++) north.rail(frame, -.35, .35, 17.72 + j * .155, .205, .044);
      }
    }
    for (const m of [wall, oxide, roof, trim, frame, iron, glass, warm, cool]) m.flush();
    return group();
  },
};
