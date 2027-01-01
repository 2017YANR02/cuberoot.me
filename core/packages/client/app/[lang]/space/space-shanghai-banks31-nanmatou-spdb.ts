import { printSign } from './space-bund-chen-square-inscriptions';
import { plant, rect, riverLot } from './space-shanghai-banks31-nanmatou-kit';
import { plinthBottom, spdbEdges, spdbLine } from './space-shanghai-banks31-nanmatou-plan';
import { panel, type Plan, type Point } from './space-shanghai-block';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

// A13A-01. This is the cadastral boundary (OSM 1436704293), *not* the
// building. Its northeast side fixes local u pointing towards Bocheng Road.
const plot = {
  anchor: [-456, 6682] as Point,
  perimeter: [...spdbLine, [-451.8, 6742], [-514.5, 6686.3],
    [-514.7, 6679.3], [-511.7, 6673.8], [-476.5, 6637.8]] as Plan,
};

// Aedas' river view and the 2022 site photos show two asymmetric white
// portals. There is a third, completely glazed volume between them.
// Dimensions of the piers and reveals were scaled against the 80 m top.
export const spdbSite: ShanghaiSite = {
  key: 'nanmatouSpdb', ways: [],
  build(lots, material, font) {
    const k = riverLot('SPDB Expo office', lots, material, plot, 0, 0x617f91, 0xe3e5e2, 0x123f84);
    const { g, m, frame, face, box, band, wrap, door, slab } = k;
    const clear = new Members(g, architecturalGlass(k.finish('Light well', 0xadd1e0, .31, .19, .003)));
    const { start, end, west, east } = spdbEdges;
    const sill = 5.21, rise = 4.46;
    const upper = sill + rise * 5, hall = upper + 1.83;
    const court: Plan = [[.4, 1.59], [78.02, 1.59], [78.02, 80.4], [3, 80.4],
      [-.35, 79.81], [-2.2, 77.97], [-3.04, 74.16], [-2.36, 22.3]];
    slab(m.stone, court, plinthBottom, .178);
    // Set back the shiny wall within the projecting stone jambs and lintel.
    // The river-facing fins are thin silver blades, while the long returns
    // use deeper, opaque white shading panels at alternating pitches.
    for (const [lo, hi, count] of [[1.68, west, 17], [east, 71.32, 6]]) {
      const main = count === 17, H = main ? 80 : hall;
      const roof = sill + (count - 1) * rise, open = main ? roof - 3 * rise : roof;
      const centre = (lo + hi) / 2, middle = (start + end) / 2;
      const outline = rect(start, lo, end, hi);
      const inner = rect(start + 2.29, lo + .22, end - 2.24, hi - .22);
      wrap(m.clear, inner, .17, sill, 1, inner, 1.45);
      wrap(m.skin, inner, sill, roof, count - 1, inner, 1.45, 1);
      slab(m.fascia, outline, roof - .04, roof + .41);
      band(m.fascia, outline, roof + .34, H - roof - .34, .283);
      const jamb = main ? 2.13 : 1.69;
      for (const v of [lo + jamb / 2, hi - jamb / 2])
        box(m.fascia, middle, v, H / 2, end - start, jamb, H);
      for (const u of [start, end]) {
        const front = u === start;
        const f = front ? face(u, lo, u, hi) : face(u, hi, u, lo);
        const a = (hi - lo) / 2 - jamb + .021;
        const bays = main ? 21 : 14;
        box(m.fascia, front ? u + 1.17 : u - 1.17, centre, roof + .77, 2.35, 2 * a, 1.83);
        for (let j = 0; j <= bays; j++) {
          const v = a * (2 * j / bays - 1);
          panel(g, f, [j % 3 ? .087 : .169, roof - .28, .364],
            [v, roof / 2 + .044, -2.11], m.trim.material);
        }
        for (let j = 1; j < count; j++) {
          const y = sill + (j - 1) * rise;
          sheet(m.shade, f, y - .937, y - .099, -a, a, -2.18);
          sheet(m.trim, f, y - .161, y + .098, -a, a, -2.13);
        }
        for (const i of [-1,1]) {
          panel(g, f, [jamb * .92, H - .13, .56],
            [i * (a + jamb / 2), H / 2, .04], m.fascia.material);
        }
        if (main) {
          const x = front ? u + 2.29 : u - 2.24;
          door(front ? face(x, lo, x, hi) : face(x, hi, x, lo), 6.15, 2.67);
        }
      }
      const span = (end - start) / 2;
      for (const v of [lo, hi]) {
        const f = v === lo ? face(start, lo, end, lo) : face(end, hi, start, hi);
        // Cut the solid side wall away above the street and retain glazing
        // between the ceramic fins. No fins in the three executive levels.
        const side = v === lo ? lo - .014 : hi + .014;
        sheet(m.skin, f, .18, roof - .023, -span + 1.93, span - 1.93, .037, 0, 0, 38, count);
        for (let j = -18; j <= 18; j++) {
          const u = middle + 1.5 * j;
          box(m.fascia, u, side, (open + .2) / 2, j % 3 ? .716 : 1.037, .498, open - .16);
          if (main) box(m.trim, u, side, (open + roof) / 2, .134, .351, roof - open);
          box(m.fascia, u, side, (roof + H) / 2, .62, .794, H - roof);
        }
        const a = span - 1.98;
        for (let j = 1; j < count; j++) {
          const y = sill + (j - 1) * rise;
          sheet(m.trim, f, y - .817, y + .025, -a, a, .078);
        }
        if (main) {
          panel(g, f, [2 * a, .32, .61], [0, open, .076], m.fascia.material);
          const name = v === lo ? 15.44 : -15.44;
          printSign(g, f, font, '浦发银行', [name + 4.21, H - 1.82, .61], 9.39, 2.52, m.accent.material);
          printSign(g, f, font, 'SPDB', [name - 5.51, H - 1.88, .61], 8.7, 2.47, m.accent.material);
        }
      }
      box(m.grille, middle, centre, roof + .57, end - start - 3.5, hi - lo - 3.11, .47);
      if (main) {
        plant(k, middle - 7.94, centre, roof + .79, 25.8, 19.14);
        plant(k, middle + 13.7, centre, roof + .79, 10.4, 19.14);
      } else {
        plant(k, middle + 12.74, centre, roof + .79, 19.6, 16.13);
        for (let i = 0; i < 4; i++) {
          box(m.bed, start + 12.6, lo + 3.85 + i * 5.62, roof + .92, 19.6, 4.64, .35);
        }
      }
    }
    // Six-storey atrium. The inclined inner ribs converge on a long skylight.
    const centre = (west + east) / 2, depth = end - start - 4.22;
    const lightWell = rect(start + 2.11, west, end - 2.11, east);
    wrap(clear, lightWell, .18, hall, 6);
    slab(m.trim, lightWell, hall - .774, hall - .341);
    box(m.clear, (start + end) / 2, centre, hall, depth - 1.6, east - west - 3.43, .658);
    for (let i = 0; i <= 17; i++) {
      const u = start + 2.87 + i * (depth - 1.52) / 17;
      box(m.trim, u, centre, hall + .329, .212, east - west - 2.9, .237);
      for (const sign of [-1,1]) {
        m.fascia.strut(frame(u, 4.13, centre + sign * 5.36), frame(u, hall - .72, centre + sign * 2.6), .46);
      }
    }
    for (const u of [start + 2.11, end - 2.11]) {
      const f = u < 30 ? face(u, west, u, east) : face(u, east, u, west);
      // The entrance looks onto a second glass screen. Keep the inner ribs
      // visible through the vestibule while screening the floor beyond.
      sheet(m.clear, f, .17, hall - .48, -5.6, 5.6, -7.86, 0, 0, 8, 6);
      panel(g, f, [11.1, .77, .68], [0, hall - .593, -.12], m.shade.material);
      for (let j = 0; j < 5; j++) {
        const y = sill + j * rise;
        sheet(m.trim, f, y - .14, y + .11, -5.6, 5.6, .24);
      }
      for (let j = -4; j <= 4; j++) panel(g, f, [.151, hall - .91, .231],
        [1.32 * j, hall / 2, .126], m.trim.material);
      door(f, 6.96, 4.32);
    }
    clear.flush();
    return k.group();
  },
};
