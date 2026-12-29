import { IcosahedronGeometry, Shape, ShapeGeometry, Vector2, type Material, type Mesh } from 'three';
import {
  between, block, front, length, localFace, panel, scaled, wall, type Face, type Plan, type Point,
} from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Qiantan Shang, plot 11-01. The Pudong plan places B-4 in the NW corner
// with its public entrance on Linyao Road. The three-storey hall is B-3.
// https://www.pudong.gov.cn/zwgk/14523.gkml_ywl_gsxx_sjfags/2023/265/317046.html
// https://sghexport.shobserver.com/html/baijiahao/2020/10/28/286950.html
// https://t.online.sh.cn/index/content/2023-05/24/content_10073491_5.htm
// https://www.fanghuitong.net/loupan/1423.html (site drawings and aerial)
// https://www.quanhuaoffice.com/images/pdq/qiantanshang01.jpg (nearby glazing)
// Use way 1332571099 for the site rather than its generic storey estimate.
// Heights, curtain wall sections, planting, interiors and light levels are
// approximations. Only B-4 owns the enclosed bridge across Linyao Road.
const way = 1332571099;
const origin: Point = [-2614.5, 10228.4];
const floor = .19, upper = 6.7, roof = 12.95, crown = 13.56;
const centre: Point = [14.35, 9.61];
const portal = [.74, 8.74] as const;
const pi = Math.PI;

// The south elevation recedes towards the eastern office tower. The plan
// shows a shallow bow above the forecourt.
function outline([nw, ne, se, sw]: Plan): Plan {
  const arc: Plan = [];
  for (let j = 1; j < 12; j++) {
    const t = j / 12;
    const [x, z] = between(se, sw, t);
    arc.push([x, z + 4.16 * t * (1 - t)]);
  }
  return [nw, ne, se, ...arc, sw];
}

