import type { Material } from 'three';
import {
  between, block, front, length, localFace, panel, planPoint, wall, type Face, type Plan,
} from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

// Building 8, Vanke Jinse Gongguan, 333 Jiyang Road. The residential
// boundary (1430761618) separates these flats from Xinhua Yuan to the east.
// https://www.openstreetmap.org/way/862247983
// https://webrd01.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x=219533&y=107171&z=18
// https://www.taiwu.com/ershoufang/TWS2026041200524.html
// https://www.fang.com/xiaoqu/sh-1210766302/
// Photos 1333271104616 and 1333271108331 show the two-storey entry
// surrounds and inset balconies. 1333271109513 shows the paired rear slots.
// https://news.lianjia.com/sh/xiaoqu/5011000013762.html 7.2 m loggias.
// Esri aerial imagery shows two separate hipped roofs and two lift overruns.
const way = 862247983;
const base = .25, pitch = 2.95, eave = base + 6 * pitch, ridge = 21.2;
const signs = [-1, 1] as const;
const level = (i: number) => base + pitch * i;

export const bankZ04: ShanghaiSite = {
  key: 'bankZ04',
  ways: [way],
  build(lots, material) {
    const { g, finish, outline, group } = block('Vanke Golden Mansion east row', [-1900, 9983], lots, material);
    const lot = outline(way);
    const [se, sw, nw, ne] = lot;
    const axis = Math.atan2(ne[1] - nw[1], ne[0] - nw[0]);
    const site = localFace(...between(nw, se, .5), axis);
    const half = (length(sw, se) + length(nw, ne)) / 4;
    const depth = (length(nw, sw) + length(ne, se)) / 4;
    const p = (x: number, z: number) => planPoint(site, x, z);
    const north = front(p(-half, -depth), p(half, -depth));
    const south = front(p(half, depth), p(-half, depth));
    const make = (m: Material) => new Members(g, m);
    const brick = make(exteriorFinish(finish('Chestnut brick', 0x8b4c3a, .043, .79, .076), 'brick'));
    const buff = make(exteriorFinish(finish('Champagne stucco', 0xd8c7ab, .051, .66, .096), 'cladding'));
    const stone = make(exteriorFinish(finish('Limestone base', 0xe1d9ca, .07, .67, .115), 'ashlar'));
    const clay = make(exteriorFinish(finish('Weathered hip tiles', 0x76554b, .071, .74, .06), 'tile'));
    const iron = make(finish('Dark mullions and balusters', 0x35444a, .37, .36, .041));
    const grille = make(exteriorFinish(finish('Bronze vents', 0x50463a, .35, .4, .053), 'louvre'));
    const window = make(curtain(finish('Residential glazing', 0x526777, .254, .24, .002), 'apartment'));
    const lamp = make(finish('Amber entrance and room lights', 0xffd5a1, .12, .4, 1.13));
    const leaf = make(bedding(finish('Clipped shrubs', 0x55704a, .015, .88, .064)));

    function box(f: Face, m: Members, x: number, y: number, offset: number, w: number, h: number, d: number) {
      panel(g, f, [w, h, d], [x, y, offset], m.material);
    }
    const slab = (m: Members, x: number, y: number, z: number, w: number, h: number, d: number) =>
      box(site, m, x, y, z, w, h, d);
    const footprint = (x: number, rear: number, face: number): Plan =>
      [p(-x, rear), p(x, rear), p(x, face), p(-x, face)];
    const body = footprint(half, 1.49 - depth, depth - 2.32);
    // One foundation follows the survey under both halves. The balcony
    // stacks stand in front of the structural wall, with real soffits.
    g.extrude({ points: lot }, -.47, base + .47, stone.material);
    wall(g, body, base, level(1), stone.material);
    wall(g, body, level(1), level(5), brick.material);
    wall(g, body, level(5), eave, buff.material);
    for (const [y, h, inset] of [[level(1), .24, .06], [level(5), .32, .04], [eave - .15, .3, -.11]]) {
      for (const s of signs)
        slab(y === level(1) ? stone : buff, s * (half - inset), y, -.41, .39, h, 2 * depth - 2.03);
    }

    // The apartment shader groups five UV units per household. Keep
    // narrow bedroom windows within one group of panes.
    let room = 64;
    function glazing(f: Face, x: number, bottom: number, top: number, w: number, out: number, n: number, floor: number) {
      const address = 5 * room++, left = x - w / 2, right = x + w / 2;
      const cells = Math.min(5, n), first = address + Math.floor((5 - cells) / 2);
      sheet(window, f, bottom, top, left, right, out, first, floor, first + cells, floor + 1);
      sheet(iron, f, top - .067, top, left, right, out + .035);
      for (let j = 1; j < n; j++) {
        const u = left + w * j / n;
        sheet(iron, f, bottom, top, u - .038, u + .038, out + .031);
      }
      const state = (room * 7 + 3 * floor) % 13;
      if (state < 3) {
        const u = left + w * (.127 + (room % 3) * .21);
        const drop = state === 1 ? (top - bottom) * .658 : .246;
        sheet(lamp, f, top - drop, top - .152, u, u + w * .237, out + .015);
      }
      if (state === 6 || state === 10) {
        const u = state === 6 ? left : right - .23 * w;
        sheet(buff, f, bottom + .063, top - .095, u, u + .23 * w, out + .011);
      }
    }
    function rail(f: Face, x: number, y: number, width: number, out: number, count: number) {
      const left = x - width / 2, right = x + width / 2;
      iron.strut(f(left, y + 1.02, out), f(right, y + 1.02, out), .069);
      sheet(iron, f, y + .066, y + .127, left, right, out);
      for (let j = 0; j <= count; j++) {
        const u = left + width * j / count, r = j % 5 === 0 ? .035 : .017;
        sheet(iron, f, y, y + 1.015, u - r, u + r, out + .009);
      }
    }

    function loggia(c: number, s: number) {
      const x = c + s * 5.56, rear = -2.204;
      const jamb = (u: number, w: number) => {
        const p = c + s * u;
        box(south, stone, p, (base + level(2)) / 2, -1.04, w + .12, 2 * pitch, 2.26);
        box(south, buff, p, (level(2) + eave) / 2, -1.066, w, 4 * pitch, 2.18);
      };
      jamb(1.635, .664);
      jamb(9.486, .667);
      for (let i = 0; i < 6; i++) {
        const y = level(i), h = level(i + 1);
        const trim = i < 2 ? stone : buff;
        // Some balconies have acquired a front enclosure. The others keep
        // the original deep reveal, including the balcony above the garden.
        const enclosed = i === 5 || (i > 1 && (i + (s > 0 ? 2 : 0) + (c > 0 ? 1 : 0)) % 3 === 0);
        const pane = enclosed ? -.411 : rear;
        glazing(south, x, y + .09, h - .31, 7.2, pane, enclosed ? 6 : 5, i);
        box(south, trim, x, h - .172, -1.09, 7.42, .347, 2.384);
        box(south, trim, x, h - .341, -.019, 7.36, .081, .253);
        if (i > 0) {
          rail(south, x, y, 7.2, -.161, 25);
          sheet(iron, south, y + 1.068, y + 1.137, x - 3.6, x + 3.6, pane + .044);
        }
        if (!enclosed && i > 0 && (i + s + (c > 0 ? 1 : 0)) % 2 === 0) {
          box(south, clay, x + s * 1.86, y + .219, -.65, 1.53, .347, .42);
          box(south, leaf, x + s * 1.86, y + .494, -.65, 1.41, .311, .39);
        }
      }
      // Paired infill windows where the two halves meet. Each has its
      // own narrow louvred equipment bay next to the recessed living room.
      const end = c + s * 11.308;
      for (const [lo, hi, m] of [
        [base, level(1), stone], [level(1), level(5), brick], [level(5), eave, buff],
      ] as const) box(south, m, end, (lo + hi) / 2, -1.69, 3.026, hi - lo, 1.371);
      for (let i = 0; i < 6; i++) {
        const y = level(i);
        glazing(south, end + s * .38, y + .67, y + 2.52, 1.56, -.982, 2, i);
        box(south, buff, end + s * .38, y + .518, -.957, 1.74, .321, .298);
        box(south, grille, end - s * .997, y + 1.49, -.928, .77, 2.31, .192);
        if (i === 1 || i === 4)
          box(south, buff, end, y, -.913, 3.02, .198, .226);
      }
    }

    function entrance(c: number) {
      const trim = (m: Members, x: number, y: number, out: number, w: number, h: number, d: number) =>
        box(south, m, c + x, y, out, w, h, d);
      // The stair landings above the entrance are behind the main balconies.
      for (let i = 2; i < 6; i++) {
        const y = level(i);
        glazing(south, c, y + .66, y + 2.36, 1.17, -2.233, 2, i);
        trim(buff, 0, y - .105, -1.61, 2.96, .223, 1.53);
        rail(south, c, y, 2.74, -.939, 10);
      }
      for (const s of signs) {
        trim(stone, s * 2.143, 3.652, -.073, 1.258, 6.86, 1.54);
        trim(stone, s * 2.143, .578, -.03, 1.39, .661, 1.633);
        trim(stone, s * 1.41, 1.716, -.52, .309, 2.93, 2.102);
        trim(iron, s * 2.113, 2.198, .737, .356, 1.09, .179);
        for (const y of [1.896, 2.2, 2.504]) trim(lamp, s * 2.113, y, .846, .233, .261, .067);
        trim(iron, s * .116, 1.386, -1.627, .061, .762, .114);
        for (let i = 0; i < 4; i++)
          trim(buff, s * 2.143, 1.36 + i * 1.183, .696, 1.258, .039, .035);
      }
      glazing(south, c, base + .046, 3.16, 2.58, -1.745, 2, 0);
      trim(iron, 0, 2.693, -1.698, 2.6, .106, .141);
      trim(grille, 0, 3.284, .716, 4.18, .168, 2.47);
      trim(iron, 0, 3.198, .697, 4.062, .071, 2.386);
      trim(lamp, 0, 3.145, 1.377, 2.89, .042, .088);
      trim(stone, 0, 4.789, -.241, 3.11, 2.851, 1.284);
      glazing(south, c, 3.958, 5.857, 2.388, .429, 2, 1);
      trim(stone, 0, 6.591, -.019, 5.74, .994, 1.548);
      trim(stone, 0, 7.13, -.031, 5.994, .178, 1.792);
      trim(grille, 0, 6.602, .792, .844, .331, .104);
      // Carry each tread down through grade. The top landing joins the
      // glazed door across the space between the two projecting piers.
      for (let i = 0; i < 4; i++) {
        const top = base - i * .15;
        const offset = i ? .594 + i * .421 : .376;
        trim(stone, 0, (top - .456) / 2, offset, 3.02 + i * .077, top + .456, i ? .431 : .844);
      }
      for (const s of signs) {
        trim(stone, s * 6.314, 6.134, -.068, 7.014, .514, .655);
        trim(stone, s * 6.314, 6.464, -.059, 7.169, .173, .777);
        const pier = s * 1.942;
        trim(stone, pier, .147, 1.656, .524, 1.216, .543);
        trim(buff, pier, .806, 1.656, .623, .144, .649);
        trim(iron, pier, .929, 1.656, .422, .126, .452);
        trim(lamp, pier, .943, 1.899, .285, .062, .054);
        trim(stone, s * 7.338, -.239, 1.224, 10.257, .439, 1.109);
        trim(leaf, s * 7.338, .318, 1.197, 10.104, .693, .937);
        for (let i = 0; i < 6; i++) {
          const h = .277 + .066 * ((i + s + (c > 0 ? 1 : 3)) % 3);
          trim(leaf, s * (2.977 + i * 1.686), .611, 1.19, 1.694, h, .794);
        }
      }
    }

    function serviceElevation(c: number) {
      // Two narrow service balconies flank the rear stair. The pale
      // spandrels either side distinguish them from the brick bedroom bays.
      const start = 1.934, end = half / 2, bay = (end - start) / 4;
      const step = start + 2 * bay;
      const setback = (j: number) => j < 2 ? -.095 : -.669;
      for (const s of signs) {
        // Photo 1333271187949 shows a return between the two window pairs.
        // The sill and three reveals close each recess up to its glazing.
        for (const [lo, hi, m] of [
          [base, level(1), stone], [level(1), level(5), brick], [level(5), eave, buff],
        ] as const) {
          for (const [at, a, b] of [[start, -1.49, setback(0)], [step, setback(2), setback(0)], [end, -1.49, setback(2)]]) {
            if (at === end && c * s < 0) continue;
            const u = c + s * at;
            const [left, right] = (at === start ? -s : s) > 0 ? [b, a] : [a, b];
            m.quad(north(u, lo, left), north(u, lo, right), north(u, hi, right), north(u, hi, left));
          }
        }
        for (let i = 0; i < 6; i++) {
          const y = level(i), finish = i === 0 ? stone : i < 5 ? brick : buff;
          for (const j of [0, 1, 2, 3]) {
            const x = c + s * (start + (j + .5) * bay);
            const w = [1.762, 1.174, 1.657, .914][j];
            const low = y + (j === 1 || j === 2 ? .896 : .584), high = y + 2.452;
            const edge = setback(j), rear = edge - .194;
            const l = x - w / 2, r = x + w / 2;
            sheet(finish, north, y, level(i + 1), x - bay / 2, l, edge);
            sheet(finish, north, y, level(i + 1), r, x + bay / 2, edge);
            sheet(j === 0 && i > 0 ? buff : finish, north, y, low, l, r, edge);
            sheet(finish, north, high, level(i + 1), l, r, edge);
            finish.quad(north(l, low, edge), north(l, low, rear), north(l, high, rear), north(l, high, edge));
            finish.quad(north(r, low, rear), north(r, low, edge), north(r, high, edge), north(r, high, rear));
            finish.quad(north(l, high, rear), north(r, high, rear), north(r, high, edge), north(l, high, edge));
            glazing(north, x, low - .012, high, w, rear, j === 3 ? 1 : 2, i);
            box(north, buff, x, low - .091, edge - .027, w + .198, .188, .373);
          }
          const x = c + s * 1.061;
          box(north, buff, x, y + .094, -.8, 1.793, .182, 1.447);
          glazing(north, x, y + .253, y + 2.31, 1.251, -1.421, 2, i);
          if (i > 0) rail(north, x, y + .195, 1.54, -.119, 7);
          if ((i + s + (c > 0 ? 1 : 0)) % 3 !== 0) {
            box(north, buff, x, y + .517, -.527, .847, .612, .419);
            box(north, grille, x, y + .513, -.306, .717, .438, .052);
          }
        }
      }
      box(north, brick, c, (base + eave) / 2, -.624, .413, eave - base, 1.343);
      for (const y of [level(1), level(5), eave - .245]) {
        const m = y === level(1) ? stone : buff;
        box(north, m, c, y, -.312, 2 * step + .257, .237, .817);
        box(north, m, c, y, -.652, half - .014, .247, .298);
      }
      for (const s of signs) {
        const u = c + s * (step + .167);
        iron.strut(north(u, base, -.327), north(u, eave, -.327), .114, 6);
        for (let i = 0; i < 6; i++)
          iron.strut(north(u, level(i) + .468, -.332), north(u, level(i) + .468, -.684), .088);
        for (const [y, h] of [[level(4), .478], [level(4) - .307, .065], [level(5) - .208, .085]]) {
          box(north, buff, c + s * (end + step) / 2, y, -.663, end - step + .04, h, .209);
          if (s * c > 0) slab(buff, -s * (half - .091), y, -.257, .36, h, 2 * depth - 1.46);
        }
      }
    }

    function roof(c: number) {
      const h = half / 2, rz = depth + .346;
      const roofEdge = (x: number, z: number) => site(c + x, eave, z);
      const left = site(c - h + 6.51, ridge, 0), right = site(c + h - 6.51, ridge, 0);
      const nw = roofEdge(-h, -rz), ne = roofEdge(h, -rz);
      const sw = roofEdge(-h, rz), se = roofEdge(h, rz);
      clay.quad(ne, nw, left, right);
      clay.quad(sw, se, right, left);
      clay.triangle(nw, sw, left);
      clay.triangle(se, ne, right);
      clay.strut(left, right, .256, 6);
      for (const [a, b] of [[nw, left], [sw, left], [ne, right], [se, right]])
        clay.strut(a, b, .173, 6);
      slab(buff, c, eave - .129, 0, half - .028, .232, 2 * rz);
      for (const s of signs) {
        slab(iron, c, eave - .025, s * rz, half - .055, .128, .139);
        slab(buff, c, eave - .432, s * (depth - .86), half - .058, .383, 2.115);
      }
      // A flat lift head projects through each hip on the north slope.
      // The equipment screens have a projecting cover and a narrow shadow.
      slab(buff, c, 20.04, -3.154, 3.238, 4.4, 4.784);
      slab(iron, c, 22.201, -3.154, 3.46, .114, 5.037);
      slab(stone, c, 22.34, -3.154, 3.645, .176, 5.219);
      slab(grille, c, 22.458, -3.154, 3.18, .097, 4.71);
      slab(grille, c, 21.236, -5.576, 2.52, 1.087, .125);
      slab(stone, c, 20.23, -3.154, 3.383, .214, 4.927);
      for (const s of signs) {
        slab(grille, c + s * 1.647, 21.593, -3.414, .073, .576, 3.31);
        for (const dz of [-1.196, 0, 1.196])
          slab(buff, c + s * 1.693, 21.564, -3.414 + dz, .061, .842, .117);
        const x = c + s * 6.518, z = -4.159;
        slab(buff, x, 19.326, z + .217, 1.632, 1.892, 2.067);
        slab(grille, x, 19.816, z - .844, 1.18, .673, .087);
        const cap = site(x, 21.037, z - .983);
        const peak = site(x, 21.037, z + 1.417);
        buff.triangle(site(x + .816, 20.27, z - .816), site(x - .816, 20.27, z - .816), cap);
        buff.triangle(site(x - .816, 20.27, z + 1.25), site(x + .816, 20.27, z + 1.25), peak);
        clay.strut(cap, peak, .126, 6);
        for (const sign of signs) {
          const wing = site(x + sign * .977, 20.226, z - .983);
          const back = site(x + sign * .977, 20.226, z + 1.417);
          if (sign > 0) clay.quad(wing, cap, peak, back);
          else clay.quad(cap, wing, back, peak);
        }
      }
    }

    for (const s of signs) {
      const c = s * half / 2;
      for (const wing of signs) loggia(c, wing);
      entrance(c);
      serviceElevation(c);
      roof(c);
    }
    for (const m of [brick, buff, stone, clay, iron, grille, window, lamp, leaf]) m.flush();
    return group();
  },
};
