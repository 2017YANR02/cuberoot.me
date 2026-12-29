import type { Material } from 'three';
import {
  block, front, localFace, panel, ribbon, sides, wall, type Face, type Plan, type Point,
} from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { bearing, fillet, inPlan, move, shift } from './space-shanghai-qiantan-media-kit';

// Qiantan Shang, plot 11-01 B-2. The municipal plan identifies the kink in
// the west frontage and the east bridge. B2's leasing elevation shows the
// recessed base, change in fin spacing and projecting upper corner.
// https://www.pudong.gov.cn/zwgk/14523.gkml_ywl_gsxx_sjfags/2023/265/317046.html
// https://fanghuitong.net/loupan/1423.html
// https://www.quanhuaoffice.com/office/3375.html (glazed truss and fins)
const way = 1375762981;
const pitch = 4.5;
const terrace = pitch * 2;
const transfer = pitch * 9;
const roof = pitch * 13;
const crown = roof + 4.31;

export const bankO02: ShanghaiSite = {
  key: 'bankO02', ways: [way],
  build(lots, material) {
    const surveyed = lots.get('way/' + way)!.points.slice(0, 4);
    const origin: Point = [0, 0];
    for (const [x, z] of surveyed) {
      origin[0] += x / 4;
      origin[1] += z / 4;
    }
    const { g, group, finish, outline } = block('Qiantan Shang B2', origin, lots, material);
    g.group.position.y = -1;
    const axes = localFace(0, 0, bearing);
    const m = {
      blue: curtain(finish('Low iron blue facade', 0x4b6c90, .44, .205, .017), 'laminate'),
      sky: curtain(finish('Sky office glazing', 0x698ca9, .39, .192, .183), 'crease'),
      warm: curtain(finish('Occupied suites', 0x938275, .36, .212, .82), 'laminate'),
      lobby: curtain(finish('Lobby glass', 0x65727a, .31, .194, .137), 'entrance'),
      white: exteriorFinish(finish('Pearl aluminium fins', 0xe3e8eb, .39, .36, .147), 'aluminium'),
      steel: exteriorFinish(finish('Satin soffits', 0x9eaab6, .54, .37, .055), 'silver'),
      charcoal: finish('Expressed slab joints', 0x293c50, .44, .37, .019),
      screen: architecturalGlass(finish('Glazed rooftop frame', 0xb3d3e7, .223, .167, .003)),
      paving: exteriorFinish(finish('Granite forecourt', 0xb6b4a9, .071, .74, .047), 'promenade'),
      lamp: finish('Recessed strip lighting', 0xffdfac, .075, .39, 1.21),
    };
    const slab = (plan: Plan, y: number, h: number, mat: Material) =>
      g.extrude({ points: plan }, y - h, h, mat);
    const box = (f: Face, x: number, y: number, z: number, w: number, h: number, d: number, mat: Material) =>
      panel(g, f, [w, h, d], [x, y, z], mat);
    const pane = (f: Face, left: number, right: number, bottom: number, top: number,
      offset: number, row: number, col: number, count: number, mat: Material) => {
      ribbon(g, [f(left, top, offset), f(right, top, offset)], [f(left, bottom, offset), f(right, bottom, offset)],
        mat, (u, v) => [col + count * u / (right - left), row + 1 - v]);
    };

    // A pair of glass doors behind the returns. The eastern doorway is
    // reached from the B3 bridge, whose structural deck belongs to B3.
    function portal(f: Face, y: number, half: number, depth: number) {
      const head = y + 3.73;
      pane(f, -half, half, y, head, -depth, 0, 0, 2, m.lobby);
      for (const s of [-1, 1]) {
        box(f, s * half, y + 1.915, -depth / 2, .126, 3.83, depth + .17, m.steel);
        box(f, s * .145, y + 1.36, .12 - depth, .053, 1.51, .077, m.white);
        for (const h of [.69, 2.03]) box(f, s * .145, y + h, .059 - depth, .052, .049, .14, m.steel);
      }
      box(f, 0, y + 1.86, .021 - depth, .095, 3.72, .112, m.charcoal);
      box(f, 0, head + .109, -depth / 2, 2 * half + .28, .241, depth + .21, m.steel);
      box(f, 0, head - .02, -.082, 2 * half, .037, .068, m.lamp);
      box(f, 0, y - .092, -depth / 2, 2 * half + .24, .184, depth + .081, m.paving);
      box(f, 0, y + 4.13, -.035, 2 * half + .05, .647, .157, m.charcoal);
    }

    function podium() {
      slab(move(outline(way), -.105), .019, .34, m.paving);
      // Keep the curved outline inside the measured parcel. The northern
      // tip bends back from Yaolong Road. The shallow steps in the south
      // wall align with the projection towards Yongyao Road.
      const plan = inPlan(axes, [
        [-11.9,-26.27], [-7.55,-24.91], [-3.54,-22.72], [-2.97,-20.5],
        [16.1,-20.5], [16.1,22.7], [6.6,22.7], [6.6,24.96],
        [-5.2,23.61], [-14.55,22.84], [-14.55,20.39], [-17.66,20.39],
        [-17.27,13.54], [-16.53,8.39], [-13.8,7.51], [-13.8,-13.78],
      ]);
      slab(plan, .062, .056, m.steel);
      wall(g, move(plan, .045), .036, .283, m.charcoal);
      wall(g, move(plan, .063), 4.342, 4.487, m.steel);
      wall(g, move(plan, .034), 8.39, 8.638, m.charcoal);
      sides(plan, (a, b, i, w) => {
        const f = front(a, b);
        for (let l = 0; l < 2; l++) {
          const low = l * pitch, high = low + (l === 1 ? 4.137 : 4.488);
          const glass = (from: number, to: number) => {
            const n = Math.max(1, Math.round((to - from) / 1.59));
            pane(f, from, to, low, high, 0, l, i * 37, n, m.lobby);
            for (let j = 1; j < n; j++) {
              const u = from + j * (to - from) / n;
              box(f, u, (low + high) / 2, .066, .095, high - low, .158, m.charcoal);
            }
          };
          // East interface centre [-2567.33805, 3.5, 10293.22152], width
          // 3 m. Keep the door recess free of vertical fins.
          if ((i === 4 && l === 1) || (i === 14 && l === 0)) {
            const centre = i === 4 ? 6.3 : 0;
            const half = i === 4 ? 1.63 : 2.12;
            glass(-w / 2, centre - half);
            glass(centre + half, w / 2);
            portal(shift(f, centre, 0), low, half, i === 4 ? .818 : 1.67);
          } else glass(-w / 2, w / 2);
        }
        if (i === 14) {
          box(f, 0, 4.231, 1.53, 11.7, .286, 3.25, m.steel);
          for (const s of [-1, 1]) {
            box(f, s * 4.8, 2.075, 2.59, .235, 4.15, .293, m.white);
            box(f, s * 3.07, 4.074, 1.62, .075, .041, 2.81, m.lamp);
          }
          box(f, 0, 4.183, 3.16, 11.51, .07, .025, m.lamp);
        }
      });
      slab(move(plan, .17), terrace, .405, m.steel);
      // Exposed columns under the north and south corners of the offices.
      for (const [x, z] of [[-14.95,-18.49], [-14.95,-11.22], [-14.95,4.87], [7.1,-21.55], [13.37,-21.55]]) {
        box(axes, x, 4.48, z, .483, 8.967, .53, m.white);
        box(axes, x, .272, z, .606, .536, .652, m.charcoal);
      }
    }

    // A real setback under the upper corner makes the projecting curved
    // soffit read from across the river. All offsets use the local road grid.
    const body = fillet(inPlan(axes, [
      [-16.5,-22.82], [16.4,-22.82], [16.4,21.98], [-16.5,21.98],
    ]), [4.92, .82, 2.68, 7.38], 5);
    const upper = fillet(inPlan(axes, [
      [-16.77,-24.91], [16.67,-22.87], [16.67,23.38], [-16.77,24.91],
    ]), [.653, .443, .483, 1.034], 4);

    function offices(plan: Plan, first: number, end: number) {
      const topZone = first === 9;
      const low = first * pitch, high = end * pitch;
      const fascia = move(plan, .063), lip = move(plan, .115);
      for (let l = first; l < end; l++) {
        const y = l * pitch;
        // Project the slab and set the sill and head behind it. No glass
        // or balcony sheet continues through the solid spandrel.
        wall(g, plan, y, y + .211, m.charcoal);
        wall(g, plan, y + .211, y + .278, m.steel, fascia);
        wall(g, fascia, y + .278, y + .301, m.steel, plan);
        wall(g, plan, y + 4.032, y + 4.193, m.charcoal);
        slab(lip, y + pitch, .307, m.steel);
      }
      sides(plan, (a, b, i, w) => {
        const f = front(a, b);
        const count = Math.max(1, Math.round(w / 1.53));
        const module = w / count;
        const offset = i * 53 + (topZone ? 118 : 0);
        for (let l = first; l < end; l++) {
          // Suite-scale occupancy complements the fine blinds, lamps and
          // reflections of the existing facade shader at long distance.
          for (let j = 0; j < count;) {
            const last = Math.min(count, j + 2 + (l + i + j) % 4);
            const signal = (l * 37 + i * 19 + j * 17 + j * l) % 41;
            const paneMat = signal < 5 ? m.warm : (signal < 13 || topZone ? m.sky : m.blue);
            pane(f, j * module - w / 2, last * module - w / 2,
              l * pitch + .301, l * pitch + 4.032, 0, l, offset + j, last - j, paneMat);
            if (signal < 9 && w > 4) {
              const width = (last - j) * module;
              box(f, (j + last) * module / 2 - w / 2, l * pitch + 4.147, .063,
                width * .685, .101, .095, signal < 5 ? m.lamp : m.white);
            }
            j = last;
          }
        }
        if (w < 4) {
          box(f, 0, (low + high) / 2, .084, .121, high - low, .197, m.steel);
          return;
        }
        // The wider upper fins stop before the clear southern corner.
        // Narrow intermediate cover caps continue across the clear bays.
        const west = i === plan.length - 1;
        const south = i === 3 * plan.length / 4 - 1;
        for (let j = 0; j <= count; j++) {
          const x = (j / count - .5) * (w - .196);
          const clear = topZone && ((west && j > count * .73) || (south && j < count * .242));
          const strong = !clear && (topZone ? j % 3 !== 1 : j % 4 !== 1);
          const depth = strong ? (west ? .527 : .428) : .168;
          const width = strong ? (topZone ? .206 : .166) : .079;
          if (!strong) {
            box(f, x, (low + high) / 2, depth / 2 - .022, width, high - low, depth, m.steel);
            continue;
          }
          // Fold the satin returns into the white nose. Separate painted
          // covers flicker at kilometre distances in the cross-river view.
          const left = x - width / 2, right = x + width / 2;
          const edge = (h: number, d: number) => [f(left, h, d), f(right, h, d)];
          const fold = (u: number, h: number) => [f(u, h, -.014), f(u, h, depth)];
          ribbon(g, fold(left, high), fold(left, low), m.steel);
          ribbon(g, fold(right, low), fold(right, high), m.steel);
          ribbon(g, edge(high, depth), edge(low, depth), m.white);
          ribbon(g, edge(high, -.014), edge(high, depth), m.white);
          ribbon(g, edge(low, depth), edge(low, -.014), m.steel);
        }
      });
    }

    function roofPlant() {
      // The satellite image shows an open plant court, perimeter frame
      // and banks of equipment. Internal dimensions are estimates.
      const outer = move(upper, -.071);
      wall(g, outer, roof - .036, crown, m.screen);
      sides(outer, (a, b, _i, w) => {
        const f = front(a, b);
        box(f, 0, crown - .066, -.056, w + .012, .132, .221, m.white);
        if (w < 3) return;
        const bays = Math.ceil(w / 5.75);
        box(f, 0, roof + .35, -.181, w, .29, .334, m.charcoal);
        box(f, 0, crown - 1.16, -.174, w, .235, .302, m.steel);
        for (let n = 0; n < bays; n++) {
          const x = n * w / bays - w / 2;
          const end = x + w / bays;
          box(f, x, (roof + crown) / 2, -.14, .155, crown - roof, .328, m.white);
          for (let j = 1; j < 3; j++) {
            box(f, x + j * w / (3 * bays), (roof + crown) / 2, -.025, .082, crown - roof, .157, m.steel);
          }
          g.beam(f(x, n % 2 ? crown - 1.13 : roof + .34, -.204),
            f(end, n % 2 ? roof + .34 : crown - 1.13, -.204), .141, m.white);
          box(f, x, crown - 1.137, -3.54, .143, .235, 7.02, m.steel);
          box(f, x, (roof + crown - 1.12) / 2, -6.95, .176, crown - roof - 1.12, .19, m.steel);
        }
        box(f, w / 2, (roof + crown) / 2, -.14, .155, crown - roof, .328, m.white);
      });
      box(axes, 1.38, roof + 1.285, -1.13, 17.9, 2.58, 22.38, m.charcoal);
      box(axes, 1.38, roof + 2.636, -1.13, 18.34, .146, 22.81, m.steel);
      for (const side of [-1, 1]) {
        for (let i = 0; i < 8; i++) {
          const h = roof + .19 + i * .312;
          box(axes, 1.38 + side * 8.982, h, -1.13, .15, .091, 22.4, m.steel);
          box(axes, 1.38, h, -1.13 + side * 11.243, 17.78, .091, .15, m.steel);
        }
      }
      for (const z of [-16.83, 14.74]) {
        for (let j = -2; j <= 2; j++) {
          const x = j * 4.95;
          box(axes, x, roof + .457, z, 4.24, .934, 4.71, m.steel);
          box(axes, x, roof + .94, z, 3.81, .11, 4.15, m.charcoal);
          for (let n = -4; n <= 4; n++) box(axes, x + n * .387, roof + 1.028, z, .128, .094, 3.945, m.steel);
        }
      }
    }

    podium();
    slab(move(body, .184), terrace + .013, .36, m.charcoal);
    offices(body, 2, 9);
    slab(move(upper, .183), transfer + .029, .504, m.white);
    offices(upper, 9, 13);
    roofPlant();
    return group();
  },
};
