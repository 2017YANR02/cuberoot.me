import type { Material } from 'three';
import { between, block, length, panel, type Face, type Plan, type Point } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Maoma Warehouse, 468 Yangshupu Road. The published ground plan shows ten
// 5.4 m bays by five. The smaller building to the north is a different factory.
// https://www.thepaper.cn/newsDetail_forward_13759068 (plan, west stair, night)
// https://www.shyp.gov.cn/shypq/myyp/20250307/475622.html (clerestories, gallery)
// https://www.tongcheng-tech.com/h-nd-53.html (east return ramp, four storeys)
const way = 670670978;
const origin: Point = [1563, 217];
const bay = 5.4, width = 10 * bay, depth = 5 * bay;
const landing = 5.12, rise = 4.31, roof = landing + 3 * rise;

// Register the column grid to all four corners of the slightly skew lot.
// The intermediate west vertex is the head of the mapped stair (1370140397).
function grid(plan: Plan): Face {
  const [nw, head, sw, se, ne] = plan;
  if (plan.length !== 5 || Math.abs(length(sw, se) - width) > 2 ||
      Math.abs(length(nw, sw) - depth) > 1 || Math.abs(length(nw, head) - 17.5) > .25) {
    throw Error('Check Maoma Warehouse grid and west stair against the revised footprint');
  }
  return (x, y, z = 0) => {
    const [u, v] = between(between(nw, sw, z / depth), between(ne, se, z / depth), x / width);
    return [u, y, v];
  };
}

