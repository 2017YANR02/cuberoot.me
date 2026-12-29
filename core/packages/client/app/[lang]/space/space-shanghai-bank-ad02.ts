import type { Mesh } from 'three';
import { block, front, panel, type Face, type Plan } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { architecturalGlass } from './space-shanghai-glass';
import { Members } from './space-shanghai-tower-members';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';

// Northwest corner of Jiyang No. 1 Village, immediately south of Dezhou Road.
// Both short end wings and three dormer axes can be seen in the orthophoto.
// https://www.openstreetmap.org/way/862247333
// https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/18/107166/219528
// Section of another walk-up in this estate, showing 6 floors at 2.8 metres:
// https://www.pudong.gov.cn/zwgk/ghj_gkml_zdgz_jzdtgs/2026/166/356235/903bfaf49dfa461a802645f2ffaf0f6e.pdf
// https://www.fang.com/xiaoqu/sh-1210764776/
const way = 862247333;
const floor = .35, pitch = 2.8, eave = floor + 6 * pitch, ridge = 19.4;
const span = 42.68, depth = 12.23, west = -4.28, east = 47.2, step = 5.62;
const unit = span / 3;
type Slot = [x: number, width: number, kind: 'bay' | 'room' | 'stair'];

export const bankAD02: ShanghaiSite = {
  key: 'bankAD02', ways: [way],
  build(lots, material) {
    const anchor = lots.get('way/' + way)!.points[4];
    const { g, outline, finish, group } = block('Jiyang No. 1 Village northwest walk-up', anchor, lots, material);
    const p = outline(way), yaw = Math.atan2(-p[5][1], p[5][0]);
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const plinth: Plan = p.map(([x, z]) => [x * c - z * s, x * s + z * c]);
    const footing = -1.11 - g.group.position.y;
    const buff = new Members(g, exteriorFinish(finish('Cream render', 0xe7d6a8, .02, .88, .067), 'dash'));
    const oxide = new Members(g, exteriorFinish(finish('Russet render', 0xae5749, .03, .79, .052), 'dash'));
    const tiles = new Members(g, exteriorFinish(finish('Red roof', 0x9e4638, .06, .74, .037), 'tile'));
    const trim = new Members(g, finish('Ivory fascias and casements', 0xf3eedc, .16, .49, .066));
    const grey = new Members(g, finish('Concrete and zinc', 0x918a7e, .17, .65, .041));
    const iron = new Members(g, finish('Iron and vents', 0x37444b, .23, .54, .018));
    const rooms = new Members(g, curtain(finish('Living rooms', 0x395669, .16, .39), 'apartment'));
    const glass = new Members(g, architecturalGlass(finish('Sliding balcony screens', 0x9ab6c1, .19, .19)));
    const lamp = new Members(g, finish('Stair lighting', 0xffd495, .08, .54, .79));

    const box = (m: Members, x: number, z: number, w: number, d: number, y: number, h: number) =>
      g.box([w, h, d], [x, y + h / 2, z], m.material);
    const band = (m: Members, f: Face, l: number, r: number, y: number, top: number, d = 0,
      u = 0, v = 0, n = 1) => m.quad(f(r, y, d), f(r, top, d), f(l, top, d), f(l, y, d), u + n, v, u, v + 1);
    const sill = (m: Members, f: Face, l: number, r: number, y: number, a: number, b: number) =>
      m.quad(f(l, y, a), f(l, y, b), f(r, y, b), f(r, y, a));
    const returnWall = (m: Members, f: Face, x: number, y: number, top: number, a: number, b: number) =>
      m.quad(f(x, y, a), f(x, top, a), f(x, top, b), f(x, y, b));

    g.extrude({ points: plinth }, footing, floor - footing, grey.material);
    box(iron, span / 2, depth / 2, span - 2.7, depth - 2.8, floor, eave - floor);
    box(iron, (west + east) / 2, 3, east - west - 1.68, 3.15, floor, eave - floor);
    const north = front([0, 0], [span, 0]);
    const south = front([span, depth], [0, depth]);

    // Enclosed and open loggias share a deep reveal. The wall behind the
    // screen has its own frames and room lighting, one UV cell per sash.
    function opening(f: Face, slot: Slot, level: number, seq: number) {
      const [x, w, kind] = slot;
      const y = floor + level * pitch, low = y + .84, high = y + 2.43;
      const l = x - w / 2, r = x + w / 2, bay = kind === 'bay', stairs = kind === 'stair';
      const back = bay ? -1.184 : -.287;
      const shade = (seq * 13 + level * 19 + seq * level * 7) % 31;
      const open = bay && shade < 6;
      const side = level < 2 ? oxide : buff;
      returnWall(side, f, l, low, high, back, 0);
      returnWall(side, f, r, low, high, 0, back);
      sill(grey, f, l, r, low, back, .091);
      sill(grey, f, l, r, high, 0, back);
      const n = bay ? 4 : 2;
      band(rooms, f, l, r, low, high, back, seq * 5 + 2, 8 + level, n);
      band(trim, f, l - .052, r + .052, low - .084, low, .091);
      band(trim, f, l, r, high - .075, high, back + .042);
      band(trim, f, x - .037, x + .037, low, high, back + .044);
      if (stairs) {
        band(iron, f, l, r, low + .66, low + .745, -.17);
        if ((level + seq) % 3 !== 1) band(lamp, f, l + .051, x - .038, high - .34, high - .12, -.22);
      }
      if (shade > 22 && !stairs) {
        const stop = high - .33 - (shade - 23) * .124;
        band(shade % 2 ? buff : grey, f, l + .041, x - .067, stop, high - .067, back + .024);
      }
      if (!bay) return;
      band(grey, f, l - .115, r + .115, low - .188, low - .084, .069);
      if (!open) {
        band(glass, f, l, r, low, high, -.058);
        for (let j = 0; j <= 4; j++) {
          const u = l + j * w / 4;
          band(trim, f, u - .039, u + .039, low, high, -.006);
        }
        band(trim, f, l, r, high - .367, high - .292, -.014);
      } else {
        band(iron, f, l, r, low + .31, low + .39, .058);
        for (let j = 0; j < 10; j++) {
          const u = l + (j + .5) * w / 10;
          band(iron, f, u - .024, u + .024, low, low + .31, .048);
        }
      }
      if (level > 0 && shade % 4 === 2) {
        for (const u of [l + .31, r - .31]) iron.strut(f(u, low + .14), f(u, low + .14, .91), .056);
        for (const d of [.46, .85]) grey.strut(f(l + .24, low + .16, d), f(r - .24, low + .16, d), .049);
      }
    }
    function elevation(f: Face, width: number, slots: Slot[], seed: number) {
      const h = width / 2;
      for (let level = 0; level < 6; level++) {
        const y = floor + level * pitch, paint = level < 2 ? oxide : buff;
        band(paint, f, -h, h, y, y + .84);
        band(paint, f, -h, h, y + 2.43, y + pitch);
        band(grey, f, -h, h, y + .08, y + .122, .025);
        let left = -h;
        slots.forEach((slot, i) => {
          const [x, w] = slot;
          band(paint, f, left, x - w / 2, y + .84, y + 2.43);
          opening(f, slot, level, seed + i);
          left = x + w / 2;
        });
        band(paint, f, left, h, y + .84, y + 2.43);
      }
      band(trim, f, -h, h, floor + pitch * 2 - .111, floor + pitch * 2 + .026, .046);
      band(grey, f, -h, h, floor, floor + .169, .043);
    }

    const frontRooms: Slot[] = [], rearRooms: Slot[] = [];
    for (let i = -1; i <= 1; i++) {
      const u = i * unit;
      frontRooms.push([u - 5.28, 1.96, 'room'], [u - 1.96, 3.31, 'bay'],
        [u + 1.96, 3.31, 'bay'], [u + 5.28, 1.96, 'room']);
      rearRooms.push([u - 5.33, 1.67, 'room'], [u - 2.87, 1.18, 'room'],
        [u, 1.82, 'stair'], [u + 2.87, 1.18, 'room'], [u + 5.33, 1.67, 'room']);
    }
    elevation(south, span, frontRooms, 3);
    elevation(north, span, rearRooms, 24);

    // The short northern wings extend past both gables. The corner rooms
    // in the southern half look sideways over the lanes.
    for (const sign of [-1, 1]) {
      const l = sign < 0 ? west : span, r = sign < 0 ? 0 : east;
      const end = sign < 0 ? west : east, inner = sign < 0 ? 0 : span;
      const side = sign < 0 ? front([inner, depth], [inner, step]) : front([inner, step], [inner, depth]);
      const wall = sign < 0 ? front([end, step], [end, .4]) : front([end, .4], [end, step]);
      const seed = sign < 0 ? 41 : 50;
      elevation(side, depth - step, [[-.28 * sign, 3.43, 'bay']], seed);
      elevation(wall, step - .4, [], seed + 1);
      elevation(front([l, .4], [r, .4]), r - l, [[0, 1.91, 'room']], seed + 2);
      elevation(front([r, step], [l, step]), r - l, [[-.25, 2.18, 'room']], seed + 3);
      const cheek = sign < 0 ? front([inner, .4], [inner, 0]) : front([inner, 0], [inner, .4]);
      band(oxide, cheek, -.2, .2, floor, floor + 2 * pitch);
      band(buff, cheek, -.2, .2, floor + 2 * pitch, eave);
      const down = sign * 1.71;
      grey.strut(wall(down, floor, .113), wall(down, eave, .113), .136, 6);
      for (let level = 0; level < 6; level++) {
        const y = floor + level * pitch;
        if ((level + sign + 1) % 3 !== 0) condenser(side, .66 * sign, y + .4);
        const head = y + 2.468;
        sill(grey, side, -1.871, 1.871, head, 0, .4);
        band(grey, side, -1.871, 1.871, head - .099, head, .4);
        if (level === 0 || level === 1) {
          for (let i = -9; i <= 9; i++) {
            const x = -.28 * sign + i * .18;
            band(grey, side, x - .025, x + .025, y + .855, y + 2.409, .145);
          }
          band(grey, side, -1.95, 1.95, y + 1.37, y + 1.426, .16);
        }
      }
      for (const u of [-2.21, 2.21]) {
        trim.strut(side(u, floor, .045), side(u, eave, .045), .186, 4, .237);
      }
      for (let level = 2; level < 6; level++) {
        const y = floor + level * pitch;
        band(oxide, side, -2.1, 2.1, y + .014, y + .752, .051);
      }
    }

    // Three recessed pairs of doors with separate concrete rain shelters.
    // The lift proposal covers a separate building in the same estate.
    box(grey, span / 2, -1.92, span + .43, 4.23, footing, -.057 - footing);
    for (const u of [-unit, 0, unit]) {
      const door = (m: Members, x: number, y: number, out: number, w: number, h: number, d: number) =>
        panel(g, north, [w, h, d], [u + x, y, out], m.material);
      door(iron, 0, floor + 1.2, .113, 2.26, 2.43, .194);
      for (const side of [-1, 1]) {
        door(grey, side * 1.08, floor + 1.2, .321, .29, 2.413, .68);
        door(iron, side * .462, floor + 1.14, .294, .887, 2.24, .086);
        band(rooms, north, u + side * .462 - .375, u + side * .462 + .375,
          floor + .91, floor + 2.13, .346, 113 + side, 14);
        door(trim, side * .152, floor + 1.05, .386, .05, .52, .095);
      }
      door(grey, 0, floor + 2.446, .98, 3.61, .184, 2.21);
      door(trim, 0, floor + 2.575, 1.02, 3.72, .101, 2.31);
      door(lamp, 0, floor + 2.337, .83, .956, .061, .215);
      door(lamp, 0, floor + 2.189, .334, 1.55, .067, .023);
      for (let j = 0; j < 3; j++) {
        const top = floor + .021 - j * .132;
        door(j ? grey : trim, 0, (top + footing) / 2, j ? 1.365 + .367 * j : .792,
          2.72 + j * .129, top - footing, j ? .367 : 1.584);
      }
    }

    function condenser(f: Face, x: number, y: number) {
      panel(g, f, [.82, .539, .394], [x, y, .237], trim.material);
      band(iron, f, x - .316, x + .15, y - .192, y + .188, .441);
      for (let i = -2; i <= 2; i++) {
        band(grey, f, x - .32, x + .15, y + i * .075 - .017, y + i * .075 + .017, .452);
      }
      sill(grey, f, x - .482, x + .482, y - .271, 0, .501);
      band(grey, f, x - .482, x + .482, y - .343, y - .271, .5);
    }
    for (const u of [-unit, 0, unit]) {
      for (let j = 1; j < 6; j++) {
        const y = floor + j * pitch + .43;
        const phase = j + Math.round(u / unit) + 1;
        if (phase % 3) condenser(south, u - 5.75, y);
        if (phase % 4 !== 1) condenser(south, u + 5.63, y);
        if (phase % 3 === 0) condenser(north, u + 5.56, y);
      }
    }
    for (const u of [-unit, 0, unit]) {
      for (const dx of [-3.787, 3.787]) {
        const x = u + dx;
        trim.strut(south(x, floor + .14, .047), south(x, eave - .055, .047), .159, 4, .179);
      }
      for (let level = 0; level < 6; level++) {
        const y = floor + level * pitch;
        for (const dx of [-1.96, 1.96]) {
          band(trim, south, u + dx - 1.76, u + dx + 1.76, y + 2.434, y + 2.535, .174);
          sill(grey, south, u + dx - 1.76, u + dx + 1.76, y + 2.535, 0, .174);
          if (level === 0) {
            for (let j = -6; j <= 6; j++) {
              const x = u + dx + j * .239;
              band(grey, south, x - .023, x + .023, y + .852, y + 2.427, .103);
            }
          }
        }
      }
    }
    for (const f of [south, north]) {
      for (const x of [-21.13, -7.19, 7.19, 21.13]) {
        grey.chain([f(x, floor + .04, .37), f(x, floor + .39, .126),
          f(x, eave - .41, .126), f(x, eave - .15, .437)], .143, 6);
        for (const j of [1, 3, 5]) {
          const y = floor + j * pitch;
          band(iron, f, x - .116, x + .116, y, y + .086, .208);
        }
      }
    }

    // A full gable over the main range, with two short, lower pitched
    // roofs sitting against its flanks at the north end of each return.
    function pitched(l: number, r: number, a: number, b: number, peak: number) {
      const z = (a + b) / 2;
      const high = eave + .148, apron = eave - .149, spanY = peak - high;
      box(trim, (l + r) / 2, z, r - l + .69, b - a + .86, apron, high - apron);
      box(tiles, (l + r) / 2, z, r - l + .76, .207, peak - .078, .169);
      for (const sign of [-1, 1]) {
        const edge = sign < 0 ? a - .43 : b + .43;
        const x1 = sign < 0 ? r + .36 : l - .36, x2 = sign < 0 ? l - .36 : r + .36;
        tiles.quad([x2, high, edge], [x2, peak, z], [x1, peak, z], [x1, high, edge]);
        grey.strut([l - .353, high - .109, edge], [r + .353, high - .109, edge], .157);
        const x = sign < 0 ? l : r;
        const outer = x + sign * .36;
        buff.triangle([x, high, z - sign * ((b - a) / 2 + .43)], [x, peak, z],
          [x, high, z + sign * ((b - a) / 2 + .43)]);
        for (const end of [a - .429, b + .429]) {
          trim.strut([outer, high, end], [outer, peak + .016, z], .174, 4, .207);
          const innerPeak: Vec3 = [x, peak - .081, z], outerPeak: Vec3 = [outer, peak - .081, z];
          const innerLow: Vec3 = [x, high - .081, end], outerLow: Vec3 = [outer, high - .081, end];
          if (sign * (end - z) > 0) trim.quad(innerPeak, outerPeak, outerLow, innerLow);
          else trim.quad(innerLow, outerLow, outerPeak, innerPeak);
        }
        if (spanY > 1.6) {
          const f: Face = (u, y, out = 0) => [x + sign * out, y, z - sign * u];
          for (let j = 0; j < 5; j++) band(iron, f, -.751, .751, high + .42 + j * .128, high + .479 + j * .128, .049);
        }
      }
    }
    pitched(0, span, 0, depth, ridge);
    pitched(west, -.37, .4, step, 18.28);
    pitched(span + .37, east, .4, step, 18.28);

    // Small attic windows with triangular pediments and red tiled cheeks.
    function dormer(f: Face, u: number) {
      const y = eave + .359, head = y + 1.034, peak = head + .651;
      const cheek = (x: number, h: number, d: number): Vec3 => f(u + x, h, d);
      band(trim, f, u - 1.053, u + 1.053, y, head, -.719);
      band(grey, f, u - 1.15, u + 1.15, y - .071, y + .074, -.636);
      band(iron, f, u - .59, u + .59, y + .14, head - .101, -.658);
      band(trim, f, u - .041, u + .041, y + .14, head - .101, -.62);
      buff.triangle(cheek(1.056, head, -.717), cheek(0, peak, -.717), cheek(-1.056, head, -.717));
      tiles.strut(cheek(0, peak + .019, -.53), cheek(0, peak + .019, -5.19), .088);
      for (const sign of [-1, 1]) {
        const x = sign * 1.053, over = sign * 1.249;
        returnWall(buff, f, u + x, y, head, sign > 0 ? -4.12 : -.721, sign > 0 ? -.721 : -4.12);
        const a = cheek(0, peak, -.492), b = cheek(over, head - .031, -.492);
        const c = cheek(over, head - .031, -5.21), d = cheek(0, peak, -5.21);
        if (sign > 0) tiles.quad(a, b, c, d);
        else tiles.quad(d, c, b, a);
        const h: Vec3 = cheek(0, peak - .037, -.735);
        const k: Vec3 = cheek(x, head - .035, -.735);
        if (sign > 0) trim.quad(h, k, b, a);
        else trim.quad(a, b, k, h);
        trim.strut(a, b, .147);
        trim.strut(b, c, .135);
      }
    }
    for (const f of [north, south]) for (const u of [-unit, 0, unit]) dormer(f, u);
    for (const x of [2.97, 12.1, 24.19, 37.66]) {
      box(grey, x, 4.71, .56, .63, 18.62, 1.026);
      box(iron, x, 4.71, .47, .52, 19.646, .151);
      box(trim, x, 4.71, .716, .81, 19.797, .113);
    }
    for (const m of [buff, oxide, tiles, trim, grey, iron, rooms, glass, lamp]) m.flush();
    const result = group();
    for (const mesh of result.children as Mesh[]) mesh.geometry.rotateY(yaw);
    return result;
  },
};
