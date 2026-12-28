import { block, front, length, localFace, panel, planPoint, sides, type Face, type Plan } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { regentGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// 耀华璟耀社区 11-3 地块西南角。总平标注规划 6# 住宅 26F，规划编号与门牌分开。
// https://m.thepaper.cn/newsDetail_forward_20726287   总平及东南航拍
// https://www.openstreetmap.org/way/1269024708       临街裙房、背面进深及转折
// https://img.huazhu.com/hdata_hcube/2f254a5abe520f17016e0b5009b4f0cc.jpg
// https://img.huazhu.com/hdata_hcube/4641d15d00cfb3d9e73cd25ba3b4af2d.jpg
// 德恒路实拍左起第一座璟耀塔。米白框在西、深色窄跨在东，与相邻两塔相反。
// 两层商业及其上 24 层，地块内的具体退界、开间、窗内灯光、背面构件及机房估算。
const way = 1269024708;
const grade = .22, podium = 9.75, storeys = 26 - 2, pitch = 3;
const top = podium + storeys * pitch;

// Stable apartment groups keep blinds, interior lamps and the balcony in sync.
function variation(level: number, room: number) {
  const mix = Math.sin((level + 3) * 37.916 + (room + 2) * 11.773) * 3487.716;
  return mix - Math.floor(mix);
}

export const bankS01: ShanghaiSite = {
  key: 'bankS01', ways: [way],
  build(lots, material) {
    const points = lots.get('way/' + way)!.points;
    const { g, finish, group, outline } = block('Jingyao Deheng southwest residences', points[11], lots, material);
    const plot = outline(way), width = length(plot[10], plot[11]);
    const bearing = Math.atan2(plot[10][1], plot[10][0]);
    const foot = localFace(0, 0, bearing);
    const face = (x: number, d: number, yaw: number) => localFace(...planPoint(foot, x, d), bearing + yaw);
    const wall = new Members(g, exteriorFinish(finish('Warm porcelain', 0xccc6b9, .057, .62, .046), 'cladding'));
    const belt = new Members(g, finish('Projecting limestone courses', 0xddd7ca, .052, .54, .065));
    const grey = new Members(g, exteriorFinish(finish('Recessed grey screens', 0x42474d, .24, .45, .024), 'louvre'));
    const ink = new Members(g, finish('Anodised shadow gaps', 0x272a30, .26, .37, .008));
    const home = new Members(g, curtain(finish('Residential glazing', 0x40566a, .31, .23), 'apartment'));
    const shop = new Members(g, curtain(finish('Retail windows', 0x35404a, .28, .24), 'entrance'));
    const clear = new Members(g, regentGlass(finish('Recessed clear lights', 0x9fbac8, .17, .2)));
    const bronze = new Members(g, exteriorFinish(finish('Brushed champagne metal', 0xb29170, .45, .32, .054), 'aluminium'));
    const amber = new Members(g, finish('Curtained warm rooms', 0xffd59c, .022, .44, .53));
    const cool = new Members(g, finish('Cool service lighting', 0xcfdee9, .034, .39, .37));

    function box(m: Members, f: Face, x: number, y: number, d: number, w: number, h: number, depth: number) {
      panel(g, f, [w, h, depth], [x, y, d], m.material);
    }
    function sheet(m: Members, f: Face, l: number, r: number, low: number, high: number, d: number,
      bays = 1, seed = 0, floor = 0, rows = 1) {
      m.quad(f(r, low, d), f(r, high, d), f(l, high, d), f(l, low, d), seed, floor, seed + bays, floor + rows);
    }
    // Shared piers are continuous across floors. The visible returns terminate
    // at the face of the glazing or at the deeper back of the appliance niche.
    function pier(m: Members, f: Face, l: number, r: number, y0: number, y1: number, out: number, back: number) {
      sheet(m, f, l, r, y0, y1, out);
      m.quad(f(l, y0, back), f(l, y0, out), f(l, y1, out), f(l, y1, back));
      m.quad(f(r, y0, out), f(r, y0, back), f(r, y1, back), f(r, y1, out));
      m.quad(f(l, y1, out), f(r, y1, out), f(r, y1, back), f(l, y1, back));
    }
    function course(m: Members, f: Face, l: number, r: number, base: number, h: number, out: number, back: number) {
      sheet(m, f, l, r, base, base + h, out);
      m.quad(f(l, base + h, out), f(r, base + h, out), f(r, base + h, back), f(l, base + h, back));
      m.quad(f(l, base, back), f(r, base, back), f(r, base, out), f(l, base, out));
    }

    // OSM gives the western L-shaped base. Its two common edges meet the
    // corner shops of 1315336998. Only the Deheng Road face carries portals.
    g.extrude({ points: plot }, -.5, grade + .5, grey.material);
    g.extrude({ points: plot }, podium - .38, .38, wall.material);
    sides(plot, (a, b, index, span) => {
      if (index === 10) return;
      const f = front(a, b), r = span / 2;
      if (index === 0 || index === 11) {
        sheet(grey, f, -r, r, grade, podium - .38, -.074);
        return;
      }
      const bays = Math.max(2, Math.round(span / 1.72));
      sheet(shop, f, -r, r, grade, podium - .38, 0, bays, index * 23, 0, 2);
      for (let i = 0; i < bays; i++) {
        const x = -r + i * span / bays;
        pier(i % 5 ? ink : wall, f, x - .061, x + .061, grade, podium - .35, .103, -.031);
      }
      for (const y of [4.79, 9.07]) course(grey, f, -r, r, y - .5, .81, .215, -.045);
      if (index === 6) {
        box(ink, f, 0, 3.87, 1.23, 7.4, .32, 2.58);
        for (const side of [-1, 1]) {
          box(cool, f, 2.16 * side, 3.67, 1.32, 2.7, .07, .08);
          box(wall, f, 2.73 * side, 2.05, .18, .59, 3.6, .49);
          bronze.strut(f(.24 * side, 1.02, .118), f(.24 * side, 2.14, .118), .048);
        }
      }
    });
    const storefront = (l: number, r: number, lights: Members, bays: number) => {
      const w = r - l, x = (l + r) / 2;
      for (const edge of [l, r]) pier(wall, foot, edge - .57, edge + .57, grade, podium, .127, -.85);
      course(wall, foot, l + .57, r - .57, 8, 1.75, .127, -.85);
      course(ink, foot, l + .57, r - .57, 3.75, 1.8, -.165, -.87);
      sheet(shop, foot, l + .57, r - .57, 5.55, 8, -.53, bays * 2, Math.round(l * 3), 2);
      sheet(clear, foot, l + .57, r - .57, grade, 3.75, -.53);
      box(ink, foot, x, 2.06, -4.39, w, 3.86, .21);
      box(wall, foot, x, 1.88, -4.2, w - 2.27, 2.47, .15);
      box(grey, foot, x, .88, -2.77, w * .61, 1.32, .74);
      box(bronze, foot, x, 1.58, -2.77, w * .62, .08, .86);
      box(ink, foot, x, 3.79, -2.37, w - 1.12, .098, 3.98);
      for (const y of [3.8, 5.5]) box(grey, foot, x, y, -.102, w - 1.14, .109, .24);
      const n = Math.round((w - 1.2) / .215);
      for (let j = 0; j < n; j++) {
        const u = l + .6 + (w - 1.2) * (j + .5) / n;
        const material = bays === 3 ? bronze : grey;
        material.strut(foot(u, 3.85, -.118), foot(u, 5.45, -.118), .087, 4, .14);
      }
      for (let i = 0; i < bays; i++) {
        const u = l + .63 + (w - 1.26) * (i + .5) / bays;
        pier(ink, foot, u - .071, u + .071, grade, 8, -.422, -.66);
        box(lights, foot, u, 3.65, -1.49, (w - 1.6) * .74 / bays, .106, .295);
        if (i % 3 !== 2) {
          const half = (w - 1.26) * .42 / bays;
          sheet(lights, foot, u - half, u + half, 1.62, 3.1, -4.095);
          box(bronze, foot, u, 2.19, -3.86, 2 * half + .12, .13, .52);
        }
      }
      for (const side of [-1, 1]) {
        box(ink, foot, x + side * 1.32, 1.57, -.39, .168, 2.72, .244);
        bronze.strut(foot(x + .142 * side, 1.19, -.289), foot(x + .142 * side, 2.08, -.289), .063);
        box(wall, foot, x + side * (w / 2 - .65), 2, -2.27, .18, 3.62, 3.97);
      }
      box(ink, foot, x, 2.89, -.39, w - 1.14, .096, .168);
      box(ink, foot, x, 7.39, -.39, w - 1.14, .069, .168);
      box(ink, foot, x, 3.04, .1, 3.67, .136, 1.17);
      box(lights, foot, x, 2.956, .52, 3.31, .042, .095);
      box(wall, foot, x, -.15, .48, 3.5, .74, 1.52);
    };
    storefront(.624, 14.67, cool, 6);
    storefront(16.22, 24.14, amber, 3);
    storefront(25.69, width - .616, amber, 9);
    for (const x of [15.445, 24.915]) {
      box(ink, foot, x, 5.01, -.68, .47, 9.47, 1.42);
      for (const t of [-1, 1]) box(bronze, foot, x + t * .089, 4.92, .041, .047, 9.15, .079);
    }

    // The main wall steps back to the inner face of the balconies. Occupied
    // living rooms have a luminous rear wall, curtains and a low sill behind
    // a clear outer pane. The other bays use the shared apartment night shader.
    function room(f: Face, l: number, r: number, y: number, d: number, floor: number, id: number, bays: number,
      sill = .54) {
      const phase = variation(floor, id), h = pitch - .15 - sill;
      const lit = phase < .166;
      const low = y + sill, high = low + h;
      const step = (r - l) / bays;
      if (lit) {
        const warm = variation(floor, id + 67) > .234;
        const light = warm ? amber : cool;
        sheet(light, f, l, r, low, high, d - .89);
        sheet(clear, f, l, r, low, high, d);
        const blind = (r - l) * (.217 + phase);
        const side = variation(floor + 19, id) > .51;
        sheet(grey, f, side ? l : r - blind, side ? l + blind : r, low, high, d - .21);
        sheet(ink, f, l, r, low, low + .21 + phase, d - .34);
        const u = (l + r) / 2;
        sheet(warm ? cool : amber, f, u - .46, u + .46, high - .39, high - .32, d - .49);
        const end = side ? r - step : l;
        sheet(wall, f, end, end + step, low + .06, high, d - .39);
        for (let k = 0; k < 4; k++) {
          const a = end + (k + .35) * step * .25;
          sheet(grey, f, a, a + .048, low + .06, high, d - .372);
        }
        const x = side ? u + .31 : u - .74;
        sheet(ink, f, x, x + .64, low + .12, low + .81, d - .48);
        sheet(grey, f, x - .09, x + .75, low + .76, low + .87, d - .44);
        for (const x of [l, r]) box(ink, f, x, low + h / 2, d - .41, .084, h, .9);
      } else {
        sheet(home, f, l, r, low, high, d, bays, id * 7, floor);
        if (phase > .65) {
          const a = l + Math.floor(variation(floor + 2, id) * bays) * step;
          const blind = high - .77 - 1.1 * variation(floor, id + 3);
          sheet(phase > .89 ? wall : grey, f, a + .033, a + step - .033, blind, high, d + .011);
          sheet(ink, f, a + .033, a + step - .033, blind, blind + .054, d + .021);
          sheet(clear, f, a + .033, a + step - .033, low, high, d + .03);
        }
      }
      const transom = low + .75;
      sheet(ink, f, l, r, transom, transom + .052, d + .04);
      for (let j = 1; j < bays; j++) {
        const x = l + (r - l) * j / bays;
        sheet(ink, f, x - .039, x + .039, low, high, d + .046);
      }
    }

    const south = face(0, -1.07, 0);
    const outside = face(.398, -.64, Math.PI / 2);
    const east = face(width - .44, -.64, -Math.PI / 2);
    const innerTop = top + .96;
    const lightEdge = 41.14, darkEnd = width - .44;
    // Three repeatedly recessed service cells break up the long horizontal run.
    const left = .42, bays = [1.61, 7.64, 12.07, 19.23, 23.91, 31.27, 35.66, lightEdge];
    pier(wall, south, left, bays[0], podium, innerTop, .43, -1.43);
    pier(wall, south, lightEdge, lightEdge + 1.31, podium, innerTop, .43, -1.42);
    for (let i = 1; i < bays.length - 1; i++) {
      const x = bays[i];
      pier(ink, south, x - .076, x + .076, podium, top, -.066, -1.32);
    }
    const recess = (l: number, r: number, y: number, level: number, id: number) => {
      const x = (l + r) / 2;
      sheet(ink, south, l, r, y + .78, y + pitch, -1.31);
      sheet(home, south, l + .093, x - .64, y + .79, y + 2.76, -.87, 2, id, level);
      sheet(home, south, x + .64, r - .093, y + .79, y + 2.76, -.87, 2, id + 4, level);
      course(grey, south, l, r, y + .79, .084, -.14, -1.37);
      // Small condenser and transverse louvres are inset behind the guardrail.
      box(grey, south, x, y + 1.37, -.85, 1.16, 1.09, .61);
      sheet(wall, south, x - .426, x + .426, y + 1.02, y + 1.68, -.523);
      for (const h of [1.18, 1.33, 1.48]) sheet(ink, south, x - .35, x + .35, y + h, y + h + .048, -.489);
      sheet(clear, south, l, r, y + .87, y + 1.64, -.144);
      ink.strut(south(l, y + 1.65, -.096), south(r, y + 1.65, -.096), .08);
      for (const u of [x - .69, x + .69]) sheet(ink, south, u - .04, u + .04, y + .8, y + 1.67, -.096);
      for (const u of [(l + x - .54) / 2, (r + x + .54) / 2]) {
        sheet(ink, south, u - .045, u + .045, y + .84, y + 2.78, -.842);
      }
    };
    for (let floor = 0; floor < storeys; floor++) {
      const y = podium + pitch * floor;
      course(floor < 2 ? grey : belt, south, bays[0], lightEdge, y - .15, .94, .349, -1.34);
      for (let i = 0; i < 7; i++) {
        const a = bays[i], b = bays[i + 1];
        if (i % 2) recess(a, b, y, floor, i * 27);
        else room(south, a, b, y, -.082, floor, 1 + i * 3, i === 0 || i === 6 ? 5 : 6, .79);
      }
      const x = lightEdge + 1.31;
      room(south, x, darkEnd, y, -.46, floor, 29, 6);
      course(grey, south, x, darkEnd, y - .15, .69, .022, -.98);
      sheet(ink, south, x, darkEnd, y + 1.23, y + 1.312, .024);
    }
    course(wall, south, bays[0], lightEdge, top - .15, 1.11, .43, -1.37);
    course(grey, south, lightEdge + 1.31, darkEnd, top - .15, .87, .023, -.63);

    // Deheng Road's western end is seen almost edge-on from the opposite bank.
    // Retain the split limestone spine and the window stack on the real returns.
    function flank(f: Face, west: boolean, depth: number, seed: number) {
      const a = west ? -depth : 0, b = west ? 0 : depth;
      const outer = west ? a + 6.06 : b - 6.1;
      const lo = west ? outer : a, hi = west ? b : outer;
      const l = west ? a : outer, r = west ? outer : b;
      const stop = lo + (hi - lo) * (west ? .39 : .64);
      const seam = west ? lo + 1.34 : hi - 1.34;
      const left = west ? seam : lo, right = west ? hi : seam;
      pier(wall, f, left, stop - .28, podium, innerTop, 0, -.91);
      pier(wall, f, stop + .28, right, podium, innerTop, 0, -.91);
      sheet(ink, f, stop - .28, stop + .28, podium, innerTop, -.29);
      // A narrow ventilation shaft lies between the dark return and the
      // limestone gable. Keep the outer blades clear of the small slot.
      const a0 = west ? lo : seam, a1 = west ? seam : hi;
      sheet(ink, f, a0, a1, podium, innerTop, -.26);
      for (let j = 0; j < 5; j++) {
        const u = a0 + .11 + .28 * j;
        pier(grey, f, u - .052, u + .052, podium, innerTop, .013, -.29);
      }
      pier(grey, f, l, l + .63, podium, top + .76, 0, -1.27);
      pier(grey, f, r - .63, r, podium, top + .76, 0, -1.27);
      for (let floor = 0; floor < storeys; floor++) {
        const y = podium + pitch * floor;
        room(f, l + .63, r - .63, y, -.58, floor, seed, 4);
        course(grey, f, l + .63, r - .63, y - .15, .69, -.012, -.98);
        sheet(clear, f, l + .63, r - .63, y + .57, y + 1.46, -.085);
        ink.strut(f(l + .63, y + 1.47, -.067), f(r - .63, y + 1.47, -.067), .077);
        const u = (l + r) / 2;
        sheet(ink, f, u - .05, u + .05, y + .53, y + 1.49, -.064);
        sheet(grey, f, a0, a1, y + .09, y + .51, -.086);
        for (const [c, d] of [[left, stop - .28], [stop + .28, right]]) {
          sheet(belt, f, c, d, y, y + .037, .008);
        }
        if (floor % 3 === 0) sheet(wall, f, stop - .28, stop + .28, y, y + .33, -.18);
        if (variation(floor, seed + 44) > .79) {
          sheet(cool, f, stop - .24, stop + .24, y + .58, y + 2.29, -.254);
        }
      }
      course(grey, f, l + .63, r - .63, top - .15, .91, -.012, -.98);
    }
    flank(outside, true, 15.78, 83);
    flank(east, false, 19.94, 101);

    // Two cores project into the courtyard. At the west end the deeper
    // L-shaped corner below the tower stays as a service terrace.
    const rear: Plan = [[.398, -16.42], [26.54, -16.42], [26.54, -22.18], [33.49, -22.18],
      [33.49, -15.91], [43.16, -15.91], [43.16, -20.58], [darkEnd, -20.58]];
    const spine = rear.map(([x, d]) => planPoint(foot, x, d));
    for (let i = 0; i < spine.length - 1; i++) {
      const p = spine[i], q = spine[i + 1], r = length(p, q) / 2, f = front(p, q);
      const solid = i % 2 === 1 || i === 2;
      if (solid) {
        sheet(wall, f, -r, r, podium, innerTop, 0);
        if (i === 2) {
          for (const x of [-1.66, 1.66]) {
            sheet(home, f, x - .51, x + .51, podium, top, .033, 1, 164 + x, 8, storeys);
            for (let k = 1; k < storeys; k++)
              sheet(grey, f, x - .53, x + .53, podium + k * pitch, podium + k * pitch + .64, .06);
          }
        }
        continue;
      }
      const count = Math.round(2 * r / 1.26);
      sheet(home, f, -r, r, podium, top, 0, count, i * 43 + 12, 45, storeys);
      for (let j = 0; j < count; j += 3) {
        const x = -r + (j + .5) * r * 2 / count;
        pier(grey, f, x - .24, x + .24, podium, top, .27, -.07);
      }
      for (let j = 0; j < storeys; j++)
        course(grey, f, -r, r, podium + j * pitch, .71, .215, -.025);
      course(wall, f, -r, r, top - .15, 1.11, .21, -.46);
    }
    const cap = [...spine, planPoint(foot, darkEnd, -.97), planPoint(foot, .398, -.97)];
    g.extrude({ points: cap }, top - .081, .272, grey.material);

    for (const [x, z, w] of [[11.38, -10, 9.3], [29.98, -16.9, 5.8]]) {
      box(wall, foot, x, top + 1.41, z, w, 2.49, 7.21);
      box(grey, foot, x, top + 2.76, z, w + .34, .22, 7.52);
      box(ink, foot, x, top + 1.53, z + 3.64, w * .74, 1.15, .12);
      for (let k = 0; k < 5; k++) box(bronze, foot, x, top + 1.08 + k * .21, z + 3.71, w * .73, .084, .24);
      box(grey, foot, x - w / 2, top + 1.28, z - 1.59, .16, 2.18, 1.21);
      box(ink, foot, x - w / 2 - .09, top + 1.23, z - 1.59, .083, 2.06, 1.07);
      for (const v of [-.82, .62, 2.06])
        box(grey, foot, x - w / 2 - .032, top + 1.71, z + v, .11, .91, 1.14);
    }
    // Open metalwork on the roof remains a silhouette against the sky.
    for (const x of [21.4, 46.42]) {
      for (const u of [-2.87, 2.87]) for (const v of [-2.6, 2.6])
        box(grey, foot, x + u, top + 1.6, -11.2 + v, .23, 2.85, .23);
      for (const t of [-1, 1]) {
        box(grey, foot, x, top + 3.12, -11.2 + t * 2.6, 5.97, .31, .23);
        box(grey, foot, x + t * 2.87, top + 3.12, -11.2, .23, .31, 5.21);
      }
      for (let n = 0; n < 11; n++) box(ink, foot, x + (n - 5) * .47, top + 3.03, -11.2, .11, .24, 5.16);
      box(wall, foot, x, top + .88, -11.2, 4.33, 1.39, 3.9);
    }
    for (let j = 0; j < 7; j++) {
      const x = 2.36 + j * 2.31;
      box(grey, foot, x, podium + .37, -27.14, 1.76, .74, 1.54);
      box(wall, foot, x, podium + .76, -27.14, 1.82, .1, 1.61);
      const outlet = face(x, -27.14, Math.PI);
      sheet(ink, outlet, -.78, .78, podium + .08, podium + .62, .79);
      for (let k = 0; k < 6; k++)
        grey.strut(outlet(-.78, podium + .12 + k * .088, .818), outlet(.78, podium + .12 + k * .088, .818), .038);
      for (const side of [-1, 1]) {
        const u = x + side * .52;
        grey.chain([foot(u, podium + .48, -26.42), foot(u, podium + .48, -25.9),
          foot(u, podium + .18, -25.6), foot(u, podium + .18, -24.91)], .098);
      }
    }
    box(grey, foot, 9.27, podium + .18, -24.9, 15.14, .214, .34);
    for (const [x1, x2, d] of [[1.06, 18.25, -29.54], [1.06, 18.25, -24.09]]) {
      for (let j = 0; j <= 8; j++) {
        const x = x1 + j * (x2 - x1) / 8;
        grey.strut(foot(x, podium, d), foot(x, podium + 1.08, d), .07);
      }
      for (const y of [.52, 1.08])
        grey.strut(foot(x1, podium + y, d), foot(x2, podium + y, d), .065);
    }
    // The two roof plant boxes are deliberately different in width and
    // height. Small intake grilles on their long faces keep the apartment
    // crown from reading as one repeated rectangular cap at distance.
    for (const [x, z, w, h, d] of [[14.1, -7.2, 5.8, 1.72, 4.28], [35.8, -11.3, 8.7, 2.34, 5.16]]) {
      box(wall, foot, x, top + h / 2 + .08, z, w, h, d);
      box(grey, foot, x, top + h + .17, z, w + .26, .18, d + .28);
      const count = Math.max(3, Math.floor(w / 1.08));
      for (let i = 0; i < count; i++) {
        const u = x + (i + .5) * w / count - w / 2;
        box(ink, foot, u, top + .36 + h * .42, z - d / 2 - .05, .058, h * .68, .08);
      }
      for (const side of [-1, 1]) {
        box(grey, foot, x + side * (w / 2 - .19), top + h / 2 + .08, z, .11, h - .22, d + .14);
      }
    }
    for (const m of [wall, belt, grey, ink, home, shop, clear, bronze, amber, cool]) m.flush();
    return group();
  },
};
