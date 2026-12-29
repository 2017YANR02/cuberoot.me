import type { Mesh } from 'three';
import { heritageFinish } from './space-bund-heritage-finish';
import { block, between, length, localFace, offsetPoint, panel, type Face, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Xinhongyuan, the southernmost of the three towers, just inside the bend
// from Dongyuhang Road to Xinjian Road. No unit or street number assumed.
// Hongkou planning bureau, 北外滩街道77街坊租赁住房项目, 2021-04-21, sheet 1.
// The existing building east of the parcel is marked 砼18. The plan shows
// two opposed slots, four projecting balconies and the north entrance ramp.
// https://www.shhk.gov.cn/shhk/dc2512e0-3bbe-45f8-a221-20aac6356c0f/8461e5bc-8718-4dba-913d-a03fa0206c4c/虹口区北外滩街道77街坊租赁住房项目方案公示公告附图.pdf
// https://sh.jiwu.com/loupan/155749.html photos 1463031, 1463035–38, 1463043.
// Glazing, upper bridge, open roof frame and condenser positions estimated
// from the two elevations within the mapped height of 56 m.
const way = 610345083;
const hands = [-1, 1] as const;
const pitch = 2.92;
const roof = 18 * pitch + .35;

// Dimensions scaled from the survey against the long north wall. The
// northeast and southeast returns step back independently behind the bays.
function footprint(half: number): Plan {
  const east: Plan = [
    [1.81, 5.84], [1.81, 0], [half, 0], [half, 5.29], [13, 5.29],
    [13, 7.76], [9, 7.76], [9, 11.09], [14.66, 11.09], [14.66, 18.86],
    [7.55, 18.86], [7.55, 20.96], [9.16, 20.96], [9.16, 27.45],
    [4.91, 27.45], [4.91, 26.42], [1.07, 26.42], [1.07, 18.86],
  ];
  return [...east, ...east.slice().reverse().map(([x, z]): [number, number] => [-x, z])];
}

export const bankB09: ShanghaiSite = {
  key: 'bankB09', ways: [way],
  build(lots, material) {
    const points = lots.get('way/' + way)!.points;
    // Read the long wall independently of the polygon's winding or start.
    let a = points[0], b = points[1];
    for (let i = 1; i < points.length; i++) {
      if (length(points[i - 1], points[i]) > length(a, b)) [a, b] = [points[i - 1], points[i]];
    }
    if (a[0] > b[0]) [a, b] = [b, a];
    const origin = between(a, b, .5), half = length(a, b) / 2;
    const theta = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const { g, group, finish } = block('Xinhongyuan south tower', origin, lots, material);
    const tile = heritageFinish(finish('Sand ceramic', 0xccbab0, .025, .77, .022), 'slate');
    const base = heritageFinish(finish('Granite podium', 0x857972, .07, .62, .013), 'granite');
    const edge = finish('Ivory coping', 0xd8d1c2, .13, .61, .042);
    const steel = finish('Aluminium', 0x737f80, .43, .49, .018);
    const carbon = finish('Deep green frames', 0x26383a, .32, .49, .008);
    const light = finish('Lobby light', 0xffe1a4, .08, .38, 1.14);
    const sash = new Members(g, carbon);
    const glass = [
      new Members(g, heritageFinish(finish('Blue green glass', 0x467071, .19, .31, .025), 'window')),
      new Members(g, heritageFinish(finish('Hazy glass', 0x789697, .14, .36, .059), 'window')),
      new Members(g, heritageFinish(finish('Occupied rooms', 0x706f62, .14, .37, .58), 'window')),
    ];
    const outline = footprint(half);
    const perimeter = [outline[outline.length - 1], ...outline, outline[0]];
    const offset = (d: number) => outline.map((_, i) => offsetPoint(perimeter, i + 1, -d));
    g.extrude({ points: offset(.053) }, -.47, 3.205, base);
    g.extrude({ points: outline }, 2.715, roof - 2.715, tile);
    g.extrude({ points: offset(.118) }, roof - .14, .197, edge);
    g.extrude({ points: offset(-.152) }, roof + .032, .063, steel);

    // Work in planes facing the observer. The bevel buries the outer edge
    // of the frame in the wall. A unit glass UV gives each room a curtain.
    function window(f: Face, x: number, y: number, w: number, h: number,
      panes: number, seed: number, projection = .074) {
      const l = x - w / 2, r = x + w / 2, lo = y - h / 2, hi = y + h / 2;
      const rim = (d: number, z: number) => [f(l - d, lo - d, z), f(r + d, lo - d, z),
        f(r + d, hi + d, z), f(l - d, hi + d, z)];
      const rear = rim(.064, -.019), front = rim(0, projection);
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4;
        sash.quad(rear[i], rear[j], front[j], front[i]);
      }
      // Adjacent balconies need independent lights. Keep the return and
      // front of each room on the same deterministic switch.
      const lit = (seed * seed * 17 + seed * 31 + 29) % 251 < 56;
      const bar = .053, spacing = (w + bar) / panes;
      for (let i = 0; i < panes; i++) {
        const u = l + i * spacing, v = u + spacing - bar;
        const pane = glass[lit ? 2 : (seed + i * 3) % 7 < 2 ? 1 : 0];
        pane.quad(f(v, lo, projection), f(v, hi, projection), f(u, hi, projection), f(u, lo, projection));
        if (i) sash.quad(f(u - bar, lo, projection), f(u, lo, projection),
          f(u, hi, projection), f(u - bar, hi, projection));
      }
    }

    // Exterior fan guards are cut into the flat face of the pale metal box.
    const fans = new Members(g, steel);
    function condenser(f: Face, x: number, y: number) {
      panel(g, f, [.776, .536, .375], [x, y, .162], edge);
      const at = (j: number) => {
        const a = j * Math.PI / 4;
        return f(x - .088 + .209 * Math.cos(a), y + .209 * Math.sin(a), .36);
      };
      for (let j = 0; j < 8; j++) {
        fans.triangle(f(x - .088, y, .342), at(j), at(j + 1));
      }
    }

    for (const s of hands) {
      // On an outward-looking end wall, positive southward distances
      // run right to left on the east side and left to right on the west.
      const side = (x: number, z: number): Face => (u, y, d = 0) => [s * (x + d), y, z - s * u];
      const flank = side(14.66, 11.09), back = side(half, 0);
      const deep = side(9.16, 20.96), well = side(9, 7.76);
      const bedroom = localFace(s * 6.96, 27.45, 0);
      const backLight = localFace(s * 9, 0, Math.PI);
      const recess = localFace(s * 9.13, 18.86, 0);
      // The enclosed balconies have deep wraparound lights. The tile bands
      // return to the original masonry on all four stacks.
      for (const [index, [x, z, w, d]] of [[3.1, 26.42, 4.035, 3.759], [12.718, 18.86, 3.858, 3.384]].entries()) {
        const mid = s * x, outer = z + d, face = localFace(mid, outer, 0);
        const top = roof - (index ? .615 : .032);
        g.box([w, top + .41, d + .068], [mid, (top - .41) / 2, z + d / 2 - .034], tile);
        g.box([w + .217, .163, d + .246], [mid, top + .025, z + d / 2], edge);
        for (let i = 0; i < 18; i++) {
          const y = .31 + pitch * i;
          const seed = 211 + 23 * i + 17 * s + index * 7;
          window(face, 0, y + 1.61, w - .175, 1.38, 4, seed, .067);
          for (const h of hands) {
            const end = localFace(mid + h * w / 2, outer - d / 2, -h * Math.PI / 2);
            window(end, 0, y + 1.61, d - .214, 1.38, 2, seed, .046);
          }
          if (i % 3 === 1) panel(g, face, [w + .079, .09, .244], [0, y + .806, .083], edge);
        }
      }

      for (let i = 0; i < 18; i++) {
        const y = pitch * i + 1.893, seed = 309 + 43 * i + s * 23;
        window(bedroom, .08 * s, y, 1.936, 1.589, 2, seed);
        window(recess, -.114 * s, y, 1.573, 1.499, 2, seed + 8);
        window(deep, -s * 3.492, y, .963, 1.61, 1, seed + 7);
        window(flank, -s * 1.849, y, .827, 1.606, 1, seed + 11);
        window(flank, -s * 6.687, y, 1.477, 1.541, 2, seed + 2);
        window(back, -s * 4.014, y, 1.709, 1.573, 2, seed + 1);
        window(well, -s * 1.508, y, 1.571, 1.496, 2, seed + 12);
        for (const [n, x] of [3.996, 9.218, 14.285].entries()) {
          window(backLight, s * (9 - x), y, n === 1 ? .883 : 1.833, 1.549,
            n === 1 ? 1 : 2, seed + 3 * n);
        }
        if (i % 3 !== (s > 0 ? 1 : 2)) condenser(bedroom, -s * 1.427, y - .711);
        if (i % 4 !== 2) condenser(recess, s * 1.154, y - .681);
        if (i % 4 !== 1) condenser(back, -s * 2.606, y - .704);
        if (i % 5 !== 2) condenser(backLight, s * 3.472, y - .698);
        if (i % 2 === 1) {
          panel(g, flank, [7.604, .123, .086], [-s * 3.894, y + .96, .021], steel);
          panel(g, deep, [6.39, .122, .088], [-s * 3.25, y + .96, .018], steel);
        }
      }
      for (const [x, z] of [[5.85, 27.527], [10.218, 18.922]]) {
        g.box([.083, roof - .28, .178], [s * x, roof / 2 - .1, z], edge);
      }
      // The narrow service slots have secondary casements and rows of
      // condensers tucked in behind the principal balcony line.
      const slot = localFace(s * 1.07, 23.51, s * Math.PI / 2);
      const pipe = side(half, 1.999);
      panel(g, pipe, [.085, roof - .55, .113], [0, roof / 2, .051], edge);
      for (let i = 0; i < 15; i++) {
        const y = 1.745 + i * pitch;
        window(slot, -s * .552, y, 1.41, 1.409, 2, 808 + i * 9 + 16 * s);
        if (i % 4 !== 1) condenser(slot, s * 1.846, y - .538);
      }
      // The roof guard continues around the outer edge of the end slab.
      for (const h of [53.46, 53.971]) {
        g.box([.054, .046, 5.709], [s * 8.95, h, 24.31], steel);
      }
      for (const z of [21.496, 23.397, 25.298]) {
        g.box([.063, .956, .066], [s * 8.943, 53.519, z], steel);
      }
      // Open rooftop pergola, stepped end screens and handrails.
      g.box([.379, 3.031, 6.124], [s * 4.41, 54.38, 24.95], tile);
      g.box([3.691, .133, 5.896], [s * 7.113, 53.056, 24.323], edge);
      for (const y of [53.46, 53.971]) {
        g.box([3.778, .054, .074], [s * 7.143, y, 27.174], steel);
      }
      for (const x of [5.32, 6.53, 7.741, 8.961]) {
        g.box([.069, .942, .069], [s * x, 53.531, 27.185], steel);
      }
    }

    // Short link across the head of the south cleft. The lower floors
    // retain the full depth of the recess and overlook one another.
    g.box([2.211, 9.042, 4.082], [0, 48.06, 24.113], base);
    const bridge = localFace(0, 26.154, 0);
    for (const s of hands) {
      for (const h of [44.25, 47.17, 50.09]) condenser(bridge, s * .546, h);
    }
    for (let i = 0; i < 15; i++) {
      window(localFace(0, 18.86, 0), 0, i * pitch + 1.858, 1.388, 1.438, 2, 747 + i);
    }
    for (let i = 1; i < 18; i++) {
      window(localFace(0, 5.84, Math.PI), 0, i * pitch + 1.729, 2.226, 1.799, 3, 121 + i);
    }
    for (const z of [21.97, 28.02]) g.box([9.641, .309, .478], [0, 55.8455, z], edge);
    for (let j = 0; j < 10; j++) {
      g.box([8.996, .184, .149], [0, 55.762, 22.446 + .568 * j], steel);
    }
    g.box([6.792, 2.102, 5.176], [0, 54.017, 11.237], tile);
    g.box([7.262, .184, 5.473], [0, 55.119, 11.237], edge);
    for (const s of hands) {
      g.box([2.323, 1.044, 1.681], [s * 5.468, 53.462, 9.315], steel);
      for (let j = 0; j < 5; j++) {
        g.box([2.138, .061, .103], [s * 5.468, 53.275 + j * .141, 10.161], carbon);
      }
    }

    // Granite entrance inset under the northern flight of common windows.
    g.box([3.683, 3.274, 5.732], [0, 1.28, 3.057], base);
    g.box([4.147, .238, 3.442], [0, 2.935, -1.066], edge);
    g.box([3.87, .093, 2.78], [0, 2.801, -1.161], steel);
    g.box([3.114, 2.342, .271], [0, 1.591, .1], carbon);
    for (const s of hands) {
      g.box([1.321, 1.973, .063], [s * .702, 1.608, -.051], glass[1].material);
      g.box([.047, .719, .128], [s * .123, 1.496, -.139], edge);
      g.box([.145, .058, 1.972], [s * 1.317, 2.744, -1.208], light);
      g.box([.264, 2.998, .298], [s * 1.857, 1.421, -2.341], tile);
    }
    g.box([4.137, .96, 1.632], [0, -.011, -.567], base);
    for (let j = 0; j < 3; j++) {
      g.box([4.083 - .022 * j, .7845 - .131 * j, .577], [0, -.05775 - j * .0765, -1.607 - j * .469], base);
    }
    g.box([15.007, .386, 4.259], [4.563, -.26, -2.126], base);
    g.box([1.185, .074, 2.163], [11.045, -.022, -1.477], steel);
    for (const x of [-1.652, 1.652]) {
      g.box([.094, .927, .139], [x, 1.63, .161], steel);
      g.box([.086, .794, .023], [x, 1.632, .085], light);
    }
    g.box([2.879, .079, .064], [0, 2.255, -.084], steel);
    const ramp: Plan = [[1.997, -2.553], [10.507, -2.553], [10.507, -.158], [1.997, -.158]];
    const top = (x: number) => .457 - .054 * (x - 1.997);
    const rail = new Members(g, steel);
    for (const h of [.576, .935]) {
      rail.strut([2.209, top(2.209) + h, -2.426], [10.323, top(10.323) + h, -2.426], .051, 6);
    }
    for (let i = 0; i <= 6; i++) {
      const x = 2.209 + i * 8.114 / 6;
      rail.strut([x, top(x) - .035, -2.426], [x, top(x) + .94, -2.426], .048);
    }
    rail.flush();
    const stone = new Members(g, base);
    for (let i = 0; i < 4; i++) {
      const [x, z] = ramp[i], [u, v] = ramp[(i + 1) % 4];
      stone.quad([x, -.473, z], [x, top(x), z], [u, top(u), v], [u, -.473, v]);
    }
    stone.quad([1.997, top(1.997), -.158], [10.507, top(10.507), -.158],
      [10.507, top(10.507), -2.553], [1.997, top(1.997), -2.553]);
    stone.flush();
    sash.flush();
    fans.flush();
    for (const panes of glass) panes.flush();
    const result = group();
    for (const mesh of result.children as Mesh[]) mesh.geometry.rotateY(-theta);
    return result;
  },
};
