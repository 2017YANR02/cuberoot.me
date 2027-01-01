import { printSign } from './space-bund-chen-square-inscriptions';
import { plant, rect, riverLot, type RiverLot } from './space-shanghai-banks31-nanmatou-kit';
import { panel, type Plan } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

const cnnc = 1269024680;
const bank = 1269024676, hotel = 1269024677;

export const cnncSite: ShanghaiSite = {
  key: 'nanmatouCnnc', ways: [cnnc],
  build(lots, material, font) {
    const k = riverLot('CNNC Expo A02B', lots, material, cnnc, 0, 0x506979, 0xe6e1d4);
    const { w, d, g, m, wrap, frame, slab, band, face, box, door } = k;
    // One mapped perimeter, two diagonally opposed eleven-storey blocks.
    // Only the portico crosses the central court. Its roof is well below the
    // two planted wings and the main office roofs.
    function wing(x0: number, z0: number, x1: number, z1: number, floors: number) {
      const tall = floors === 11;
      const lo = tall ? 5.67 : 7.37, hi = lo + (floors - 1) * 4.18;
      const outline = rect(x0, z0, x1, z1);
      const recess = tall ? .38 : 2.41;
      const ground = rect(x0 + recess, z0 + recess, x1 - recess, z1 - recess);
      wrap(m.clear, ground, .15, lo, 1, ground, 1.47);
      slab(m.fascia, outline, lo - .27, lo + .22);
      wrap(m.skin, outline, lo + .18, hi, floors - 1, outline, 1.33, 1);
      outline.forEach(([x, z], i) => {
        const [u, v] = outline[(i + 1) % 4];
        const f = face(x, z, u, v), span = Math.hypot(u - x, v - z);
        const bays = Math.round(span / 2.61);
        for (let j = 0; j <= bays; j++) {
          // Broad, pale limestone piers and a slender reveal between paired panes.
          const a = span * (j / bays - .5), s = j === 0 || j === bays;
          panel(g, f, [s ? 1.19 : .89, hi - lo, .43], [a, (lo + hi) / 2, .196], m.fascia.material);
          if (j < bays) sheet(m.trim, f, lo, hi, a + span / bays / 2 - .049, a + span / bays / 2 + .049, .066);
          if ((j % (tall ? 2 : 3) === 0 || j === bays) && j > 0 && j < bays) {
            panel(g, f, [tall ? .664 : .514, lo, .61], [a, lo / 2, -.26], tall ? m.fascia.material : m.trim.material);
          }
        }
        if (tall) {
          sheet(m.grille, f, hi - 1.68, hi - .08, -span / 2, span / 2, .042);
          for (let n = 0; n < 4; n++)
            sheet(m.trim, f, hi - 1.54 + .37 * n, hi - 1.463 + .37 * n, -span / 2, span / 2, .056);
        }
      });
      slab(m.stone, outline, hi - .21, hi + .27);
      band(m.fascia, outline, hi - .26, .97, .449);
      const x = (x0 + x1) / 2, z = (z0 + z1) / 2;
      if (tall) {
        plant(k, x, z, hi + .26, (x1 - x0) * .61, (z1 - z0) * .33);
        for (const side of [-1, 1])
          box(m.bed, x, z + side * (z1 - z0) * .37, hi + .447, (x1 - x0) * .81, 2.37, .413);
      } else {
        // Pale paths wind through the garden on both podiums.
        box(m.bed, x, z, hi + .41, x1 - x0 - 2.28, z1 - z0 - 2.28, .31);
        for (let j = 0; j < 24; j++) {
          const walk = (n: number, dx: number) => frame(x + 8.91 * Math.sin(.39 * n) + dx,
            hi + .595, z0 + 1.41 + (z1 - z0 - 2.82) * n / 24);
          m.stone.quad(walk(j, -1.2), walk(j + 1, -1.2), walk(j + 1, 1.2), walk(j, 1.2));
        }
      }
    }
    wing(42.12, 1.11, w - .98, 34.6, 11);
    wing(1.12, d - 34.72, 48.93, d - 1.14, 11);
    wing(1.02, .94, 41.97, 34.51, 5);
    wing(49.17, 47.17, w - 1.03, d - 1, 6);
    // A glazed central lobby and the low canopy facing Shibo Avenue.
    const foyer = rect(26.2, 33.9, 50.33, d - 34.06);
    wrap(m.clear, foyer, .151, 9.65, 2);
    slab(m.stone, rect(21.08, 34.8, 50.38, d - 34.8), 9.58, 10.08);
    for (let j = 0; j <= 11; j++) {
      const z = 36.39 + (d - 72.78) * j / 11;
      m.trim.strut(frame(22.3, .151, z), frame(22.3, 9.67, z), .46, 8);
    }
    const link = rect(52.9, 34.31, 86.77, 47.54);
    wrap(m.skin, link, .15, 17.79, 4);
    slab(m.fascia, link, 17.77, 18.25);
    for (const z of [47.6, d - 47.6]) {
      const curb = rect(4.27, z - 5.77, 16.6, z + 5.77);
      slab(m.stone, curb, .15, .63);
      slab(m.bed, rect(4.64, z - 5.4, 16.23, z + 5.4), .62, 1.05);
    }
    door(face(26.2, d / 2 + 6, 26.2, d / 2 - 6), 7.84, 3.17);
    door(face(w - 1.36, 9.77, w - 1.36, 21.1), 5.67, 1.11);
    const label = face(1.12, d - 1.14, 1.12, d - 34.72);
    panel(g, label, [11.37, 2.62, .18], [9.73, 46.09, .51], m.fascia.material);
    printSign(g, label, font, '中', [5.79, 46.05, .627], 2.02, 1.79, m.accent.material);
    printSign(g, label, font, '集团', [12.36, 46.05, .627], 4.36, 1.82, m.accent.material);
    // The bundled subset has no 核. Draw its strokes on the same inset.
    const ink = (a: number, b: number, c: number, e: number) =>
      m.accent.strut(label(a + 8.38, b + 46.06, .638), label(c + 8.38, e + 46.06, .638), .118);
    ink(-.67, -.91, -.67, .89); ink(-1.01, .39, -.39, .39);
    ink(-.68, .36, -1.06, -.38); ink(-.66, .26, -.36, -.15);
    ink(.17, .91, .343, .677); ink(-.32, .567, .935, .567);
    ink(.231, .529, -.204, .014); ink(-.204, .014, .463, .096);
    ink(.62, .334, .201, -.133); ink(.201, -.133, -.32, -.415);
    ink(.862, .019, .265, -.596); ink(.265, -.596, -.362, -.9);
    ink(.413, -.39, .936, -.884);
    return k.group();
  },
};

