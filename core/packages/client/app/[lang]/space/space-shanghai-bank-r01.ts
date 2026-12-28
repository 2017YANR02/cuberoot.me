import { CylinderGeometry } from 'three';
import { between, block, front, length, planPoint, sides, wordmark, type Face, type Plan } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { architecturalGlass } from './space-shanghai-glass';
import { box, pane, reveal } from './space-shanghai-huangpu-street-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// IMP Shanghai Tower 2, 58 Yaoyuan Road. The northwest tower of the
// two office blocks faces the western shops (bankG06) across a driveway.
// https://www.biwuke.com/158/chanpininfo/110.html (17 floors, 9 m hall)
// https://www.lezubangong.com/news/118.html (4 m pitch and low-E glass)
// https://vanshidc.com/loupan/shang-hai-huan-qiu-du-hui-plaza.html (west facade)
// https://www.biwuke.com/Loupan/loupanxcnei/399.html (southeast aerial and canopy)
// https://www.sh-kuaizu.com/zlp/1260.html (chamfered plant wing and foyer)
// https://sghexport.shobserver.com/html/toutiao/2021/05/20/438268.html (roofscape)
// https://www.zhonglun.com/news/trade/14990.html (view from across the river at dusk)
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214324/439044
// OSM omits the east service wing. Its dimensions, parapet heights,
// ceiling profiles and the exact distribution of lit offices are estimates.
const way = 862247023;
const grade = .21, hall = grade + 9, office = 4, floors = 15;
const deck = hall + floors * office, guard = deck + 1.1;
const ends = [-1, 1] as const;

// Four panes per tenant bay, from the north end of the river facade.
// The long runs of occupied and unoccupied offices matter from Xuhui.
// 0 is reflective glass, 1 warm, 2 neutral and 3 cool.
const evening = [
  '0002011000', '0110000000', '0000001330', '0200200000', '0111030000',
  '0000333000', '0000022200', '0210000010', '0000000000', '0320033000',
  '0011110010', '0000033300', '0000200100', '0111000220', '0230000000',
];

