import { between, block, front, length, panel, scaled, type Face, type Point } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// No. 4 is the second Y-shaped block south of the west entrance.
// https://www.openstreetmap.org/way/862247296
// https://webrd01.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x=219532&y=107169&z=18
// Esri World Imagery, 121.477128 E, 31.166443 N, red three-arm ridge.
// Roadside reference 09000300122001021126155455O shows a small white
// dormer over the offset slit windows on the west side of this row.
// https://www.fang.com/xiaoqu/sh-1210764776/ estate photos, especially 1, 17 and 19.
// https://www.pudong.gov.cn/zwgk/ghj_gkml_zdgz_jzdtgs/2026/166/356235.html
// The six floors at 2.8 m are inferred from the section of the adjacent
// Xiying Road block. It is not a survey of this stair or its glazing.
const way = 862247296;
const origin: Point = [-2091, 9680];
const floor = .35, pitch = 2.8, eave = floor + 6 * pitch;
const sides = [-1, 1] as const;

export const bankAD07: ShanghaiSite = {
  key: 'bankAD07',
  ways: [way],
  build(lots, material) {
    const { g, finish, group, outline } = block('Jiyang Road lane 95 number 4', origin, lots, material);
    const ring = outline(way);
    const plaster = new Members(g, exteriorFinish(finish('Cream render', 0xe7d6a8, .027, .86, .071), 'dash'));
    const skirt = new Members(g, exteriorFinish(finish('Painted lower walls', 0xae5749, .039, .84, .047), 'dash'));
    const tile = new Members(g, exteriorFinish(finish('Fired tile roof', 0x9e4638, .052, .81, .034), 'tile'));
    const ivory = new Members(g, finish('Ivory aluminium', 0xf3eedc, .216, .515, .098));
    const cement = new Members(g, finish('Sill and sunshade', 0x998e80, .035, .81, .068));
    const iron = new Members(g, finish('Screen and reveal shadows', 0x31414d, .185, .538, .032));
    const glass = new Members(g, architecturalGlass(finish('Balcony glazing', 0x7492a8, .211, .18)));
    const lit = new Members(g, finish('Warm curtain', 0xf4b679, .032, .63, .814));
    const linen = new Members(g, finish('Cool curtain', 0xc9dce0, .043, .635, .536));
    const box = (m: Members, f: Face, x: number, y: number, z: number, w: number, h: number, d: number) =>
      panel(g, f, [w, h, d], [x, y, z], m.material);
    function face(m: Members, f: Face, x: number, y: number, z: number, w: number, h: number) {
      const a = x - w / 2, b = x + w / 2;
      m.quad(f(a, y, z), f(b, y, z), f(b, y + h, z), f(a, y + h, z));
    }
    // Per-wing occupancy is stable between frames and shared across rooms.
    const light = [
      [iron, lit, iron], [linen, iron, lit], [iron, iron, iron],
      [lit, linen, iron], [iron, lit, linen], [lit, iron, iron],
    ];
    function room(f: Face, x: number, y: number, z: number, w: number, h: number, m: Members, seed: number) {
      face(iron, f, x, y, z, w, h);
      const fraction = .55 + .105 * (seed % 4);
      const side = seed % 2 ? -1 : 1;
      if (m !== iron) face(m, f, x + side * w * (1 - fraction) / 2, y + .035, z + .016, w * fraction, h - .07);
      if (seed % 3) {
        const drop = h * (.202 + .113 * (seed % 5));
        face(cement, f, x, y + h - drop, z + .039, w - .044, drop);
        face(ivory, f, x, y + h - drop, z + .049, w - .061, .037);
      }
    }
    // Each opening cuts into the render. The interior lining is behind
    // the glass, and both side returns continue back to the lining.
    function window(f: Face, m: Members, x: number, y: number, bay: number, w: number,
      lamp: Members, seed: number, slit = false) {
      const sill = w < 1 ? 1.92 : slit ? 1.648 : .815, h = pitch - sill - .414;
      const l = x - w / 2, r = x + w / 2, lo = y + sill, hi = lo + h;
      face(m, f, x, y, 0, bay, sill);
      face(m, f, x, hi, 0, bay, .414);
      const pier = (bay - w) / 2;
      for (const s of sides) face(m, f, x + s * (w + pier) / 2, lo, 0, pier, h);
      cement.quad(f(l, lo), f(r, lo), f(r, lo, -.351), f(l, lo, -.351));
      cement.quad(f(r, hi), f(l, hi), f(l, hi, -.351), f(r, hi, -.351));
      m.quad(f(l, lo), f(l, lo, -.351), f(l, hi, -.351), f(l, hi));
      m.quad(f(r, lo, -.351), f(r, lo), f(r, hi), f(r, hi, -.351));
      room(f, x, lo, -.351, w, h, lamp, seed);
      face(glass, f, x, lo, -.117, w, h);
      face(ivory, f, x, lo, -.08, .054, h);
      for (const s of sides) face(ivory, f, x + s * (w / 2 - .034), lo, -.084, .061, h);
      face(ivory, f, x, hi - .058, -.092, w, .058);
      if (!slit) face(ivory, f, x, hi - .387, -.073, w, .038);
      box(cement, f, x, lo - .054, .032, w + .153, .125, .27);
    }
    function cooler(f: Face, x: number, y: number, s: number) {
      box(iron, f, x, y - .31, .243, .91, .058, .528);
      box(ivory, f, x, y, .228, .844, .578, .394);
      const mid = x - s * .112;
      for (let i = 0; i < 10; i++) {
        const p = (n: number) => f(mid + Math.cos(n * Math.PI / 5) * .223, y + Math.sin(n * Math.PI / 5) * .223, .431);
        iron.triangle(f(mid, y, .431), p(i), p(i + 1));
      }
      for (let j = -2; j <= 2; j++) face(cement, f, mid, y + j * .073, .44, .406 - .021 * j * j, .024);
      ivory.chain([f(x + s * .4, y, .22), f(x + s * .52, y, .168), f(x + s * .52, y + .45, .087)], .047);
    }
    function balcony(f: Face, wall: Members, x: number, y: number, w: number, level: number, wing: number) {
      const open = level > 1 && (level + wing * 3) % 5 === 0;
      const seed = level + wing * 7, front = 1.064;
      const h = pitch - .284;
      face(wall, f, x, y, 0, w, pitch);
      room(f, x, y + .112, .026, w - .452, h, light[level][wing], seed);
      face(glass, f, x, y + .112, .137, w - .452, h);
      face(ivory, f, x, y + .112, .163, .067, h);
      box(cement, f, x, y + .014, .532, w + .229, .188, 1.186);
      box(wall, f, x, y + .539, front, w, .902, .122);
      box(ivory, f, x, y + .998, front, w + .029, .073, .153);
      for (const s of sides) {
        const p = x + s * (w - .115) / 2;
        box(wall, f, p, y + .53, .503, .115, .867, 1.019);
        box(ivory, f, p, y + .989, .508, .123, .085, 1.022);
        if (open) continue;
        const a = s < 0 ? 0 : front, b = front - a;
        glass.quad(f(p, y + 1.027, a), f(p, y + 1.027, b), f(p, y + 2.717, b), f(p, y + 2.717, a));
        ivory.strut(f(p, y + 1.02, .521), f(p, y + 2.715, .521), .052);
      }
      if (!open) {
        face(glass, f, x, y + 1.03, front, w - .114, 1.688);
        face(ivory, f, x, y + 2.344, front + .02, w, .056);
        for (let i = -2; i <= 2; i++) {
          ivory.strut(f(x + i * (w - .114) / 4, y + 1.021, front), f(x + i * (w - .114) / 4, y + 2.717, front), .061);
        }
      }
      if (level === 0 || (level === 1 && wing === 2)) {
        for (let i = 0; i <= 16; i++) face(iron, f, x + w * (i / 16 - .5), y + 1.04, 1.184, .031, 1.558);
        for (const dy of [1.08, 1.917, 2.533]) face(iron, f, x, y + dy, 1.191, w + .044, .051);
      } else if (seed % 3 !== 0) {
        for (const s of sides) {
          const u = x + s * (w / 2 - .21);
          iron.strut(f(u, y + 1.525, front), f(u, y + 1.721, 1.856), .034);
        }
        iron.strut(f(x - w / 2, y + 1.697, 1.749), f(x + w / 2, y + 1.697, 1.749), .032);
      }
      if (level === 5) box(cement, f, x, eave - .083, .551, w + .216, .143, 1.237);
    }
    function entry(f: Face, span: number) {
      face(skirt, f, 0, floor, 0, span, pitch);
      box(cement, f, 0, 1.427, .056, 2.433, 2.456, .197);
      face(iron, f, 0, floor, .167, 1.983, 2.187);
      for (const s of sides) {
        face(lit, f, s * .475, .936, .195, .811, 1.417);
        face(glass, f, s * .475, .932, .225, .863, 1.491);
        box(ivory, f, s * .054, 1.443, .26, .036, .423, .063);
        box(ivory, f, s * 1.077, 1.432, .209, .129, 2.286, .186);
      }
      box(cement, f, 0, 2.711, .743, 3.164, .171, 1.611);
      box(ivory, f, 0, 2.715, 1.568, 3.201, .183, .087);
      box(lit, f, 0, 2.614, 1.135, 1.126, .054, .092);
      for (let i = 0; i < 3; i++) {
        const hi = floor - i * .143;
        box(cement, f, 0, (hi - .57) / 2, .398 + .405 * i, 2.763 + .223 * i, hi + .57, .485);
      }
    }

    const plinth = scaled(ring, 1.052);
    g.extrude({ points: plinth }, -.598, .747, cement.material);
    g.extrude({ points: scaled(ring, 1.021) }, .125, .225, skirt.material);
    // Each arm occupies three consecutive faces: 1–3, 4–6, 7–0.
    // Indices 2, 5, 8 are the ends of the three unequal wings. The
    // shorter north-east arm faces the interior lane, away from the viaduct.
    for (const [i, a] of ring.entries()) {
      const b = ring[(i + 1) % ring.length], f = front(a, b), span = length(a, b);
      const wing = Math.floor(((i + 8) % 9) / 3);
      const projection = i === 3 || i === 5 || i === 7;
      for (let level = 0; level < 6; level++) {
        const y = floor + pitch * level, m = level < 2 ? skirt : plaster;
        const seed = i * 11 + 3 * level, state = light[level][wing];
        if (i === 2) {
          if (!level) entry(f, span);
          else window(f, m, 0, y, span, 2.074, level % 2 === 1 ? linen : iron, seed, true);
        } else if (projection) {
          const side = i === 5 ? -1 : 1, w = 3.18;
          const x = side * ((span - w) / 2 - .53);
          balcony(f, m, x, y, w, level, wing);
          face(m, f, side * (span / 2 - .265), y, 0, .53, pitch);
          const bay = span - w - .53;
          window(f, m, -side * ((w + .53) / 2), y, bay, 1.624, level % 3 === wing ? lit : iron, seed);
          if (level > 0 && seed % 4 !== 2) cooler(f, -side * (bay * .5 + .25), y + .434, -side);
        } else if (i === 8) {
          window(f, m, -1.764, y, span - 3.528, .781, state, seed, true);
          face(m, f, .5 * span - 1.764, y, 0, 3.528, pitch);
        } else {
          const split = i === 0 || i === 4 ? .611 : .476;
          const w = span * split;
          window(f, m, (w - span) / 2, y, w, 1.821, state, seed);
          window(f, m, w / 2, y, span - w, 1.134, seed % 4 ? iron : linen, seed + 1, i === 0 || i === 4);
          if ((i === 1 || i === 6) && level > 0 && seed % 5 < 2) {
            cooler(f, (w - span) / 2 + .476, y + .391, -1);
          }
        }
      }
      for (const y of [floor + 2 * pitch, eave - .157]) {
        box(cement, f, 0, y, .017, span + .069, .127, .142);
      }
      if (i !== 2 && !projection) {
        const x = (i % 2 ? 1 : -1) * (span / 2 - .305);
        ivory.strut(f(x, .174, .106), f(x, eave, .106), .095, 6);
        for (let j = 0; j < 6; j++) face(iron, f, x, .571 + j * pitch, .161, .132, .048);
      }
    }
    // The three ridges join over the stair core. Their valleys line up
    // with the three concave corners, preserving the actual unequal angles.
    const roof = scaled(ring, 1.046), apex = eave + 1.98;
    g.extrude({ points: roof }, eave - .122, .122, ivory.material);
    const centre: Point = [(ring[1][0] + ring[4][0] + ring[7][0]) / 3, (ring[1][1] + ring[4][1] + ring[7][1]) / 3];
    const at = ([x,z]: Point, y = eave): [number,number,number] => [x, y, z];
    for (const i of [1, 4, 7]) {
      const l = roof[(i + 1) % 9], r = roof[(i + 2) % 9];
      const a = at(roof[i]), b = at(l), c = at(r), d = at(roof[(i + 3) % 9]);
      const h = at(centre, apex), tip = between(l, r, .5);
      const peak = at(between(tip, centre, i === 7 ? .303 : .225), apex);
      tile.quad(a, h, peak, b);
      tile.quad(h, d, c, peak);
      tile.triangle(b, peak, c);
      tile.strut(h, peak, .184, 6);
      tile.strut(a, h, .096);
      tile.chain([b, peak, c], .103);
      const f = front(l, r);
      const left = f(-1.274, eave + .994, -.155), right = f(1.274, eave + .994, -.155);
      const crest = f(0, eave + 1.644, -.155), tail = f(0, eave + 1.644, -2.71);
      box(ivory, f, 0, eave + .481, -1.013, 2.202, 1.008, 1.571);
      ivory.triangle(left, right, crest);
      tile.quad(left, crest, tail, f(-1.274, eave + .994, -2.71));
      tile.quad(crest, right, f(1.274, eave + .994, -2.71), tail);
      ivory.chain([left, crest, right], .149);
      face(iron, f, 0, eave + .314, -.203, 1.485, .585);
      face(ivory, f, 0, eave + .306, -.177, .076, .616);
      for (let j = 0; j < 4; j++) face(cement, f, 0, eave + .364 + j * .146, -.189, 1.456, .041);
    }
    for (const m of [plaster, skirt, tile, ivory, cement, iron, glass, lit, linen]) m.flush();
    return group();
  },
};
