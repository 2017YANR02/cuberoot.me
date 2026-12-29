import type { Mesh } from 'three';
import { block, front, length, panel, type Face, type Plan, type Point } from './space-shanghai-block';
import { bedding } from './space-shanghai-garden';
import { architecturalGlass } from './space-shanghai-glass';
import { towerGlass } from './space-shanghai-tower-glass';
import { Members } from './space-shanghai-tower-members';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// 85 Wenle Road, west office on New Bund 10-01. The 11-01 planning
// notice labels this neighbour 9F / 43.9 m. The deck on L5 and the open
// east side of L8 are visible in the published floor plans and photos.
// https://www.openstreetmap.org/way/1332567949
// https://www.pudong.gov.cn/zwgk/14523.gkml_ywl_gsxx_sjfags/2023/265/317046.html
// https://www.officexzw.com/m/loupanshow/139
// https://oss.wellingtoncollege.cn/wellington/20260107/1767764510713_019224500158963442.jpg
const way = 1332567949;
const grade = .21, parapet = grade + 43.9;
const storey = (l: number) => l === 1 ? grade : grade + 6.1 + (l - 2) * 4.5;
const roof = storey(10);
const west = .5, east = 37.12, north = .5, terrace = 39.8, south = 49.62;
const floorPlan = (end: number): Plan => [[west, north], [east, north], [east, end], [west, end]];
const eighth: Plan = [
  [west, north], [33.21, north], [33.21, 28.14], [30.55, 28.14],
  [30.55, 36.56], [26.44, 36.56], [26.44, terrace], [west, terrace],
];
const second: Plan = [
  [west, north], [east, north], [east, south], [west, south],
  [west, 29.74], [7.82, 29.74], [7.82, 13.37], [west, 13.37],
];

