import { yaohuaWharf as berth } from './space-vessel-quays';
import { heritageFinish } from './space-bund-heritage-finish';
import { block, front, length, type Face, type Point } from './space-shanghai-block';
import { axis, box, drum, pane } from './space-shanghai-bund-cssc-kit';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Yaohua high-pile wharf. The yellow four-bar crane and small white
// cabin are visible from both banks. The north roof is from the orthophoto.
// https://finance.sina.com.cn/roll/2025-11-03/doc-infwcqvf5443482.shtml
// https://imagepphcloud.thepaper.cn/pph/image/84/736/444.jpg
// https://www.pudong.gov.cn/zwgk/14482.gkml_ywl_lhlygl/2025/363/349084.html
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/18/107166/219521
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214334/439042
const origin: Point = [-3080, 9640];
const pair = [-1, 1] as const;
const deck = 2.72;
const north = 865188873, cabin = 865188874;

export const bankQ01: ShanghaiSite = {
  key: 'bankQ01', ways: [north, cabin],
  build(lots, material) {
    const { g, finish, group, outline } = block('Yaohua wharf and portal crane', origin, lots, material);
    const local = ([x,z]: Point): Point => [x - origin[0], z - origin[1]];
    const p = berth.map(local), run = length(p[5], p[6]);
    // Face station zero is the north end of the long quay. Positive X
    // follows the rails south and positive depth looks across the river.
    const q = axis(front(p[6], p[5]), -run / 2, 0);
    const concrete = new Members(g, exteriorFinish(finish('Scoured pile caps', 0x88847b, .055, .84, .068), 'cladding'));
    const apron = new Members(g, exteriorFinish(finish('Worn apron', 0x8a7c70, .02, .86, .052), 'court'));
    const dark = new Members(g, finish('Tracks and fenders', 0x2f3534, .51, .47, .061));
    const gold = new Members(g, finish('Yellow enamel', 0xf5b413, .21, .32, .462));
    const oxide = new Members(g, finish('Ochre girder edges', 0xb56b19, .4, .38, .255));
    const lime = new Members(g, exteriorFinish(finish('White service cabin', 0xeeeae0, .038, .65, .148), 'cladding'));
    const glass = new Members(g, heritageFinish(finish('Shaded cabin windows', 0x355363, .28, .19, .244), 'window'));
    const float = new Members(g, finish('Green pontoon', 0x35766e, .22, .52, .084));
    const lamp = new Members(g, finish('Shielded work lights', 0xffdda6, .09, .33, 2.65));
    const foliage = new Members(g, finish('Landing tree', 0x425f34, .015, .89, .061));

    function guard(m: Members, a: Vec3, b: Vec3, n: number, h = 1.03, first = 0) {
      const at = (t: number, dy: number): Vec3 =>
        [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + dy, a[2] + (b[2] - a[2]) * t];
      for (const dy of [h * .5, h]) m.strut(at(0, dy), at(1, dy), .064);
      for (let j = first; j <= n; j++) m.strut(at(j / n, 0), at(j / n, h), .077);
    }

    // Tie the quay to the western edge of the existing two metre footway
    // (OSM 1038601338, world y = -.64), leaving the path mesh untouched.
    function embankment(a: Point, b: Point, landing: boolean) {
      const road = [[-3107.5,9418.9], [-3044.2,9637.9], [-3029.5,9699.9],
        [-3028.9,9731.2], [-3014.9,9788.6], [-3003.5,9833.9]];
      const section = (t: number, f: number, h: number): Vec3 => {
        const x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t;
        const south = z + origin[1], i = road.findIndex(v => v[1] >= south);
        const [u, v] = road[i - 1], [r, s] = road[i];
        const edge = u + (r - u) * (south - v) / (s - v) - origin[0] - .965;
        return [x + f * (edge - x), h, z];
      };
      const grade = .012, high = landing ? deck : 2.655;
      const bankStrip = (l: number, r: number) => {
        const a = section(l, 0, high), b = section(r, 0, high);
        const c = section(r, 1, grade), d = section(l, 1, grade);
        foliage.quad(a, b, c, d);
      };
      if (!landing) {
        let t = 0;
        for (const [, z] of road) {
          const at = (z - origin[1] - a[1]) / (b[1] - a[1]);
          if (at <= 0 || at >= 1) continue;
          bankStrip(t, at);
          t = at;
        }
        bankStrip(t, 1);
        return;
      }
      const half = 1.93 / length(a, b), l = .5 - half, r = .5 + half;
      bankStrip(0, l);
      bankStrip(r, 1);
      const count = 15;
      for (let step = 0; step < count; step++) {
        const u = step / count, v = (step + 1) / count;
        const h = high - (high - grade) * u, low = high - (high - grade) * v;
        const left = section(l, u, h), right = section(r, u, h);
        const farL = section(l, v, h), farR = section(r, v, h);
        const footL = section(l, v, low), footR = section(r, v, low);
        apron.quad(left, right, farR, farL);
        concrete.quad(farL, farR, footR, footL);
        concrete.triangle(left, farL, footL);
        concrete.triangle(right, footR, farR);
      }
      for (const t of [l, r]) guard(dark, section(t, 0, high), section(t, 1, grade), 3);
    }

    function pilings() {
      // The block datum is -0.65. The single runtime river is at -0.5,
      // hence 0.15 locally. Leave water visible below each cross-head.
      g.extrude({ points: p }, deck - .46, .46, apron.material);
      const support = (x: number, z: number, width: number) => {
        box(concrete, q, x, .41, z, width, 2.97, width);
        box(dark, q, x, .19, z, width + .045, .43, width + .045);
      };
      for (let j = 0; j < 37; j++) {
        const x = 1.28 + j * (run - 2.56) / 36, depth = 13.13 + j * .054;
        box(concrete, q, x, deck - .69, -depth / 2, .82, .52, depth - .06);
        for (const d of [1.03, depth / 2, depth - .94]) support(x, -d, .72);
        if (j % 3 !== 2) {
          box(dark, q, x, 1.31, .123, .77, 2.1, .35);
          box(concrete, q, x, 1.62, -.33, .64, 1.42, .86);
        }
      }
      // The wider square landing and its covered connecting bay.
      for (let i = 0; i < 8; i++) {
        const x = -44.4 + 5.96 * i, d = i < 4 ? 26.5 : 15.69;
        const outside = i < 4 ? -1.15 + i * .18 : 2.23;
        box(concrete, q, x, deck - .69, -(outside + d) / 2, .79, .52, d - outside);
        for (let v = outside + .64; v < d; v += 5.14) support(x, -v, .67);
      }
      // Match the skew southern access bridge. Each bearing sits below
      // the surveyed deck, including the short shore-side connections.
      for (const [a, b, n, width] of [[7, 8, 6, 12.4], [28, 29, 2, 7.38], [24, 25, 4, 8.21], [14, 15, 2, 7.61]]) {
        const span = length(p[a], p[b]), face = front(p[b], p[a]);
        for (let i = 0; i < n; i++) {
          const u = ((i + .5) / n - .5) * span;
          // The south end narrows into a triangle at the river wall.
          const d = a === 7 ? Math.min(width, (span / 2 - u) * .435) : width;
          const depth = a === 24 && (i === 1 || i === 2) ? d + 6.03 : d;
          box(concrete, face, u, deck - .67, -depth / 2, .74, .48, depth - .42);
          const posts = depth < 3 ? [depth / 2] : depth > 10 ? [.98, depth / 2, depth - .98] : [.98, depth - .98];
          for (const v of posts) box(concrete, face, u, .42, -v, .72, 2.96, .72);
        }
      }
      const bank = [p[0], p[33], p[30], p[29], p[24], p[23], local([-3050.6,9634.2]),
        local([-3034.3,9708.4]), local([-3038.5,9718.2]), p[14], p[13], p[9], p[8]];
      for (let j = 1; j < bank.length; j++) {
        const a = bank[j - 1], b = bank[j], wall = front(b, a), w = length(a, b);
        const landing = [1, 3, 5, 10, 12].includes(j);
        box(concrete, wall, 0, .73, .27, w + .11, 3.92, .59);
        embankment(a, b, landing);
        if (landing) continue;
        box(lime, wall, 0, 2.84, .31, w, .29, .68);
        box(dark, wall, 0, .26, .58, w, .41, .077);
        const lights = Math.ceil(w / 23);
        for (let i = 0; i < lights; i++) {
          const x = w * ((i + .5) / lights - .5);
          box(lamp, wall, x, 2.46, .582, 1.44, .14, .12);
          // Black cylindrical path lamps like the one by the old crane.
          if (w < 12 || (i + j) % 3 === 1) continue;
          drum(dark, wall, x, -.32, .15, 6.48, .123, .083, 7);
          drum(dark, wall, x, -.32, 6.46, 6.61, .15, .32, 8);
          drum(lamp, wall, x, -.32, 6.61, 6.89, .302, .318, 8);
          drum(dark, wall, x, -.32, 6.89, 7.04, .362, .1, 8);
        }
      }
      // Surviving steel rails, track stops and mooring heads. Keep the
      // old working edge bare except at the landings, as in the aerial.
      for (const z of [-1.65, -11.95]) {
        box(dark, q, run / 2, deck + .032, z, run - 2.52, .064, .22);
        for (const x of [1.36, run - 1.36]) box(oxide, q, x, deck + .25, z, .31, .46, .47);
      }
      for (const x of [3.1, 23.4, 46.7, 68.3, 102.6, 125.7, 152.2, 173.3, 202.9, 225.4]) {
        drum(dark, q, x, -.64, deck, deck + .43, .24, .19, 7);
        drum(dark, q, x, -.64, deck + .43, deck + .56, .33, .31, 8);
      }
      const posts = new Set<number>();
      for (const [a,b] of [[0,1], [1,2], [7,8], [9,10], [11,12], [12,13], [14,15]]) {
        const v = (j: number): Vec3 => [p[j][0], deck, p[j][1]];
        guard(dark, v(a), v(b), Math.ceil(length(p[a], p[b]) / 2.81), 1.03, posts.has(a) ? 1 : 0);
        posts.add(b);
      }
    }

    function pontoon() {
      // Only the green landing stage seen in the survey is fixed here.
      // The launch alongside it belongs to the river's moving traffic.
      const top = .94;
      box(float, q, 43.6, .37, 3.02, 35.6, 1.09, 4.56);
      box(dark, q, 43.6, .34, 5.31, 35.57, .23, .22);
      box(float, q, 43.6, .925, 3.02, 35.64, .041, 4.66);
      for (let j = 0; j < 7; j++) {
        const x = 26.95 + j * 5.56;
        box(dark, q, x, .48, 5.42, .73, .81, .28);
        drum(concrete, q, x, 4.71, top, top + .29, .163, .185, 6);
      }
      for (const x of [28.2, 59.3]) {
        drum(dark, q, x, .97, -.92, deck + .14, .26, .21, 9);
        drum(lime, q, x, .97, deck + .14, deck + .42, .215, .21, 9);
        drum(float, q, x, .97, .76, 1.26, .39, .39, 9);
      }
      const slope = (u: number, y: number, z: number) =>
        q(42.18 + 7.4 * u, deck + .08 + (top - deck) * u + y, .724 + 2.21 * u + z);
      concrete.quad(slope(0, 0, 1.04), slope(1, 0, 1.04), slope(1, 0, -1.04), slope(0, 0, -1.04));
      for (const sign of pair) {
        dark.strut(slope(0, -.06, sign), slope(1, -.06, sign), .18);
        guard(float, slope(0, 0, sign), slope(1, 0, sign), 5);
      }
      box(concrete, q, 42.1, deck - .036, .53, .69, .238, 2.54);
    }

    function buildings() {
      const shed = outline(north), n = front(shed[3], shed[0]);
      const w = length(shed[3], shed[0]), d = length(shed[0], shed[1]);
      const roof = deck + 3.44;
      box(concrete, n, 0, deck + .24, -d / 2, w, .48, d);
      box(apron, n, 0, roof - .17, -d / 2, w + .19, .34, d + .3);
      // The overhead image has a narrow bright cap on a darker roof.
      box(lime, n, 0, roof + .067, -d * .52, w - .42, .15, 1.73);
      for (let j = 0; j <= 8; j++) {
        const x = (w - .42) * (j / 8 - .5);
        for (const z of [-.2, .2 - d]) box(concrete, n, x, deck + 1.7, z, .39, 2.96, .38);
        if (j === 8) continue;
        const u = x + (w - .42) / 16;
        box(dark, n, u, deck + 1.82, -d / 2, (w - .42) / 8 - .03, 2.72, d - 1.77);
        pane(glass, n, u - .91, u + .91, deck + 1.24, deck + 2.79, -.84);
        box(concrete, n, u, deck + 2.02, -.787, .083, 1.59, .11);
        box(oxide, n, u, deck + 1.21, -.78, 1.94, .12, .32);
        if (j % 3 === 1) {
          box(dark, n, u, roof - .395, -.31, 1.38, .15, .24);
          box(lamp, n, u, roof - .52, -.31, 1.25, .13, .19);
        }
      }
      for (const sign of pair) box(concrete, n, sign * (w / 2 - .11), deck + 1.72, -d / 2, .22, 2.87, d);
      const room = outline(cabin), face = front(room[0], room[1]);
      const span = length(room[0], room[1]), deep = length(room[1], room[2]);
      box(lime, face, 0, deck + 2.93, -deep / 2, span, 4.38, deep);
      box(dark, face, 0, deck + 5.22, -deep / 2, span + .18, .24, deep + .14);
      for (const sign of pair) {
        const side = axis(face, sign * span / 2, -deep / 2, -sign * Math.PI / 2);
        const end = axis(face, 0, sign > 0 ? 0 : -deep, sign > 0 ? 0 : Math.PI);
        for (const x of [-4.52, -.07, 4.52]) box(concrete, side, x, deck + .48, -.36, .54, .97, .57);
        if (sign < 0) {
          // The cabin sits on the spur. Open the door towards the bridge
          // rather than over the basin on the opposite side.
          box(dark, side, -2.88, deck + 1.99, .045, 1.46, 2.53, .15);
          box(apron, side, -2.88, deck + 1.96, .137, 1.27, 2.41, .062);
          pane(glass, side, -3.34, -2.42, deck + 2.22, deck + 3.06, .185);
          box(lime, side, -2.88, deck + 3.46, .52, 1.96, .12, 1.23);
          box(lamp, side, -2.88, deck + 3.35, .46, 1.09, .105, .17);
          for (let i = 0; i < 5; i++) {
            const height = .75 - i * .15;
            box(concrete, side, -2.88, deck + height / 2, i * .31 + .16, 1.83, height, .314);
          }
          for (const x of [-3.72, -2.04]) guard(dark, side(x, deck + .75, .2), side(x, deck, 1.74), 2, .89);
        }
        for (const wall of [side, end]) {
          const size = wall === end ? span : deep, count = wall === end ? 2 : 4;
          box(lime, wall, 0, deck + 5.39, -.036, size, .49, .17);
          for (let j = 0; j < count; j++) {
            if (wall === side && sign < 0 && j === 0) continue;
            const x = (j - (count - 1) / 2) * 2.14;
            box(dark, wall, x, deck + 3.31, .031, 1.13, 1.33, .12);
            pane(glass, wall, x - .478, x + .478, deck + 2.74, deck + 3.88, .121);
            box(lime, wall, x, deck + 2.59, .12, 1.28, .098, .35);
            box(dark, wall, x, deck + 3.58, .142, 1.038, .061, .07);
          }
        }
      }
    }

    // A four-foot portal on two rails. The trunnion spacing, arm lengths
    // and approximately 42 m folded height are scaled from the photographs.
    function crane() {
      const base = axis(q, 87.48, -6.8, 0, deck + .066);
      const pivot = axis(base, 0, 0, .148);
      // A tapered plate girder, with different enamel on the two webs.
      type Station = [x: number, y: number, z: number, width: number, depth: number];
      function tapered(f: Face, bottom: Station, middle: Station, top: Station) {
        const ring = ([x,y,z,u,v]: Station) => [
          f(x - u/2,y,z - v/2), f(x + u/2,y,z - v/2), f(x + u/2,y,z + v/2), f(x - u/2,y,z + v/2),
        ];
        const lo = ring(bottom), mid = ring(middle), hi = ring(top);
        for (const [a, b] of [[lo, mid], [mid, hi]]) {
          for (let j = 0; j < 4; j++) {
            const k = (j + 1) % 4;
            (j === 3 ? oxide : gold).quad(a[j], b[j], b[k], a[k]);
          }
        }
        gold.quad(hi[0], hi[3], hi[2], hi[1]);
        oxide.quad(lo[0], lo[1], lo[2], lo[3]);
      }
      function axle(f: Face, x: number, y: number, z: number, w: number, r: number) {
        dark.strut(f(x, y, z - w/2), f(x, y, z + w/2), r * 2, 10);
        for (const s of pair) {
          const cap = (angle: number, radius: number) =>
            f(x + Math.cos(angle) * radius, y + s * Math.sin(angle) * radius, z + w/2 * s);
          for (let i = 0; i < 10; i++) {
            const a = i * Math.PI / 5, b = (i + 1) * Math.PI / 5;
            gold.triangle(cap(0, 0), cap(a, r * .58), cap(b, r * .58));
            oxide.quad(cap(a, r * .58), cap(a, r), cap(b, r), cap(b, r * .58));
          }
        }
      }
      for (const s of pair) {
        for (const t of pair) {
          const x = s * 5.04, z = t * 5.15;
          for (const side of pair) axle(base, x + side * .91, .54, z, .72, .54);
          box(gold, base, x, 1.03, z, 3.34, .48, 1.04);
          box(oxide, base, x, 1.35, z, 1.74, .19, 1.09);
          tapered(base, [x,1.4,z,1.43,1.36], [s * 3.57,6.23,t * 3.42,1.15,1.17], [s * 1.67,11.36,t * 1.56,.95,1.07]);
          gold.strut(base(s * 4.57, 3.05, t * 4.55), base(s * 1.23, 6.55, t * 3.4), .42, 4, .63);
          gold.strut(base(s * 4.57, 3.05, t * 4.55), base(s * 3.51, 6.55, t * 1.18), .42, 4, .63);
          box(oxide, base, x, 2.11, z, 1.55, .22, 1.58);
          box(lamp, base, s * 3.6, 5.82, t * 4.02, .34, .19, .27);
        }
        box(gold, base, 0, 6.38, s * 3.43, 8.3, 1.02, .85);
        box(gold, base, s * 3.43, 6.38, 0, .85, 1.02, 8.3);
        box(oxide, base, 0, 6.83, s * 3.43, 8.41, .18, .94);
      }
      drum(oxide, base, 0, 0, 10.61, 11.42, 2.55, 3.75, 18);
      drum(dark, base, 0, 0, 11.42, 11.99, 3.71, 3.71, 18);
      drum(gold, base, 0, 0, 11.99, 12.8, 3.91, 4.22, 18);
      box(oxide, pivot, -.96, 13.14, 0, 12.24, .73, 8.55);
      box(gold, pivot, -2.9, 15.54, 0, 7.57, 4.28, 6.22);
      box(oxide, pivot, -2.9, 17.75, 0, 7.86, .24, 6.38);
      box(gold, pivot, -6.21, 18.68, 0, 3.48, 1.68, 6.74);
      // Louvered machinery access at the rear, plus the roof ladder and
      // safety rails. Keep the silhouette of the projecting counterweight.
      const rear = axis(pivot, -6.69, 0, Math.PI / 2);
      box(oxide, rear, .59, 15.26, 0, 2.92, 3.54, .12);
      for (const sign of pair) {
        const u = .59 + sign * .68;
        box(gold, rear, u, 15.22, .075, 1.26, 3.47, .083);
        box(dark, rear, u, 16.17, .113, 1.13, 1.12, .042);
        for (let i = 0; i < 6; i++) box(oxide, rear, u, 15.68 + .18 * i, .161, 1.17, .077, .185);
      }
      const ladder = axis(pivot, -.45, -3.35, Math.PI);
      for (const sign of pair) box(gold, ladder, sign * .39, 16.26, 0, .077, 5.52, .078);
      for (let i = 0; i < 14; i++) oxide.strut(ladder(-.39,13.76 + i * .318), ladder(.39,13.76 + i * .318), .057);
      for (const y of [13.86, 17.68]) {
        for (const sign of pair) oxide.strut(ladder(sign * .39,y), ladder(sign * .39,y,-.34), .067);
      }
      box(oxide, pivot, -2.86, 18.07, .41, 1.85, .41, 2.42);
      for (let i = 0; i < 6; i++) box(gold, pivot, -3.6 + i * .299, 18.32, .41, .17, .12, 2.49);
      for (const s of pair) {
        const side = axis(pivot, -2.86, s * 3.13, s > 0 ? 0 : Math.PI);
        for (const x of [-2.36, -.46, 1.7]) {
          box(oxide, side, x, 15.67, .02, 1.36, 1.52, .15);
          pane(glass, side, x - .59, x + .59, 15.01, 16.3, .11);
          box(gold, side, x, 15.65, .164, .085, 1.41, .09);
        }
        guard(gold, pivot(-6.89,13.5,s * 4.14), pivot(4.95,13.5,s * 4.14), 7);
        guard(gold, pivot(-4.46,17.86,s * 3.07), pivot(s < 0 ? -.9 : .83,17.86,s * 3.07), 3, .87);
        guard(gold, pivot(s > 0 ? 4.95 : -6.89,13.5,-4), pivot(s > 0 ? 4.95 : -6.89,13.5,4), 5);
        box(gold, pivot, 3.62, 14.12, s * 1.74, 2.61, 1.46, 1.32);
        box(lamp, pivot, -.98, 12.74, s * 4.12, 3.4, .15, .18);
      }
      // Access stair rising towards the central ring, away from the track.
      const stair = (v: number, z: number, y = 0) => base(-4.82 + 6.71 * v, .28 + 10.88 * v + y, z);
      for (const side of pair) {
        dark.strut(stair(0, side * .61), stair(1, side * .61), .16);
        guard(gold, stair(0, side * .61), stair(1, side * .61), 8);
      }
      for (let i = 0; i < 37; i++) {
        const v = (i + .5) / 37;
        oxide.strut(stair(v, -.61), stair(v, .61), .215, 4, .087);
      }
      const cab = axis(pivot, 3.55, 2.78);
      box(gold, cab, 0, 14.95, 0, 2.66, 1.61, 1.94);
      box(dark, cab, 0, 16.64, 0, 2.68, 1.84, 1.89);
      box(gold, cab, 0, 17.65, 0, 2.99, .26, 2.27);
      for (const s of pair) {
        const side = axis(cab, 0, s * .96, s > 0 ? 0 : Math.PI);
        for (const j of pair) pane(glass, side, j * .64 - .58, j * .64 + .58, 15.79, 17.41);
        box(gold, side, 0, 16.65, .01, .084, 1.82, .083);
      }
      // The main box boom rises steeply on the downriver side. Twin
      // back links reach a higher knuckle and a short descending nose.
      tapered(pivot, [3.47,14.69,0,2.49,3.33], [8.62,32.4,0,1.89,1.98], [11.04,39.97,0,1.32,1.21]);
      for (const s of pair) {
        const heel = pivot(-6.72, 19.28, 2.67 * s), hinge = pivot(8.46, 42.07, s * .68);
        gold.strut(heel, hinge, .55, 4, .46);
        gold.strut(hinge, pivot(13.66, 41.21, s * .57), .4);
        gold.strut(hinge, pivot(11.04, 39.97, s * .53), .44);
        gold.strut(pivot(13.66, 41.21, s * .57), pivot(11.04, 39.97, s * .53), .38);
        gold.strut(pivot(13.66, 41.21, s * .57), pivot(19.36, 32.93, s * .36), .34);
        dark.strut(pivot(-5.92, 18.94, s * 2.59), pivot(10.7, 39.97, s * .64), .071);
        gold.strut(pivot(11.04, 39.97, s * .53), pivot(19.36, 32.93, s * .36), .58, 4, .44);
        for (let j = 0; j <= 4; j++) {
          const t = j / 5, next = (j + 1) / 5;
          const at = (r: number, upper: boolean) => pivot(
            (upper ? 13.66 : 11.04) * (1 - r) + 19.36 * r,
            (upper ? 41.21 : 39.97) * (1 - r) + 32.93 * r, s * (.53 - .17 * r));
          oxide.strut(at(t, j % 2 === 0), at(next, j % 2 === 1), .128);
        }
      }
      for (let i = 0; i < 7; i++) {
        const z = (v: number) => (2.67 - 1.99 * v) * (i % 2 ? 1 : -1);
        const point = (v: number, s: number) => pivot(-6.72 + 15.18 * v, 19.28 + 22.79 * v, z(v) * s);
        const a = i / 7, b = (i + 1) / 7;
        gold.strut(point(a, 1), point(a, -1), .179);
        oxide.strut(point(a, 1), point(b, -1), .123);
      }
      axle(pivot, 3.47, 14.69, 0, 4.31, .95);
      axle(pivot, 8.46, 42.07, 0, 1.78, .53);
      axle(pivot, 11.04, 39.97, 0, 1.68, .58);
      axle(pivot, 13.66, 41.21, 0, 1.51, .38);
      axle(pivot, 19.36, 32.93, 0, 1.19, .41);
    }

    function landingTree() {
      // The clump at the southern spur breaks the long horizontal apron.
      const x = 177.5, z = -15.87;
      drum(concrete, q, x, z, deck, deck + .38, 2.55, 2.62, 10);
      for (let i = 0; i < 3; i++) {
        const u = x + 1.38 * Math.sin(i * 2.1), d = z + 1.36 * Math.cos(i * 2.1);
        const y = deck + 7.62 + i * 1.02;
        drum(apron, q, u, d, deck + .38, y - 1.04, .28, .16, 6);
        for (let j = 0; j < 5; j++) {
          const a = Math.PI * .5 * j + i, r = j === 4 ? 0 : 2;
          const cx = u + r * Math.cos(a), cz = d + r * Math.sin(a);
          const cy = y + (j === 4 ? 1.75 : Math.cos(a * 3) * .84);
          drum(foliage, q, cx, cz, cy - 3.3, cy, .55, 2.74, 7, true, false);
          drum(foliage, q, cx, cz, cy, cy + 2.26, 2.74, .61, 7);
        }
      }
    }
    pilings();
    buildings();
    pontoon();
    crane();
    landingTree();
    for (const m of [concrete, apron, dark, gold, oxide, lime, glass, float, lamp, foliage]) m.flush();
    return group();
  },
};