// Green Valley A and EVEN Hotel belong to the same street block. Preserve
// the cut-back corners of both footprints and leave the public axis open.
function valleyWing(k: RiverLot, hotelSide: boolean, windows: Members) {
  const { m, g, door } = k;
  const axis = hotelSide ? k.axes(hotel, 5) : k;
  const { box, face, wrap, band, slab, w } = axis;
  const plinth: Plan = hotelSide
    ? [[1.08, .88], [w - 1, .88], [w - 1, 73.53], [19.39, 73.53], [19.39, 87.4],
      [-21.77, 87.4], [-21.77, 74.41], [1.08, 74.41]]
    : [[1.08, .88], [w - 1, .88], [w - 1, 74.41], [54.48, 74.41], [54.48, 87.4],
      [13.38, 87.4], [13.38, 73.53], [1.08, 73.53]];
  const setback = hotelSide ? 34.88 : 2.27;
  const tower = rect(1.26, setback, w - 1.25, setback + 37.01);
  function fins(plan: Plan, lo: number, hi: number, lobby: boolean) {
    plan.forEach(([x, z], i) => {
      const [u, v] = plan[(i + 1) % plan.length];
      const f = face(x, z, u, v), width = Math.hypot(x - u, z - v);
      const count = Math.round(width / (lobby ? 3.66 : 1.83));
      for (let j = 0; j < count; j++) {
        const a = width * ((j + .5) / count - .5);
        const h = lobby ? lo : j % 6 === 0 && i % 2 === 0 ? lo + 1.87 : lo;
        const projection = lobby ? .36 : j % 7 < 4 ? .52 : .331;
        const blade = lobby ? .33 : .706;
        panel(g, f, [blade, hi - h, projection], [a, (hi + h) / 2, projection / 2], m.fascia.material);
        sheet(m.trim, f, h, hi, a + blade / 2 - .078, a + blade / 2 - .008, projection + .011);
      }
    });
  }
  wrap(m.clear, plinth, .15, 8.35, 2, plinth, 1.83);
  wrap(windows, plinth, 8.35, 29.3, 5, plinth, 1.83, 2);
  fins(plinth, .15, 8.35, true);
  fins(plinth, 8.53, 29.16, false);
  for (const y of [8.21, 16.58, 24.96]) band(m.shade, plinth, y, .291, .543);
  slab(m.stone, plinth, 29.24, 29.59);
  band(m.trim, plinth, 29.27, .671, .542);
  wrap(windows, tower, 29.53, 49.67, 5, tower, 1.83, 7);
  fins(tower, 29.62, 49.79, false);
  for (const y of [33.35, 41.49]) band(m.shade, tower, y, .35, .547);
  slab(m.grille, tower, 49.57, 49.88);
  band(m.fascia, tower, 49.37, .63, .567);
  plant({ m, box }, w * .5, setback + 18.5, 49.87, 14.9, 22.8);
  const terrace = hotelSide ? 18.38 : 56.92;
  box(m.bed, w / 2, terrace, 29.78, 25.36, 23.71, .41);
  box(m.stone, w / 2, terrace, 30.01, 9.7, 18.94, .13);
  for (let j = 0; j < 12; j++) {
    const z = terrace - 8.81 + j * 1.57;
    for (const x of [w / 2 - 4.33, w / 2 + 4.33])
      box(m.trim, x, z, 31.21, .113, .103, 2.41);
    box(m.fascia, w / 2, z, 32.42, 9.61, .391, .16);
  }
  const entrance = hotelSide ? face(14, 87.4, -12, 87.4) : face(1.08, 42, 1.08, 24);
  door(entrance, 6.16, .74);
  return entrance;
}

export const greenValleySite: ShanghaiSite = {
  key: 'nanmatouGreenValley', ways: [bank, hotel],
  build(lots, material, font) {
    const k = riverLot('Green Valley SPD Bank A and EVEN', lots, material, bank, 1, 0x446275, 0xd1cabe);
    const rooms = new Members(k.g, curtain(k.finish('EVEN hotel windows', 0x526f85, .36, .19, .003), 'guestbay'));
    const office = valleyWing(k, false, k.m.skin);
    const guest = valleyWing(k, true, rooms);
    rooms.flush();
    panel(k.g, office, [12.3, 2.18, .11], [0, 9.92, .591], k.m.shade.material);
    printSign(k.g, office, font, '浦发银行', [0, 9.93, .681], 8.11, 1.41, k.m.glow.material);
    panel(k.g, guest, [7.4, 1.82, .18], [0, 4.71, .437], k.m.shade.material);
    printSign(k.g, guest, font, 'EVEN', [0, 4.7, .556], 4.57, 1.02, k.m.glow.material);
    return k.group();
  },
};
