import * as THREE from 'three';
import { block, front, length, localFace, onFace, panel, planPoint, type Face, type Plan, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// China Welfare Institute Kindergarten, 281 Pingjiaqiao Road, Qiantan 49-02.
// District map p.3 https://www.pudong.gov.cn/zwgk/14475.gkml_ywl_cxjsgl/2022/286/29437/1b6251cadaa84ab5a6d07cfa6afec884.pdf
// Roof plan (north points left) https://www.sohu.com/a/878903091_121124337
// Street portal and courtyard https://www.sohu.com/a/455180321_120621287
// The OSM way gives the classroom wings. The plan also shows a one-storey
// east link across the open end of the C. Heights and window pitches estimated.
const way = 1332566578;

export const bankF03: ShanghaiSite = {
  key: 'bankF03',
  ways: [way],
  build(lots, material) {
    const { g, outline, finish, group } = block('Qiantan CWI Kindergarten', [-2443, 11520], lots, material);
    const p = outline(way);
    const stone = exteriorFinish(finish('ivory limestone', 0xe1d9ca, .04, .77, .047), 'ashlar');
    const graphite = finish('graphite mullions', 0x344044, .53, .33, .031);
    const zinc = finish('folded zinc', 0x637179, .54, .49, .038);
    const glass = curtain(finish('recessed classroom glazing', 0x658697, .34, .22, .001), 'entrance');
    const mint = finish('celadon reveals', 0x60b69e, .24, .32, .09);
    const yellow = finish('lemon laminated panels', 0xf1cd42, .13, .33, .12);
    const rose = finish('berry laminated panels', 0xb93f60, .13, .33, .12);
    const light = finish('sheltered soffit lights', 0xffdd9c, .08, .43, .93);
    const turf = exteriorFinish(finish('court turf', 0x76915b, .01, .93, .027), 'terrace');
    const frame = new Members(g, graphite);
    const glazing = new Members(g, glass);
    const trim = new Members(g, mint);
    const ashlar = new Members(g, stone);
    const mosaic = [trim, new Members(g, yellow), new Members(g, rose)];
    // Nodes 6 and 7 are the street wall. Anchor the campus axes to that
    // edge so the wings, entrance and gallery share a single survey datum.
    const axis = Math.atan2(p[6][0] - p[7][0], p[7][1] - p[6][1]);
    const site = localFace(...p[6], axis);
    const at = (x: number, z: number, turn = 0) => localFace(...planPoint(site, x, z), axis + turn);
    const west = Math.PI / 2;
    const slab = .09, pitch = 3.72, eave = slab + pitch * 3;
    // The block origin is at -0.65 m, the city's paved plane at -1.00 m.
    const grade = -.46;
    g.extrude({ points: p }, grade, slab - grade, stone);

    // Each pane uses its own integer UV column. Keep adjacent classrooms
    // together, but offset the curtains, light levels and blind positions.
    let column = 0;
    function windows(f: Face, width: number, low: number, high: number, out: number, bays: number, level: number) {
      const half = width / 2;
      glazing.quad(f(half, low, out), f(half, high, out), f(-half, high, out), f(-half, low, out),
        column + bays, level, column, level + 1);
      column += bays + 2;
      for (let i = 0; i <= bays; i++) {
        const u = -half + i * width / bays;
        frame.strut(f(u, low, out + .04), f(u, high, out + .04), i % 3 ? .063 : .109);
      }
      for (const y of [low, high - .53, high]) {
        frame.strut(f(-half, y, out + .05), f(half, y, out + .05), .091);
      }
    }

    function prism(f: Face, section: Plan, back: number, depth: number, m: THREE.Material) {
      const shape = new THREE.Shape(section.map(([a, b]) => new THREE.Vector2(a, b)));
      const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
      onFace(g, f, geo.translate(0, 0, back), m);
    }

    function roof(f: Face, width: number, depth: number, rise: number, offset: number) {
      const half = width / 2, ridge = eave + rise;
      prism(f, [[-half, eave], [0, ridge], [half, eave], [half, eave + .13], [0, ridge + .13], [-half, eave + .13]],
        -depth - .09, depth + .18, zinc);
      frame.strut(f(0, ridge + .15, -depth - .1), f(0, ridge + .15, .1), .14);
      for (const sign of [-1, 1]) {
        const x = sign * half;
        frame.strut(f(x, eave + .06, -depth - .12), f(x, eave + .06, .12), .19);
        for (const d of [-depth - .1, .1]) frame.strut(f(0, ridge + .07, d), f(x, eave + .07, d), .15);
        // Raised rooflights follow the pitch. One sits forward of the ridge
        // centre on each side, as in the published plan.
        const u = x * .47, d = -depth * (.5 + sign * offset);
        const slope = -Math.atan(rise / x);
        for (const [w, h, t, y, m] of [[1.53, .19, 1.42, .212, graphite], [1.29, .09, 1.19, .339, glass]] as const) {
          const geo = new THREE.BoxGeometry(w, h, t).rotateZ(slope).translate(u, ridge - .47 * rise + y, d);
          onFace(g, f, geo, m);
        }
        frame.strut(f(u, ridge - .47 * rise + .394, d - .64), f(u, ridge - .47 * rise + .394, d + .64), .052);
      }
    }

    function schoolFront(f: Face, width: number, rise: number, entry: boolean) {
      const a = width / 2 - .86;
      const height = eave - .62;
      const peak = height + rise * a / (width / 2);
      const count = Math.round(2 * a / 1.42);
      for (let level = 0; level < 3; level++) {
        const y = slab + level * pitch;
        const low = y + (!level && entry ? .045 : .48);
        const high = y + pitch - .58;
        windows(f, 2 * a, low, high, .046, count, level);
        panel(g, f, [2 * a, .525, .175], [0, high + .283, .104], graphite);
        // Stagger ivory panels and shallow projecting window casements.
        for (let i = 0; i < count; i += 3) {
          const stride = 2 * a / count, u = -a + (i + .5) * stride;
          if (i + 1 < count) panel(g, f, [stride * 1.94, .423, .053], [u + stride / 2, high + .286, .21], stone);
          if (level && entry && i + 1 < count) {
            const l = u - stride * .45, r = u + stride * .45;
            frame.chain([f(l, low, .18), f(l, high - .53, .18), f(r, high - .53, .18), f(r, low, .18)], .092);
            panel(g, f, [stride, .088, .37], [u, low, .19], mint);
            if ((column + i + level) % 4 === 0) {
              const leaf = [f(r, low + .04, .54), f(r, high - .54, .19),
                f(l, high - .54, .19), f(l, low + .04, .54)];
              glazing.quad(leaf[0], leaf[1], leaf[2], leaf[3], column, level, column - 1, level + 1);
              frame.chain(leaf, .074, 4, true);
            }
          }
        }
      }
      // The pale stone gable wraps both the celadon reveal and a triangular
      // clerestory. Leave the two slopes distinct even at the shorter ends.
      frame.triangle(f(-a, height, .237), f(a, height, .237), f(0, peak, .237));
      for (const side of [-1, 1]) {
        const x = a * side;
        trim.strut(f(x, slab, .242), f(x, height, .242), .22);
        trim.strut(f(x, height, .242), f(0, peak, .242), .232);
        panel(g, f, [.752, eave - slab, .49], [x + side * .477, (slab + eave) / 2, .205], stone);
        const left = Math.min(0, x + .85 * side), right = Math.max(0, x + .85 * side);
        const top = (v: number) => eave + rise * (1 - Math.abs(2 * v / width));
        prism(f, [[left, top(left) - .646], [right, top(right) - .646], [right, top(right)], [left, top(left)]], 0, .44, stone);
      }
    }

    function schoolWing(a: Point, b: Point, depth: number, index: number) {
      const f = front(b, a), w = length(a, b), half = w / 2;
      const rise = w * .166;
      prism(f, [[-half, grade], [half, grade], [half, eave], [0, eave + rise], [-half, eave]], -depth, depth, stone);
      roof(f, w, depth, rise, index % 2 ? .145 : -.135);
      schoolFront(f, w, rise, index < 3);
      const reverse: Face = (u, y, d = 0) => f(-u, y, -depth - d);
      schoolFront(reverse, w, rise, index >= 3);
      // Only the free end walls get side lights. The inner flanks are joined
      // at the shorter, flat-roofed stairs between classroom blocks.
      for (const sign of index === 0 ? [-1, 1] : index === 3 ? [-1] : index === 2 || index === 5 ? [1] : []) {
        const side: Face = (u, y, d = 0) => f(sign * (half + d), y, -depth / 2 - sign * u);
        for (let level = 0; level < 3; level++) {
          const y = slab + pitch * level;
          windows(side, depth - 3.1, y + .88, y + 3.01, .045, 8, level);
          panel(g, side, [depth - 2.6, .157, .39], [0, y + .816, .138], stone);
          panel(g, side, [depth - 2.6, .09, .278], [0, y + 3.052, .094], zinc);
        }
      }
    }
    const point = (x: number, z: number) => planPoint(site, x, z);
    schoolWing(p[6], point(0, 13.8), 13.85, 0);
    schoolWing(p[0], p[1], 17.1, 1);
    schoolWing(p[1], p[2], length(p[2], p[3]), 2);
    schoolWing(p[8], p[9], 15.1, 3);
    schoolWing(point(17.2, 65.08), p[10], 17.6, 4);
    schoolWing(p[10], p[11], length(p[11], p[12]), 5);

    // Flat landing roofs step down between the seven pitched roofs.
    for (const [x, z, w, d] of [[14.3, 7.85, 4.36, 14.2], [9.3, 14.7, 8.3, 3.2],
      [31.6, 8.39, 6, 14.34], [8.8, 46.9, 9.14, 6.52], [15.1, 55.14, 5.68, 13.9], [31.7, 56.4, 6.95, 13.9]]) {
      panel(g, site, [w, 10.64 - grade, d], [x, (10.64 + grade) / 2, z], graphite);
      panel(g, site, [w + .14, .26, d + .14], [x, 10.77, z], zinc);
    }

    // Pingjiaqiao Road. A full-width gap in the ground storey continues
    // under the glazed bridge and opens straight onto the lawn.
    const spine = at(6.52, 45.2);
    const span = 29.4, halfWidth = 6.52;
    prism(spine, [[-halfWidth, eave], [halfWidth, eave], [0, eave + 1.44]], -span, span, stone);
    roof(spine, 2 * halfWidth, span, 1.44, .245);
    const opening = 7.4, bridge = 3.22;
    const portal = at(0, 30.5, west);
    for (const end of [-1, 1]) {
      const width = (span - opening) / 2, u = end * (width + opening) / 2;
      panel(g, portal, [width, eave - grade, 13.04], [u, (eave + grade) / 2, -6.52], stone);
      const lining: Face = (x, y, d = 0) => portal(end * (opening / 2 - d), y, end * x - 6.52);
      windows(lining, 12.84, .14, 3.16, .024, 9, 0);
      for (const d of [-1.05, -4.62, -8.07, -11.55]) {
        panel(g, portal, [.28, bridge, .31], [end * 3.55, bridge / 2, d], zinc);
        panel(g, portal, [.125, .05, 1.57], [end * 2.53, bridge - .046, d], light);
      }
    }
    panel(g, portal, [opening, eave - bridge, 13.04], [0, (eave + bridge) / 2, -6.52], stone);
    panel(g, portal, [opening - .02, .145, 19.25], [0, .038, -5.64], zinc);
    panel(g, portal, [18.06, .531, 4.18], [0, grade + .2655, 2.06], stone);
    for (const outside of [true, false]) {
      const wall: Face = outside ? portal : (u, y, d = 0) => portal(-u, y, -13.04 - d);
      for (const sign of [-1, 1]) {
        const row: Face = (u, y, d = 0) => wall(sign * 9.37 + u, y, d);
        for (let level = 0; level < 3; level++) {
          if (outside && sign < 0 && level === 2) continue;
          const low = slab + level * pitch + (level ? .43 : .07);
          windows(row, 8.59, low, slab + (level + 1) * pitch - .42, .059, 6, level);
          panel(g, row, [8.98, .144, .45], [0, low - .07, .162], zinc);
        }
      }
      windows(wall, opening, bridge + .51, 6.52, .074, 5, 1);
      panel(g, wall, [opening, .585, .235], [0, bridge + .294, .135], graphite);
      if (!outside) windows(wall, opening, 8.08, 10.51, .04, 5, 2);
      const arch = (h: number, t: number, m: THREE.Material, d: number) => {
        const shoulder = 6.66, crown = 8.31;
        prism(wall, [[-h, slab], [-h, shoulder], [0, crown], [h, shoulder], [h, slab],
          [h + t, slab], [h + t, shoulder + t * .62], [0, crown + t], [-h - t, shoulder + t * .62], [-h - t, slab]],
          .009, d, m);
      };
      arch(3.6, .28, mint, 1.42);
      arch(3.88, .72, stone, 1.55);
      frame.triangle(wall(-3.72, 6.55, .2), wall(3.72, 6.55, .2), wall(0, 8.26, .2));
      frame.chain([wall(-4.61, 7.126, 1.553), wall(0, 9.083, 1.553), wall(4.61, 7.126, 1.553)], .143);
    }
    // The southern bay of the street elevation stands proud of the eaves.
    // Its narrow celadon-lined canopy returns to the gable over the gate.
    for (const u of [4.98, 13.87]) panel(g, portal, [.75, 8.92, .98], [u, 7.762, .418], stone);
    for (const y of [3.37, 7.58, 11.89]) panel(g, portal, [9.61, .66, .989], [9.43, y, .425], stone);
    panel(g, portal, [8.3, .37, .56], [9.43, 11.4, .235], graphite);
    panel(g, portal, [9.7, .087, 1.04], [9.43, 12.245, .418], zinc);
    for (const y of [3.76, 7.99]) panel(g, portal, [8.29, .142, .819], [9.43, y, .49], mint);
    panel(g, portal, [9.68, .24, 1.57], [9.42, 3.215, .769], stone);
    panel(g, portal, [9.62, .082, .134], [9.43, 3.063, 1.49], mint);
    for (const u of [5.09, 7.19, 11.32, 13.74]) {
      panel(g, portal, [.161, 3.01, .153], [u, 1.585, 1.349], zinc);
      panel(g, portal, [.06, 2.92, .072], [u, 1.56, 1.431], yellow);
    }
    for (const u of [6.14, 9.25, 12.52]) panel(g, portal, [1.04, .035, .123], [u, 3.075, .852], light);
    // Narrow side gates and the green screen in the arrival photograph.
    for (const side of [-1, 1]) {
      const u = side * 6.23;
      panel(g, portal, [5.16, .47, .57], [u, .216, 3.66], stone);
      panel(g, portal, [5.16, 1.52, .33], [u, 1.18, 3.66], turf);
      for (const inset of [-2.58, 2.58]) {
        panel(g, portal, [.16, 2.04, .34], [u + inset, 1, 3.66], zinc);
      }
      for (const y of [.21, 1.32, 1.66]) ashlar.strut(portal(0, y, 3.66), portal(side * 3.62, y, 3.66), .074);
      for (let i = 0; i < 17; i++) {
        const x = side * (i + .5) * 3.62 / 17;
        ashlar.strut(portal(x, .208, 3.66), portal(x, 1.66, 3.66), .037);
      }
    }

    // The east link closes only the lowest storey. Its walkable roof is
    // reached by the stair along the north block, not a fourth tall wing.
    const eastLink = at(35.4, 33.8, west);
    panel(g, eastLink, [30, 4.39, 10.36], [0, 1.855, -5.18], stone);
    panel(g, eastLink, [29.92, .14, 10.29], [0, 4.12, -5.18], zinc);
    for (const d of [0, -10.36]) {
      const doors: Face = (u, y, v = 0) => eastLink(d ? -u : u, y, d + (d ? -v : v));
      windows(doors, 26.27, .134, 2.58, .05, 18, 0);
      for (const u of [-6.57, 0, 6.57]) panel(g, doors, [.24, 2.49, .24], [u, 1.355, .07], stone);
    }
    // Each physical pane has two differently tinted triangles. Give both
    // surfaces a visible face from the court and from the roof walk.
    function balustrade(f: Face, n: number, w: number, low: number, high: number) {
      const base = (i: number) => low + (high - low) * i / n;
      const pos = (i: number, up: number, d = 0) => f(w * (i / n - .5), base(i) + up, d);
      for (let i = 0; i < n; i++) {
        const a = pos(i, 0), b = pos(i + 1, 0), c = pos(i + 1, 1.13), d = pos(i, 1.13);
        const e = pos(i, 0, -.018), h = pos(i + 1, 0, -.018);
        const j = pos(i + 1, 1.13, -.018), k = pos(i, 1.13, -.018);
        const first = mosaic[(i + 1) % 3], second = mosaic[i % 4 === 1 ? 2 : i % 2];
        if (i % 2) {
          first.triangle(a, b, c); first.triangle(j, h, e);
          second.triangle(a, c, d); second.triangle(k, j, e);
        } else {
          first.triangle(a, b, d); first.triangle(k, h, e);
          second.triangle(d, b, c); second.triangle(j, h, k);
        }
        ashlar.strut(a, d, .045);
      }
      ashlar.strut(pos(n, 0), pos(n, 1.13), .045);
      frame.strut(pos(0, 1.145), pos(n, 1.145), .078);
    }
    // Stop the guard at the stair landing on the northwest corner.
    balustrade(at(35.4, 35.575, west), 22, 26.45, 4.18, 4.18);
    balustrade(at(45.69, 33.8, -west), 23, 29.95, 4.18, 4.18);
    for (const z of [18.86, 48.72]) {
      const end = at(40.58, z);
      panel(g, end, [10.31, .22, .21], [0, 4.23, 0], stone);
      frame.strut(end(-5.14, 5.325), end(5.14, 5.325), .078);
      for (let j = 0; j <= 8; j++) {
        const u = (j - 4) * 1.28;
        frame.strut(end(u, 4.34), end(u, 5.33), .061);
      }
    }
    for (const z of [24.5, 33.3]) {
      panel(g, site, [1.74, .33, 1.25], [43.57, 4.35, z], stone);
      panel(g, site, [1.55, .09, 1.08], [43.57, 4.538, z], glass);
      frame.strut(site(43.57, 4.597, z - .55), site(43.57, 4.597, z + .55), .061);
    }
    const stairs = at(29.28, 22.38);
    const run = 12.39, steps = 28, stepHeight = (4.19 - slab) / steps;
    prism(stairs, [[-run / 2, slab], [run / 2, slab], [run / 2, 4.19]], -2.62, 2.62, stone);
    for (let i = 0; i < steps; i++) {
      const u = run * ((i + .5) / steps - .5);
      panel(g, stairs, [run / steps, stepHeight, 2.63], [u, slab + (i + .5) * stepHeight, -1.31], zinc);
    }
    balustrade(stairs, 12, run, slab, 4.19);
    frame.strut(stairs(-run / 2, 1.15, -2.56), stairs(run / 2, 5.25, -2.56), .081);
    for (let i = 0; i <= 9; i++) {
      const u = run * (i / 9 - .5), y = slab + i / 9 * (4.19 - slab);
      frame.strut(stairs(u, y, -2.56), stairs(u, y + 1.06, -2.56), .051);
    }
    panel(g, site, [21.54, .506, 27.3], [24.31, grade + .253, 32.22], turf);
    panel(g, site, [4.17, .16, 10.12], [15.24, -.018, 30.5], stone);
    for (const m of [frame, glazing, ashlar, ...mosaic]) m.flush();
    return group();
  },
};