export const bankR01: ShanghaiSite = {
  key: 'bankR01', ways: [way],
  build(lots, material, font) {
    const data = lots.get('way/' + way)!;
    const { g, outline, finish, group } = block('IMP Shanghai Tower 2',
      between(data.points[0], data.points[2], .5), lots, material);
    const plan = outline(way);
    const [sw, nw, ne] = plan, west = front(sw, nw);
    const width = length(sw, nw), half = width / 2, depth = length(nw, ne);
    const batch = (m: ReturnType<typeof finish>) => new Members(g, m);
    const blue = batch(curtain(finish('Blue grey insulating glass', 0x41657e, .389, .175, .004), 'laminate'));
    const open = batch(architecturalGlass(finish('Vision glass', 0x6d97ae, .23, .18)));
    const bronze = batch(exteriorFinish(finish('Champagne spandrels', 0xbbac96, .386, .346, .177), 'aluminium'));
    const rim = batch(finish('Anodised leading edges', 0xd9dce0, .381, .312, .248));
    const frame = batch(finish('Graphite mullions', 0x23313c, .42, .319, .043));
    const zinc = batch(exteriorFinish(finish('Roof air intakes', 0x6b7680, .43, .446, .049), 'louvre'));
    const stone = batch(exteriorFinish(finish('Travertine lining', 0xd3cabc, .043, .558, .127), 'cladding'));
    const amber = batch(finish('Amber coves', 0xffcd8e, .07, .31, .788));
    const white = batch(finish('Warm white lamps', 0xfff2d8, .09, .35, 1.069));
    const sky = batch(finish('Daylight tubes', 0xb3d0e0, .061, .422, .547));
    const lights = [frame, amber, white, sky];
    const base = -.46;
    g.extrude({ points: plan }, base, grade - base, stone.material);
    g.extrude({ points: plan }, hall - .38, .38, frame.material);
    g.extrude({ points: plan }, deck - .296, .296, zinc.material);

    // Recesses have their own ceilings and wing walls. Light fittings
    // stay inside the vision zone when seen across the river at an angle.
    function room(f: Face, l: number, r: number, bottom: number, top: number,
      n: number, kind: number, seed: number) {
      const d = -2.64 - .38 * (seed % 4), lamp = lights[kind];
      const pitch = (r - l) / n;
      pane(open, f, l, r, bottom, top);
      reveal(zinc, f, l, r, bottom, top, d);
      pane(lamp, f, l, r, bottom, top, d);
      const level = top - .19 - .062 * (seed % 3);
      pane(white, f, l + .11, r - .11, level - .168, level, -1.46);
      pane(frame, f, l, r, bottom, bottom + .295, -.48);
      // Perpendicular illuminated reveals catch the narrow end view
      // even at the grazing angle of the west-bank camera.
      for (const s of ends) {
        const x = s < 0 ? l + .02 : r - .02;
        const a = s < 0 ? -1.72 : -.286, b = s < 0 ? -.286 : -1.72;
        lamp.quad(f(x,level - .46,a), f(x,level,a), f(x,level,b), f(x,level - .46,b));
      }
      for (let j = 0; j < n; j++) {
        const a = l + pitch * j, b = a + pitch;
        const shade = (seed * 7 + j * 13) % 17;
        if (shade < 9) {
          const hem = top - .19 - shade * .214;
          pane(shade > 5 ? bronze : stone, f, a, b, hem, top, -.22);
          pane(frame, f, a, b, hem, hem + .037, -.184);
        }
        if (shade % 4 !== 1) {
          pane(frame, f, a + .106, b - .108, bottom + .226, bottom + .545, -1.05);
          pane(frame, f, a + .33, b - .41, bottom + .545, bottom + .986, -1.19);
        }
        if (j !== 0 && j % 3 === 0) {
          pane(stone, f, a - .077, a + .077, bottom, top, d + .182);
        }
      }
    }

    function row(f: Face, side: number, k: number, h: number, count: number) {
      const y = hall + k * office, pitch = h * 2 / count;
      // Fold the lip back to the glazed face. Miter all four corners
      // by the same amount as the projection of each sheet.
      function fold(m: Members, y0: number, d0: number, y1: number, d1: number) {
        m.quad(f(h + d0,y + y0,d0), f(h + d1,y + y1,d1),
          f(-h - d1,y + y1,d1), f(-h - d0,y + y0,d0));
      }
      fold(frame, 0, 0, .06, .169);
      fold(bronze, .06, .169, .709, .169);
      fold(rim, .709, .169, .757, .271);
      fold(rim, .757, .271, .856, .271);
      fold(frame, .856, .271, .925, 0);
      const bottom = y + .925, top = y + office;
      const stop = count - 2;
      let start = 0;
      const glass = (end: number) => {
        if (end <= start) return;
        const s = -h + pitch * start, t = -h + pitch * end;
        const u = 73 * side, v = 11 + k;
        blue.quad(f(t,bottom), f(t,top), f(s,top), f(s,bottom),
          u + end, v, u + start, v + 1);
      };
      // Leave dark glazing at both corners so perpendicular partitions
      // do not meet inside a clear suite. Vary the fitted bays away
      // from the photographed west side independently of its floor plan.
      for (let i = 0; i < count; i += 4) {
        const seed = 29 * k + 61 * side + 17 * (i / 4);
        const type = side === 0 ? Number(evening[k][i / 4])
          : seed % 11 < 4 && k % 5 !== side ? 1 + seed % 3 : 0;
        if (!type) continue;
        const l = Math.max(2, i), r = Math.min(stop, i + 4 - Number(seed % 7 === 2));
        if (l >= r) continue;
        glass(l);
        room(f, l * pitch - h, r * pitch - h, bottom, top, r - l, type, seed);
        start = r;
      }
      glass(count);
      // The champagne bands are assembled in pairs of facade units.
      for (let i = 2; i < count; i += 2) {
        const x = i * pitch - h;
        pane(frame, f, x - .012, x + .012, y + .067, y + .704, .173);
      }
      for (let i = 3; i < count - 2; i += 6) {
        const x = i * pitch - h;
        pane(frame, f, x, x + pitch, top - .79, top - .735, .02);
      }
    }

    function curtainWall(f: Face, side: number, span: number) {
      const n = side % 2 === 0 ? 40 : 22, h = span / 2, pitch = span / n;
      for (let k = 0; k < floors; k++) row(f, side, k, h, n);
      for (let i = 0; i < n; i++) {
        const x = i * pitch - h;
        // Only the paired edge channels break through the spandrels.
        if (i === 4 || i === n - 4) {
          box(frame, f, x, (guard + hall) / 2, .153, .246, guard - hall, .339);
          for (const s of ends) {
            box(rim, f, x + s * .079, (guard + hall) / 2, .333, .052, guard - hall, .046);
          }
        } else box(frame, f, x, (guard + hall) / 2, .018, .051, guard - hall, .062);
      }
      pane(open, f, -h, h, deck, guard);
      box(frame, f, 0, guard + .013, -.003, span, .075, .105);
      box(rim, f, 0, deck - .11, .052, span, .161, .14);
      if (side === 0) {
        // Lowercase metal sign against the opaque end of the rail.
        pane(frame, f, -h, -h + 4 * pitch, deck - 1.15, guard, .085);
        wordmark(g, f, font, 'imp', [-h + pitch * 2, deck - .012, .138], 4.83, 2.092, white.material,
          { depth: .14, weight: 0, curveSegments: 3, spacing: .049 });
      }
    }

    // A clear two-storey base is divided by the lift core. The dark
    // braces are visible through the end glazing behind the main hall.
    function foyer() {
      const z = -depth / 2;
      box(stone, west, 0, (hall + grade) / 2, z - 1.82, 34.2, hall - grade, 12.6);
      box(frame, west, 0, grade + .012, z, width - .85, .023, depth - .8);
      for (const x of [-13.4, -10.72, -8.04, -5.36, 5.36, 8.04, 10.72, 13.4]) {
        box(bronze, west, x, 4.42, z + 4.55, .527, 8.4, .49);
        pane(frame, west, x - 1.97, x - .67, grade, grade + 3.36, z + 4.512);
        pane(amber, west, x - 1.95, x - .69, grade + 3.35, grade + 3.463, z + 4.55);
      }
      box(frame, west, 0, 4.46, z + 4.61, 2.5, 8.39, .35);
      pane(amber, west, -.873, .873, grade, 8.48, z + 4.807);
      box(stone, west, 0, .777, -8.41, 7.37, 1.09, 1.3);
      box(white, west, 0, .389, -7.733, 7.04, .106, .092);
      // Alternating sloped soffits and narrow warm strips in the
      // photograph of the reception hall.
      for (let i = 0; i < 5; i++) {
        const d = -2.58 - i * 1.64;
        rim.quad(west(-18.5,8.69,d), west(-18.5,8.11,d - 1.22), west(18.5,8.11,d - 1.22), west(18.5,8.69,d));
        box(amber, west, 0, 8.125, d - 1.38, 37.03, .177, .281);
        box(frame, west, 0, 8.537, d - .256, 35.11, .067, .15);
      }
      for (const s of ends) {
        const u = s * (half - 2.02);
        rim.strut(west(u,grade,-1.78), west(u,hall - .33,-10.2), .56);
        rim.strut(west(u,grade,-10.2), west(u,hall - .33,-1.78), .56);
        for (const t of ends) {
          box(stone, west, s * 15.68, 4.41, z + t * 12.2, 1.26, 8.4, 1.04);
        }
      }
    }

    function lower(f: Face, side: number, span: number) {
      const h = span / 2, n = side % 2 === 0 ? 32 : 16;
      pane(open, f, -h, h, grade, hall - .38);
      for (let i = 0; i < n; i++) {
        const x = span * i / n - h;
        const bottom = side === 0 && Math.abs(x) < 5.4 ? 3.36 : grade;
        box(frame, f, x, (hall + bottom) / 2, -.026, .09, hall - bottom, .17);
      }
      for (const y of [3.461, 6.72, hall - .42]) {
        box(frame, f, 0, y, -.009, span, .105, .152);
      }
      if (side !== 0) return;
      // The west canopy projects into the shared drive, staying clear
      // of the shop eaves more than twenty metres away.
      box(stone, f, 0, -.117, 4.182, 42.65, .703, 9.1);
      for (let i = -4; i <= 4; i++) {
        box(bronze, f, i * 1.353, 1.834, .082, .107, 3.237, .186);
      }
      box(frame, f, 0, 3.56, .117, 11.03, .417, .451);
      pane(amber, f, -5.28, 5.28, 3.351, 3.412, .35);
      const w = 11.73;
      open.quad(f(-w,5.14), f(-w,5.14,7.76), f(w,5.14,7.76), f(w,5.14));
      for (const z of [.12, 3.89, 7.71]) box(frame, f, 0, 5.03, z, w * 2 + .25, .314, .254);
      for (let i = -9; i <= 9; i++) {
        box(rim, f, i * w / 9, 5.047, 3.863, .132, .17, 7.81);
      }
      for (const s of ends) {
        const u = s * 7.46;
        box(frame, f, u, 2.5, 4.64, .357, 4.81, .453);
        const rib = [[4.64,3.12],[4.47,3.72],[3.83,4.24],[2.67,4.62],[.04,4.93]];
        frame.chain(rib.map(([d,y]) => f(u,y,d)), .246);
        box(white, f, u, 4.853, 5.98, .126, .057, 3.015);
      }
    }

    // The eastern service annex backs onto Yaolong Road. Its angled
    // north wall turns into a high bank of horizontal plant screens.
    function annex() {
      const ring: Plan = [
        [-half, -depth], [-half + 6.1, -depth - 14.29], [-half + 13.2, -depth - 18.93],
        [half, -depth - 18.93], [half, -depth],
      ].map(([x,z]) => planPoint(west,x,z));
      const roof = grade + 10.32, screen = roof + 5.16;
      g.extrude({ points: ring }, base, grade - base, stone.material);
      g.extrude({ points: ring }, roof - .278, .278, rim.material);
      sides(ring, (a,b,i,span) => {
        if (i === ring.length - 1) return;
        const f = front(a,b), n = Math.round(span / 1.63), w = span / 2;
        blue.quad(f(w,grade), f(w,roof - .278), f(-w,roof - .278), f(-w,grade), n, 47, 0, 49);
        for (let j = 0; j < n; j++) {
          box(frame, f, -w + j * span / n, (grade + roof) / 2, .04, .059, roof - grade, .116);
        }
        if (i === 3) {
          pane(open, f, -w, w, roof, roof + 1.148, -.087);
          box(rim, f, 0, roof + 1.158, -.087, span, .063, .086);
          for (let j = 0; j < n; j += 2) {
            box(frame, f, -w + j * span / n, roof + .567, -.09, .069, 1.158, .093);
          }
          return;
        }
        for (let j = 0; j < n; j += 2) {
          box(rim, f, -w + j * span / n, (screen + roof) / 2, -.08, .123, screen - roof, .16);
        }
        for (let j = 0; j < 21; j++) {
          const y = roof + .17 + j * .245;
          zinc.quad(f(w,y,.011),f(w,y + .109,-.137),f(-w,y + .109,-.137),f(-w,y,.011));
        }
        box(rim, f, 0, screen, -.021, span, .146, .154);
      });
      for (const x of [-13.84, -1.73, 10.54]) {
        const d = -depth - 11.8;
        box(zinc, west, x, roof + 1.88, d, 9.75, 3.76, 6.21);
        for (const s of ends) {
          g.add(new CylinderGeometry(1.792, 1.938, .47, 16), frame.material, west(x + s * 2.331,roof + 3.984,d));
          for (let i = -3; i <= 3; i++) {
            const dx = i * .421, r = Math.sqrt(1.77 ** 2 - dx ** 2);
            const u = x + s * 2.331 + dx;
            rim.strut(west(u,roof + 4.236,d - r), west(u,roof + 4.236,d + r), .06);
          }
        }
        box(bronze, west, x, roof + 1.14, -depth - 5.381, 1.39, 1.62, 6.76);
      }
    }

    function rooftop() {
      const d = -depth / 2;
      box(zinc, west, 0, deck + 2.35, d, 30.21, 4.7, 10.32);
      box(frame, west, 0, deck + 4.786, d, 30.413, .172, 10.51);
      for (const s of ends) {
        box(bronze, west, s * 12.84, deck + 2.37, d, 4.7, 4.74, 10.49);
        box(rim, west, s * 19.23, deck + .91, d + 1.44, 4.52, 1.82, 4.762);
        box(frame, west, s * 19.23, deck + 1.844, d + 1.44, 4.71, .129, 4.94);
        box(zinc, west, s * 16.07, deck + .58, d + 1.42, 2.26, .853, 1.53);
        box(rim, west, 0, deck + .08, d + s * 12.09, 50.57, .16, .195);
        box(rim, west, s * 25.29, deck + .08, d, .195, .16, 24.17);
        for (let i = -3; i <= 3; i++) {
          box(frame, west, 2.94 * i, deck + 2.348, d + s * 5.195, .111, 4.57, .15);
        }
        for (let i = 0; i < 15; i++) {
          const y = deck + .31 + i * .289;
          box(zinc, west, 0, y, d + s * 5.247, 20.87, .092, .19);
        }
        // Access to the plant room and the parallel perimeter rails.
        box(frame, west, s * 15.218, deck + 1.206, d - 1.78, .085, 2.417, 1.67);
        for (let i = -2; i <= 2; i++) {
          const x = 8.74 * i;
          box(frame, west, x, deck + .153, d + s * 11.535, .319, .306, 1.87);
        }
        box(rim, west, 0, deck + .385, d + s * 10.923, 50.68, .145, .163);
        box(rim, west, s * 25.29, deck + .385, d, .163, .145, 21.854);
      }
      // The two rooftop plant rooms are not mirror copies. Keep a lower
      // intake bank on the river side and a taller exhaust cowl on the
      // street side so the distant silhouette has a small, readable step.
      box(zinc, west, -7.2, deck + .78, d + 3.12, 5.1, 1.34, 2.42);
      box(frame, west, -7.2, deck + 1.47, d + 3.12, 4.62, .08, 2.08);
      box(zinc, west, 8.4, deck + 1.22, d - 3.26, 3.72, 2.2, 2.34);
      box(frame, west, 8.4, deck + 2.36, d - 3.26, 3.38, .1, 2.08);
      for (const x of [-9.1, -7.2, -5.3]) {
        box(frame, west, x, deck + 1.23, d + 1.88, .062, .82, .12);
      }
      for (const x of [7.25, 8.4, 9.55]) {
        box(frame, west, x, deck + 2.31, d - 4.48, .064, 1.32, .12);
      }
    }

    sides(plan, (p,q,side,span) => {
      const f = front(p,q);
      curtainWall(f, side, span);
      lower(f, side, span);
    });
    foyer();
    annex();
    rooftop();
    for (const batch of [blue, open, bronze, rim, frame, zinc, stone, amber, white, sky]) batch.flush();
    return group();
  },
};
