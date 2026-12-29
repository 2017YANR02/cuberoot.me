import { block, front, length, panel, type Face } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

// Yaohua Jingbin, parcel 10-2. The site plan labels the northeastern
// slab 3#, 24F. The long south frame stops before the darker east stack.
// https://m.thepaper.cn/newsDetail_forward_20726287
// https://www.shzjy.com/Project/Info/10198 (river, north row and balcony details)
// https://www.openstreetmap.org/way/1269024702
// The two-storey base, typical pitch and roof screens are estimates.
const way = 1269024702;
const base = 6.9, pitch = 3, upper = 24 - 2;
const roof = base + pitch * upper, cap = roof + 1.45;

export const bankR08: ShanghaiSite = {
  key: 'bankR08',
  ways: [way],
  build(lots, material) {
    const { g, outline, finish, group } = block('Yaohua Jingbin Apartments 3', [-2637, 9248], lots, material);
    const [sw, se, ne, nw] = outline(way);
    const south = front(se, sw), west = front(sw, nw);
    const north = front(nw, ne), east = front(ne, se);
    const half = length(sw, se) / 2, depth = length(sw, nw);
    const porcelain = new Members(g, exteriorFinish(finish('White facade bands', 0xe6e5df, .07, .54, .084), 'cladding'));
    const metal = new Members(g, finish('Graphite extrusions', 0x403e3d, .46, .36, .037));
    const grey = new Members(g, finish('Bronze grey return', 0x79736f, .27, .46, .059));
    const recess = new Members(g, finish('Deep reveals', 0x252c32, .17, .61, .015));
    const screen = new Members(g, exteriorFinish(finish('Plant screens', 0x373a3d, .38, .4, .05), 'louvre'));
    const rooms = new Members(g, curtain(finish('Blue grey apartment glazing', 0x536675, .46, .187, .001), 'apartment'));
    const lobby = new Members(g, curtain(finish('Hall glazing', 0x998e7d, .29, .204, .001), 'entrance'));
    const rail = new Members(g, architecturalGlass(finish('Balcony glass', 0x86a2b0, .25, .173, .001)));
    const lamp = new Members(g, finish('Warm soffit lights', 0xffd390, .09, .34, 1.52));
    const stone = new Members(g, exteriorFinish(finish('Entrance stonework', 0xcebda6, .076, .65, .159), 'ashlar'));
    const box = (m: Members, f: Face, x: number, y: number, d: number, w: number, h: number, t: number) =>
      panel(g, f, [w, h, t], [x, y, d], m.material);
    const edge = (m: Members, f: Face, l: number, r: number, y: number, d: number, t: number, h = t) =>
      m.strut(f(l, y, d), f(r, y, d), t, 4, h);
    const pier = (m: Members, f: Face, x: number, d: number, w: number, t: number, lo = base, hi = roof) =>
      box(m, f, x, (hi + lo) / 2, d, w, hi - lo, t);

    // The occupied slab is set behind the gallery. Close the ends with
    // real returns so that the oblique river view sees shadowed recesses.
    const coreTop = roof - .24;
    box(recess, south, 0, (coreTop + .3) / 2, -depth / 2, half * 2 - 2.33, coreTop - .3, depth - 3.02);
    box(stone, south, 0, -.072, -depth / 2, 2 * half + .36, .8, depth + .35);
    box(grey, south, 0, base - .2, -depth / 2, half * 2 - .72, .4, depth);
    box(grey, south, 0, roof - .12, -depth / 2, half * 2 - .72, .24, depth);

    const left = -half + 1.31, end = half - 6.01;
    const start = base + pitch;
    pier(porcelain, south, -half + .655, -.51, 1.31, 1.58, start, cap);
    pier(porcelain, south, end + .52, -.51, 1.04, 1.58, start, cap);
    box(porcelain, south, (left + end) / 2, roof + .635, -.48, end - left, 1.63, 1.45);
    box(porcelain, south, (left + end) / 2, start + .18, -.48, end - left, .98, 1.45);
    pier(grey, south, half - .28, -.76, .56, 1.46, .28, roof + .77);
    pier(metal, south, half - 2.29, -.53, .31, 1.39, .28, roof + .77);
    for (const x of [left + 1.39, -12.54, -7.56, -2.14, 2.9, 8.32, end - .07])
      pier(metal, south, x, -1.03, .15, .64);
    // Recessed condenser grilles between the two large enclosed sunrooms.
    for (const x of [-10.11, .32, 10.64]) {
      pier(screen, south, x, -.858, 1.17, .32);
      for (const k of [-1, 1]) pier(grey, south, x + k * .672, -.9, .175, .61);
    }

    // Three enclosed bays break the long white band at two different
    // heights. The side lights return to the sliding doors at the back.
    function loggia(l: number, r: number, y: number, i: number, col: number, raised: boolean) {
      const sill = y + (raised ? .76 : .32), top = y + pitch - .25;
      const mid = (l + r) / 2, out = raised ? -.061 : -.19;
      if (raised) box(porcelain, south, mid, y + .506, -.35, r - l, .51, 1.05);
      const panes = raised ? 6 : 3;
      // Warm rooms are set back from the outer guard. Their side blinds
      // and recessed lights retain depth when viewed from the west.
      const occupied = (17 * i + col * 7) % 19 < 4;
      if (occupied) {
        sheet(rail, south, sill, top, l, r, out);
        sheet(lobby, south, sill, top, l, r, -.997, col, i + 8, col + panes, i + 9);
        edge(lamp, south, l + .49, r - .49, top - .19, -.62, .11, .078);
        const drop = .35 + .19 * ((i + col) % 4);
        sheet(stone, south, top - drop, top, l, mid, -.459);
        edge(grey, south, l, mid, top - drop, -.453, .064, .052);
      } else {
        sheet(rooms, south, sill, top, l, r, out, col, i + 8, col + panes, i + 9);
      }
      edge(metal, south, l, r, sill + .56, out + .033, .096, .078);
      sheet(rail, south, sill, sill + .54, l, r, out + .077);
      for (const x of [l, r]) {
        rail.quad(south(x, sill, -1.23), south(x, top, -1.23), south(x, top, out), south(x, sill, out));
        metal.strut(south(x, sill, out), south(x, top, out), .089);
      }
      for (let j = 1; j < panes; j++) {
        const x = l + (r - l) * j / panes;
        if (raised && j === 3) metal.strut(south(x, sill, out), south(x, top, out), .078);
        else sheet(metal, south, sill, top, x - .022, x + .022, out + .037);
      }
    }
    function guard(f: Face, l: number, r: number, y: number, d: number) {
      sheet(rail, f, y, y + 1.04, l, r, d);
      edge(metal, f, l, r, y + 1.048, d, .065);
      for (const x of [l, r]) metal.strut(f(x, y, d), f(x, y + 1.05, d), .048);
    }

    // The narrow west elevation is the nearest part from Xuhui. Keep
    // the pale blade, shadow joint, staircase lights and open corner bays
    // separate even where the long balcony fronts collapse in perspective.
    const side = depth / 2;
    pier(porcelain, west, .87, -.424, 2.16, 1.122, .28, cap - .034);
    pier(porcelain, west, (side + 2.24) / 2, -.424, side - 2.24, 1.122, .28, cap - .034);
    pier(recess, west, 2.095, -.486, .29, .55, .28, cap - .034);
    pier(recess, west, -.55, -.646, .78, .64, .28, roof + .4);
    pier(grey, west, -1.47, -.52, 1.11, 1.06, .28, roof + .9);
    pier(porcelain, west, -side + .49, -.52, .98, 1.12, .28, roof + 1.03);
    pier(metal, west, -4.89, -.36, .78, .84, .28, roof + .83);
    pier(porcelain, east, -side + 1.57, -.56, 3.14, 1.13, .28, cap - .21);
    pier(grey, east, -.78, -.72, 4.91, .74, .28, roof + .91);
    pier(porcelain, east, side - .69, -.58, 1.38, 1.22, .28, cap - .15);
    pier(metal, east, 2.08, -.45, .83, 1.11, .28, roof + 1.12);

    // The north wall steps around two service cores and a narrower
    // central gallery. Its vertical seams align with the plan's returns.
    for (const x of [-10.23, 10.23]) {
      pier(grey, north, x, -.29, 5.29, 2.51, .29, roof + 1.02);
      pier(metal, north, x, .96, 2.31, .38, base, roof + 1.09);
      for (const k of [-1, 1]) pier(porcelain, north, x + k * 2.59, -.284, .42, 2.6, .29, roof + 1.13);
    }
    for (const x of [-17.7, -13.35, -6.7, -2.83, 2.83, 6.7, 13.35, 17.7])
      pier(grey, north, x, -.87, .55, 1.38, .3, roof + .62);
    pier(screen, north, 0, -.64, 1.48, 1.28, base, roof + .69);

    for (let i = 0; i < upper; i++) {
      const y = base + pitch * i;
      const low = y + .24, high = y + pitch - .19;
      // Normalised UVs encode one row per floor and independent apartments
      // on the four sides, including partly drawn blinds after dusk.
      sheet(rooms, south, y, y + pitch, -half + .37, half - .22, -1.284, 73, i + 8, 102, i + 9);
      sheet(rooms, north, y, y + pitch, -half + .14, half - .14, -1.254, 127, i + 8, 157, i + 9);
      sheet(rooms, east, y, y + pitch, -side + .27, side - .23, -.95, 167, i + 8, 177, i + 9);
      sheet(rooms, west, y, y + pitch, -side + .17, side - .19, -.94, 185, i + 8, 196, i + 9);
      if (i > 1) box(porcelain, south, (left + end) / 2, y + .012, -.617, end - left, .575, 1.629);
      edge(recess, south, left, end, y + pitch - .313, -.822, 1.088, .087);
      loggia(-16.04, -12.61, y, i, 74, false);
      loggia(-7.47, -2.21, y, i, 80, true);
      loggia(2.99, 8.25, y, i, 90, true);
      for (const x of [-10.11, .32, 10.64]) {
        edge(metal, south, x - 2.23, x + 2.23, high - .4, -.892, .52, .16);
        for (const k of [-1, 1]) {
          const u = x + 1.71 * k;
          pier(grey, south, u, -1.1, .106, .42, low, high - .41);
        }
        for (let j = 0; j < 6; j++) {
          const yy = low + .265 + j * .355;
          sheet(grey, south, yy, yy + .049, x - .531, x + .531, -.669);
        }
        if ((i * 17 + Math.round(x * 13) + 200) % 11 < 2)
          edge(lamp, south, x - 1.88, x - .92, high - .52, -.962, .065, .047);
      }
      box(grey, south, half - 3.63, y + .053, -.621, 2.69, .51, 1.47);
      guard(south, half - 4.81, half - 2.49, y + .31, -.13);
      sheet(screen, south, low, low + .64, half - 2.11, half - .6, -.49);
      edge(grey, south, half - 2.1, half - .54, high - .35, -.49, .83, .12);

      box(grey, west, -3.65, y + .012, -.57, 3.59, .535, 1.28);
      guard(west, -4.46, -2.08, low + .05, -.079);
      for (const x of [-4.46, -2.08]) {
        const p = (height: number, d: number) => west(x, low + height, d);
        rail.quad(p(.05, -.079), p(1.09, -.079), p(1.09, -.85), p(.05, -.85));
        metal.strut(p(1.098, -.079), p(1.098, -.85), .064);
      }
      edge(metal, west, -4.46, -2.08, high - .32, -.65, .43, .14);
      if ((i * 7 + 2) % 13 < 4) {
        sheet(lobby, west, low + .08, high - .42, -4.4, -2.11, -.873, 236, i + 8, 238, i + 9);
        edge(lamp, west, -4.18, -2.56, high - .47, -.529, .114, .069);
        box(stone, west, -2.51, low + 1.1, -.738, .715, 2.08, .058);
      }
      pier(metal, west, -3.43, -.86, .081, .21, low, high);
      sheet(rooms, west, low + .23, high - .41, -.79, -.35, -.291, 205, i + 8, 206, i + 9);
      edge(grey, west, -.81, -.33, high - .28, -.27, .29, .27);
      box(metal, east, 3.78, y + .052, -.43, 2.79, .52, 1.41);
      guard(east, 2.59, 5.03, low + .09, -.04);
      sheet(rooms, east, low + .31, high - .47, -2.26, -.97, -.316, 210, i + 8, 211, i + 9);

      for (const x of [-10.23, 10.23]) {
        const col = x < 0 ? 216 : 220;
        sheet(rooms, north, low + .37, high - .27, x - .78, x + .78, 1.17, col, i + 8, col + 2, i + 9);
        edge(metal, north, x - .87, x + .87, low + .33, 1.23, .24, .094);
      }
      for (const x of [-15.55, -4.79, 4.79, 15.55]) {
        box(grey, north, x, y + .087, -.681, 4.18, .6, 1.39);
        edge(metal, north, x - 1.95, x + 1.95, high - .38, -.715, .41, .106);
      }
      edge(metal, north, -3.1, 3.1, y + .08, -.67, 1.42, .46);
    }

    // Two pale stone portals below the continuous shadow floor. The
    // recessed main door is under the inner return on the garden side.
    for (const f of [south, north]) {
      sheet(lobby, f, .31, base, -half + .32, half - .32, -1.303, 0, 0, 23, 2);
      box(porcelain, f, -.65, base - .25, -.214, 36.32, .55, 1.26);
      box(grey, f, -.65, 3.91, -.633, 36.25, .39, 1.53);
      for (const x of [-18.17, -6.85, -2.92, 16.87]) pier(porcelain, f, x, -.47, 1.19, 1.94, .3, base - .51);
      for (let j = -9; j <= 9; j++) pier(metal, f, j * 1.91, -1.18, .113, .29, .31, base - .37);
    }
    for (const f of [east, west]) {
      sheet(lobby, f, .3, base, -side + .08, side - .08, -.97, 0, 0, 7, 2);
      box(grey, f, 0, 3.83, -.74, depth + .08, .36, 1.09);
    }
    const door = -4.88;
    box(metal, south, door, 3.72, .64, 4.88, .25, 3.94);
    box(stone, south, door, .118, 1.63, 5.52, .41, 3.36);
    for (let j = 0; j <= 2; j++) {
      box(metal, south, door + (j - 1) * 1.19, 1.87, -1.049, .131, 3.08, .35);
      edge(lamp, south, door - 1.91, door + 1.91, 3.578, -.4 + j * 1.17, .069, .054);
    }
    sheet(rail, south, .34, 3.37, door - 1.23, door + 1.23, -.879);
    box(metal, south, door, 3.35, -1.03, 2.64, .15, .35);
    for (const k of [-1, 1]) box(stone, south, door + k * .157, 1.68, -.837, .061, 1.12, .13);

    // Low rooftop bulkheads and the open rails remain legible from the
    // river. Their orientation follows the surveyed slab, not world axes.
    box(grey, north, 0, roof + .45, -.21, half * 2, .92, .48);
    box(grey, south, half - 2.47, roof + .38, -.46, 4.95, .78, .79);
    for (const x of [-10.23, 10.23]) {
      box(grey, north, x, roof + 1.41, -2.52, 6.04, 2.86, 5.23);
      box(metal, north, x, roof + 2.88, -2.52, 6.16, .112, 5.36);
      box(screen, south, -x, roof + 1.62, 5.129 - depth, 4.47, 1.71, .193);
    }
    for (const f of [east, west]) {
      const l = f === west ? -side + .91 : 1.53;
      const r = f === west ? -.17 : side - 1.31;
      box(metal, f, (l + r) / 2, roof + .326, -.34, r - l, .66, .64);
      edge(metal, f, l, r, roof + 1.13, -.32, .077);
      for (let i = 0; i <= 4; i++) pier(metal, f, l + (r - l) * i / 4, -.32, .069, .071, roof + .61, roof + 1.15);
    }
    for (const x of [-4.25, 0, 4.25]) {
      box(screen, north, x, roof + .77, -3.42, 2.87, 1.52, 2.14);
      box(metal, north, x, roof + 1.56, -3.42, 2.96, .081, 2.24);
    }
    for (const m of [porcelain, metal, grey, recess, screen, rooms, lobby, rail, lamp, stone]) m.flush();
    return group();
  },
};
