import { front, scaled, sides } from './space-shanghai-block';
import { box, cap } from './space-shanghai-bund-bfc-kit';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { grade, office, riverLot } from './space-shanghai-banks31-shiliupu-kit';

const picc = 250067019;
const goldenBund = 447024799;

// The shorter west end and the return around Renmin Road are one building.
// The red lettering sits on an open frame, above the stepped roof line.
export const piccTower: ShanghaiSite = {
  key: 'shiliupuPicc',
  ways: [picc],
  build(lots, material, font) {
    const k = office('Fuyou Road PICC', [-770.5, 2659.7], lots, material, font, 0x888d8f, 0x32475a);
    const { dark, frame, roof, glass, lobby, plant, pier, warm } = k;
    const smoke = k.add(exteriorFinish(k.finish('Brushed pewter', 0x697781, .44, .32, .051), 'aluminium'));
    const red = k.add(k.finish('Red channel letters', 0xc32235, .16, .38, 1.19));
    const screen = k.clear();
    const garden = k.hedge();
    const ring = k.outline(picc);
    const lobbyTop = 6.94, pitch = 3.62, eaves = lobbyTop + 13 * pitch;
    const ridge = (x: number) => Math.min(61.98, eaves + 1.05 + .154 * (x + 40.5));
    k.foundation(ring, grade + .063, pier);
    k.slab(ring, lobbyTop - .36, .36, dark);
    k.slab(ring, eaves - .22, .22, roof);
    const vestibule = scaled(ring, .946);
    const door = front(vestibule[4], vestibule[3]);
    const entry = front(ring[4], ring[3]);
    // Scaling the asymmetric lot shifts the inner jambs to one side.
    // Project the centre of the canopy onto the recessed entrance face.
    const [x, , z] = entry(0, 0), [ax, , az] = entry(1, 0), [bx, , bz] = door(0, 0);
    const centre = (x - bx) * (ax - x) + (z - bz) * (az - z);
    sides(vestibule, (a, b, index, w) => {
      const f = front(a, b), n = Math.round(w / 1.83);
      sheet(lobby, f, grade, lobbyTop, -w / 2, w / 2, 0, index * 50, 0, index * 50 + n, 2);
      for (let j = 1; j < n; j++) {
        const u = w * (j / n - .5);
        k.transom(f, u, 0, lobbyTop, index === 1 && Math.abs(u - centre) < 4.54);
      }
      sheet(frame, f, 3.6, 3.71, -w / 2, w / 2, .137);
    });

    sides(ring, (a, b, index, w) => {
      const f = front(a, b), n = Math.round(w / 3.87);
      const step = w / n, seed = index * 47;
      sheet(glass, f, lobbyTop, eaves, -w / 2, w / 2, 0, seed, 0, seed + 2 * n, 13);
      for (let j = 0; j <= n; j++) {
        const u = j * step - w / 2;
        cap(f, dark, u, (eaves + lobbyTop) / 2, .063, .106, eaves - lobbyTop, .138);
        if (j % 2 === 0 && j < n && (index !== 1 || j === 0))
          box(f, smoke, u + .22, lobbyTop / 2, -.16, .66, lobbyTop - .2, .73);
        // Exposed glazing stops at the slanting steel chord. The top
        // line changes continuously, independently of the floor plates.
        const high = ridge(f(u, 0)[0]);
        if (j === n) break;
        smoke.strut(f(u, eaves, 0), f(u, high, 0), .178);
        const end = u + step, next = ridge(f(end, 0)[0]);
        smoke.strut(f(u, high), f(end, next), .22);
        const z = -.085;
        screen.quad(f(end, eaves, z), f(end, next, z), f(u, high, z), f(u, eaves, z));
        for (let h = eaves + pitch; h < Math.min(high, next) - .2; h += pitch)
          dark.strut(f(u, h), f(end, h), .149);
        if (j % 3 === 0) smoke.strut(f(u, eaves, -.94), f(end, next, -.12), .114);
      }
      // Alternating upright and sloping splices in the pewter window
      // surround create the staggered reflection pattern on Fuyou Road.
      for (let row = 0; row < 13; row++) {
        const y = lobbyTop + row * pitch;
        sheet(dark, f, y, y + .367, -w / 2, w / 2, .044);
        sheet(smoke, f, y + .311, y + .417, -w / 2, w / 2, .059);
        for (let j = 0; j < n; j++) {
          const u = (j + (row % 2 ? .72 : .26)) * step - w / 2;
          const tilt = row % 2 ? -.28 : .28;
          const x = u + tilt, hi = y + pitch;
          const m = row < 6 ? frame : smoke;
          const d = .154, r = row < 6 ? .286 : .171;
          m.quad(f(u + r, y, d), f(x + r, hi, d), f(x - r, hi, d), f(u - r, y, d));
          m.quad(f(u - r, y, d), f(x - r, hi, d), f(x - r, hi, 0), f(u - r, y, 0));
        }
      }
    });

    k.entrance(door, centre, 0, 8.68);
    k.canopy(entry, 0, -.79, 12.84, 4.26, 4.97, 6);
    box(entry, warm, 0, 4.1, -.37, 12.45, .078, .144);
    for (const s of [-1, 1]) {
      box(entry, smoke, s * 5.52, lobbyTop / 2, -.426, .66, lobbyTop - .2, .731);
      k.pavingBlock(entry, pier, 0, grade + .115 + s * .032, 3.5 - s * .22, 10.4, .504);
      k.pavingBlock(entry, dark, s * 7.6, grade + .641, 1.82, 1.16, 4.06);
      box(entry, garden, s * 7.6, grade + .84, 1.82, 1.18, .55, 3.97);
    }

    const north = front(ring[0], ring[4]);
    box(north, dark, -22.6, eaves + 2.92, -2.75, 18.43, 5.94, 4.78);
    sheet(glass, north, eaves, eaves + 5.89, -31.81, -13.39, -.34, 0, 0, 10, 2);
    for (let j = -2; j <= 2; j++)
      cap(north, frame, -22.6 + j * 3.68, eaves + 2.91, -.273, .153, 5.81, .167);
    box(north, smoke, -22.6, eaves + 5.92, -2.75, 18.64, .204, 4.88);
    box(north, garden, 16.3, eaves + .139, -7.1, 14.84, .27, 9.32);
    box(north, plant, -17.5, eaves + 2.87, -9.93, 19.3, 5.72, 9.51);
    box(north, smoke, -17.5, eaves + 5.85, -9.93, 19.64, .27, 9.82);
    k.cooling(north, 2.48, -5, eaves, 3);
    k.cooling(north, 2.48, -14.71, eaves, 3);
    for (let i = 0; i < 5; i++) {
      const u = 10 + i * 3.8;
      box(north, plant, u, eaves + .61, -14.8, 3.49, 1.22, 4.81);
      sheet(dark, north, eaves + .21, eaves + 1.1, u - 1.52, u + 1.52, -12.37);
    }
    const baseline = 62.36;
    for (let i = 0; i <= 10; i++) {
      const u = -30.3 + i * 4.27;
      const lo = eaves + .06, hi = baseline + 3.17;
      dark.strut(north(u, lo, -1.29), north(u, hi, -1.29), .108);
      dark.strut(north(u, eaves, -5.93), north(u, baseline - .06, -1.29), .14);
    }
    for (const dy of [.13, 2.86]) box(north, dark, -8.95, baseline + dy, -1.29, 42.87, .099, .149);
    k.sign(north, red, 'PICC', -25.51, baseline + 1.85, -1.17, 9.3, 3.62);
    k.sign(north, red, '中国人民保险', -3.59, baseline + 1.84, -1.17, 31.33, 4.01);
    return k.complete();
  },
};