export const warehouseDetail: ShanghaiSite = {
  key: 'yangpuMaomaWarehouse',
  ways: [],
  requires: [way],
  build(lots, material) {
    const { g, outline, finish, group } = block('Yangpu Maoma Warehouse', origin, lots, material);
    if (lots.get('way/' + way)?.height !== 5) throw Error('Review the retained Maoma Warehouse ground floor');
    const at = grid(outline(way));
    const south: Face = (u, y, d = 0) => at(u, y, depth + d);
    const north: Face = (u, y, d = 0) => at(width - u, y, -d);
    const west: Face = (u, y, d = 0) => at(-d, y, u);
    const east: Face = (u, y, d = 0) => at(width + d, y, depth - u);
    const brick = exteriorFinish(finish('exposed brick', 0xbb714b, .035, .85, .31), 'brick');
    const litBrick = exteriorFinish(finish('uplighted brick courses', 0xbb714b, .035, .85, .76), 'brick');
    const concrete = finish('sand coloured concrete', 0xbdb2a1, .034, .83, .064);
    const white = finish('gallery plaster', 0xe6e2db, .018, .79, .16);
    const glass = finish('recessed steel sash glazing', 0x354653, .32, .24, .089);
    const iron = finish('ironwork', 0x2a2b2b, .51, .46, .036);
    const oxide = finish('weathered steel', 0x7b4630, .34, .66, .043);
    const warm = finish('concealed amber strips', 0xffbc71, .042, .46, 1.42);
    const bars = new Members(g, iron);
    const loadingSteel = new Members(g, finish('loading platform steel', 0x69777a, .58, .36, .08));
    const loadingLamp = finish('loading platform amber', 0xffb66e, .035, .39, 2.1);
    const box = (m: Material, x: number, y: number, z: number, w: number, h: number, d: number) =>
      panel(g, at, [w, h, d], [x, y, z], m);

    function rail(a: Vec3, b: Vec3, sharedEndPost = false) {
      const count = Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) / 1.55);
      const point = (t: number, h: number) => at(a[0] + (b[0] - a[0]) * t,
        a[1] + (b[1] - a[1]) * t + h, a[2] + (b[2] - a[2]) * t);
      for (let i = 0; i < count + (sharedEndPost ? 0 : 1); i++) {
        bars.strut(point(i / count, -.035), point(i / count, 1.15), .048);
      }
      for (const h of [.11, .57, 1.15]) bars.strut(point(0, h), point(1, h), h === 1.15 ? .064 : .032);
    }

    // The mapped 5 m extrusion remains the ground floor. Only the reveals
    // project past its walls. Storey heights, sill levels and frame sections
    // above it are estimates from the bay proportions in the photographs.
    for (const y of [landing, landing + rise, landing + 2 * rise, roof]) {
      box(concrete, width / 2, y - .125, 12.3, width + .62, .25, 29.9);
    }
    for (let i = 0; i <= 10; i++) {
      for (const z of [0, depth]) box(concrete, i * bay, roof / 2 - .18, z, .64, roof + .36, .64);
      box(concrete, i * bay, roof / 2 - .18, -2.4, .43, roof + .36, .43);
    }
    for (const x of [0, width]) for (let i = 1; i < 5; i++) {
      box(concrete, x, roof / 2 - .18, i * bay, .64, roof + .36, .64);
    }

    // Distinguish the narrow high lights from the large new viewing windows.
    // Cut the masonry into jambs and spandrels so the gallery really is open.
    function bayFront(f: Face, i: number, storey: number) {
      const x = (i + .5) * bay;
      const lo = storey === 0 ? -.35 : landing + (storey - 1) * rise;
      const hi = landing + storey * rise;
      const river = f === south || (f === west && i === 4) || (f === east && i === 0);
      const clear = bay - .64;
      const part = (m: Material, u: number, w: number, a: number, b: number, d: number, t: number) =>
        panel(g, f, [w, b - a, t], [u, (a + b) / 2, d], m);
      const infill = (a: number, b: number, opening: number) => {
        if (opening < clear) for (const sign of [-1, 1]) {
          part(brick, x + sign * (clear + opening) / 4, (clear - opening) / 2, a, b, .076, .256);
        }
        part(glass, x, opening, a, b, .054, .044);
        const n = Math.max(3, Math.round(opening / .54));
        for (let j = 1; j < n; j++) {
          const u = x - opening / 2 + j * opening / n;
          bars.strut(f(u, a, .087), f(u, b, .087), .032);
        }
        if (b - a < 1.4) for (const t of [1 / 3, 2 / 3]) {
          const y = a + t * (b - a);
          bars.strut(f(x - opening / 2, y, .092), f(x + opening / 2, y, .092), .031);
        }
      };
      part(concrete, x, clear, hi - .71, hi - .242, .03, .538);
      const sill = hi - (storey === 3 ? 1.94 : 1.71);
      infill(sill, hi - .71, storey === 3 ? clear : 1.01);
      part(concrete, x, clear, sill - .135, sill, .052, .395);
      if (river && storey === 1) {
        if (f === south) rail([x - clear / 2, lo, depth], [x + clear / 2, lo, depth]);
        part(warm, x, clear - .18, sill - .172, sill - .135, -.108, .036);
      } else {
        const window = river && storey >= 2;
        const knee = window ? lo + .82 : sill - .135;
        const foot = storey ? lo : .47;
        if (!storey) part(concrete, x, clear, lo, foot, .041, .412);
        part(litBrick, x, clear, foot, foot + .29, .076, .256);
        part(brick, x, clear, foot + .29, knee, .076, .256);
        if (window) infill(knee, sill - .135, 1.93);
        part(warm, x, clear - .21, foot + .016, foot + .058, .229, .054);
      }
    }
    for (let floor = 0; floor < 4; floor++) {
      for (let i = 0; i < 10; i++) bayFront(south, i, floor);
      for (let i = 0; i < 5; i++) {
        bayFront(east, i, floor);
        bayFront(west, i, floor);
      }
      const y = floor ? landing + (floor - 1) * rise : -.35;
      const h = landing + floor * rise - y - .25;
      panel(g, north, [width - .63, h, .194], [width / 2, y + h / 2, .127], brick);
      for (let i = 0; i < 10; i++) {
        const x = (i + .5) * bay;
        box(glass, x, y + 1.46, -.25, 2.52, 2.92, .062);
        bars.strut(at(x, y, -.301), at(x, y + 2.92, -.301), .05);
      }
      if (floor) {
        rail([.22, y, -2.39], [width - .22, y, -2.39]);
        for (const x of [0, width]) rail([x, y, -2.21], [x, y, -.31]);
      }
    }
    for (const [face, axes] of [[south, [0, 3, 5, 7, 10]], [west, [2]], [east, [2]]] as const) {
      for (const i of axes) {
        const u = i * bay;
        bars.strut(face(u, .49, .421), face(u, roof, .421), .141, 8);
        for (const y of [.6, landing, landing + rise, landing + 2 * rise]) {
          bars.strut(face(u, y, .31), face(u, y, .423), .06);
        }
      }
    }

    // A full bay of clear depth behind the riverside parapet. The bracketed
    // column heads, glazing and exposed pipe return follow the gallery photo.
    const rear = depth - bay, ceiling = landing + rise - .25;
    box(glass, width / 2, (ceiling + landing) / 2, rear - .23, width, ceiling - landing, .106);
    for (let i = 1; i < 10; i++) {
      box(white, bay * i, (ceiling + landing) / 2, rear, .67, ceiling - landing, .7);
      box(white, bay * i, ceiling - .117, rear, 1.84, .242, 1.83);
      box(white, bay * i, ceiling - .327, rear, 1.18, .194, 1.18);
    }
    for (let i = 0; i < 10; i++) {
      for (const k of [1, 2]) {
        const x = bay * (i + k / 3);
        bars.strut(at(x, landing, rear - .14), at(x, ceiling, rear - .14), .065);
      }
      box(warm, (i + .5) * bay, ceiling - .039, 24.3, 2.6, .08, .093);
    }
    g.beam(at(.3, ceiling - .27, 25.9), at(width - .3, ceiling - .27, 25.9), .095, oxide, .095, true);
    for (let i = 0; i <= 10; i++) {
      const x = Math.max(.41, Math.min(width - .41, i * bay));
      bars.strut(at(x, ceiling, 25.9), at(x, ceiling - .26, 25.9), .036);
    }

    // West stair lands on the projecting deck, then turns to the open end
    // of the gallery. Keep the footway junction at (1524, 221) unobstructed.
    const start = -10.18, end = -2.52, axis = 17.5;
    box(oxide, -1.415, landing - .164, 16.16, 2.21, .328, 21.68);
    for (const z of [5.67, 10.8, 16.2, 21.6, 26.62]) box(iron, -2.23, 2.22, z, .235, 5.16, .235);
    for (const [a, b] of [[5.45, axis - 1.34], [axis + 1.34, 26.93]]) rail([-2.4, landing, a], [-2.4, landing, b]);
    for (const z of [5.45, 26.93]) rail([-2.36, landing, z], [-.32, landing, z]);
    const run = (end - start) / 28;
    // The stair is wider than the mapped path. Seat both stringers in
    // a footing extending down to the ground plane, clear of the turn.
    box(concrete, start - .08, -.168, axis, .66, .384, 2.78);
    for (let i = 0; i < 28; i++) {
      box(concrete, start + (i + 1) * run - run / 2, (i + 1) * landing / 28 - .109, axis, run, .218, 2.72);
    }
    for (const side of [-1, 1]) {
      const z = axis + side * 1.31;
      g.beam(at(start, -.122, z), at(end, landing - .122, z), .168, oxide, .339);
      rail([start, .1, z], [end, landing, z]);
    }

    // The two east flights fold within the narrow strip before the dock
    // apron at world X=1595. The river walk is farther south at Z=244.
    box(oxide, width + 1.13, landing - .131, 24.3, 1.64, .262, 5.4);
    box(oxide, width + 1.95, landing / 2 - .131, 5.7, 3.43, .262, 2.2);
    for (const [post, edge] of [[.55, .37], [3.43, 3.61]]) {
      box(iron, width + post, 1, 5.7, .17, 2.7, .17);
      rail([width + edge, landing / 2, 4.72], [width + edge, landing / 2, 6.8], true);
    }
    const rampFoot = width + 2.85, toe = 26.8, toeLevel = .045;
    for (const x of [width + 1.13, rampFoot]) {
      const upper = x < width + 2;
      const y = upper ? landing : toeLevel;
      const z = upper ? 21.6 : toe;
      const slope: Face = (u, v, d = 0) => at(x + u, v + landing / 2 + (y - landing / 2) * (d - 6.8) / (z - 6.8), d);
      panel(g, slope, [1.64, .229, z - 6.8], [0, -.1145, (z + 6.8) / 2], concrete);
      for (const side of [-1, 1]) rail([x + side * .76, landing / 2, 6.8], [x + side * .76, y, z]);
      for (const d of [11, 16, 21]) {
        const top = slope(0, -.211, d)[1];
        box(iron, x, (top - .35) / 2, d, .193, top + .35, .193);
      }
      if (upper) {
        // Corten skirt with alternating triangular cut-outs under the outer
        // fascia, visible from Dock 1 in the district's twilight photograph.
        panel(g, slope, [.061, 1.27, 14.8], [.827, .408, 14.2], oxide);
        const screen = new Members(g, oxide);
        const pitch = 14.8 / 38;
        for (let i = 0; i < 38; i++) for (let j = 0; j < 2; j++) {
          const flip = (i + j) % 2;
          const point = (u: number, h: number) => slope(.833, -.226 - .323 * (j + (flip ? 1 - h : h)),
            6.8 + pitch * (i + (flip ? 1 - u : u)));
          const a = point(0, 0), b = point(1, 0), c = point(1, 1), d = point(0, 1);
          const l = point(.25, .74), r = point(.75, .74), t = point(.5, .15);
          screen.triangle(a, b, t);
          screen.quad(a, t, l, d);
          screen.quad(t, b, c, r);
          screen.quad(d, l, r, c);
        }
        screen.flush();
      }
    }
    rail([width + 1.92, landing, 21.63], [width + 1.92, landing, 26.9]);
    rail([width + .32, landing, 26.92], [width + 1.91, landing, 26.92]);
    rail([width + .31, landing / 2, 4.68], [width + 3.6, landing / 2, 4.68]);

    // Estimated paved link to way 806275577. Tie the skew ramp end to
    // the near kerb of the 2 m path (1534.7,244.5) to (1607.4,244.1).
    // An 8 mm lip overlaps the edge by 70 mm and leaves the route clear.
    box(concrete, rampFoot, -.231, toe - .32, 1.58, .258, .64);
    const approach: Face = (u, h, t = 0) => {
      const [a,, b] = at(rampFoot + (u - .5) * 1.64, 0, toe);
      const x = 1592.26 + 2.54 * u;
      const z = 244.1 + .4 * (1607.4 - x) / 72.7 - .93;
      const y = toeLevel + (.018 - toeLevel) * t;
      return [a + (x - origin[0] - a) * t, -.36 + (y + .36) * h, b + (z - origin[1] - b) * t];
    };
    panel(g, approach, [1, 1, 1], [.5, .5, .5], concrete);

    // Unobstructed flat roof, thin projecting lip and perimeter ironwork.
    box(concrete, width / 2, roof + .075, 12.3, width + 1.29, .15, 30.56);
    for (const f of [west, east, south]) {
      const span = f === south ? width : depth;
      panel(g, f, [span, .112, .115], [span / 2, roof - .052, .288], warm);
    }
    for (const z of [-2.44, depth]) {
      box(concrete, width / 2, roof + .39, z, width + .48, .48, .315);
      rail([0, roof + .59, z], [width, roof + .59, z]);
    }
    for (const x of [0, width]) {
      box(concrete, x, roof + .39, 12.28, .31, .48, 29.12);
      rail([x, roof + .59, -2.26], [x, roof + .59, depth - .18]);
    }

    // A two-bay loading landing is kept clear of the mapped river walk. The
    // deck hangs from the brick wall on four steel outriggers, with a glazed
    // pair of warehouse doors and a narrow clerestory above them.
    const dockLeft = 2 * bay, dockRight = 8 * bay, dockCentre = (dockLeft + dockRight) / 2;
    const dockY = landing + .06, dockDepth = 1.34;
    panel(g, south, [dockRight - dockLeft, .17, dockDepth],
      [dockCentre, dockY, dockDepth / 2], concrete);
    for (const x of [dockLeft, dockCentre, dockRight]) {
      loadingSteel.strut(south(x, dockY - .06, .06), south(x, dockY - .06, dockDepth), .082);
      loadingSteel.strut(south(x, dockY - .06, dockDepth), south(x, dockY + 1.12, dockDepth), .066);
      loadingSteel.strut(south(x, dockY + 1.12, dockDepth), south(x, dockY + 1.12, .06), .052);
    }
    loadingSteel.strut(south(dockLeft, dockY + 1.12, dockDepth), south(dockRight, dockY + 1.12, dockDepth), .071);
    loadingSteel.strut(south(dockLeft, dockY + .56, dockDepth), south(dockRight, dockY + .56, dockDepth), .037);
    for (let i = 0; i <= 10; i++) {
      const x = dockLeft + (dockRight - dockLeft) * i / 10;
      loadingSteel.strut(south(x, dockY + .05, dockDepth), south(x, dockY + 1.1, dockDepth), .031);
    }
    const doorWidth = 2.52, doorFace = south;
    for (const x of [dockCentre - 1.64, dockCentre + 1.64]) {
      panel(g, doorFace, [doorWidth, 2.73, .055], [x, 1.76, .061], glass);
      for (const u of [-doorWidth / 2, 0, doorWidth / 2])
        loadingSteel.strut(doorFace(x + u, .43, .099), doorFace(x + u, 3.1, .099), .036);
      loadingSteel.strut(doorFace(x - doorWidth / 2, 3.1, .099), doorFace(x + doorWidth / 2, 3.1, .099), .042);
      loadingSteel.strut(doorFace(x - doorWidth / 2, .43, .099), doorFace(x + doorWidth / 2, .43, .099), .042);
    }
    panel(g, doorFace, [dockRight - dockLeft - .28, .36, .038],
      [dockCentre, 3.34, .084], glass);
    for (let i = 0; i <= 12; i++) {
      const x = dockLeft + .14 + (dockRight - dockLeft - .28) * i / 12;
      loadingSteel.strut(doorFace(x, 3.17, .101), doorFace(x, 3.52, .101), .025);
    }
    panel(g, doorFace, [dockRight - dockLeft - .24, .045, .023],
      [dockCentre, dockY + .055, .165], loadingLamp);
    panel(g, doorFace, [dockRight - dockLeft - .24, .042, .023],
      [dockCentre, 3.57, .169], loadingLamp);
    loadingSteel.flush();
    bars.flush();
    return group();
  },
};
