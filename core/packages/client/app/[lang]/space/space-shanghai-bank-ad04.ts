import type { Material } from 'three';
import {
  between, block, front, length, offsetPoint, panel, type Face, type Point,
} from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Northernmost Y-plan in Jiyang No. 1 Village, next to the expressway.
// https://www.openstreetmap.org/way/862247297 inside way 1431116171
// https://webrd01.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x=219532&y=107168&z=18
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214334/439057
// https://www.fang.com/xiaoqu/sh-1210764776/ community photographs, July 2019
// West return and north stair, from Jiyang Road in January 2020.
// https://mapsv0.bdimg.com/?qt=pdata&sid=09000300122001021126280825O&pos=1_1&z=4&from=PC
// The survey at 19 Lane 170 Xiying Rd in the same estate supplies a
// reference section and paint colours. No proposed lift carried over.
// https://www.pudong.gov.cn/zwgk/ghj_gkml_zdgz_jzdtgs/2026/166/356235/903bfaf49dfa461a802645f2ffaf0f6e.pdf
const way = 862247297;
const base = .35, pitch = 2.8, eave = base + 6 * pitch;
type Room = 'kitchen' | 'bedroom' | 'sunroom' | 'stair';
type Bay = [centre: number, width: number, use: Room, wing: number];
// Read from outside, left to right. The paired windows and intermediate
// landings on the north valley face the small court by Jiyang Road.
const bays: [Bay, Bay][] = [
  [[.227, 1.32, 'kitchen', 0], [.498, 1.51, 'bedroom', 0]],
  [[.488, 3.191, 'bedroom', 1], [.865, 1.471, 'stair', 1]],
  [[.279, 1.22, 'kitchen', 1], [.687, 1.772, 'bedroom', 1]],
  [[.282, 1.721, 'bedroom', 1], [.715, 3.176, 'sunroom', 1]],
  [[.278, 1.29, 'kitchen', 2], [.671, 1.76, 'bedroom', 2]],
  [[.32, 3.369, 'sunroom', 2], [.791, 1.721, 'bedroom', 2]],
  [[.295, 1.28, 'kitchen', 2], [.706, 1.78, 'bedroom', 2]],
  [[.375, 3.165, 'sunroom', 0], [.79, 1.348, 'bedroom', 0]],
];
const northEnd: Bay = [.789, 1.263, 'bedroom', 0];

