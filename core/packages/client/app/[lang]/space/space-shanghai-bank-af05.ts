import { between, block, length, localFace, panel, type Face } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Short northern slab of the three red roofs immediately south of the
// small sports ground. The estate diagram places stairs 75-77 here.
// https://m.fang.com/xiaoqu/strategy/sh/1210756796.html
// https://www.openstreetmap.org/way/1431116176
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214328/439056
// Six floors, yellow walls, grey lower storeys, an offset gable window
// and runs of enclosed loggias. Bay widths and roof pitch estimated.
// https://sh.5i5j.com/sold/826060633.html
// https://news.lianjia.com/sh/xiaoqu/5011000013652.html
// https://m.fang.com/xiaoqu/photo/sh/1210756796.html
const way = 862247350, first = .296, pitch = 2.814, eaves = first + 6 * pitch;

export const bankAF05: ShanghaiSite = {
  key: 'bankAF05',
  ways: [way],
  build(lots, material) {
    const { g, group, outline, finish } = block('Jiyang No. 3 west north slab', [-2174, 9271], lots, material);
    g.group.position.y = -1;
    const p = outline(way), [se, sw, nw, ne] = p;
    if (p.length !== 4 || se[0] < sw[0] || se[1] < ne[1] || Math.abs(length(sw, se) - 40.4) > .2) {
      throw Error('Recheck Jiyang west north slab and its five dormer positions');
    }
    const axis = localFace(...between(between(sw, se, .5), between(nw, ne, .5), .5),
      Math.atan2(se[1] - sw[1], se[0] - sw[0]));
    const half = (length(sw, se) + length(nw, ne)) / 4 - .57;
    const depth = (length(nw, sw) + length(ne, se)) / 4 - 1.823;
    const width = half * 2 / 3;
    const south: Face = (u, y, d = 0) => axis(u, y, depth + d);
    const north: Face = (u, y, d = 0) => axis(-u, y, -depth - d);
    const end = (s: number): Face => (u, y, d = 0) => axis(s * (half + d), y, -s * u);

    const render = new Members(g, exteriorFinish(finish('primrose render', 0xe2cca5, .016, .864, .043), 'dash'));
    const base = new Members(g, finish('cool grey lower storeys', 0xabaea8, .037, .827, .044));
    const clay = new Members(g, exteriorFinish(finish('terracotta roof', 0xa34f39, .031, .766, .019), 'tile'));
    const chalk = new Members(g, finish('chalk fascia', 0xefe9d9, .07, .627, .062));
    const alloy = new Members(g, finish('silver sashes', 0xa5a4a0, .348, .381, .056));
    const iron = new Members(g, finish('shaded vents and frames', 0x42454a, .288, .426, .022));
    const panes = new Members(g, curtain(finish('apartment windows', 0x51626d, .31, .239, .004), 'apartment'));
    const honey = new Members(g, finish('warm interiors', 0xe6b276, .093, .472, .735));
    const mist = new Members(g, finish('cool interiors', 0xa7bdcd, .156, .416, .606));
    const flat = (id: number) => {
      const a = Math.imul(id + 97, 23086421);
      const r = (Math.imul(a ^ (a >>> 13), 38271) >>> 0) % 100;
      return r < 15 ? honey : r < 23 ? mist : panes;
    };
    function sheet(m: Members, f: Face, a: number, b: number, y: number, h: number, d = 0, u = 0, v = 0) {
      m.quad(f(a, h, d), f(a, y, d), f(b, y, d), f(b, h, d), u, v + 1, u + 1, v);
    }
    function box(m: Members, f: Face, c: number, y: number, d: number, w: number, h: number, t: number) {
      panel(g, f, [w, h, t], [c, y, d], m.material);
    }
    function jamb(m: Members, f: Face, x: number, y: number, h: number, from: number, to: number) {
      m.quad(f(x, h, from), f(x, y, from), f(x, y, to), f(x, h, to));
    }
    function sill(m: Members, f: Face, a: number, b: number, y: number, from: number, to: number) {
      m.quad(f(a, y, from), f(a, y, to), f(b, y, to), f(b, y, from));
    }

    // Give the steel sliding sashes an actual recess. The front face
    // terminates at the jambs, including on the projected balcony stacks.
    function opening(f: Face, left: number, right: number, c: number, w: number, k: number,
      id: number, d = 0, low = .892, high = 2.329, count = 2, inset = .163) {
      const m = k < 2 ? base : render, pane = flat(id);
      const y = first + k * pitch, top = y + pitch;
      const l = c - w / 2, r = c + w / 2, a = y + low, b = y + high, back = d - inset;
      sheet(m, f, left, l, y, top, d);
      sheet(m, f, r, right, y, top, d);
      sheet(m, f, l, r, y, a, d);
      sheet(m, f, l, r, b, top, d);
      jamb(alloy, f, l, a, b, d, back);
      jamb(alloy, f, r, a, b, back, d);
      sill(chalk, f, l, r, a, back, d);
      sill(iron, f, l, r, b, d, back);
      for (let j = 0; j < count; j++) {
        const x = l + j * w / count, next = l + (j + 1) * w / count;
        const stop = j === count - 1 ? next : next - .056;
        sheet(pane, f, x, stop, a, b, back, id * 5 + j + 1, k);
        if (stop !== next) sheet(chalk, f, stop, next, a, b, back);
      }
    }

    function condenser(f: Face, c: number, h: number, d: number) {
      const a = c - .411, b = c + .411, y = h - .255, top = h + .255, front = d + .381;
      jamb(alloy, f, a, y, top, d, front);
      jamb(alloy, f, b, y, top, front, d);
      sill(chalk, f, a, b, top, d, front);
      sill(iron, f, a, b, y, front, d);
      sheet(base, f, a, a + .248, y, top, front);
      sheet(iron, f, a + .248, b, y, top, front);
      for (const u of [a + .134, b - .136]) iron.strut(f(u, y - .235, d), f(u, y + .009, front - .04), .044);
    }

    box(base, axis, 0, first / 2 - .062, 0, 2 * half + .059, first + .124, 2 * depth + .052);
    for (const s of [-1, 1]) {
      const f = end(s), u = s * (depth - 2.479);
      for (let k = 0; k < 6; k++) {
        const y = first + k * pitch;
        opening(f, -depth, depth, u, 1.164, k, 460 + k + 30 * s, 0, .809, 2.442);
        // The end-wall photo shows narrow horizontal render joints,
        // condensate lines and a projecting rack below the upper casement.
        if (k > 2) box(alloy, f, 0, y, .013, 2 * depth, .035, .041);
        if (k === 1 || k === 3 || k === 5) {
          condenser(f, u, y + .474, 0);
          alloy.chain([f(u, y + .463, .22), f(u - .73 * s, y + .463, .11),
            f(u - .898 * s, y + .221, .069)], .052);
        }
        if (k === 4) {
          box(alloy, f, u, y + .761, .201, 1.383, .074, .432);
          for (const a of [u - .613, u + .613]) {
            iron.strut(f(a, y + .319, 0), f(a, y + .773, .382), .052);
            alloy.strut(f(a, y + .763, .39), f(a, y + 1.091, .39), .049);
          }
          for (const a of [.89, 1.075]) {
            alloy.chain([f(u - .664, y + a), f(u - .664, y + a, .388),
              f(u + .664, y + a, .388), f(u + .664, y + a)], .04);
          }
        }
        if (k === 1) {
          for (let j = -3; j <= 3; j++) {
            alloy.strut(f(u + .174 * j, y + .761, .12), f(u + .174 * j, y + 2.482, .12), .031);
          }
          for (const h of [.778, 2.467]) box(alloy, f, u, y + h, .051, 1.365, .071, .188);
        }
      }
      for (const v of [-depth + .548, depth - .548]) {
        chalk.strut(f(v, first - .083, .049), f(v, eaves + .045, .049), .139, 6);
        for (let j = 1; j < 6; j++) box(base, f, v, first + pitch * j, .061, .16, .069, .182);
      }
      const drain = u - .898 * s;
      chalk.strut(f(drain, first, .058), f(drain, eaves - .149, .058), .091, 6);
      for (let k = 0; k < 6; k++) box(base, f, drain, first + k * pitch + .709, .05, .113, .077, .127);
      box(iron, f, u, first + 2.604, .18, 1.584, .058, .443);
      for (let j = 0; j < 3; j++) {
        const y = first + 2.167 + .101 * j, x = u - (1.363 - j * .081) * s;
        iron.chain([f(-s * (depth - .551), y, .065), f(-s * 1.515, y - .03, .09),
          f(x - .156 * s, y, .088), f(x, y - .159, .061), f(x, first, .034)], .033);
      }
      box(chalk, f, 0, first + 2 * pitch, .025, depth * 2, .094, .098);
    }

    // Three north stair doors, two flats per landing. The kitchen sashes
    // are higher than the deep continuous sunrooms facing the courtyard.
    for (let i = -1; i <= 1; i++) {
      const c = i * width, r = width / 2;
      for (let k = 0; k < 6; k++) {
        const y = first + pitch * k, m = k < 2 ? base : render, id = (i + 1) * 100 + k * 14;
        opening(north, c - 1.476, c + 1.476, c, k ? 1.433 : 1.876, k,
          390 + i * 10 + k, .739, k ? .371 : .031, k ? 2.075 : 2.352, 2, k ? .175 : .423);
        for (const s of [-1, 1]) {
          const unit = id + (s === 1 ? 1 : 7);
          const a = c + s * 2.645, b = c + s * (r + 3.814) / 2;
          opening(north, a - 1.169, a + 1.169, a, 1.103, k, unit + 2, 0, 1.214, 2.329);
          opening(north, b - (r - 3.814) / 2, b + (r - 3.814) / 2, b, 1.827, k, unit + 3);
          const u = c + s * 1.476;
          jamb(m, north, u, y, y + pitch, s < 0 ? 0 : .739, s < 0 ? .739 : 0);
          const inner = c + s * 1.822, outer = c + s * (3.644 + r) / 2;
          const open = k > 0 && (unit % 11 === 2 || unit % 13 === 0);
          const d = 1.276, edge = c + s * 3.644;
          opening(south, inner - 1.822, inner + 1.822, inner, 3.329, k, unit,
            d, .939, 2.633, 4, open ? 1.389 : .097);
          jamb(m, south, edge, y, y + pitch, s < 0 ? 0 : d, s < 0 ? d : 0);
          opening(south, outer - (r - 3.644) / 2, outer + (r - 3.644) / 2,
            outer, 2.284, k, unit + 1, 0, .855, 2.425, 3);
          if (open) {
            for (let j = -4; j <= 4; j++) {
              const x = inner + .347 * j;
              alloy.strut(south(x, y + .909, d - .026), south(x, y + 1.205, d - .026), .042);
            }
            box(iron, south, inner, y + 1.202, d - .026, 3.413, .057, .068);
          }
          if (unit % 5 !== 2) condenser(south, outer - s * .518, y + .429, 0);
          if (unit % 4 === 0) {
            box(iron, south, inner, y + 2.676, d + .133, 3.518, .062, .381);
          }
        }
        box(chalk, south, c, y + .139, 1.282, 7.362, .135, .131);
        box(alloy, north, c, y + (k ? .312 : 2.451), .735, 2.01, .104, .201);
      }
      box(base, south, c, .095, .627, 7.288, .402, 1.298);
      box(base, north, c, .078, .712, 2.952, .285, 1.441);
      box(base, north, c, .25, .524, 2.552, .126, 1.111);
      box(base, north, c, .241, .356, 2.952, .112, .769);
      box(chalk, north, c, 2.933, 1.125, 2.76, .171, .924);
      box(iron, north, c, 2.819, 1.093, 2.627, .073, .813);
      box(honey, north, c, 2.759, 1.15, .673, .068, .195);
      for (const s of [-1, 1]) {
        const a = c + s * 3.606;
        alloy.strut(south(a, .22, 1.325), south(a, eaves, 1.325), .115, 6);
        box(chalk, north, c + s * 1.137, 1.534, .815, .19, 2.543, .243);
      }
    }

    // Five light-framed openings on the north roof plane, independent
    // of the three entrance axes. Flashings follow the surveyed ridge.
    const cap = eaves + .207, peak = cap + 2.375, out = depth + 1.479, h = half + .359;
    box(alloy, axis, 0, eaves + .041, 0, half * 2 + .521, .108, 2 * out - .235);
    box(chalk, axis, 0, eaves + .139, 0, h * 2, .136, 2 * out);
    clay.quad(axis(-h, peak), axis(-h, cap, out), axis(h, cap, out), axis(h, peak));
    clay.quad(axis(-h, cap, -out), axis(-h, peak), axis(h, peak), axis(h, cap, -out));
    clay.strut(axis(-h, peak), axis(h, peak), .164, 8);
    for (const s of [-1, 1]) {
      const f = end(s);
      render.triangle(f(-out, cap, .359), f(out, cap, .359), f(0, peak, .359));
      chalk.chain([f(-out, cap, .363), f(0, peak, .363), f(out, cap, .363)], .131);
    }
    const slope: Face = (u, v, d = 0) => axis(u, peak - (peak - cap) * v / out + d, -v);
    for (let i = -2; i <= 2; i++) {
      const c = -1.072 + 6.523 * i, a = c - .821, b = c + .821;
      const near = .545, far = 3.821;
      iron.quad(slope(a, far, .124), slope(a, near, .124), slope(b, near, .124), slope(b, far, .124));
      for (const x of [a, b]) {
        const left = x === a ? near : far, right = x === a ? far : near;
        alloy.quad(slope(x, left), slope(x, left, .121), slope(x, right, .121), slope(x, right));
        chalk.strut(slope(x, near, .135), slope(x, far, .135), .154);
      }
      for (const t of [near, far]) {
        const left = t === near ? a : b, right = t === near ? b : a;
        alloy.quad(slope(left, t), slope(right, t), slope(right, t, .121), slope(left, t, .121));
        chalk.strut(slope(a, t, .135), slope(b, t, .135), .154);
      }
      alloy.strut(slope(c, near, .15), slope(c, far, .15), .084);
    }
    for (const m of [render, base, chalk, alloy, iron, panes, clay, mist, honey]) m.flush();
    return group();
  },
};