export const goldenBundTower: ShanghaiSite = {
  key: 'shiliupuGoldenBund',
  ways: [goldenBund],
  build(lots, material, font) {
    const k = office('Golden Bund International Plaza', [-292.95, 3062.9], lots, material, font, 0xb2b2aa, 0x305579);
    const { dark, frame, roof, glass, lobby, plant, pier, warm } = k;
    const bronze = k.add(exteriorFinish(k.finish('Champagne column jackets', 0xa69780, .58, .32, .079), 'bronze'));
    const gold = k.add(k.finish('Gilt letters', 0xe8bd71, .47, .29, .45));
    const ring = riverLot(k.outline(goldenBund));
    const hall = grade + 9.2, top = 110, pitch = (top - 3.61 - hall) / 21;
    k.foundation(ring, grade + .067, pier);
    k.slab(ring, hall - .41, .41, bronze);
    k.slab(ring, top - 1.47, .32, roof);

    sides(ring, (a, b, i, w) => {
      const f = front(a, b);
      const n = i % 2 ? 6 : 4;
      const inner = w / 2 - 3.35;
      const out = w / 2 - 1.64;
      const ends = i < 2;
      sheet(lobby, f, grade, hall, -inner - .06, inner + .06, -3.35, 0, 0, n * 4, 2);
      for (let j = 0; j <= 4 * n; j++) {
        const u = inner * (j / (2 * n) - 1);
        k.transom(f, u, -3.35, hall, ends && Math.abs(Math.abs(u) - out / n) < 3.05);
      }
      for (let j = 0; j < n; j++) {
        const u = out * (2 * j / n - 1);
        bronze.strut(f(u, grade, -1.64), f(u, hall, -1.64), 2.14, 12);
        for (const y of [grade + .26, hall - .78])
          frame.strut(f(u, y, -1.64), f(u, y + .14, -1.64), 2.17, 12);
      }
      box(f, bronze, 0, hall - .14, 0, w, .32, .25);
      box(f, warm, 0, hall - .323, -.17, w - .43, .063, .192);
      if (ends) {
        k.pavingBlock(f, pier, 0, grade + .0505, 3.74, w, 7.69);
        for (let j = 0; j < n * 2; j++) {
          const x = out * ((j + .5) / n - 1);
          box(f, dark, x, grade + .054, 3.81, .236, .02, 7.52);
        }
        for (const side of [-1, 1]) k.entrance(f, side * out / n, -3.35, 5.71);
        k.canopy(f, 0, -3.31, w - 7.83, grade + 5.26, 8.53, n * 3);
      }
      // Flush curtain wall with deep, narrow joints and a projecting
      // horizontal stainless lip at every third transom.
      const panes = Math.round(w / 1.5);
      sheet(glass, f, hall, top, -w / 2, w / 2, 0, 0, 0, panes, 21.79);
      for (let j = 0; j < panes; j++) {
        const u = w * (j / panes - .5);
        cap(f, dark, u, (top + hall) / 2, .072, .131, top - hall, .156);
        sheet(frame, f, hall, top, u - .039, u + .039, .16);
      }
      for (let j = 0; j <= 21; j++) {
        const y = hall + j * pitch;
        sheet(dark, f, y, y + .671, -w / 2, w / 2, .021);
        sheet(frame, f, y + .632, y + .713, -w / 2, w / 2, .046);
        if (j % 3 === 0) box(f, frame, 0, y + .14, .19, w - .12, .15, .36);
      }
      box(f, dark, 0, top - .56, -.177, w - .31, 1.1, .337);
      box(f, frame, 0, top, -.134, w, .17, .64);
    });
    const ne = front(ring[1], ring[2]);
    const nw = front(ring[0], ring[1]);
    k.sign(nw, gold, '金外滩', -10.81, top - 2.92, .28, 14.25, 3.45);
    const deck = top - 1.15;
    box(ne, plant, 1.61, deck + 2.33, -20.4, 18.5, 4.62, 9.99);
    box(ne, roof, 1.61, deck + 4.73, -20.4, 19.02, .24, 10.43);
    for (const u of [-11.64, 15.1]) {
      box(ne, plant, u, deck + 1.91, -18.26, 7.93, 3.81, 16.71);
      box(ne, roof, u, deck + 3.89, -18.26, 8.44, .19, 17.12);
      for (const j of [-1, 1])
        box(ne, dark, u, deck + 4.06, -18.26 + j * 3.46, 6.59, .17, 5.6);
    }
    k.cooling(ne, 1.62, -12.52, deck, 4);
    k.cooling(ne, -5.5, -30.56, deck, 6);
    return k.complete();
  },
};
