import { between, block, length, localFace, panel, type Face, type Plan } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Yaohua Rd, New Century Garden. Four stair units on the long slab north
// of way/862246822. The estate plan places Nos. 83–86 near this row.
// https://m.fang.com/xiaoqu/strategy/sh/1210019583.html
// https://www.taiwu.com/ershoufang/TWS2026092200062.html (six floors)
// https://news.lianjia.com/sh/xiaoqu/5011000013480.html
// https://m.fang.com/xiaoqu/photo/sh/1210019583.html
// Esri World Imagery, z19 column 439055 row 214318. Four raised roof
// sections, four pairs of southern bays and a more broken north edge.
// Bay sections, landing heights and occupied flats are approximations.
export const bankW05: ShanghaiSite = {
  key: 'bankW05',
  ways: [862246819],
  build(lots, material) {
    const { g, outline, finish, group } = block('New Century Garden west inner row', [-2244, 8628], lots, material);
    g.group.position.y = -1;
    const plot = outline(862246819);
    const [sw, nw, ne, se] = plot, span = length(sw, se) - .98;
    if (plot.length !== 4 || span < 71 || span > 73 || sw[1] < nw[1] || sw[0] > se[0]) {
      throw Error('Recheck the four stair units on the New Century Garden west row');
    }
    const heading = Math.atan2(se[1] - sw[1], se[0] - sw[0]);
    const [x, z] = between(sw, ne, .5);
    const local = localFace(x, z, heading);
    const run = span / 4, half = 5.15, plinth = .31, pitch = 2.8, eave = plinth + 6 * pitch;
    const south: Face = (u, y, d = 0) => local(u, y, half + d);
    const north: Face = (u, y, d = 0) => local(-u, y, -half - d);
    const end = (s: number): Face => (u, y, d = 0) => local(s * (span / 2 + d), y, -s * u);

    const plaster = new Members(g, finish('pale apricot render', 0xe5cfae, .012, .812, .061));
    const ivory = new Members(g, finish('white window casings', 0xf4ebdc, .107, .588, .082));
    const base = new Members(g, finish('grey rusticated base', 0x9e9c91, .04, .811, .041));
    const shadow = new Members(g, finish('projecting sill returns', 0xb7987e, .03, .766, .047));
    const tile = new Members(g, finish('weathered pantiles', 0x695b55, .034, .773, .036));
    const dark = new Members(g, finish('shaded rooms', 0x30404c, .192, .355, .019));
    const sky = new Members(g, curtain(finish('sky in windows', 0x677f8b, .237, .269, .012), 'apartment'));
    const warm = new Members(g, finish('warm flats', 0xdca774, .082, .471, .783));
    const cool = new Members(g, finish('cool flats', 0xabc6d9, .127, .428, .641));
    exteriorFinish(tile.material, 'tile');
    exteriorFinish(plaster.material, 'dash');
    const room = (id: number) => {
      const seed = Math.imul(id + 251, 2654435761);
      const r = (Math.imul(seed ^ (seed >>> 13), 17389) >>> 0) % 100;
      return r < 18 ? warm : r < 26 ? cool : r < 74 ? sky : dark;
    };
    function face(m: Members, f: Face, a: number, b: number, y: number, h: number, d = 0, u = 0, v = 0) {
      m.quad(f(a, h, d), f(a, y, d), f(b, y, d), f(b, h, d), u, v + 1, u + 1, v);
    }
    function box(m: Members, f: Face, u: number, y: number, d: number, w: number, h: number, t: number) {
      panel(g, f, [w, h, t], [u, y, d], m.material);
    }

    // The reveals are actual openings in the wall. Even at a grazing angle
    // the glass does not compete with an unbroken backing plane.
    function windowBay(f: Face, a: number, b: number, c: number, w: number, k: number, pane: Members,
      bottom = .82, top = 2.37, d = 0) {
      const m = k === 0 ? base : plaster, y = plinth + pitch * k;
      const l = c - w / 2, r = c + w / 2, sill = y + bottom, head = y + top, back = d - .173;
      face(m, f, a, l, y, y + pitch, d);
      face(m, f, r, b, y, y + pitch, d);
      face(m, f, l, r, y, sill, d);
      face(m, f, l, r, head, y + pitch, d);
      shadow.quad(f(l, head, d), f(l, sill, d), f(l, sill, back), f(l, head, back));
      shadow.quad(f(r, head, back), f(r, sill, back), f(r, sill, d), f(r, head, d));
      dark.quad(f(l, head, d), f(l, head, back), f(r, head, back), f(r, head, d));
      ivory.quad(f(l, sill, back), f(l, sill, d), f(r, sill, d), f(r, sill, back));
      const u = Math.round(c * 2 + (f === south ? 90 : 267)) * 5 + 2;
      face(pane, f, l, c - .034, sill, head, back, u, k);
      face(ivory, f, c - .034, c + .034, sill, head, back);
      face(pane, f, c + .034, r, sill, head, back, u + 1, k);
    }

    // The projecting south bays have rounded corners and a slight bow to
    // their front. Some balconies have been glazed in by their occupants.
    const bow: Plan = [[-2.08,0],[-2.08,.78],[-1.72,1.21],[0,1.426],[1.72,1.21],[2.08,.78],[2.08,0]];
    function balcony(c: number, k: number, id: number) {
      const y = plinth + k * pitch, top = y + pitch;
      const open = k > 0 && (id % 7 === 2 || id % 11 === 4);
      const glass = room(id), apron = k ? plaster : base;
      const at = (i: number, h: number) => south(c + bow[i][0], h, bow[i][1]);
      for (let i = 1; i < bow.length; i++) {
        const strip = (m: Members, lo: number, hi: number) =>
          m.quad(at(i - 1, hi), at(i - 1, lo), at(i, lo), at(i, hi));
        if (!k) strip(base, -.061, y);
        strip(ivory, y, y + .145);
        strip(apron, y + .145, y + .935);
        strip(ivory, y + .935, y + 1.025);
        if (!open) {
          const lo = y + 1.025, hi = top - .112, count = i === 3 || i === 4 ? 2 : 1;
          const pane = i === 1 || i === 6 ? sky : glass;
          const col = 5 * Math.round(c + 48) + i - 1;
          const width = length(bow[i - 1], bow[i]);
          for (let j = 0; j < count; j++) {
            const t = j / count, next = (j + 1) / count;
            const [a, da] = between(bow[i - 1], bow[i], t);
            const [b, db] = between(bow[i - 1], bow[i], next - .074 / width);
            const [u, d] = between(bow[i - 1], bow[i], next);
            pane.quad(south(c + a, hi, da), south(c + a, lo, da), south(c + b, lo, db), south(c + b, hi, db),
              col + t, k + 1, col + next, k);
            ivory.quad(south(c + b, hi, db), south(c + b, lo, db), south(c + u, lo, d), south(c + u, hi, d));
          }
        }
        strip(shadow, top - .112, top);
        if (open) {
          shadow.triangle(south(c, y), at(i - 1, y), at(i, y));
          ivory.triangle(south(c, top), at(i, top), at(i - 1, top));
        }
      }
      if (open) {
        windowBay(south, c - 2.08, c + 2.08, c, 2.96, k, glass, .096);
        for (const i of [3, 4]) {
          for (let j = 1; j <= 3; j++) {
            const [a, da] = between(bow[i - 1], bow[i], j / 4 - .017);
            const [b, db] = between(bow[i - 1], bow[i], j / 4 + .017);
            ivory.quad(south(c + a, y + 1.213, da), south(c + a, y + 1.025, da),
              south(c + b, y + 1.025, db), south(c + b, y + 1.213, db));
          }
        }
        ivory.chain([at(2, y + 1.213), at(3, y + 1.213), at(4, y + 1.213)], .056);
      }
    }

    // Flat landing roof on the north, and a lower tiled ridge behind each
    // pair of south balconies. The end walls stay blank except for one stack.
    box(base, local, 0, (plinth - .11) / 2, 0, span + .078, plinth + .11, 2 * half + .11);
    box(shadow, local, 0, eave + .093, 0, span + .392, .196, half * 2 + .42);
    box(ivory, local, 0, eave + .226, 0, span + .542, .104, half * 2 + .568);
    for (const s of [-1, 1]) {
      const f = end(s);
      for (let k = 0; k < 6; k++) {
        windowBay(f, -half, half, -.35 * s, 1.32, k, room(461 - 27 * s + 7 * k));
        box(ivory, f, -.35 * s, plinth + pitch * k + .794, .032, 1.57, .114, .185);
      }
      box(ivory, f, 0, plinth + pitch, .038, half * 2 + .26, .154, .183);
    }
    for (const f of [north, south]) box(ivory, f, 0, plinth + pitch, .033, span, .153, .216);

    for (let unit = 0; unit < 4; unit++) {
      const c = run * (unit - 1.5), r = run / 2, stair = -c;
      for (let k = 0; k < 6; k++) {
        const y = plinth + k * pitch, id = 96 * unit + 15 * k;
        const center = k === 5 ? 1.75 : 1.42;
        windowBay(south, c - 1.64, c + 1.64, c, center, k, room(id));
        for (const s of [-1, 1]) {
          const flat = id + (s === 1 ? 1 : 7);
          balcony(c + s * 3.72, k, flat);
          const x = c + s * 7.26;
          windowBay(south, c + (s > 0 ? 5.8 : -r), c + (s > 0 ? r : -5.8), x, 2.04, k, room(flat + 1));
          box(ivory, south, x, y + .786, .026, 2.294, .122, .256);
          if (flat % 4 !== 2) {
            const a = x - s * .491 - .417, b = a + .834;
            const low = y + .123, high = y + .637;
            const edge = (u: number, h: number) => south(u, h, .37);
            base.quad(south(a, high), south(a, low), edge(a, low), edge(a, high));
            base.quad(edge(b, high), edge(b, low), south(b, low), south(b, high));
            ivory.quad(south(a, high), edge(a, high), edge(b, high), south(b, high));
            shadow.quad(edge(a, low), south(a, low), south(b, low), edge(b, low));
            face(base, south, a, a + .254, low, high, .37);
            face(dark, south, a + .254, b, low, high, .37);
          }
          const a = stair + s * 3.39, b = stair + s * 7.07;
          windowBay(north, a - 1.75, a + 1.75, a, 1.31, k, room(flat + 2), 1.145, 2.38);
          windowBay(north, stair + (s > 0 ? 5.14 : -r), stair + (s > 0 ? r : -5.14),
            b, 2.26, k, room(flat + 3));
          face(k ? plaster : base, (u, h, d) => north(stair + s * 1.64 + s * (d ?? 0), h, -s * u),
            s > 0 ? -.86 : 0, s > 0 ? 0 : .86, y, y + pitch);
        }
        windowBay(north, stair - 1.64, stair + 1.64, stair, k ? 1.37 : 1.89, k,
          k ? (k + unit) % 3 === 1 ? warm : sky : dark, k ? .311 : .016, k ? 2.149 : 2.36, .86);
        if (k) box(ivory, north, stair, y + .249, .882, 1.66, .139, .224);
      }
      for (const s of [-1, 1]) {
        const u = stair + 1.294 * s;
        box(ivory, north, u, 1.573, 1.031, .224, 2.563, .478);
        const v = c + 6.029 * s;
        base.strut(south(v, .213, .063), south(v, eave + .085, .063), .139, 6);
      }
      box(shadow, north, stair, 2.848, 1.13, 3.213, .214, .852);
      box(ivory, north, stair, 2.952, 1.145, 3.279, .106, .879);
      box(warm, north, stair, 2.72, 1.221, .792, .062, .178);
      box(base, north, stair, .097, 1.108, 2.842, .231, .927);
      box(base, north, stair, .248, .932, 2.477, .143, .753);

      const cap = eave + .289, ridge = cap + 1.169;
      const a = c - 5.986, b = c + 5.986, crest = -2.667;
      tile.quad(south(a, ridge, crest), south(a, cap, 1.562), south(b, cap, 1.562), south(b, ridge, crest));
      tile.quad(south(a, cap, -6.922), south(a, ridge, crest), south(b, ridge, crest), south(b, cap, -6.922));
      plaster.triangle(south(a, cap, -6.922), south(a, cap, 1.562), south(a, ridge, crest));
      plaster.triangle(south(b, ridge, crest), south(b, cap, 1.562), south(b, cap, -6.922));
      tile.strut(south(a, ridge, crest), south(b, ridge, crest), .144, 6);
      box(ivory, south, c, eave + .111, .735, 11.987, .356, 1.696);
      // Each cross ridge stops where it meets the main slope.
      const apex = eave + 1.235, valley = 1.562 - (apex - cap) * (1.562 - crest) / (ridge - cap);
      const peak = south(c, apex, 1.562), back = south(c, apex, valley);
      const l = south(c - 1.918, cap, 1.562), rEnd = south(c + 1.918, cap, 1.562);
      plaster.triangle(l, rEnd, peak);
      ivory.chain([l, peak, rEnd], .161);
      tile.triangle(l, peak, back);
      tile.triangle(peak, rEnd, back);
      tile.strut(peak, back, .113, 6);
      box(plaster, north, stair, eave + .621, -.166, 3.292, 1.272, 2.077);
      box(ivory, north, stair, eave + 1.299, -.159, 3.645, .141, 2.375);
      box(base, north, stair + 1.73, eave + .927, -1.884, 3.101, 1.352, 2.133);
      box(shadow, north, stair + 1.73, eave + 1.675, -1.884, 3.292, .168, 2.279);
      for (let j = 0; j < 4; j++) {
        const u = stair + (j - 1.5) * 3.88;
        const d = j === 1 || j === 2 ? -2.872 : -1.554;
        box(base, north, u, eave + .574, d, .33, .639, .33);
        box(ivory, north, u, eave + .932, d, .49, .107, .49);
      }
    }
    for (const m of [plaster, ivory, base, shadow, tile, dark, sky, warm, cool]) m.flush();
    return group();
  },
};