export const bankAD04: ShanghaiSite = {
  key: 'bankAD04',
  ways: [way],
  build(lots, material) {
    const { g, finish, outline, group } = block('Jiyang Lane 95 No 2', [-2100, 9649], lots, material);
    const plan = outline(way);
    const batch = (m: Material) => new Members(g, m);
    const cream = batch(exteriorFinish(finish('Warm dash render', 0xe7d6a8, .019, .868, .067), 'dash'));
    const oxide = batch(exteriorFinish(finish('Red oxide dado', 0xae5749, .024, .824, .058), 'dash'));
    const clay = batch(exteriorFinish(finish('Sloping terracotta', 0x9e4638, .04, .757, .046), 'tile'));
    const trim = batch(finish('Ivory sashes and fascias', 0xf3eedc, .124, .597, .077));
    const metal = batch(finish('Aged concrete and zinc', 0x918775, .204, .679, .04));
    const shade = batch(finish('Unlit interiors and grille', 0x34434e, .162, .586, .026));
    const glass = batch(architecturalGlass(finish('Sliding windows', 0x87a5ac, .206, .196)));
    const lamp = batch(finish('Warm rooms and entrance', 0xffbf80, .03, .62, .854));
    const cool = batch(finish('Cool room blinds', 0xc0d4df, .04, .67, .482));
    const box = (m: Members, f: Face, u: number, y: number, out: number, w: number, h: number, d: number) =>
      panel(g, f, [w, h, d], [u, y, out], m.material);
    g.extrude({ points: plan }, -.491, base + .491, metal.material);

    // The daylight plane, the window sash and the blind sit at different
    // depths. Adjacent rooms sometimes share a lamp through an open door.
    function opening(f: Face, side: number, bay: Bay, floor: number, x: number, a: number, b: number) {
      const [, w, use, wing] = bay;
      const l = x - w / 2, r = x + w / 2;
      const kitchen = use === 'kitchen', living = use === 'sunroom', stair = use === 'stair';
      const y = base + floor * pitch, next = y + pitch;
      const door = stair && floor === 0;
      const sill = y + (door ? 0 : stair ? .081 : kitchen ? 1.238 : living ? .832 : .774);
      const head = y + (door ? 2.418 : stair ? 1.517 : 2.31);
      const paint = floor < 2 ? oxide : cream;
      const depth = living ? -1.028 : stair ? -.475 : -.273;
      const seed = 101 * side + 37 * floor + 19 * wing + (x > 0 ? 7 : 0);
      sheet(paint, f, y, next, a, l, 0);
      sheet(paint, f, y, next, r, b, 0);
      sheet(paint, f, y, sill, l, r, 0);
      sheet(paint, f, head, next, l, r, 0);
      paint.quad(f(l, sill), f(l, sill, depth), f(l, head, depth), f(l, head));
      paint.quad(f(r, sill, depth), f(r, sill), f(r, head), f(r, head, depth));
      paint.quad(f(l, head, depth), f(r, head, depth), f(r, head), f(l, head));
      metal.quad(f(l, sill), f(r, sill), f(r, sill, depth), f(l, sill, depth));

      const closed = !living || (floor + wing * 2) % 5 !== 1;
      const face = closed ? -.063 : depth + .14;
      const state = [5, 1, 3, 6, 0, 2][floor];
      const lit = stair ? floor % 2 === 0 : (state & (1 << wing)) !== 0 && (living || seed % 3 === 0);
      const light = lit ? (kitchen || seed % 4 === 0 ? cool : lamp) : shade;
      sheet(shade, f, sill, head, l, r, depth);
      const leaves = living ? 4 : stair ? 3 : 2;
      const sash = w / leaves;
      for (let j = 0; j < leaves; j++) {
        const u = l + j * sash;
        if (lit && (j + seed) % 5 !== 1)
          sheet(light, f, sill + .077, head - .09, u + .024, u + sash - .026, depth + .017);
        if (!stair && (j + seed) % 4 === 1) {
          const drop = (head - sill) * (.136 + .127 * (seed % 5));
          sheet(metal, f, head - drop, head, u, u + sash, depth + .065);
          sheet(trim, f, head - drop, head - drop + .04, u, u + sash, depth + .072);
        }
        if (j > 0) sheet(door ? shade : trim, f, sill, head, u - .027, u + .027, face + .023);
      }
      sheet(glass, f, sill, head, l, r, face);
      sheet(trim, f, sill, head, l, l + .043, face + .011);
      sheet(trim, f, sill, head, r - .043, r, face + .011);
      sheet(door ? shade : trim, f, head - .246, head - .19, l, r, face + .032);
      if (side === 1 && !stair) {
        box(paint, f, x, (sill + head) / 2, -.117, .834, head - sill, .234);
        box(trim, f, x, head + .039, .051, w + .223, .083, .237);
      }
      if (side === 0) {
        box(metal, f, x, head + .054, .236, w + .224, .099, .509);
        for (const u of [l, r]) shade.strut(f(u, head - .195), f(u, head + .026, .442), .045);
      }
      if (stair && !door) for (let i = 1; i < 6; i++)
        sheet(shade, f, sill + .219 * i, sill + .219 * i + .065, l, r, -.018);
      if (!door) box(trim, f, x, sill - .052, -.009, w + .154, .107, .206);
      if (living) balcony(f, x, w, sill, y, closed, paint);
      else if (!stair && floor === 0) {
        for (let j = 1; j < 8; j++) {
          const u = l + j * w / 8;
          sheet(shade, f, sill, head, u - .016, u + .016, .034);
        }
        shade.strut(f(l - .063, sill + .621, .026), f(r + .063, sill + .621, .026), .045);
      }
      if (door) entrance(f, x, w);
      if (!living && !stair && !kitchen && floor > 0 && (seed % 7) < 3 && (side !== 0 || x > 1))
        compressor(f, x + (seed % 2 ? -.213 : .213), sill - .371);
    }

    function balcony(f: Face, x: number, w: number, sill: number, y: number, closed: boolean, paint: Members) {
      const l = x - w / 2, r = x + w / 2;
      box(metal, f, x, y + .053, .117, w + .266, .142, .412);
      box(paint, f, x, y + .435, .113, w + .124, .702, .285);
      box(trim, f, x, sill - .048, .162, w + .154, .099, .341);
      shade.strut(f(l, y + 1.079, .178), f(r, y + 1.079, .178), .054);
      for (let j = 0; j <= 10; j++) {
        const u = l + j * w / 10;
        sheet(shade, f, sill - .02, y + 1.081, u - .017, u + .017, .182);
      }
      if (!closed) {
        for (const u of [l, r]) metal.strut(f(u, y + 2.12), f(u, y + 2.12, .844), .041);
        metal.strut(f(l, y + 2.12, .816), f(r, y + 2.12, .816), .045);
      }
    }

    function compressor(f: Face, x: number, y: number) {
      box(trim, f, x, y, .217, .786, .489, .372);
      sheet(metal, f, y - .2, y + .2, x - .336, x + .12, .414);
      for (let j = -2; j <= 2; j++)
        sheet(shade, f, y + j * .068, y + j * .068 + .022, x - .315, x + .098, .42);
      for (const u of [x - .288, x + .288])
        shade.strut(f(u, y - .379, -.018), f(u, y - .221, .398), .047);
    }

    function entrance(f: Face, x: number, w: number) {
      const bx = (m: Members, u: number, y: number, o: number, width: number, h: number, d: number) =>
        box(m, f, x + u, y, o, width, h, d);
      for (const s of [-1, 1]) {
        bx(metal, s * (w / 2 + .1), 1.579, .142, .228, 2.474, .356);
        bx(shade, s * .079, 1.546, .012, .038, .477, .143);
        bx(trim, s * .839, 2.269, .341, .141, .356, .079);
      }
      bx(trim, 0, 2.853, .715, 2.168, .184, 1.56);
      bx(metal, 0, 2.963, .71, 2.239, .089, 1.644);
      bx(lamp, 0, 2.741, .96, 1.143, .055, .269);
      for (let i = 0; i < 5; i++) {
        const top = base - .14 * i;
        bx(metal, 0, (top - .47) / 2, i ? .571 + .334 * i : .336, 1.881 + i * .036, top + .47, i ? .341 : .828);
      }
    }

    function westWall(f: Face, w: number) {
      // The west end is almost blind. Its vents occupy one narrow stack,
      // immediately beside the left downpipe in the street panorama.
      for (let i = 0; i < 6; i++) {
        const m = i < 2 ? oxide : cream;
        const y = base + i * pitch, a = y + 1.304, b = a + .538;
        sheet(m, f, y, y + pitch, -w / 2, -1.887, 0);
        sheet(m, f, y, y + pitch, -1.136, w / 2, 0);
        sheet(m, f, y, a, -1.887, -1.136, 0);
        sheet(m, f, b, y + pitch, -1.887, -1.136, 0);
        box(metal, f, -1.511, (a + b) / 2, -.133, .774, .564, .235);
        sheet(i === 2 ? cool : shade, f, a + .037, b - .032, -1.846, -1.166, -.009);
        box(trim, f, -1.511, a - .045, .063, .955, .095, .226);
        if (i === 5) box(metal, f, -1.511, b + .082, .274, 1.093, .11, .58);
      }
      for (const u of [-2.067, 2.147]) {
        trim.strut(f(u, -.115, .088), f(u, eave, .088), .098, 7);
        for (let i = 0; i < 6; i++)
          metal.strut(f(u, base + .68 + i * pitch), f(u, base + .68 + i * pitch, .154), .061);
      }
    }

    for (let i = 0; i < plan.length; i++) {
      const a = plan[i], b = plan[(i + 1) % plan.length];
      const f = front(a, b), w = length(a, b);
      if (i === 8) westWall(f, w);
      else {
        const [left, right] = bays[i];
        const x = (left[0] - .5) * w, u = (right[0] - .5) * w;
        const split = (x + left[1] * .5 + u - right[1] * .5) / 2;
        for (let floor = 0; floor < 6; floor++) {
          opening(f, i, left, floor, x, -w / 2, split);
          if (i === 0) {
            // Three awnings on the return facing the northern courtyard.
            const last = (northEnd[0] - .5) * w, join = (u + last) / 2;
            opening(f, i, right, floor, u, split, join);
            opening(f, i, northEnd, floor, last, join, w / 2);
          } else opening(f, i, right, floor, u, split, w / 2);
        }
      }
      box(trim, f, 0, base + 2 * pitch, .013, w, .093, .122);
      box(trim, f, 0, eave - .132, .085, w + .173, .265, .419);
      if (i === 0 || i === 3 || i === 6) {
        const drain = w / 2 - .277;
        metal.strut(f(drain, -.092, .085), f(drain, eave - .104, .085), .127, 7);
        for (let j = 0; j < 6; j++)
          shade.strut(f(drain, base + j * pitch + .392, -.027), f(drain, base + j * pitch + .392, .14), .071);
      }
    }

    // Three separate ridges meet over the core. Run the six roof planes
    // to the surveyed re-entrant corners, leaving no flat cap at the join.
    const ring = [plan[8], ...plan, plan[0]];
    const edge = plan.map((_, i) => offsetPoint(ring, i + 1, -.267));
    const at = ([x, z]: Point, y: number): Vec3 => [x, y, z];
    const apex = at([-.146, -.183], 19.28);
    for (const i of [2, 5, 8]) {
      const a = at(edge[i - 1], eave), b = at(edge[i], eave);
      const c = at(edge[(i + 1) % 9], eave), d = at(edge[(i + 2) % 9], eave);
      const end = between(edge[i], edge[(i + 1) % 9], .5);
      const face = front(edge[i], edge[(i + 1) % 9]);
      const peak = i === 8 ? face(0, 19.28, -3.835) : at(end, i === 2 ? 18.964 : 19.28);
      clay.quad(a, apex, peak, b);
      clay.quad(c, peak, apex, d);
      clay.strut(peak, apex, .188, 7);
      metal.strut(a, b, .157, 6);
      metal.strut(c, d, .157, 6);
      if (i === 8) {
        clay.triangle(b, peak, c);
        clay.strut(b, peak, .114, 6);
        clay.strut(c, peak, .114, 6);
        box(trim, face, 0, 17.781, -1.419, 2.511, 1.214, 2.264);
        box(metal, face, 0, 17.741, -.281, 2.124, .87, .058);
        for (const s of [-1, 1]) {
          const x = s * .513;
          sheet(s < 0 ? shade : cream, face, 17.383, 18.102, x - .457, x + .457, -.236);
        }
        const tip = face(0, 19.071, -.159), back = face(0, 19.071, -3.546);
        const l = face(-1.424, 18.344, -.159), r = face(1.424, 18.344, -.159);
        trim.triangle(l, r, tip);
        clay.quad(l, tip, back, face(-1.424, 18.344, -3.546));
        clay.quad(tip, r, face(1.424, 18.344, -3.546), back);
        trim.strut(l, tip, .133);
        trim.strut(tip, r, .133);
        trim.strut(l, r, .127);
        continue;
      }
      cream.triangle(b, peak, c);
      trim.strut(b, peak, .157);
      trim.strut(peak, c, .157);
      box(trim, face, 0, eave + .572, .01, .791, .571, .135);
      box(metal, face, 0, eave + .572, .076, .656, .438, .063);
      for (let j = 0; j < 4; j++)
        sheet(shade, face, eave + .408 + j * .098, eave + .46 + j * .098, -.29, .29, .112);
    }
    for (const m of [cream, oxide, clay, trim, metal, shade, glass, lamp, cool]) m.flush();
    return group();
  },
};