export const bankP07: ShanghaiSite = {
  key: 'bankP07',
  ways: [way],
  build(lots, material) {
    const site = block('Qiantan Shang B4 cultural pavilion', origin, lots, material);
    const { g, finish } = site;
    const ring = site.outline(way);
    const angle = Math.atan2(ring[1][1] - ring[0][1], ring[1][0] - ring[0][0]);
    const c = Math.cos(angle), s = Math.sin(angle);
    const local = ([x, z]: Point): Point => [c * x + s * z, c * z - s * x];
    const plan = outline(ring.map(local));
    const apron = scaled(plan, 1.084, centre);
    const lower = scaled(plan, .859, centre);
    const m = {
      glass: architecturalGlass(finish('Low iron curtain glass', 0x89a9bf, .16, .17, .001)),
      blue: finish('Blue grey spandrels', 0x395169, .38, .26, .072),
      black: finish('Shadow joints', 0x23323f, .35, .38, .028),
      silver: finish('Pearl aluminium blades', 0xd4dce1, .48, .27, .23),
      stone: exteriorFinish(finish('Honed grey stone', 0xb2ada3, .063, .66, .083), 'court'),
      timber: exteriorFinish(finish('Bronze soffit and lining', 0xa5734c, .32, .42, .192), 'timber'),
      silk: finish('Backlit fabric', 0xe3c59b, .018, .81, .78),
      honey: finish('Amber cove', 0xffd29c, .034, .32, 1.85),
      opal: finish('Cool linear light', 0xe6f0ff, .064, .31, 1.29),
      leaf: bedding(finish('Garden hedge', 0x486640, .02, .91, .065)),
    };
    const glass = new Members(g, m.glass), iron = new Members(g, m.black);
    const trim = new Members(g, m.silver), glow = new Members(g, m.honey);
    const slab = (p: Plan, y: number, top: number, mat: Material) =>
      g.extrude({ points: p }, y, top - y, mat);
    // Two surface finishes share one solid. Cap only the exterior faces.
    function layeredSlab(p: Plan, lo: number, seam: number, hi: number, soffit: Material, surface: Material) {
      wall(g, p, lo, seam, soffit);
      wall(g, p, seam, hi, surface);
      for (const side of [-1, 1]) {
        const shape = new Shape(p.map(([x, z]) => new Vector2(x, -side * z)));
        const cap = new ShapeGeometry(shape).rotateX(-side * pi / 2);
        g.add(cap, side > 0 ? surface : soffit, [0, side > 0 ? hi : lo, 0]);
      }
    }
    const faceBox = (f: Face, mat: Material, x: number, y: number, z: number, w: number, h: number, d: number) =>
      panel(g, f, [w, h, d], [x, y, z], mat);
    const pane = (f: Face, l: number, r: number, lo: number, hi: number, d = 0) =>
      glass.quad(f(l, lo, d), f(r, lo, d), f(r, hi, d), f(l, hi, d));
    const room = localFace(0, 0, 0);

    // Separate stepped base, bronze reveals and thin aluminium returns.
    // The first-floor edge is inset under the upper gallery on all sides.
    slab(scaled(apron, 1.036, centre), -.47, -.083, m.stone);
    slab(apron, -.087, .064, m.blue);
    slab(scaled(plan, 1.047, centre), .061, floor, m.stone);
    slab(plan, upper - .4, upper - .23, m.timber);
    slab(scaled(plan, 1.005, centre), upper - .23, upper - .054, m.black);
    slab(plan, upper - .054, upper, m.silver);
    slab(plan, roof - .37, roof - .173, m.blue);
    slab(scaled(plan, 1.006, centre), roof - .173, roof, m.silver);

    // Recess the paired leaves below the transom at each entrance.
    function doors(f: Face, u: number, width: number) {
      const head = floor + 3.43;
      const w = width / 2;
      faceBox(f, m.black, u, head, .046, width, .182, .23);
      faceBox(f, m.silver, u, head - .118, .095, width, .076, .271);
      for (const side of [-1, 1]) {
        const centre = u + side * w / 2;
        pane(f, centre - w / 2, centre + w / 2, floor + .061, head - .153, -.031);
        faceBox(f, m.black, u + side * .025, floor + 1.638, .037, .046, 3.20, .108);
        faceBox(f, m.silver, centre, floor + .077, .026, w - .026, .141, .129);
        const x = u + side * .183;
        trim.strut(f(x, 1.16, .193), f(x, 2.28, .193), .038, 6);
        for (const y of [1.21, 2.23]) trim.strut(f(x, y, -.032), f(x, y, .193), .032);
      }
      pane(f, u - w, u + w, head, upper - .402);
    }

    // Facade runs follow the true trapezoid. Two bays on each of the
    // twelve south facets keep the mullions normal to the bowed frontage.
    function curtainRun(a: Point, b: Point, count: number, first: boolean, entry = -1) {
      const f = front(a, b);
      const span = length(a, b), pitch = span / count;
      const lo = first ? floor : upper, hi = first ? upper - .405 : roof - .365;
      const h = hi - lo;
      faceBox(f, m.black, 0, lo + .094, -.036, span, .188, .198);
      faceBox(f, m.blue, 0, hi - .217, -.085, span, .434, .171);
      faceBox(f, first ? m.timber : m.silver, 0, hi - .455, .015, span, .066, .143);
      if (!first) {
        faceBox(f, m.blue, 0, roof + .227, -.085, span, .47, .178);
        faceBox(f, m.silver, 0, roof + .483, -.101, span, .056, .252);
      }
      for (let i = 0; i < count; i++) {
        const l = i * pitch - span / 2, r = l + pitch, u = (l + r) / 2;
        const door = first && i === entry;
        if (door) doors(f, u, pitch);
        else {
          pane(f, l, r, lo + .086, hi - .325);
          const transom = lo + (first ? 3.46 : 3.68);
          iron.strut(f(l, transom, .012), f(r, transom, .012), .049, 4, .089);
          if (first) {
            iron.strut(f(u, lo + .12, -.03), f(u, hi - .247, -.03), .061, 4, .085);
          }
        }
        faceBox(f, m.black, l, lo + h / 2, -.025, first ? .081 : .117, h, .178);
        if (first) {
          if ((i + 1) % 3 === 0) {
            faceBox(f, m.stone, l, lo + h / 2, -.68, .379, h, .471);
            faceBox(f, m.timber, l, lo + h / 2, -.436, .221, h, .025);
          }
        } else {
          // Deep folded fins leave a visible dark return between the
          // reflective sheet and the light-coloured outer blade.
          const reach = .341 + .154 * (1 + Math.cos(u * .21));
          faceBox(f, m.blue, l, (lo + crown) / 2, reach * .5, .136, crown - lo, reach);
          faceBox(f, m.silver, l, (lo + crown) / 2, reach, .251, crown - lo, .108);
          faceBox(f, m.silver, l + .096, (lo + crown) / 2, reach - .102, .038, crown - lo, .216);
        }
      }
      if (entry >= 0) {
        const u = (entry + .5) * pitch - span / 2;
        faceBox(f, m.black, u, 4.228, 1.87, 7.14, .191, 3.87);
        faceBox(f, m.timber, u, 4.12, 1.86, 7.061, .078, 3.724);
        faceBox(f, m.silver, u, 4.227, 3.796, 7.16, .205, .094);
        faceBox(f, m.honey, u, 4.096, 3.761, 6.882, .067, .095);
        for (let i = -3; i <= 3; i++) {
          faceBox(f, m.honey, u + i * .923, 4.068, 1.864, .052, .047, 3.446);
        }
        faceBox(f, m.stone, u, -.131, 1.985, 6.938, .676, 4.026);
        for (let j = 0; j < 3; j++) {
          const h = .522 - j * .179, d = 4.179 + j * .384;
          faceBox(f, m.stone, u, -.488 + h / 2, d, 6.967, h, .388);
          faceBox(f, m.timber, u, -.541 + h, d + .196, 6.798, .067, .027);
        }
      }
    }
    for (const first of [true, false]) {
      const run = first ? lower : plan;
      const last = run.length - 1;
      if (first) curtainRun(run[0], run[1], 11, true, 4);
      else {
        // No glazing across the second-floor passage.
        curtainRun(run[0], [portal[0], 0], 1, false);
        curtainRun([portal[1], 0], run[1], 14, false);
      }
      curtainRun(run[1], run[2], first ? 6 : 11, first);
      for (let i = 2; i < last; i++) curtainRun(run[i], run[i + 1], first ? 1 : 2, first);
      curtainRun(run[last], run[0], first ? 9 : 15, first, first ? 3 : -1);
    }

    // Slightly set back from the fins, groups of fabric blinds stop at
    // different levels. Keep the space behind the glazed corners clear.
    function gallery(a: Point, b: Point, count: number, shades: number[][]) {
      const f = front(a, b);
      const w = length(a, b), pitch = w / count;
      for (const [start, end, drop] of shades) {
        const u = (start + end) * pitch / 2 - w / 2, width = (end - start) * pitch;
        faceBox(f, m.black, u, roof - .517, -1.47, width, .294, .256);
        faceBox(f, m.silk, u, roof - .647 - drop / 2, -1.47, width - .046, drop, .069);
        faceBox(f, m.timber, u, roof - .645 - drop, -1.47, width, .078, .096);
        faceBox(f, m.honey, u, roof - .708, -1.364, width - .164, .103, .157);
        for (let j = start + 1; j < end; j++) {
          faceBox(f, m.timber, j * pitch - w / 2, roof - .646 - drop / 2, -1.408, .038, drop, .064);
        }
      }
      for (let j = 1; j < count; j++) {
        const u = (j + .5) * pitch - w / 2;
        const h = roof - .954 - (j % 3 === 1 ? .317 : 0);
        const beam = j % 5 < 2 ? m.honey : m.opal;
        faceBox(f, m.black, u, h + .087, -1.13, .14, .126, 1.766);
        faceBox(f, beam, u, h, -1.13, .092, .062, 1.693);
        for (const d of [-.371, -1.899]) iron.strut(f(u, h + .116, d), f(u, roof - .347, d), .027);
      }
    }
    gallery(plan[plan.length - 1], plan[0], 15, [[1, 4, 3.27], [7, 9, 1.68], [10, 13, 4.19]]);
    gallery([portal[1], 0], plan[1], 14, [[2, 5, 2.78], [6, 8, 3.91], [10, 13, 1.57]]);
    gallery(plan[1], plan[2], 11, [[2, 5, 3.4], [7, 10, 1.92]]);
    for (let i = 2; i < lower.length - 1; i++) {
      const f = front(lower[i], lower[i + 1]);
      if (i % 3 === 2) g.beam(f(0, floor, -.72), f(0, upper - .396, -.72), .438, m.stone, .438, true);
      if (i % 5 !== 0) {
        faceBox(f, m.honey, 0, upper - .661, -.64, 2.29, .086, .132);
        faceBox(f, m.opal, 0, roof - .913, -.87, 2.022, .092, .139);
      }
    }

    // Shaded public hall behind transparent glazing. Light is carried by
    // the interior walls, ceiling tracks and baffles, not a facade grid.
    function hall(base: number, top: number, second: boolean) {
      const h = top - base;
      const back = localFace(13.47, 9.58, -.153);
      faceBox(back, m.blue, 0, base + h / 2, 0, 16.8, h, 6.22);
      faceBox(back, m.timber, 0, top - .098, 0, 21.55, .183, 10.12);
      for (let side = 0; side < 2; side++) {
        const [x, , z] = back(0, 0, side ? 3.11 : -3.11);
        const screen = localFace(x, z, -.153 + (side ? 0 : pi));
        for (let i = 0; i < 9; i++) {
          const u = (i - 4) * 1.78;
          const broad = (i * 5 + side + (second ? 4 : 1)) % 9 < 4;
          const wall = broad ? m.silk : i % 3 ? m.timber : m.stone;
          faceBox(screen, wall, u, base + h * .493, .081, 1.743, h - .51, .149);
          if (!broad) {
            for (const d of [-.57, -.19, .19, .57]) {
              faceBox(screen, m.timber, u + d, base + h * .5, .233, .067, h - .434, .216);
            }
          }
          if (broad || i % 4 === 0) faceBox(screen, m.honey, u, top - .346, .192, 1.501, .077, .099);
        }
      }
      for (let j = 0; j < 10; j++) {
        const x = 1.36 + 2.8 * j;
        for (const sign of [-1, 1]) {
          const z = sign < 0 ? 3.521 : 18.957 - .162 * x;
          const run = sign < 0 ? 2.13 : 1.85;
          const light = second && j % 4 !== 0 ? m.opal : m.honey;
          faceBox(room, m.black, x, top - .074, z, .165, .151, run);
          faceBox(room, light, x, top - .163, z, .112, .036, run - .083);
        }
      }
      // Warm vertical end wall reads through the west corner across the river.
      faceBox(back, m.silk, -8.438, base + h / 2, 0, .151, h - .497, 6.022);
      for (let i = 0; i < 13; i++) {
        const z = (i - 6) * .445;
        faceBox(back, m.timber, -8.612, base + h / 2, z, .24, h - .448, .078);
      }
    }
    hall(floor, upper - .4, false);
    hall(upper, roof - .37, true);

    // The north jambs are on A2's surveyed south edge. Keep the deck
    // level at world Y 6.05 and its underside at 5.65, with 20 cm bearing
    // inside A2. The two end frames are slightly oblique to each other.
    const north = localFace(-2621.8 - origin[0], 10206.3 - origin[1], Math.atan2(-7.9, 28.3));
    function bearing(u: number): Point {
      const [x, , z] = north(u, 0, -.2);
      return local([x, z]);
    }
    const bridge: Plan = [bearing(-4), bearing(4), [portal[1], 0], [portal[0], 0]];
    layeredSlab(bridge, upper - .4, upper - .191, upper, m.timber, m.silver);
    layeredSlab(bridge, roof - .37, roof - .182, roof, m.blue, m.silver);
    for (const edge of [1, 3]) {
      const a = bridge[edge], b = bridge[(edge + 1) % 4];
      const f = front(a, b), w = length(a, b);
      const lo = upper, hi = roof - .37, h = hi - lo;
      faceBox(f, m.black, 0, lo + .195, -.062, w, .39, .152);
      faceBox(f, m.blue, 0, hi - .227, -.097, w, .454, .208);
      faceBox(f, m.silver, 0, lo + 1.132, -.265, w, .083, .091);
      faceBox(f, m.honey, 0, hi - .554, -.237, w - .162, .106, .113);
      faceBox(f, m.honey, 0, lo + .471, -.283, w - .231, .077, .106);
      faceBox(f, m.silver, 0, hi - .445, -.238, w, .135, .238);
      for (let i = 0; i < 15; i++) {
        const l = w * (i / 15 - .5), r = l + w / 15;
        pane(f, l, r, lo + .25, hi - .307);
        faceBox(f, m.black, l, lo + h / 2, -.079, .129, h, .196);
        faceBox(f, m.silver, l, lo + h / 2, .163, .198, h, .36);
        if (i % 3 === 0) faceBox(f, m.silver, l, lo + h / 2, -.362, .225, h, .323);
      }
    }
    for (let i = 1; i < 14; i++) {
      const u = i / 14;
      const left = between(bridge[0], bridge[3], u), right = between(bridge[1], bridge[2], u);
      const beam = front(left, right);
      const w = length(left, right);
      faceBox(beam, m.timber, 0, roof - .428, 0, w - .127, .136, .24);
      if (i % 3 !== 0) faceBox(beam, m.opal, 0, roof - .501, 0, w - 1.714, .033, .093);
      if (i % 2 === 0) {
        glow.strut(beam(-w / 2 + .271, upper - .411), beam(w / 2 - .271, upper - .411), .046);
      }
    }

    // The roof drawing shows a service enclosure along the bowed edge,
    // planting towards the bridge and curved terrace bands to the east.
    const plant = localFace(10.14, 14.024, -.161);
    faceBox(plant, m.blue, 0, roof + .49, 0, 9.667, .97, 5.051);
    faceBox(plant, m.stone, 0, roof + 1.02, 0, 9.86, .137, 5.202);
    for (let i = 0; i < 23; i++) {
      faceBox(plant, m.silver, (i - 11) * .409, roof + 1.167, 0, .077, .23, 4.932);
    }
    for (const sign of [-1, 1]) {
      for (let i = 0; i < 5; i++) {
        faceBox(plant, m.silver, 0, roof + .135 + i * .173, sign * 2.552, 9.544, .073, .099);
      }
    }
    const bed: Plan = [[.81, .78], [12.61, .78], [12.61, 3.14], [4.58, 3.14], [1.55, 17.38], [-2.28, 17.97]];
    slab(bed, roof, roof + .263, m.stone);
    slab(scaled(bed, .966, [4.65, 5.3]), roof + .263, roof + .363, m.leaf);
    for (let i = 0; i < 19; i++) {
      const x = i < 11 ? 1.822 - .249 * i : 2.484 + (i - 11) * 1.28;
      const z = i < 11 ? 2.115 + 1.421 * i : 1.923;
      const h = .542 + .153 * Math.cos(i * 2.329);
      g.add(new IcosahedronGeometry(1, 1).scale(1.187, h, 1.061).rotateY(i * 2.13),
        m.leaf, [x, roof + .393, z]);
    }
    function arc(r: number, n: number): Point {
      const t = 1.428 + .094 * n;
      return [28.35 + r * Math.cos(t), 1.62 + r * Math.sin(t)];
    }
    for (let row = 0; row < 3; row++) {
      const r = 5.04 + 1.473 * row, strip: Plan = [];
      for (let i = 0; i <= 14; i++) strip.push(arc(r, i));
      for (let i = 14; i >= 0; i--) strip.push(arc(r + .747, i));
      layeredSlab(strip, roof, roof + .235, roof + .308, m.timber, m.stone);
    }

    glass.flush();
    iron.flush();
    trim.flush();
    glow.flush();
    const result = site.group();
    for (const mesh of result.children as Mesh[]) {
      mesh.geometry.rotateY(-angle);
      mesh.geometry.computeBoundingSphere();
    }
    return result;
  },
};
