import { printSign } from './space-bund-chen-square-inscriptions';
import { plant, rect, riverLot } from './space-shanghai-banks31-nanmatou-kit';
import { cetcLine, cetcTowers, cetcWings, plinthBottom } from './space-shanghai-banks31-nanmatou-plan';
import { panel, type Face, type Plan, type Point } from './space-shanghai-block';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

// OSM 1436704292, between Bailianjing and Guozhan roads. No building outline
// in the extract. Here u follows the Green Valley axis towards the northeast.
const parcel = {
  anchor: [-335, 6782] as Point,
  perimeter: [...cetcLine, [-323.6, 6735.7], [-263.8, 6783.8],
    [-259.1, 6802.8], [-260.4, 6827.9], [-262.4, 6856.9], [-271.2, 6866.1],
    [-286.4, 6868.6], [-317.7, 6851.1]] as Plan,
};

export const cetcSite: ShanghaiSite = {
  key: 'nanmatouCetc', ways: [],
  build(lots, material, font) {
    const k = riverLot('CETC IT Building', lots, material, parcel, 0, 0x465d73, 0xdfe2e3, 0xb53032);
    const { g, m, face, slab, box, wrap, band, door } = k;
    const glass = new Members(g, architecturalGlass(k.finish('Atrium veil', 0xb0cfe2, .22, .25, .012)));
    const podium = 26.6, top = 120;
    const cuts = [6.04, podium, 44.2, 61.8, 79.4, 97, top];
    slab(m.stone, [[4.2, 5.98], [83.43, 5.98], [83.43, 119.18], [74.6, 129.14],
      [23.9, 141.21], [8.22, 132.26]], plinthBottom, .171);

    // gmp: aluminium sections have asymmetric cuts. Group four floors at
    // a time and change the feathering on the return faces at the corners.
    function screen(f: Face, count: number, high: boolean, start = 0) {
      const half = count * 1.35, n = high ? cuts.length - 1 : 1;
      for (let i = 0; i < n; i++) {
        const low = cuts[i], hi = cuts[i + 1], rows = i === n - 1 || !i ? 5 : 4;
        const outer = high ? .964 : .816;
        panel(g, f, [2 * half + 1.76, .419, outer + .255], [0, hi - .224, outer / 2], m.fascia.material);
        for (let j = 0; j <= count; j++) {
          const u = 2.7 * j - half;
          const lean = (j + start) % 3 === 0 ? -.273 : -.183;
          const a = f(u - .66, low, .038), b = f(u + lean, low, outer);
          const c = f(u + .382, low, outer), d = f(u + .616, low, .038);
          const A = f(u - .66, hi, .038), B = f(u + .035, hi, outer);
          const C = f(u + .56, hi, outer), D = f(u + .616, hi, .038);
          m.fascia.quad(a, b, B, A);
          m.fascia.quad(b, c, C, B);
          m.trim.quad(c, d, D, C);
          if (!i) {
            m.shade.quad(a, d, c, b);
            if (j % 3 === 1)
              panel(g, f, [.265, low, .352], [u, low / 2, -.393], m.trim.material);
          }
        }
        for (let j = 1; j < rows; j++) {
          const y = low + j * (hi - low) / rows;
          sheet(m.shade, f, y - 1.07, y - .179, -half, half, .083);
          sheet(m.trim, f, y - .154, y + .041, -half, half, .145);
        }
      }
    }
    // The red rooftop letters sit on the seaward and street-facing wings.
    // The local display subset lacks 科. Fit the nine strokes to the other
    // three glyphs to avoid substituting the typeface's missing-character box.
    function letters(f: Face, y: number, h: number) {
      printSign(g, f, font, 'CETC', [-2.3 * h, y, 1.23], 3.64 * h, h, m.accent.material, .14);
      printSign(g, f, font, '中国电', [1.37 * h, y, 1.227], 3.14 * h, h, m.accent.material);
      const strokes = [[.01,.86,.45,.98], [.01,.64,.45,.64], [.234,.89,.234,0],
        [.2,.63,.01,.248], [.27,.531,.44,.361], [.54,.85,.666,.731], [.488,.64,.636,.51],
        [.429,.26,.989,.394], [.81,.995,.81,.019]];
      for (const [x, a, u, b] of strokes) {
        const r = h * .053 / Math.hypot(u - x, b - a), dx = -(b - a) * r, dy = (u - x) * r;
        const p = (z: number, v: number, s: number) =>
          f((z + 3.08) * h + s * dx, y + (v - .5) * h + s * dy, 1.229);
        m.accent.quad(p(x,a,-1), p(u,b,-1), p(u,b,1), p(x,a,1));
      }
    }
    // The two floor plates are staggered 8.1 m. The open strip between
    // them runs up from the entrance to the roof, with a recessed core.
    for (const [x, z, side] of cetcTowers) {
      const u = x + 59.4, v = z + 16.2;
      const ring = rect(x, z, u, v);
      const lower = rect(x + .54, z + .54, u - .54, v - .54);
      wrap(m.clear, lower, .16, cuts[0], 1);
      slab(m.fascia, ring, 5.88, 6.42);
      wrap(m.skin, ring, cuts[0], top, 26, ring, 1.35, 1);
      const front = side < 0 ? face(x, z, u, z) : face(u, v, x, v);
      screen(front, 22, true);
      screen(face(x, v, x, z), 6, true, 1);
      screen(face(u, z, u, v), 6, true, 2);
      letters(front, 114.38, 2.87);
      slab(m.grille, ring, top - 3.05, top - 2.57);
      plant(k, (x + u) / 2, z + 8.1, top - 2.57, 35.63, 10.31);
      for (const roofX of [x + 5.33, u - 5.33])
        box(m.trim, roofX, z + 8.1, top - .88, 8.46, 13.53, 1.71);
    }
    const core = rect(28.44, 59.4, 63.26, 69.3), well = rect(18.63, 59.4, 73.04, 69.3);
    wrap(m.clear, core, .16, top, 27);
    wrap(glass, well, .17, top, 27);
    slab(m.trim, well, 119.36, 119.76);
    for (const u of [18.63, 73.04]) {
      const sign = u < 40 ? 1 : -1;
      const f = sign > 0 ? face(u,69.3,u,59.4) : face(u,59.4,u,69.3);
      door(f, 6.94, 4.73);
      for (const z of [60, 62.9, 65.8, 68.7])
        box(m.trim, u, z, top / 2, .147, .143, top);
      for (const y of cuts.slice(1, -1)) {
        box(m.grille, u + sign * 5, 64.35, y, 10.21, 9.62, 1.21);
        box(m.bed, u + sign * 2.37, 64.35, y + .88, 2.86, 8.11, .66);
        box(m.glow, u + sign * 1.27, 64.35, y - .654, .15, 8.34, .135);
      }
    }
    // Two lower wings face the west forecourt and east planting strip.
    for (const [x, z, side] of cetcWings) {
      const u = x + 37.8, v = z + 32.4;
      const ring = rect(x, z, u, v);
      const lower = rect(x + 1.84, z + .99, u - 1.84, v - .99);
      wrap(m.clear, lower, .17, cuts[0], 1);
      slab(m.fascia, ring, 5.84, 6.4);
      wrap(m.skin, ring, cuts[0], podium, 5, ring, 1.35, 1);
      const f = side < 0 ? face(x, z, u, z) : face(u, v, x, v);
      screen(f, 14, false);
      letters(f, 22.84, 1.71);
      screen(face(x, v, x, z), 12, false);
      screen(face(u, z, u, v), 12, false);
      slab(m.grille, ring, podium - 1.68, podium - 1.29);
      band(m.fascia, ring, podium - .47, .47, .56);
      plant(k, x + 20.87, z + 17.14, podium - 1.23, 16.19, 14.11);
      for (const v0 of [z + 3.89, v - 4.16]) box(m.bed, x + 18.7, v0, podium - .91, 29.9, 4.28, .91);
      door(face(x + 1.84, v - 4.1, x + 1.84, z + 4.1), 7.25, 3.31);
    }
    glass.flush();
    return k.group();
  },
};
