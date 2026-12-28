import { between, block, length, localFace, type Face } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { architecturalGlass } from './space-shanghai-glass';
import { box, foot, pair, reveal } from './space-shanghai-huangpu-street-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

// Crystal Mansion, plot 49-01, west block in the middle row. The B and D
// plans locate the two cores and the four inset living rooms on this slab.
// https://sh.focus.cn/zixun/728bcbf3b7011048.html
// Built court elevations, fluted screens, granite portals and gas risers
// https://www.taiwu.com/xiaoqu/E00116405.html
// https://www.openstreetmap.org/way/1332566573 within way/511241801
// Esri World Imagery at 121.4740, 31.1503 shows the paired roof clusters.
// Floor heights, individual blinds, lighting and plant sizes are estimated.
const way = 1332566573;
const podium = foot + 3.8, pitch = 3, roof = podium + 15 * pitch;

export const bankF09: ShanghaiSite = {
  key: 'bankF09',
  ways: [way],
  build(lots, material) {
    const [nw, sw, se] = lots.get('way/' + way)!.points;
    const { g, finish, group } = block('Crystal Mansion west court', between(nw, se, .5), lots, material);
    const w = length(sw, se) / 2, d = length(nw, sw) / 2;
    const angle = Math.atan2(se[1] - sw[1], se[0] - sw[0]);
    const south = localFace(0, 0, angle);
    const north = localFace(0, 0, angle + Math.PI);
    const m = {
      ivory: new Members(g, exteriorFinish(finish('Pearl slab returns', 0xe3e0d6, .21, .48, .048), 'aluminium')),
      ash: new Members(g, finish('Slate spandrels', 0x576069, .28, .48, .037)),
      dark: new Members(g, finish('Graphite frames', 0x29353f, .48, .32, .026)),
      sand: new Members(g, finish('Champagne fins', 0xbfa68e, .36, .43, .055)),
      base: new Members(g, exteriorFinish(finish('Portal granite', 0xa09e95, .06, .72, .046), 'ashlar')),
      window: new Members(g, curtain(finish('Apartment windows', 0x57737e, .37, .225, .001), 'apartment')),
      guard: new Members(g, architecturalGlass(finish('Balcony guards', 0x9db5b9, .32, .17, .001))),
      glow: new Members(g, finish('Room lamps', 0xffd69c, .08, .44, 1.21)),
      brass: new Members(g, finish('Painted risers', 0xd8a132, .17, .56, .09)),
    };
    function bar(f: Face, mat: Members, x: number, y: number, z: number, width: number, height: number, depth: number) {
      mat.strut(f(x - width / 2, y, z), f(x + width / 2, y, z), depth, 4, height);
    }
    // Use a separate five-pane UV interval for each room so the apartment
    // shader can draw coherent curtains without repeating the next stack.
    function pane(f: Face, x: number, z: number, width: number, bottom: number, top: number, room: number, floor: number) {
      const u = room * 5;
      sheet(m.window, f, bottom, top, x - width / 2, x + width / 2, z, u, floor, u + 5, floor + 1);
    }

    // A few open blinds expose a separate sill, shade and reading lamp.
    // Keep a clear outer pane so the lamp sits behind the mullions.
    function bedroom(f: Face, x: number, z: number, width: number, low: number, high: number, room: number, level: number) {
      const state = (room * 37 + level * 19 + level * room * 7 + level * level) % 101;
      if (state > 26) {
        pane(f, x, z, width, low, high, room, level);
        return;
      }
      const a = x - width / 2, b = x + width / 2;
      reveal(m.ash, f, a, b, low, high, z - .72, z);
      pane(f, x, z - .72, width, low, high, room, level);
      sheet(m.guard, f, low, high, a, b, z);
      const left = state % 2 === 0;
      const fold = width * (.13 + .057 * (state % 5));
      sheet(m.sand, f, low, high, left ? a : b - fold, left ? a + fold : b, z - .18);
      if (state < 16) {
        const lamp = x + (left ? .21 : -.21) * width;
        bar(f, m.dark, lamp, low + .31, z - .44, .87, .17, .31);
        m.dark.strut(f(lamp, low + .39, z - .45), f(lamp, low + .7, z - .45), .042);
        box(m.glow, f, lamp, low + .78, z - .45, .34, .22, .21);
      }
    }

    // A recessed dark backing keeps the soffits and projecting bays solid.
    box(m.base, south, 0, -.115, 0, 2 * w, .69, 2 * d);
    box(m.ash, south, 0, roof / 2, 0, 2 * w - .92, roof, 2 * d - 3.7);
    for (let i = 0; i <= 15; i++) {
      box(m.ivory, south, 0, podium + i * pitch - .13, 0, 2 * w - .16, .32, 2 * d - .06);
    }

    // Southern D/B/B/D bays. The outer bedrooms are wider than the inner
    // ones, and the two halves meet at a narrow central reveal.
    const unit = w / 2;
    for (const sign of pair) {
      for (const edge of [0, 1]) {
        const x = sign * (edge + .5) * unit;
        const balcony = x - sign * (edge ? .19 : .27);
        const left = x - unit / 2, right = x + unit / 2;
        const room = 43 + sign * (edge * 3 + 2);
        for (const post of [balcony - 1.94, balcony + 1.94]) {
          box(m.ivory, south, post, (roof + podium) / 2, d - .93, .235, roof - podium, 1.86);
          box(m.dark, south, post, (roof + podium) / 2, d + .012, .05, roof - podium, .032);
        }
        for (const [a, b] of [[left + .14, balcony - 2.05], [balcony + 2.05, right - .14]]) {
          for (const offset of [-.26, .26]) {
            box(m.dark, south, (a + b) / 2 + offset * (b - a), (roof + podium) / 2,
              d - .235, .05, roof - podium, .085);
          }
        }
        for (let i = 0; i < 15; i++) {
          const y = podium + pitch * i;
          const level = i + 1;
          for (const side of pair) {
            const a = side < 0 ? left + .13 : balcony + 2.04;
            const b = side < 0 ? balcony - 2.04 : right - .13;
            const mid = (a + b) / 2;
            sheet(m.ash, south, y, y + .58, a, b, d - .18);
            bedroom(south, mid, d - .26, b - a, y + .56, y + 2.75, room + side, level);
            bar(south, m.ivory, mid, y + .57, d - .23, b - a, .091, .39);
            bar(south, m.dark, mid, y + 1.35, d - .217, b - a, .054, .064);
          }
          pane(south, balcony, d - 1.66, 3.75, y + .04, y + 2.73, room, level);
          sheet(m.guard, south, y + .12, y + 1.17, balcony - 1.85, balcony + 1.85, d - .13);
          bar(south, m.dark, balcony, y + 1.18, d - .13, 3.73, .068, .084);
          bar(south, m.ash, balcony, y + .093, d - .13, 3.73, .113, .13);
          m.dark.strut(south(balcony, y + .11, d - .13), south(balcony, y + 1.18, d - .13), .046);
          m.dark.strut(south(balcony, y + .02, d - 1.63), south(balcony, y + 2.73, d - 1.63), .073);
          // Short pendant stems and drawn linen alternate between flats.
          const shade = (room * 11 + i * 17 + i * i) % 31;
          if (shade < 10) {
            const lamp = balcony + sign * (.38 + .09 * shade);
            m.dark.strut(south(lamp, y + 2.73, d - 1.21), south(lamp, y + 2.32, d - 1.21), .025);
            box(m.glow, south, lamp, y + 2.26, d - 1.21, .31, .13, .22);
          } else if (shade < 16) {
            sheet(m.sand, south, y + .17, y + 2.72, balcony - 1.83, balcony - 1.13, d - 1.59);
          }
        }
      }
    }
    for (const x of [-w + .14, -unit, 0, unit, w - .14]) {
      box(m.ivory, south, x, (podium + roof) / 2, d - .92, .29, roof - podium, 1.84);
    }

    // North service fronts. Full-height fins pass behind the slab noses.
    // Their spacing tightens over the kitchen extracts beside each core.
    for (const sign of pair) {
      const core = sign * unit;
      for (const side of pair) {
        const pier = core + side * 3.37;
        box(m.ivory, north, pier, (roof + podium) / 2, d - .93, .47, roof - podium, 1.84);
        for (const [offset, count, spacing] of [[4.37, 10, .148], [7.02, 14, .158]]) {
          const axis = core + side * offset;
          box(m.dark, north, axis, (roof + podium) / 2, d - .69, count * spacing, roof - podium, .24);
          for (let j = 0; j < count; j++) {
            const x = axis + (j - (count - 1) / 2) * spacing;
            box(m.sand, north, x, (roof + podium) / 2, d - .31, .061, roof - podium, .36);
          }
        }
        for (let i = 0; i < 15; i++) {
          const y = podium + pitch * i;
          const x = core + side * 1.63;
          sheet(m.ash, north, y, y + 2.74, x - 1.62, x + 1.62, d - .52);
          pane(north, x, d - .46, 2.41, y + .58, y + 2.48, 78 + side + 3 * sign, i + 1);
          bar(north, m.dark, x, y + .57, d - .31, 2.53, .073, .39);
          bar(north, m.dark, x, y + 1.61, d - .42, 2.41, .055, .067);
          const corner = core + side * 9.41;
          bedroom(north, corner, d - .42, 2.62, y + .57, y + 2.73, 97 + 3 * sign + side, i + 1);
          sheet(m.ash, north, y + .02, y + .58, corner - 1.31, corner + 1.31, d - .325);
          bar(north, m.dark, corner, y + .58, d - .345, 2.64, .072, .32);
          pane(north, core + side * 5.47, d - .61, 1.06, y + .07, y + 2.73, 121 + side + 3 * sign, i + 1);
        }
      }
      box(m.ivory, north, core, (roof + podium) / 2, d - 1.08, .44, roof - podium, 1.61);
      box(m.ivory, north, sign * (w - .14), (roof + podium) / 2, d - .95, .28, roof - podium, 1.9);
    }
    box(m.ivory, north, 0, (roof + podium) / 2, d - .88, .32, roof - podium, 1.78);

    // Pale gables frame a darker inset strip of bathroom and study windows.
    for (const sign of pair) {
      const end = localFace(0, 0, angle - sign * Math.PI / 2);
      for (const side of pair) {
        box(m.ivory, end, side * (d + 1.63) / 2, roof / 2, w - .36, d - 1.63, roof, .72);
      }
      for (let i = 0; i < 15; i++) {
        const y = podium + pitch * i;
        sheet(m.ash, end, y, y + 2.76, -1.64, 1.64, w - .31);
        pane(end, -.29 * sign, w - .25, 1.86, y + .84, y + 2.53, 141 + sign, i + 1);
        bar(end, m.dark, -.29 * sign, y + .83, w - .19, 1.94, .075, .27);
        bar(end, m.ash, 0, y + .12, w - .17, 3.28, .26, .19);
      }
    }

    for (const sign of pair) {
      box(m.dark, south, 0, 3.634, sign * (d - .76), 2 * w - .45, .204, 1.13);
    }

    // The street level has two sheltered entry bays instead of a single
    // podium storefront. The projecting covers shade the inset glass doors.
    for (const sign of pair) {
      const x = sign * unit;
      for (const side of pair) {
        const opening = x + side * 1.47;
        const pier = x + side * 3.02;
        box(m.base, north, pier, 1.86, d - .82, 1.11, 3.36, 1.91);
        box(m.dark, north, opening, 2.69, d - 1.35, 2.09, .062, .12);
        pane(north, opening, d - 1.44, 2.07, .23, 2.94, 154 + sign * 4 + side, 0);
        box(m.ash, north, opening, 3.2, d - .74, 2.1, .52, 1.72);
        box(m.dark, north, opening, 1.59, d - 1.39, .075, 2.76, .13);
        box(m.glow, north, opening, 2.91, d - .34, 1.23, .045, .1);
        for (const pull of pair) {
          box(m.sand, north, opening + pull * .12, 1.49, d - 1.3, .032, .87, .046);
        }
        const pipe = pier - side * .23;
        m.brass.chain([north(pier + side * .77, .21, d + .24), north(pier + side * .77, 1.02, d + .24),
          north(pipe, 1.02, d + .24), north(pipe, 3.17, d + .24), north(pipe, 3.17, d - .18)], .089, 6);
        for (const h of [.98, 1.68, 2.7]) box(m.ash, north, pipe, h, d + .205, .145, .058, .171);

        const glass = x + side * 7.17;
        pane(north, glass, d - .68, 7.27, .22, 3.55, 164 + sign * 4 + side, 0);
        for (let i = -2; i <= 2; i++) {
          box(m.dark, north, glass + i * 1.41, 1.87, d - .64, .076, 3.35, .15);
        }
        box(m.base, north, x + side * 10.69, 1.86, d - .75, .32, 3.36, 1.25);
      }
      box(m.base, north, x, 1.86, d - .91, .94, 3.36, 1.85);
      box(m.base, north, x, .082, d + 1.27, 7.58, .289, 2.79);
      box(m.ash, north, x, 3.51, d + .65, 7.78, .21, 1.84);
      box(m.dark, north, x, 3.36, d + 1.58, 7.87, .13, .17);
      for (let i = -19; i <= 19; i++) {
        box(m.sand, north, x + .19 * i, 3.35, d + .73, .061, .089, 1.61);
      }
    }
    for (let i = 0; i < 8; i++) {
      const x = (i - 3.5) * w / 4;
      pane(south, x, d - .84, w / 4, .21, 3.55, 184 + i, 0);
      box(m.base, south, x - w / 8 + .18, 1.87, d - .79, .44, 3.37, 1.61);
      for (const side of pair) box(m.dark, south, x + side * .91, 1.87, d - .79, .074, 3.37, .16);
    }

    // Low perimeter upstands, two lift overruns, weather hoods and the
    // service spine along the northern half of the roof.
    for (const sign of pair) {
      box(m.ivory, south, 0, roof + .43, sign * (d - .15), 2 * w, .87, .29);
      box(m.ivory, south, sign * (w - .14), roof + .43, 0, .28, .87, 2 * d - .57);
      box(m.ash, south, 0, roof + .91, sign * (d - .15), 2 * w, .086, .33);
      const x = sign * unit;
      box(m.base, south, x, roof + 1.23, -2.21, 5.92, 2.46, 5.11);
      box(m.ivory, south, x, roof + 2.51, -2.21, 6.17, .17, 5.37);
      box(m.dark, south, x, roof + 1.37, .38, 4.98, 1.37, .09);
      for (let j = 0; j < 8; j++) {
        box(m.ash, south, x, roof + .79 + .162 * j, .45, 4.99, .066, .159);
      }
      for (const side of pair) {
        const fan = x + side * 4.28;
        box(m.ash, south, fan, roof + .51, -2.45, 1.91, 1, 2.49);
        box(m.dark, south, fan, roof + 1.05, -2.45, 1.67, .09, 2.22);
        for (let j = 0; j < 7; j++) {
          box(m.ivory, south, fan, roof + 1.125, -3.375 + j * .308, 1.74, .073, .092);
        }
      }
    }
    box(m.base, south, .57, roof + .42, -5.64, 35.14, .825, 1.07);
    box(m.ash, south, .57, roof + .88, -5.64, 35.27, .104, 1.19);
    for (const batch of Object.values(m)) batch.flush();
    return group();
  },
};
