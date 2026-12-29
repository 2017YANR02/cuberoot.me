import { block, counterclockwise, front, length, panel, planPoint, wall, type Face, type Plan } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

// Jingbin Apartments, lot 10-2. The Housing Administration plan labels
// this southwest L as 4#, 31F. OSM only has a bounding rectangle.
// https://m.thepaper.cn/newsDetail_forward_20726287
// https://imagepphcloud.thepaper.cn/pph/image/225/203/111.jpg
// The architects' river and south photos show two projecting white frames,
// an extra two courses below the frame and a wider two-storey retail base.
// https://www.shzjy.com/Project/Info/10198
// https://www.openstreetmap.org/way/1269024699
const way = 1269024699;
const street = .24, podium = 7.16, peak = 94.75;
const rows = 31 - 2, roof = peak - 2.24, pitch = (roof - podium) / rows;
const level = (floor: number) => podium + pitch * floor;

export const bankR05: ShanghaiSite = {
  key: 'bankR05', ways: [way],
  build(lots, material) {
    const { g, finish, group, outline } = block('Yaohua Jingbin Apartments No. 4', [-2717, 9368], lots, material);
    const white = new Members(g, exteriorFinish(finish('Ivory precast bands', 0xe6e5df, .061, .59, .042), 'cladding'));
    const grey = new Members(g, finish('Pearl grey returns', 0xb4b3ae, .135, .57, .026));
    const bronze = new Members(g, finish('Recessed wing', 0x796e64, .36, .48, .023));
    const metal = new Members(g, finish('Dark window jambs', 0x403e3d, .38, .42, .021));
    const pane = new Members(g, curtain(finish('Blue grey windows', 0x536675, .37, .21, .003), 'apartment'));
    const rail = new Members(g, architecturalGlass(finish('Balcony glazing', 0x8da3af, .25, .18, .006)));
    const warm = new Members(g, finish('Warm rooms', 0xffd19d, .075, .51, 1.16));
    const cool = new Members(g, finish('Cool rooms', 0xbdcfe0, .097, .48, .69));
    const linen = new Members(g, finish('Linen curtains', 0xd8b898, .072, .56, .49));
    const hedge = new Members(g, finish('Podium shrubs', 0x496244, .014, .82, .031));

    // From the surveyed southwest corner, x runs east and v runs north.
    // Scale the plan's two wings against the 48.8 m Deheng Road frontage.
    const [, , se, sw] = outline(way), width = length(se, sw), axis = front(se, sw);
    const south: Face = (u, y, d = 0) => axis(u - width / 2, y, d);
    const depth = width * .538, wing = width * .31, end = width * .84;
    const west: Face = (u, y, d = 0) => south(-d, y, u - depth);
    const point = (u: number, v: number) => planPoint(south, u, -v);
    const plan = (p: Plan) => p.map(([u, v]) => point(u, v));
    const box = (m: Members, f: Face, u: number, y: number, d: number, w: number, h: number, z: number) =>
      panel(g, f, [w, h, z], [u, y, d], m.material);
    const column = (m: Members, f: Face, u: number, lo: number, hi: number, d: number, w: number) =>
      m.strut(f(u, lo, d), f(u, hi, d), w);
    const rim = (m: Members, f: Face, l: number, r: number, y: number, d: number, t: number, h: number) =>
      m.strut(f(l, y, d), f(r, y, d), t, 4, h);
    const courtyard: Plan = [
      [width - .37, 13.94], [39.33, 13.94], [39.33, 11.57], [31.98, 11.57],
      [31.98, 14.62], [24.58, 14.62], [24.58, 11.38], [wing, 11.38],
      [wing, depth], [8.69, depth], [8.69, depth - 1.23], [6.81, depth - 1.23],
      [6.81, depth], [1.37, depth],
    ];
    const body = plan([[1.37, 1.47], [width - .37, 1.47], ...courtyard]);
    // Only the podium and roof slabs close the two ends of this shell.
    // Coincident caps would flicker when looking down into the court.
    wall(g, counterclockwise(body), podium, roof - .27, metal.material);

    // A room occupies several glazed leaves. Select occupancy by apartment,
    // then vary which leaf has a curtain or a darker lower sash. This also
    // gives the exported mesh lit interiors without the web glass shader.
    const noise = (i: number, j: number) => {
      const n = Math.sin(i * 32.813 + j * 77.187 + 4.271) * 7635.221;
      return n - Math.floor(n);
    };
    function rooms(f: Face, a: number, b: number, d: number, count: number, seed: number) {
      const bay = (b - a) / count, leaves = Math.max(2, Math.round(bay / 1.32));
      const uv = 731 + seed * 19;
      sheet(pane, f, podium, roof, a, b, d, uv, 43, uv + count * leaves, 43 + rows);
      for (let i = 0; i <= count * leaves; i++) {
        const main = i % leaves === 0;
        column(main ? bronze : metal, f, a + i * bay / leaves, podium, roof, d + .095, main ? .21 : .074);
      }
      for (let i = 0; i < count; i++) {
        const base = a + i * bay, code = seed * 13 + i;
        for (let j = 0; j < rows; j++) {
          const on = noise(code, j), shade = noise(code + 21, j);
          if (on < .625) continue;
          const y = level(j), lo = y + .66 + .31 * shade, hi = y + pitch - .27;
          const left = base + .128 + (shade < .23 ? bay / leaves : 0);
          const right = base + bay - .128 - (shade > .83 ? bay / leaves : 0);
          sheet(on > .935 ? cool : on > .77 ? warm : linen, f, lo, hi, left, right, d + .036);
          if (shade > .34 && shade < .78) sheet(metal, f, lo, lo + .32, left + .17, base + bay * .5, d + .053);
          if (on > .84) sheet(linen, f, hi - .23, hi, left, right, d + .061);
        }
      }
    }

    // Most conspicuous from the other bank is the second frame on the
    // west return. Its balcony bands run north, perpendicular to the long
    // south stack. Each unit has a partial solid sill and clear upper rail.
    function balconies(f: Face, size: number, count: number, seed: number, glazing: number, solid: [number, number][]) {
      const jamb = 1.17, a = jamb, b = size - jamb, step = (b - a) / count;
      const bottom = level(2), top = roof + .49;
      rooms(f, a, b, glazing, count, seed);
      for (const u of [jamb / 2, size - jamb / 2]) {
        box(white, f, u, (bottom + top) / 2, -.58, jamb, top - bottom, 1.89);
        box(grey, f, u, podium + pitch, -.86, jamb, pitch * 2, 1.29);
      }
      box(white, f, size / 2, roof - .235, -.591, b - a, 1.45, 1.87);
      for (let j = 0; j < rows; j++) {
        const y = level(j), transition = j < 2, frameFoot = j === 2;
        const h = frameFoot ? 1.18 : transition ? .41 : .63;
        box(transition ? grey : white, f, size / 2, y + h * .5 - .14, -.611, b - a, h, 1.785);
        // The design photos show raised lengths of parapet spanning
        // several rooms, with shorter open runs in front of the grilles.
        if (!transition && !frameFoot) {
          for (const [start, stop] of solid) {
            const p = a + start * (b - a), q = a + stop * (b - a);
            box(white, f, (p + q) / 2, y + .644, .035, q - p, .341, .446);
          }
        }
        for (let i = 0; i < count; i++) {
          const p = a + i * step, q = p + step;
          const sill = frameFoot ? 1.04 : transition ? .27 : .49;
          sheet(rail, f, y + sill, y + 1.42, p, q, .144);
          sheet(metal, f, y + 1.39, y + 1.455, p, q, .18);
          // Adjacent panels share the upright on the apartment divider.
          for (const x of [p, (p + q) / 2]) {
            sheet(metal, f, y + sill, y + 1.41, x - .036, x + .036, .178);
          }
        }
      }
      for (let i = 1; i < count; i++) {
        const x = a + step * i;
        if (i % 2 === 0) {
          box(bronze, f, x, (podium + roof) / 2, -.954, .23, roof - podium, 1.14);
          continue;
        }
        // Air-conditioner grilles are behind the rail, in dark vertical slots.
        box(metal, f, x, (podium + roof) / 2, -1.04, .98, roof - podium, .9);
        for (let j = 0; j < rows; j++) {
          const y = level(j);
          sheet(grey, f, y + 1.07, y + 1.68, x - .385, x + .385, -.562);
          for (let k = 0; k < 3; k++) {
            const h = y + 1.11 + k * .235;
            sheet(metal, f, h, h + .084, x - .425, x + .425, -.511);
          }
        }
      }
    }
    balconies(south, end, 8, 50, -1.411, [[0, .123], [.259, .674], [.866, 1]]);
    balconies(west, 15.65, 3, 85, -1.317, [[0, .378], [.515, 1]]);

    // The narrower east wing continues past the white frame. Staggered
    // lift cores and the exposed west end make an asymmetric silhouette.
    function loggia(f: Face, a: number, b: number, d: number, seed: number) {
      rooms(f, a, b, d, 1, seed);
      for (const u of [a, b]) box(bronze, f, u, (podium + roof) / 2, -.79, .31, roof - podium, 1.43);
      for (let j = 0; j < rows; j++) {
        const y = level(j);
        rim(bronze, f, a, b, y + .123, -.79, 1.51, .56);
        sheet(rail, f, y + .38, y + 1.297, a, b, -.22);
        sheet(metal, f, y + 1.27, y + 1.36, a, b, -.182);
      }
    }
    loggia(south, end + .16, width - 2.71, -1.41, 19);
    rooms(south, width - 2.53, width - .33, -1.377, 1, 41);
    loggia(west, 15.83, 19.03, -1.315, 39);
    for (let j = 0; j < rows; j++) {
      rim(metal, south, width - 2.63, width - .33, level(j) + .445, -.95, 1.143, .89);
    }
    for (const [a, b] of [[19.18, 21.22], [21.73, depth - 1.27]]) {
      box(white, west, (a + b) / 2, (podium + roof) / 2, -.719, b - a, roof - podium, 1.57);
    }
    box(metal, west, 21.477, (podium + roof) / 2, -1.27, .519, roof - podium, .47);

    // North gallery notches follow the housing plan. No continuous podium
    // or facade crosses the garden between this lot and the northern row.
    for (let i = 1; i < body.length - 1; i++) {
      const a = body[i], b = body[i + 1], w = length(a, b), f = front(b, a);
      if (w < 3.9) {
        sheet(grey, f, podium, roof, -w / 2, w / 2, .039);
        continue;
      }
      const trim = i === 1 ? w * .335 : .53;
      const l = -w / 2 + trim, r = w / 2 - .47;
      box(i === 1 ? white : grey, f, -w / 2 + trim / 2, (podium + roof) / 2, .082, trim, roof - podium, .192);
      rooms(f, l, r, .052, Math.max(1, Math.round((r - l) / 3.68)), 120 + i);
      column(grey, f, r + .24, podium, roof, .089, .49);
      for (let j = 0; j < rows; j++) {
        const y = level(j);
        rim(i === 1 ? bronze : grey, f, l, r, y + .138, .142, .44, .59);
        sheet(metal, f, y + 1.14, y + 1.23, l, r, .218);
      }
    }

    // The two-storey frontage wraps around a clipped terrace. Two deep
    // granite portals enclose the shops and the smaller entrance at east.
    const slab = plan([[-4.58, .36], [-1.4, -3.91], [width, -3.91], [width, 14.42],
      [wing + .52, 14.42], [wing + .52, depth + .35], [-4.58, depth + .35]]);
    g.extrude({ points: slab }, -.43, street + .43, grey.material);
    g.extrude({ points: slab }, podium - .38, .38, white.material);
    const low = plan([[-3.09, .51], [-.84, -2.57], [width - .42, -2.57], [width - .42, 13.79],
      [wing, 13.79], [wing, depth], [-3.09, depth]]);
    g.extrude({ points: low }, street, podium - street - .38, metal.material);
    for (const [i, a] of low.entries()) {
      const b = low[(i + 1) % low.length], w = length(a, b), f = front(b, a);
      const bays = Math.round(w / 2.086);
      sheet(pane, f, street, podium - .38, -w / 2, w / 2, .047, 72 + i * 33, 0, 72 + i * 33 + bays, 2);
      for (let j = 0; j < bays; j++) {
        const l = w * (j / bays - .5), r = l + w / bays;
        column(metal, f, l, street, podium - .4, .148, .136);
        if (noise(i, j) > .55) sheet(j % 3 ? linen : warm, f, 1.08, 3.05, l + .16, r - .11, .09);
      }
      rim(bronze, f, -w / 2, w / 2, 3.41, .27, .62, .29);
    }
    for (const [a, b] of [[-1.36, 34.73], [36.18, width]]) {
      const span = b - a, h = podium - street - .47;
      for (const u of [a + 1.55, b - 1.55]) box(white, south, u, street + h / 2, 3.29, 3.1, h, 1.48);
      box(white, south, (a + b) / 2, podium - .91, 3.27, span, 1.04, 1.42);
      box(metal, south, (a + b) / 2, 3.36, 3.36, span - 6.2, .24, 1.83);
      box(warm, south, (a + b) / 2, 3.212, 4.19, span - 6.53, .068, .096);
    }
    // The main shopfront and smaller east opening are recessed below
    // projecting canopies. Keep the transoms and door glass behind them.
    for (const x of [7.36, 17.62, 25.83, (36.18 + width) / 2]) {
      box(grey, south, x, street + .049, 3.12, 2.67, .098, 1.18);
      box(metal, south, x, 1.754, 2.76, 2.43, 2.87, .154);
      sheet(warm, south, 2.76, 3.062, x - 1.08, x + 1.08, 2.851);
      for (const side of [-1, 1]) {
        const c = x + side * .558;
        sheet(linen, south, .429, 2.61, c - .51, c + .51, 2.849);
        sheet(rail, south, .41, 2.62, c - .53, c + .53, 2.894);
        column(bronze, south, x + side * .156, .918, 1.73, 2.99, .057);
        for (const pivot of [1.004, 1.657]) {
          box(metal, south, x + side * .156, pivot, 2.914, .069, .067, .174);
        }
      }
    }
    for (let i = 0; i < 5; i++) {
      box(white, west, 2.17 + i * 5.61, 3.53, 3.85, .86, 6.63, 1.55);
      box(hedge, west, 2.34 + i * 5.6 - (i === 4 ? .56 : 0), .654, 4.48, i === 4 ? 3.34 : 4.51, 1.13, .97);
      if (i < 4) {
        const x = 4.975 + i * 5.61;
        box(warm, west, x, 3.226, 3.563, 3.84, .068, .115);
      }
    }
    const hats = plan([[0, 0], [end, 0], [end, .52], [width - .37, .52], ...courtyard.slice(0, -1), [0, depth]]);
    // Carry the roof finish 65 mm over the ends of the facade uprights.
    g.extrude({ points: hats }, roof - .27, .335, grey.material);
    for (const [u, v, w, d, h] of [[7.09, 18.53, 9.82, 5.53, 2.24], [27.92, 8.67, 9.36, 5.06, 1.93]]) {
      box(bronze, south, u, roof + (h - .12) / 2, -v, w, h - .12, d);
      box(metal, south, u, roof + h - .085, -v, w + .17, .17, d + .17);
      const center = depth - v, out = w / 2 - u;
      box(metal, west, center, roof + .88, out, 2.54, 1.44, .107);
      for (let j = 0; j < 9; j++) {
        rim(metal, south, u - w * .34, u + w * .34, roof + .28 + j * .153, -v + d / 2 + .025, .092, .076);
        rim(bronze, west, center - 1.18, center + 1.18, roof + .263 + j * .154, out + .081, .116, .083);
      }
    }
    for (const [i, a] of hats.entries()) {
      const b = hats[(i + 1) % hats.length], w = length(a, b);
      if (w < .7 || i === 0) continue;
      const f = front(b, a);
      const run = i === hats.length - 1 ? depth - 15.65 : w;
      const start = w / 2 - run;
      rim(metal, f, start, w / 2, roof + .72, -.32, .088, .093);
      const n = Math.ceil(run / 2.46);
      for (let j = 0; j <= n; j++) column(metal, f, start + .225 + j / n * (run - .45), roof - .1, roof + .72, -.32, .069);
    }
    for (const batch of [white, grey, bronze, metal, pane, rail, warm, cool, linen, hedge]) batch.flush();
    return group();
  },
};