export const bankP02: ShanghaiSite = {
  key: 'bankP02', ways: [way],
  build(lots, material) {
    const anchor = lots.get('way/' + way)!.points[2];
    const { g, outline, finish, group } = block('Qiantan Oriental Plaza III', anchor, lots, material);
    const boundary = outline(way);
    const yaw = Math.atan2(-boundary[1][1], boundary[1][0]);
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const footprint: Plan = boundary.map(([x, z]) => [x * c - z * s, x * s + z * c]);
    const pearl = new Members(g, finish('White silver blades', 0xeff1eb, .22, .36, .095));
    const metal = new Members(g, finish('Brushed aluminium returns', 0xb4c0c6, .42, .32, .052));
    const blue = new Members(g, finish('Blue enamel spandrels', 0x364e60, .31, .29, .017));
    const basalt = new Members(g, finish('Basalt piers and gaskets', 0x262f37, .24, .45, .013));
    const rooms = new Members(g, towerGlass(finish('Office bays', 0x527281, .18, .43), false));
    const skin = new Members(g, architecturalGlass(finish('Low iron outer skin', 0xa7c6cf, .16, .15)));
    const stone = new Members(g, finish('Ivory lobby stone', 0xe3dac9, .08, .44, .095));
    const warm = new Members(g, finish('Warm ceiling slots', 0xffe0b1, .08, .32, 1.88));
    const teak = new Members(g, finish('Terrace decking', 0xb67a57, .08, .59, .035));
    const hedge = new Members(g, bedding(finish('Entrance shrubs', 0x5a763d, .02, .87, .019)));
    const box = (m: Members, x: number, z: number, w: number, d: number, y: number, h: number) =>
      g.box([w, h, d], [x + w / 2, y + h / 2, z + d / 2], m.material);
    const slab = (m: Members, plan: Plan, top: number, h: number) =>
      g.extrude({ points: plan }, top - h, h, m.material);
    const across = (m: Members, f: Face, u: number, y: number, out: number, w: number, h: number, d: number) =>
      panel(g, f, [w, h, d], [u, y, out], m.material);
    function pane(m: Members, f: Face, a: number, b: number, low: number, high: number,
      out: number, bay = 0, count = 1, level = 0) {
      m.quad(f(b, low, out), f(b, high, out), f(a, high, out), f(a, low, out),
        bay + count, level, bay, level + 1);
    }
    // A broad face, two angled cheeks and a dark shadow joint. The
    // fins thin down to pencil mullions at the projecting corner windows.
    function blade(f: Face, u: number, low: number, high: number, full: boolean) {
      const half = full ? .186 : .046, d = full ? .47 : .175, toe = half + (full ? .082 : .018);
      const trim = full ? pearl : metal;
      pane(trim, f, u - half, u + half, low, high, d);
      metal.quad(f(u - half, low, d), f(u - half, high, d), f(u - toe, high, 0), f(u - toe, low, 0));
      metal.quad(f(u + toe, low, 0), f(u + toe, high, 0), f(u + half, high, d), f(u + half, low, d));
      if (full) {
        pane(basalt, f, u + toe, u + toe + .043, low + .08, high - .08, .036);
        pearl.quad(f(u - toe, high, 0), f(u - half, high, d), f(u + half, high, d), f(u + toe, high, 0));
      }
    }
    function guard(run: Plan, y: number) {
      for (let i = 1; i < run.length; i++) {
        const a = run[i - 1], b = run[i], f = front(a, b), w = length(a, b);
        const bays = Math.max(1, Math.round(w / 2.2));
        pane(skin, f, -w / 2, w / 2, y + .11, y + 1.29, 0);
        for (const h of [.08, 1.28]) across(metal, f, 0, y + h, 0, w, .115, .135);
        // front() runs from the end of each segment to its start.
        for (let j = 0; j < bays + (i === 1 ? 1 : 0); j++) {
          const u = (j / bays - .5) * w;
          metal.strut(f(u, y, 0), f(u, y + 1.3, 0), .089);
        }
      }
    }

    // The interior plane is a full bay behind the outer glass, with
    // partially drawn blinds, room partitions and individual ceiling slots.
    function frontage(a: Point, b: Point, level: number, side: number, count: number) {
      const w = length(a, b), f = front(a, b), step = w / count;
      const y = storey(level), top = storey(level + 1), seed = 41 * side + level * 7;
      const depth = Math.min(1.86, w * .24);
      const lobby = level === 1;
      const dark = level === 8 && side === 1;
      const base = y + (lobby ? .23 : .63), head = top - .41;
      pane(rooms, f, -w / 2, w / 2, y, top, -depth, seed, count * 2, level);
      pane(skin, f, -w / 2, w / 2, base, head, .016);
      pane(blue, f, -w / 2, w / 2, y - .08, base, .025);
      pane(blue, f, -w / 2, w / 2, head, top - .08, .025);
      pane(metal, f, -w / 2, w / 2, base - .094, base + .017, .052);
      pane(basalt, f, -w / 2, w / 2, head - .08, head + .047, .049);
      for (let j = 0; j < count; j++) {
        const l = -w / 2 + j * step, r = l + step, u = (l + r) / 2;
        const room = (Math.floor(j / 3) * 13 + level * 17 + side * 19) % 23;
        const corner = level <= 7 && ((side === 3 && j >= count - 3) || (side === 2 && j < 3));
        const wide = !dark && !corner && level < 9 && !(side === 0 && j > count - 4);
        blade(f, l + .065, y - .04, top - .054, wide && j > 0);
        if (j === count - 1) blade(f, r - .067, y - .04, top - .054, false);
        pane(basalt, f, u - .034, u + .034, base, head, .056);
        if (j % 3 === 0) {
          basalt.quad(f(l, base, -.05), f(l, head, -.05), f(l, head, -depth), f(l, base, -depth));
          metal.quad(f(l + .06, base, -depth), f(l + .06, head, -depth), f(l + .06, head, -.05), f(l + .06, base, -.05));
        }
        if (room < 5 && !lobby) {
          const drop = (.15 + room * .123) * (head - base);
          pane(metal, f, l + .15, r - .09, head - drop, head + .035, -.28);
          pane(pearl, f, l + .15, r - .09, head - drop - .058, head - drop, -.245);
        }
        if (room > 12 || lobby) {
          pane(basalt, f, l + .24, r - .24, head - .27, head + .03, -.75);
          pane(warm, f, l + .26, r - .26, head - .27, head - .17, -.74);
          warm.quad(f(l + .26, head - .26, -.54), f(l + .26, head - .26, -.74),
            f(r - .26, head - .26, -.74), f(r - .26, head - .26, -.54));
        }
        if (corner || (j + level) % 5 === 0) {
          pane(metal, f, u + .04, r - .09, base + .74, base + .849, .081);
          pane(basalt, f, u + .07, r - .11, base + .68, base + .742, .067);
        }
      }
      across(level === 9 ? pearl : metal, f, 0, top - .066, .104, w, .146, .284);
    }

    const footing = -1.06 - g.group.position.y;
    slab(metal, footprint, grade, grade - footing);
    // L1 is cut back under the south wing. The office lobby occupies
    // the west notch in the L2 slab, with an entrance on Wenle Road.
    const entry: Plan = [[1.61, 1.18], [35.94, 1.18], [35.94, 45.58], [1.61, 45.58]];
    for (let i = 0; i < 3; i++) {
      const a = entry[i], b = entry[i + 1];
      frontage(a, b, 1, i, Math.round(length(a, b) / 2.65));
    }
    frontage([1.61, 13.37], entry[0], 1, 3, 5);
    frontage(entry[3], [1.61, 29.74], 1, 3, 6);
    for (const x of [.81, 34.92]) box(basalt, x, 47.43, 1.69, 1.74, grade, storey(2) - grade);
    for (const z of [1.68, 12.18, 30.35, 42.34]) box(basalt, .83, z, 1.67, 1.07, grade, storey(2) - grade);
    for (const x of [3.8, 13.6, 23.2, 32.8]) box(warm, x, 46.63, 1.96, .098, storey(2) - .429, .073);
    for (let level = 2; level <= 9; level++) {
      const ring = level === 8 ? eighth : floorPlan(level <= 4 ? south : terrace);
      slab(metal, level === 2 ? second : floorPlan(level <= 5 ? south : terrace), storey(level), .365);
      ring.forEach((a, i) => {
        const b = ring[(i + 1) % ring.length];
        const side = level === 8 ? [0, 1, 2, 1, 2, 1, 2, 3][i] : i;
        if (level === 2 && side === 3) {
          frontage([west, 13.37], b, level, 3, 5);
          frontage(a, [west, 29.74], level, 3, 8);
        } else {
          frontage(a, b, level, side, Math.max(2, Math.round(length(a, b) / 2.31)));
        }
      });
    }

    // Copper-brown terrace visible above the lower three office floors.
    // Keep the smaller L8 recess open to the southeast under the top slab.
    box(teak, west, terrace, east - west, south - terrace, storey(5), .092);
    for (let i = 1; i < 17; i++) {
      box(basalt, west, terrace + .56 * i, east - west, .029, storey(5) + .092, .013);
    }
    guard([[east, terrace], [east, south], [west, south], [west, terrace]], storey(5) + .092);
    const eighthY = storey(8);
    box(hedge, 33.25, north, 3.76, terrace - north, eighthY, .082);
    box(teak, 30.64, 28.19, 2.61, 11.5, eighthY, .108);
    box(teak, 26.58, 36.64, 4.06, 3.05, eighthY, .108);
    guard([[33.21, north], [east, north], [east, terrace], [26.44, terrace]], eighthY + .09);
    for (const z of [1.15, 10.48, 20.06, 29.42, 38.74]) {
      box(basalt, 35.47, z, .54, .61, eighthY, 4.21);
      box(warm, 34.3, z, .19, .62, storey(9) - .438, .075);
    }

    // Polished stone lobby and recessed double-height curtain. Ceiling
    // slots and rear walls sit physically behind the line of the doors.
    const doorWall = front([1.61, 29.74], [1.61, 13.37]);
    const lobbyTop = storey(3) - .43;
    box(stone, 1.45, 13.37, 6.65, 16.37, grade, .054);
    box(stone, -.1, 14.755, 1.55, 13.6, grade, .054);
    box(stone, 7.77, 13.37, .21, 16.37, grade, lobbyTop - grade);
    box(stone, 1.44, 13.37, 6.42, 16.37, lobbyTop, .105);
    for (const z of [13.39, 29.49]) box(stone, 1.33, z, 6.45, .23, grade, lobbyTop - grade);
    for (const z of [13.38, 29.52]) box(blue, west, z, .83, .218, storey(2), lobbyTop - storey(2));
    for (let j = 0; j < 9; j++) {
      const z = 14.26 + j * 1.82;
      box(basalt, 1.74, z, 5.91, .21, lobbyTop - .055, .055);
      for (const x of [2.05, 3.94, 5.57, 7.13]) box(warm, x, z + .03, .26, .15, lobbyTop - .086, .03);
      box(metal, 7.74, z - .68, .051, .039, grade, lobbyTop - grade);
    }
    box(basalt, 6.15, 18.65, .81, 5.81, grade + .05, 1.02);
    box(stone, 6.03, 18.54, 1.04, 6.02, grade + 1.07, .12);
    for (const sign of [-1, 1]) {
      const u = sign * 5.13;
      across(stone, doorWall, u, 5.29, .067, .81, 10.16, .63);
      across(basalt, doorWall, u, 2.11, -6.035, 2.49, 3.93, .28);
      for (const delta of [-.585, .585]) across(teak, doorWall, u + delta, 2.07, -5.86, 1.13, 3.66, .087);
    }
    pane(skin, doorWall, -8.17, 8.17, grade + .054, lobbyTop, .085);
    for (let i = -6; i <= 6; i++) across(basalt, doorWall, i * 1.353, 5.31, .12, .125, 10.19, .236);
    for (const y of [3.58, 5.65, 9.99]) across(basalt, doorWall, 0, y, .123, 16.37, .156, .318);
    for (const i of [-2, -1, 1, 2]) across(metal, doorWall, i * 1.35 - .16 * Math.sign(i), 1.62, .225, .06, 1.31, .14);
    across(basalt, doorWall, 0, 4.95, 2.27, 12.32, .28, 4.62);
    across(metal, doorWall, 0, 5.17, 2.32, 12.55, .19, 4.76);
    for (let i = -4; i <= 4; i++) across(warm, doorWall, i * 1.29, 4.79, 2.35, .12, .05, 3.59);
    for (let i = 0; i < 4; i++) {
      const top = grade + .054 - i * .154;
      across(stone, doorWall, 0, (top + footing) / 2, 1.9 + i * .38, 13.6, top - footing, .38);
    }
    for (const z of [3.37, 29.65]) {
      box(basalt, -1.59, z, 2.66, 9.61, footing, .57 - footing);
      box(hedge, -1.46, z + .13, 2.4, 9.35, .57, .39);
      for (let i = 0; i < 9; i++) {
        box(hedge, -1.24 + (i % 3) * .17, z + .35 + i, 1.72, .91, .96, .18 + .12 * (i % 4));
      }
    }

    // The centre screen rises above the 43.9 m parapet in the aerial.
    // The lower rows of condensers sit behind the blue edge louvres.
    const outlineTop = floorPlan(terrace);
    slab(metal, outlineTop, roof, .36);
    outlineTop.forEach((a, i) => {
      const b = outlineTop[(i + 1) % 4], f = front(a, b), w = length(a, b);
      const bays = Math.round(w / 2.31);
      across(blue, f, 0, (parapet + roof) / 2, -.12, w, parapet - roof, .24);
      across(pearl, f, 0, parapet - .062, -.065, w, .124, .36);
      for (let j = 0; j < bays; j++) {
        blade(f, (j / bays - .5) * w + .07, roof, parapet - .065, false);
      }
      for (let j = 0; j < 5; j++) pane(basalt, f, -w / 2, w / 2, roof + .21 + j * .21, roof + .32 + j * .21, .055);
    });
    box(metal, 9.35, 8.42, 19.08, 21.1, roof, 2.55);
    box(pearl, 9.22, 8.29, 19.34, 21.36, roof + 2.55, .13);
    for (const z of [8.42, 29.52]) {
      const f = z < 10 ? front([9.35, z], [28.43, z]) : front([28.43, z], [9.35, z]);
      for (let j = 0; j < 12; j++) across(basalt, f, 0, roof + .21 + j * .2, .062, 18.65, .069, .15);
    }
    for (const x of [4.32, 30.44]) {
      for (let i = 0; i < 6; i++) {
        const z = 4.41 + i * 5.33;
        box(basalt, x, z, 2.36, 3.36, roof, .24);
        box(pearl, x + .1, z + .14, 2.16, 3.08, roof + .24, 1.38);
        for (let j = 0; j < 6; j++) box(blue, x + .31, z + .46 + j * .39, 1.74, .23, roof + 1.62, .061);
      }
    }
    for (const batch of [pearl, metal, blue, basalt, rooms, skin, stone, warm, teak, hedge]) batch.flush();
    const result = group();
    // The preview and worker transport vertices and the site translation.
    for (const mesh of result.children as Mesh[]) mesh.geometry.rotateY(yaw);
    return result;
  },
};
