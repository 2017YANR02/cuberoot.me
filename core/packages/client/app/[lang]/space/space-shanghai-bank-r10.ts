import * as THREE from 'three';
import { block, front, panel, planPoint, type Face, type Plan } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

// Yaohua Jingbin, parcel 10-2. The north-western 32-storey block is No. 1.
// Housing Bureau site plan: https://m.thepaper.cn/newsDetail_forward_20726287
// Contractor, 98.35 m: https://www.sohu.com/a/390793852_120106957
// CSCEC Shanghai, aerial, river and courtyard views 1, 4, 5 and 6:
// https://www.shzjy.com/Project/Info/10198
// Follow the south face in the survey. The stepped rear cores, terrace
// depths, end-wall slots and plant screen are scaled from the photographs.
export const bankR10: ShanghaiSite = {
  key: 'bankR10',
  ways: [1269024704],
  build(lots, material) {
    const { g, outline, finish, group } = block('Yaohua Jingbin 1', [-2736, 9304], lots, material);
    const [sw, se, ne, nw] = outline(1269024704);
    const south = front(se, sw), west = front(sw, nw), east = front(ne, se), north = front(nw, ne);
    const grade = .21, parapet = grade + 98.35, pitch = 3;
    const podium = grade + 6.95, first = podium + pitch, roof = first + 29 * pitch;
    const white = exteriorFinish(finish('ivory facing', 0xe6e5df, .08, .58, .098), 'cladding');
    const cement = finish('silver grey lining', 0xacaeac, .156, .532, .051);
    const metal = finish('bronze returns', 0x403e3d, .41, .336, .032);
    const rails = new Members(g, finish('graphite rail', 0x343e46, .56, .352, .03));
    const cover = exteriorFinish(finish('service grilles', 0x414742, .327, .559, .03), 'louvre');
    const windows = new Members(g, curtain(finish('dwellings', 0x536675, .38, .212, .002), 'apartment'));
    const clear = new Members(g, architecturalGlass(finish('balustrades', 0x7f9eab, .357, .182)));
    const warm = new Members(g, finish('interior shade', 0xdec498, .078, .64, .524));
    const lamps = new Members(g, finish('porch lamps', 0xffd49a, .227, .32, 1.85));
    const leaves = finish('court hedge', 0x4a6244, .055, .85, .021);
    const frame = new Members(g, white);
    const recess = new Members(g, metal);
    const lining = new Members(g, cement);
    const sample = (i: number) => THREE.MathUtils.euclideanModulo(7919 * Math.sin(i * 17.359 + 2.8), 1);

    // A cast slab with its back embedded in the facade. Expose the soffit
    // and the upper surface, which matter at both street and roof level.
    function band(f: Face, batch: Members, l: number, r: number, y: number, h: number, d: number, back: number) {
      sheet(batch, f, y, y + h, l, r, d);
      batch.quad(f(l, y + h, back), f(l, y + h, d), f(r, y + h, d), f(r, y + h, back));
      batch.quad(f(r, y, back), f(r, y, d), f(l, y, d), f(l, y, back));
    }
    function pier(f: Face, m: THREE.Material, x: number, width: number, back: number, out: number,
      y = podium, h = parapet) {
      panel(g, f, [width, h - y, out - back], [x, (y + h) / 2, (out + back) / 2], m);
    }
    function screen(f: Face, x: number, width: number, y: number, d: number) {
      const a = x - width / 2, b = x + width / 2;
      sheet(clear, f, y, y + .948, a, b, d);
      rails.strut(f(a, y + .968, d), f(b, y + .968, d), .062);
      for (const u of [a, b]) {
        sheet(rails, f, y, y + .964, u - .026, u + .026, d + .014);
      }
    }

    // The surveyed slab is 37.7 m wide. The ivory frame deliberately
    // stops before the eastern stack of dark recessed balconies.
    const l = -17.62, r = 13.04;
    pier(south, white, -18.235, 1.23, -1.53, .278, first - .48);
    pier(south, white, 13.55, 1.02, -1.4, .246, first - .48);
    panel(g, south, [32.91, 1.4, 1.774], [-2.395, roof + .7, -.618], white);
    panel(g, south, [32.91, 1.09, 1.78], [-2.395, first + .038, -.61], white);
    // Two full-depth glazed winter gardens interrupt the recessed ribbon.
    // At the frame ends the exposed concrete band narrows substantially.
    const bays: [number, number, number, number][] = [
      [l, -7.79, -1.22, 9], [-7.79, -2.48, -.175, 5], [-2.48, 2.72, -1.189, 5],
      [2.72, 8.11, -.175, 5], [8.11, r, -1.154, 4], [14.04, 18.8, -1.465, 4],
    ];
    let uv = 172;
    for (const [a, b, d, panes] of bays) {
      sheet(windows, south, first, roof, a, b, d, uv, 17, uv + panes, 46);
      uv += panes;
      for (let i = 0; i <= panes; i++) {
        pier(south, rails.material, a + (b - a) * i / panes, .082, d - .056, d + .047, first, roof);
      }
      if (d === -.175) {
        for (const x of [a, b]) pier(south, metal, x, .131, -1.24, .018, first, roof);
      }
    }
    for (const x of [-15.97, -10.27, .19, 10.33, 17.76]) {
      pier(south, cover, x, x > 14 ? .85 : 1.09, -1.51, -.545, podium, roof);
      for (const dx of [-.61, .61]) pier(south, cement, x + dx, .115, -1.49, -.424, podium, roof);
    }
    for (let i = 0; i < 29; i++) {
      const y = first + i * pitch;
      if (i) {
        band(south, frame, l, -7.79, y - .264, .597, .062, -1.251);
        band(south, frame, -7.79, 8.11, y - .264, 1.024, .18, -1.251);
        band(south, frame, 8.11, r, y - .264, .597, .062, -1.251);
        for (const [u, v] of [[-7.79, -.743], [8.11, .743]]) {
          const [d1, d2] = v < 0 ? [.179, -.971] : [-.971, .179];
          frame.quad(south(u, y + .329, d1), south(u, y + .758, d1),
            south(u, y + .758, d2), south(u, y + .329, d2));
          rails.strut(south(u + v, y + .377, -.28), south(u + v, y + 2.781, -.28), .086);
        }
      }
      band(south, recess, 14.04, 18.85, y - .24, .564, -.295, -1.52);
      for (const [x, w] of [[-13.48, 3.5], [-5.125, 5.21], [5.41, 5.29], [15.66, 2.92]]) {
        const centre = x > -8 && x < 9;
        const d = centre ? .085 : x > 14 ? -.437 : -.146;
        const bottom = y + (centre ? .731 : .326);
        screen(south, x, w, bottom, d);
        for (const p of [-1, 1]) {
          const u = x + p * w / 6;
          sheet(rails, south, bottom, bottom + .946, u - .023, u + .023, d + .011);
        }
        if (centre) {
          rails.strut(south(x - w / 2, y + 1.816, -.098), south(x + w / 2, y + 1.816, -.098), .079);
        }
      }
      // A few roller shades sit just inside the balcony railing. The
      // apartment shader handles grouped window lighting across the rest.
      for (const [j, x] of [-13.58, -4.88, -1.42, 5.55, 12.08, 15.6].entries()) {
        const k = i * 6 + j;
        if (sample(k) > .263) continue;
        const d = x > 14 ? -1.37 : Math.abs(x) > 3 && Math.abs(x) < 8 ? -.113 : -1.072;
        const low = y + 1.19 - .34 * Math.sin(4.18 * k);
        sheet(warm, south, low, y + 2.62, x - .8, x + .742, d);
        sheet(recess, south, low, y + 2.614, x + .164, x + .212, d + .021);
        if (sample(k + 641) < .31) {
          sheet(lamps, south, y + 2.255, y + 2.399, x - .533, x - .188, d + .026);
          sheet(rails, south, y + 2.399, y + 2.714, x - .38, x - .341, d + .026);
        }
      }
    }
    pier(south, cement, 18.62, .46, -1.53, -.274, podium, roof);
    band(south, recess, 14.04, 18.85, roof - .33, .68, -.281, -1.48);
    sheet(windows, south, podium, first, -18.7, 18.6, -1.46, 119, 16, 152, 17);
    for (let i = 0; i <= 15; i++) {
      pier(south, metal, -18.58 + i * 2.466, .103, -1.49, -.63, podium, first);
    }

    // From the west bank the end wall dominates. The long blank return
    // is broken by a narrow glazed joint and the dark service balconies.
    function end(f: Face, sign: number) {
      const s = sign;
      const endGlass = (a: number, b: number, d: number, n: number, seed: number) => {
        sheet(windows, f, podium, roof, s > 0 ? a : -b, s > 0 ? b : -a, d, seed, 16, seed + n, 46);
      };
      pier(f, white, s * 3.026, 6.706, -1.86, -.012);
      pier(f, cement, s * -.604, .474, -1.54, -.206);
      endGlass(-1.518, -.81, -.744, 1, s > 0 ? 12 : 86);
      pier(f, metal, s * -1.794, .572, -1.71, -.16, podium, roof + .21);
      pier(f, metal, s * -5.484, .594, -1.74, -.169, podium, roof + .21);
      pier(f, cement, s * -6.064, .65, -1.5, -.49, podium, roof + .28);
      endGlass(-5.245, -1.995, -1.42, 3, s > 0 ? 5 : 78);
      for (const v of [1.07, 3.448, 5.62]) pier(f, cement, s * v, .051, -.054, .012);
      pier(f, metal, s * -.188, .124, -.072, .027, podium, roof + .54);
      pier(f, cement, s * 6.226, .256, -.112, .104, podium, roof + 1.341);
      pier(f, rails.material, s * -3.613, .093, -1.461, -1.327, podium, roof);
      for (let i = 0; i < 30; i++) {
        const y = podium + i * pitch;
        band(f, recess, s * -3.63 - 1.602, s * -3.63 + 1.602, y - .078, .616, -.248, -1.48);
        screen(f, s * -3.63, 3.106, y + .527, -.383);
        band(f, recess, s * -1.16 - .36, s * -1.16 + .36, y + .04, .813, -.408, -.835);
        const a = s * -3.63 - 1.552, b = s * -3.63 + 1.552;
        // The deep bronze pocket has a suspended rail, a side return at
        // each end and a projecting square shelf below the service slit.
        for (const [u, v] of [[a, a + .79], [b, b - .79]]) {
          rails.strut(f(v, y + .509, -.38), f(v, y + 1.495, -.38), .048);
          rails.strut(f(u, y + 1.497, -.368), f(u, y + 1.497, -1.409), .068);
        }
        rails.strut(f(a, y + 2.226, -1.295), f(b, y + 2.226, -1.295), .068);
        band(f, lining, s * -1.16 - .386, s * -1.16 + .386, y + .782, .117, -.303, -.812);
        sheet(lining, f, y + .09, y + .122, s * 3.016 - 3.304, s * 3.016 + 3.304, .009);
        const k = i + 125 * s;
        if (sample(k) < .377) {
          const u = s * -3.63 + Math.sin(3 * i) * .51;
          sheet(warm, f, y + .71, y + 2.55, u - .783, u + .817, -1.376);
          sheet(lamps, f, y + 2.535, y + 2.626, u - .47, u + .604, -.97);
          sheet(recess, f, y + .67, y + 1.208, u - .114, u + .684, -1.344);
          sheet(lining, f, y + 1.197, y + 1.261, u - .174, u + .728, -1.339);
        }
        if (sample(k + 841) < .171)
          sheet(warm, f, y + .932, y + 2.77, s * -1.16 - .215, s * -1.16 + .21, -.701);
      }
      band(f, recess, s * -3.63 - 1.63, s * -3.63 + 1.63, roof - .183, .481, -.172, -1.48);
    }
    end(west, 1);
    end(east, -1);

    // The north elevation has two projecting lift and stair cores and a
    // recessed central gallery. Keep the three roof setbacks open to sky.
    const back: Plan = [
      [-18.85, .05], [-18.85, -12.57], [-16.63, -12.57], [-16.63, -13.17],
      [-10.16, -13.17], [-10.16, -10.19], [-4.56, -10.19], [-4.56, -11.33],
      [4.56, -11.33], [4.56, -10.19], [10.16, -10.19], [10.16, -13.17],
      [16.63, -13.17], [16.63, -12.57], [18.85, -12.57], [18.85, -.32], [13.87, .05],
    ];
    const outlinePlan = back.map(([x, d]) => planPoint(south, x, d));
    g.extrude({ points: outlinePlan }, roof - .2, .464, cement);
    g.extrude({ points: outlinePlan }, -.548, .548 + grade, cement);
    g.extrude({ points: outlinePlan }, podium - .348, .426, cement);
    for (const s of [-1, 1]) {
      pier(north, cement, s * 13.391, 6.502, -2.93, .31, podium, roof + 1.123);
      pier(north, metal, s * 13.78, 2.619, .277, .375, podium, roof + 1.137);
      sheet(windows, north, podium, roof, s * 13.78 - .631, s * 13.78 + .631, .397, 56 + 5 * s, 16, 57 + 5 * s, 46);
      sheet(windows, north, podium, roof, s * 7.34 - 2.85, s * 7.34 + 2.85, -2.722, 63 + 9 * s, 16, 68 + 9 * s, 46);
      pier(north, metal, s * 4.521, .218, -2.786, -1.428, podium, roof + .141);
      sheet(windows, north, podium, roof, s * 17.643 - 1.12, s * 17.643 + 1.12, -.82, 96 + 8 * s, 16, 98 + 8 * s, 46);
      pier(north, metal, s * 18.459, .544, -2.318, -.328, podium, roof + .212);
    }
    sheet(windows, north, podium, roof, -4.58, 4.58, -1.57, 152, 16, 161, 46);
    for (let i = 0; i < 30; i++) {
      const y = podium + i * pitch;
      band(north, recess, -4.61, 4.61, y, .68, -1.395, -1.78);
      for (const s of [-1, 1]) {
        band(north, frame, s * 7.34 - 2.85, s * 7.34 + 2.85, y, .52, -.33, -2.86);
        screen(north, s * 7.34, 5.536, y + .486, -.467);
        band(north, recess, s * 17.63 - 1.092, s * 17.63 + 1.092, y, .63, -.579, -.876);
        const p = s * 13.78;
        band(north, recess, p - .707, p + .707, y + .053, .934, .479, .391);
        for (const x of [s * 6.25, s * 8.31]) {
          sheet(rails, north, y + .474, y + 1.449, x - .031, x + .031, -.434);
          sheet(rails, north, y + .495, y + 2.98, x - .051, x + .051, -2.61);
        }
        if (sample(704 + i + 38 * s) < .216) {
          const u = s * 7.04;
          sheet(warm, north, y + 1, y + 2.54, u - .83, u + .74, -2.64);
          sheet(lamps, north, y + 2.71, y + 2.756, u - .572, u + .57, -2.371);
        }
      }
      for (const u of [-3.1, -1.54, 0, 1.54, 3.1])
        sheet(rails, north, y + .65, y + 2.97, u - .075, u + .075, -1.467);
    }

    // The two broad, unequal ground portals wrap the glazed garden rooms.
    for (const [a, b] of [[-18.84, -7.62], [-3.51, 17.6]]) {
      panel(g, south, [b - a, .885, 2.161], [(a + b) / 2, podium - .282, -.238], white);
      for (const x of [a + .583, b - .583]) pier(south, white, x, 1.166, -1.442, .842, grade, podium - .29);
    }
    for (const [f, w, seed] of [[south, 37.7, 49], [north, 37.7, 130], [west, 12.9, 165], [east, 12.9, 184]] as const) {
      const n = Math.round(w / 1.43);
      sheet(windows, f, grade, podium, -w / 2, w / 2, -1.64, seed, 11, seed + n, 13);
      band(f, recess, -w / 2, w / 2, grade + 3.26, .366, -.43, -1.71);
      for (let j = 0; j <= n; j++) pier(f, rails.material, (j / n - .5) * w, .09, -1.77, -1.385, grade, podium);
    }
    for (const s of [-1, 1]) {
      const x = s * 12.92;
      panel(g, north, [9.24, .364, 3.49], [x, 3.866, .014], metal);
      panel(g, north, [8.97, .168, 3.37], [x, 3.605, .011], cement);
      for (let i = -2; i <= 2; i++) panel(g, north, [.762, .064, .152], [x + i * 1.711, 3.506, 1.055], lamps.material);
      for (const d of [-1, 1]) pier(north, white, x + d * 3.868, .741, -1.725, .864, grade, 3.66);
      panel(g, north, [8.91, .79, 3.82], [x, -.175, .067], cement);
      for (const t of [-1, 1]) {
        const edge = x + t * 1.791;
        pier(north, rails.material, edge, .118, -1.665, -.276, grade, 3.52);
        sheet(clear, north, grade, 3.51, edge - .79, edge + .79, -.361);
        rails.strut(north(x + .155 * t, 1.014, -.174), north(x + .155 * t, 2.372, -.174), .064, 8);
      }
      sheet(warm, north, grade, 3.51, x - 1.784, x + 1.784, -1.566);
      sheet(clear, north, grade, 3.51, x - 1.771, x + 1.771, -.396);
      rails.strut(north(x, grade, -.319), north(x, 3.51, -.319), .099);
      rails.strut(north(x - 1.751, 2.791, -.319), north(x + 1.751, 2.791, -.319), .112);
      // Recessed beds bridge the difference between the pavement and
      // the animation terrain. Keep the low planting on a solid curb.
      const planterX = 5.93 * s + 2.558;
      panel(g, south, [7.34, .874, 1.984], [planterX, -.098, 2.45], cement);
      panel(g, south, [7.14, .117, 1.821], [planterX, .355, 2.45], leaves);
      for (let j = 0; j < 6; j++) {
        const p = south(5.93 * s + j * 1.023, .838, 2.45 + .18 * Math.sin(j * 7.34));
        g.add(new THREE.IcosahedronGeometry(.76, 1).scale(1.177, .687 + .374 * sample(187 + s * 7 + j), 1.083), leaves, p);
      }
    }
    for (const s of [-1, 1]) {
      panel(g, south, [7.66, 2.911, 5.271], [s * 9.36, roof + 1.63, -7.176], metal);
      panel(g, south, [7.97, .166, 5.448], [s * 9.36, roof + 3.117, -7.176], cement);
      panel(g, south, [5.77, 2.116, .186], [s * 9.36, roof + 1.54, -4.481], cover);
      for (const d of [-1, 1]) {
        const x = s * 9.36 + d * 3.64;
        rails.strut(south(x, roof + .1, -2.61), south(x, roof + 3.148, -2.61), .148);
        rails.strut(south(x, roof + 3.148, -2.61), south(x, roof + 3.148, -4.839), .153);
      }
      for (let i = 0; i < 9; i++) {
        const x = s * 9.36 + (i - 4) * .891;
        rails.strut(south(x, roof + 3.109, -2.528), south(x, roof + 3.109, -4.734), .172);
      }
      rails.strut(south(s * 9.36 - 3.76, roof + 3.157, -2.61), south(s * 9.36 + 3.76, roof + 3.157, -2.61), .168);
    }
    // A narrow roof guard connects the two detached service housings.
    for (let i = 1; i < back.length - 2; i++) {
      const [a, b] = back[i], [x, z] = back[i + 1];
      const n = Math.ceil(Math.hypot(a - x, b - z) / 1.68);
      for (let j = 0; j < n; j++) {
        const u = a + j / n * (x - a), d = b + j / n * (z - b);
        rails.strut(south(u, roof + .2, d), south(u, roof + 1.32, d), .074);
      }
      rails.strut(south(a, roof + 1.32, b), south(x, roof + 1.32, z), .091);
    }
    for (const batch of [frame, recess, rails, clear, windows, lamps, warm, lining]) batch.flush();
    return group();
  },
};
