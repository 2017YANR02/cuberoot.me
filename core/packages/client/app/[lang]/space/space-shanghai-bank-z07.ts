import type { Mesh } from 'three';
import { block, length, localFace, type Face, type Point } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// The north-east pair of lift cores at 333 Jiyang Road. The estate ends
// at the east gable. The long red roofs beyond it belong to Xinhuayuan.
// https://www.openstreetmap.org/way/1430761618
// https://www.openstreetmap.org/way/862247982
// https://www.fang.com/xiaoqu/sh-1210766302/ 2012 exterior photographs
// 1333271104616, 1333271108331 south, 1333271109513 north, 1333271187949 end.
// https://news.lianjia.com/sh/xiaoqu/5011000013762.html 7.2 m loggias
// https://www.taiwu.com/ershoufang/TWS2026041200524.html two flats per landing
// Esri World Imagery shows two hipped roofs and two pale lift overruns.
// Cornices and roof pitch are estimated consistently with the adjacent pair.
const way = 862247982;
const anchor: Point = [-1903.65, 9948.95];
const floor = .34, pitch = 2.89, eaves = 17.95, ridge = 21.2;
const south = localFace(0, 0, 0), north = localFace(0, 0, Math.PI);

export const bankZ07: ShanghaiSite = {
  key: 'bankZ07',
  ways: [way],
  build(lots, material) {
    const site = block('Vanke Golden Mansion north-east pair', anchor, lots, material);
    const { g, finish } = site;
    const [sw, nw, ne] = site.outline(way);
    const angle = Math.atan2(ne[1] - nw[1], ne[0] - nw[0]);
    const span = length(nw, ne), unit = span / 4, depth = length(sw, nw) / 2;
    const brick = new Members(g, exteriorFinish(finish('Fired russet brick', 0x8b4c3a, .04, .85, .037), 'brick'));
    const buff = new Members(g, exteriorFinish(finish('Sandstone dressings', 0xd8c7ab, .055, .71, .056), 'cladding'));
    const base = new Members(g, exteriorFinish(finish('Pale podium', 0xcac7b9, .035, .82, .044), 'cladding'));
    const tile = new Members(g, exteriorFinish(finish('Umber tiles', 0x76554b, .038, .84, .029), 'tile'));
    const bar = new Members(g, finish('Painted railings', 0x35444a, .47, .43, .027));
    const dark = new Members(g, finish('Shaded rooms', 0x24313c, .09, .64, .022));
    const lamp = new Members(g, finish('Lamplit linen', 0xebbc89, .01, .82, .82));
    const cool = new Members(g, finish('Porcelain blinds', 0xb0c6d5, .02, .75, .39));
    const glass = new Members(g, architecturalGlass(finish('Balcony glass', 0x7896aa, .16, .24)));

    const box = (m: Members, x: number, y: number, z: number, w: number, h: number, d: number) =>
      g.box([w, h, d], [x, y, z], m.material);
    function sheet(m: Members, f: Face, x: number, y: number, d: number, w: number, h: number) {
      const l = x - w / 2, r = x + w / 2;
      m.quad(f(l, y, d), f(r, y, d), f(r, y + h, d), f(l, y + h, d));
    }
    // Four visible returns. A window, a drying balcony and a loggia have
    // the same section but very different depths.
    function recess(m: Members, f: Face, x: number, y: number, d: number, w: number, h: number, inset: number) {
      const ring = (z: number) => [
        f(x - w / 2, y, z), f(x + w / 2, y, z), f(x + w / 2, y + h, z), f(x - w / 2, y + h, z),
      ];
      const a = ring(d), b = ring(d - inset);
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4;
        m.quad(a[i], a[j], b[j], b[i]);
      }
    }
    const masonry = (level: number) => level === 5 ? buff : level ? brick : base;
    // Each home has its own night state. Secondary rooms and open-air
    // service galleries do not light up in lockstep with the living rooms.
    const evening = [
      [lamp, dark, cool, dark], [dark, lamp, dark, dark], [dark, dark, dark, lamp],
      [cool, lamp, dark, dark], [dark, dark, lamp, cool], [lamp, dark, dark, lamp],
    ];
    function windowBay(f: Face, x: number, level: number, d: number, bay: number, width: number, light: Members) {
      const y = floor + level * pitch, m = masonry(level);
      const rise = f === south ? .44 : .73, h = pitch - rise - .47;
      const jamb = (bay - width) / 2;
      for (const sign of [-1, 1]) {
        sheet(m, f, x + sign * (width + jamb) / 2, y, d, jamb, pitch);
      }
      sheet(m, f, x, y, d, width, rise);
      sheet(m, f, x, y + rise + h, d, width, .47);
      recess(m, f, x, y + rise, d, width, h, .32);
      sheet(bar, f, x, y + rise, d - .32, width, h);
      sheet(light, f, x, y + rise + .055, d - .306, width - .12, h - .11);
      sheet(glass, f, x, y + rise, d - .122, width, h);
      sheet(bar, f, x, y + rise, d - .104, .065, h);
      if (f === south) sheet(bar, f, x, y + 1.15, d - .096, width, .059);
      const sill = y + rise - .086;
      sheet(buff, f, x, sill, d + .082, width + .23, .105);
      buff.quad(f(x - width / 2 - .115, sill + .105, d + .082), f(x + width / 2 + .115, sill + .105, d + .082),
        f(x + width / 2 + .115, sill + .105, d - .196), f(x - width / 2 - .115, sill + .105, d - .196));
    }
    function rail(f: Face, x: number, y: number, d: number, width: number, count: number) {
      const l = x - width / 2, r = x + width / 2;
      bar.strut(f(l, y + 1.034, d), f(r, y + 1.034, d), .059);
      sheet(bar, f, x, y + .088, d, width, .057);
      for (let i = 1; i < count; i++) {
        sheet(bar, f, l + width * i / count, y + (i % 5 ? .1 : 0), d + .014,
          i % 5 ? .023 : .046, i % 5 ? .94 : 1.04);
      }
      if (count > 20) {
        // Paired lozenges in the centre of the wrought-iron guard.
        for (const side of [-1, 1]) {
          const u = x + side * .224;
          for (const s of [-1, 1]) {
            for (const t of [-1, 1]) {
              const a = f(u, y + .568 + t * .374, d + .031);
              const b = f(u + s * .208, y + .568, d + .031);
              const c = f(u + s * .166, y + .568, d + .031);
              const q = f(u, y + .568 + t * .302, d + .031);
              if (s === t) bar.quad(q, c, b, a);
              else bar.quad(a, b, c, q);
            }
          }
        }
      }
    }
    const street = depth - .14, rear = depth - .06;
    const width = 7.2, offset = 5.21;
    // Open and owner-glazed loggias alternate in the photographs. In
    // open bays one sees the side returns and the apartment doors behind.
    function loggia(x: number, level: number, flat: number) {
      const y = floor + level * pitch, lo = y + .046;
      const trim = level < 2 ? base : buff;
      const enclosed = ['0101', '1010', '0111', '1101', '1111', '1101'][level][flat] === '1';
      const h = pitch - .485, back = street - 1.52;
      sheet(trim, south, x, y - .439, street, width, .485);
      box(trim, x, y - .073, street + .038, width + .16, .098, .104);
      recess(trim, south, x, lo, street, width, h, 1.52);
      sheet(dark, south, x, lo, back, width, h);
      const state = evening[level][flat];
      for (let bay = 0; bay !== 3; bay++) {
        const u = x + (bay - 1) * 2.4;
        const m = bay === 2 && (flat + level) % 3 === 0 ? dark : state;
        sheet(m, south, u, lo + .059, back + .035, 2.306, h - .107);
        if (m !== dark) {
          const drop = .36 + .32 * ((flat + bay * 3 + level) % 5);
          sheet(buff, south, u, lo + h - drop, back + .073, 2.322, drop);
        } else if (bay !== 1 && (flat + level + bay) % 3) {
          const side = bay - 1;
          sheet(base, south, u + side * .928, lo + .08, back + .085, .458, h - .08);
          sheet(buff, south, u + side * .811, lo + .13, back + .105, .129, h - .13);
        }
        if (bay) sheet(bar, south, u - 1.2, lo, back + .119, .082, h);
      }
      const pane = enclosed ? street - .206 : back + .159;
      sheet(glass, south, x, lo, pane, width, h);
      for (let i = -2; i <= 2; i++) sheet(bar, south, x + i * 1.2, lo, pane + .021, .063, h);
      sheet(bar, south, x, lo + h - .09, pane + .028, width, .09);
      rail(south, x, lo, street - .056, width, 35);
      if (level === 5) sheet(trim, south, x, lo + h, street, width, eaves - lo - h);
    }
    function porch(x: number) {
      // Two-storey stone entrance surround with a cantilevered dark hood.
      const face = street + .374;
      for (const sign of [-1, 1]) {
        box(base, x + sign * 1.926, 3.186, face - .492, .79, 5.94, .984);
        box(buff, x + sign * 1.926, .624, face - .523, .876, .657, 1.149);
        box(bar, x + sign * 1.86, 2.014, face + .077, .247, .92, .158);
        box(lamp, x + sign * 1.86, 2.014, face + .163, .179, .752, .047);
        box(bar, x + sign * .098, 1.411, face - .734, .041, .65, .074);
        const post = x + sign * 3.194;
        box(base, post, .374, face + 1.244, .478, 1.872, .518);
        box(buff, post, 1.325, face + 1.244, .626, .146, .639);
        box(buff, post, .221, face + 1.244, .571, .321, .591);
        rail(south, post + sign * 1.406, .182, face + 1.243, 2.381, 12);
        box(buff, post + sign * 2.603, .308, face + 1.245, .252, 1.654, .272);
        box(base, post + sign * 1.406, -.159, face + 1.241, 2.416, .701, .302);
      }
      recess(base, south, x, floor, face, 3.062, 2.519, .822);
      sheet(dark, south, x, floor, face - .822, 3.062, 2.519);
      for (const side of [-1, 1]) {
        sheet(lamp, south, x + side * .731, floor + .32, face - .806, 1.32, 1.914);
        sheet(glass, south, x + side * .731, floor + .07, face - .772, 1.41, 2.357);
      }
      box(base, x, 3.182, face - .32, 3.134, .652, .722);
      box(bar, x, 2.91, face + .719, 4.127, .177, 1.883);
      box(tile, x, 2.997, face + .734, 4.184, .091, 1.951);
      box(lamp, x, 2.816, face + 1.49, 3.518, .032, .052);
      box(base, x, 4.424, face - .247, 3.11, 2.264, .354);
      sheet(dark, south, x, 3.574, face - .052, 2.396, 1.721);
      sheet(glass, south, x, 3.591, face - .034, 2.354, 1.686);
      sheet(bar, south, x, 3.594, face - .021, .059, 1.69);
      box(base, x, 5.94, face - .304, 4.648, .776, .782);
      box(buff, x, 6.337, face - .361, 4.971, .183, 1.074);
      box(bar, x, 5.971, face + .093, .61, .289, .045);
      for (let step = 0; step < 3; step++) {
        const top = floor - step * .137;
        box(base, x, (top - .52) / 2, face + .729 + step * .361, 4.77 + .37 * step, top + .52, .387);
      }
      box(base, x, -.095, face - .043, 4.726, .864, 1.205);
    }
    // The balconies on floors 2–4 turn around the blank brick end walls.
    // Their low parapet stops two floors below the main cornice.
    const wing = unit - 9.51, cornerBack = street - 3.627;
    function corner(sign: number, end: Face) {
      const x = sign * (2 * unit - wing / 2);
      const z = (street + cornerBack) / 2;
      const w = street - cornerBack;
      const foot = floor + pitch, cap = foot + 3 * pitch;
      box(buff, sign * (2 * unit - wing + .111), (foot + cap) / 2, z, .241, cap - foot, w);
      for (const p of [cornerBack + .067, street - .22]) {
        box(buff, sign * (2 * unit - .184), (foot + cap) / 2, p, .412, cap - foot, .419);
      }
      for (let j = 0; j < 3; j++) {
        const y = foot + pitch * j;
        box(buff, x, y + .049, z, wing + .089, .274, w + .085);
        sheet(brick, south, x, y, cornerBack, wing, pitch);
        sheet(j === 1 && sign < 0 ? cool : dark, south, x, y + .185, cornerBack + .028, 2.116, 2.33);
        sheet(glass, south, x, y + .185, cornerBack + .085, 2.116, 2.33);
        sheet(bar, south, x, y + .185, cornerBack + .105, .091, 2.33);
        rail(south, x, y + .184, street - .138, wing - .334, 14);
        rail(end, -sign * z, y + .184, -.115, w - .517, 15);
      }
      box(buff, x, cap + .284, z, wing + .106, .816, w + .152);
      box(buff, x, cap + .714, z, wing + .236, .122, w + .296);
      const rearEnd = rear - .584;
      box(buff, sign * 2 * unit, cap + .094, (street - rearEnd) / 2, .157, .442, street + rearEnd + .168);
      box(buff, sign * 2 * unit, cap + .354, (street - rearEnd) / 2, .232, .104, street + rearEnd + .214);
      const shoulder = unit - 8.055;
      box(buff, sign * (2 * unit - shoulder / 2), cap + .094, -rearEnd, shoulder + .149, .442, .173);
      box(buff, sign * (2 * unit - shoulder / 2), cap + .354, -rearEnd, shoulder + .235, .104, .216);
      bar.strut(south(sign * (2 * unit + .067), .318, street - .416),
        south(sign * (2 * unit + .067), cap + .585, street - .416), .069);
    }
    function serviceBay(x: number, level: number, side: number) {
      const y = floor + pitch * level, w = 1.48;
      const u = x + side * .867;
      const h = pitch - .598;
      const m = masonry(level);
      sheet(m, north, u, y, rear, w, .387);
      sheet(m, north, u, y + .387 + h, rear, w, .211);
      recess(m, north, u, y + .387, rear, w, h, .92);
      sheet(dark, north, u, y + .387, rear - .92, w, h);
      sheet(level === 2 || level === 4 ? cool : bar, north, u, y + .58, rear - .863, 1.07, 1.514);
      box(buff, -u, y + .328, -rear + .049, w + .052, .118, .21);
      rail(north, u, y + .387, rear - .11, w, 8);
    }

    box(base, 0, -.157, 0, span + .13, .994, 2 * depth + .106);
    box(base, 0, -.226, 0, span + .85, .717, 2 * depth + .721);
    for (const sign of [-1, 1]) {
      const x = sign * unit;
      porch(x);
      for (let level = 0; level < 6; level++) {
        const y = floor + pitch * level, m = masonry(level);
        const row = level === 0 ? base : buff;
        // The centre of each pair has a deep open slot above the portal.
        if (level >= 2) {
          sheet(row, south, x, y, street, 3.22, .414);
          recess(buff, south, x, y + .414, street, 3.22, pitch - .414, 1.868);
          sheet(dark, south, x, y + .414, street - 1.868, 3.22, pitch - .414);
          sheet(bar, south, x, y + .878, street - 1.846, 1.306, 1.146);
          rail(south, x, y + .414, street - .153, 3.22, 15);
        }
        sheet(m, north, -x, y, rear, .254, pitch);
        for (const side of [-1, 1]) {
          const flat = (sign === 1 ? 2 : 0) + (side === 1 ? 1 : 0);
          loggia(x + side * offset, level, flat);
          const jamb = x + side * 9.16;
          box(row, jamb, y + pitch / 2, street - .511, .7, pitch - .002, 1.022);
          if (side !== sign || level === 0 || level >= 4) {
            windowBay(south, x + side * (unit - wing / 2), level, street - 1.03, wing, 1.811,
              (level + 2 * flat) % 5 === 2 ? cool : (level + flat) % 4 === 1 ? lamp : dark);
            const grille = x + side * 9.842;
            sheet(bar, south, grille, y + .327, street - .97, .536, 2.276);
            for (let j = 0; j < 11; j++) {
              sheet(dark, south, grille, y + .418 + .193 * j, street - .948, .541, .091);
            }
          }

          const centre = -x;
          serviceBay(centre, level, side);
          const breaks = [1.607, 4.568, 8.055, unit];
          for (let k = 0; k < 3; k++) {
            const bay = breaks[k + 1] - breaks[k], u = centre + side * (breaks[k] + bay / 2);
            const light = (k * 3 + level + (side + sign) * 4 + 20) % 8;
            const lining = light === 0 ? lamp : light === 3 ? cool : dark;
            if (k === 2 && side === -sign) {
              // Narrow bathroom lights at the outer corners of the rear elevation.
              windowBay(north, u - side * .794, level, rear - .584, bay - 1.588, 1.715, lining);
              windowBay(north, u + side * (bay - 1.588) / 2, level, rear - .584, 1.588, .562, level === 3 ? lamp : dark);
            } else {
              windowBay(north, u, level, rear - (k === 2 ? .584 : 0), bay, [1.462, 1.645, 1.862][k], lining);
            }
            if (k === 0 && level > 0 && level < 5) {
              box(buff, -u, y + .093, -rear - .018, 1.57, .976, .06);
            }
          }
          const step = centre + side * 8.055;
          const p = (d: number, h: number) => north(step, y + h, d);
          if (side > 0) m.quad(p(rear, 0), p(rear - .584, 0), p(rear - .584, pitch), p(rear, pitch));
          else m.quad(p(rear - .584, 0), p(rear, 0), p(rear, pitch), p(rear - .584, pitch));
        }
      }
      // Both end walls show a blank brick gable and a stepped stone attic.
      const end = localFace(sign * 2 * unit, 0, -sign * Math.PI / 2);
      corner(sign, end);
      for (let level = 0; level < 6; level++) {
        const front = level >= 1 && level <= 3 ? cornerBack : street - 1.03;
        const back = rear - .584;
        sheet(masonry(level), end, sign * (back - front) / 2, floor + pitch * level, 0, front + back, pitch);
      }
      for (const side of [-1, 1]) {
        const u = x + side * 1.416;
        box(buff, u, 11.927, street - .147, .388, 11.39, .354);
        box(bar, x + side * 8.982, 8.929, -(rear - .535), .099, 17.316, .137);
      }
      box(base, x, 6.104, street - .058, 19.18, .264, .307);
      box(buff, x, 14.862, street - .072, 19.143, .183, .26);
      box(buff, x, 14.891, -rear + .029, 16.374, .251, .302);
      box(buff, x, 15.102, -rear - .021, 16.426, .081, .267);
    }
    for (const y of [3.165, 14.873, 17.643]) {
      const m = y < 4 ? base : buff;
      box(m, 0, y, -.21, span + .214, .198, 2 * depth - .657);
      box(m, 0, y + .126, -.21, span + .342, .076, 2 * depth - .568);
    }

    // The adjoining roofs meet at a valley over the common party wall.
    box(buff, 0, 17.741, 0, span + .774, .342, depth * 2 + .404);
    box(bar, 0, 17.917, 0, span + .891, .066, depth * 2 + .532);
    for (const sign of [-1, 1]) {
      const x = sign * unit, run = unit - 6.441;
      const l = x - unit - (sign < 0 ? .444 : 0), r = x + unit + (sign > 0 ? .444 : 0);
      const a = south(l, eaves, depth + .266), b = south(r, eaves, depth + .266);
      const c = south(r, eaves, -depth - .266), d = south(l, eaves, -depth - .266);
      const p = south(x - run, ridge), q = south(x + run, ridge);
      tile.quad(a, b, q, p);
      tile.quad(c, d, p, q);
      tile.triangle(a, p, d);
      tile.triangle(b, c, q);
      tile.strut(p, q, .169, 6);
      for (const corner of [a, b, c, d]) tile.strut(corner, corner[0] < x ? p : q, .129, 6);

      box(buff, x, 19.852, -2.067, 3.618, 4.114, 4.242);
      box(base, x, 21.488, -2.067, 3.708, .17, 4.373);
      box(buff, x, 21.884, -2.067, 3.892, .182, 4.494);
      box(tile, x, 22.003, -2.067, 4.033, .104, 4.61);
      for (const side of [-1, 1]) {
        const returnFace = localFace(x + side * 1.809, -2.067, -side * Math.PI / 2);
        for (let i = -2; i <= 2; i++) {
          sheet(tile, returnFace, i * .776, 20.868, .018, .094, .504);
        }
        // A small pediment over each vent on the river-facing roof pitch.
        const u = x + side * 4.772;
        box(buff, u, 18.792, -5.431, 1.392, 1.676, 1.255);
        sheet(bar, north, -u, 19.027, 6.074, 1.014, .534);
        for (let i = 0; i < 4; i++) sheet(dark, north, -u, 19.089 + .124 * i, 6.091, 1, .059);
        const apex = north(-u, 20.211, 6.173), tail = north(-u, 20.211, 4.631);
        const left = north(-u - .846, 19.615, 6.173), right = north(-u + .846, 19.615, 6.173);
        buff.triangle(left, right, apex);
        buff.triangle(north(-u + .846, 19.615, 4.631), north(-u - .846, 19.615, 4.631), tail);
        tile.quad(left, apex, tail, north(-u - .846, 19.615, 4.631));
        tile.quad(apex, right, north(-u + .846, 19.615, 4.631), tail);
        buff.chain([left, apex, right], .114);
      }
    }
    for (const m of [brick, buff, base, tile, bar, dark, lamp, cool, glass]) m.flush();
    const group = site.group();
    for (const mesh of group.children as Mesh[]) mesh.geometry.rotateY(-angle);
    return group;
  },
};
