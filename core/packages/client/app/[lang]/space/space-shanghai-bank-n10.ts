import { block, length, type Face, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import { solid } from './space-shanghai-west-campus-detail';
import type { Vec3 } from './space-state';

// The stepped waterfront block immediately west of SDIC, seen from the
// shipyard. This is an addition to authored/hongkou/river-148 only.
// https://www.openstreetmap.org/way/1322937148
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214188/439104
// The district reference identifies the harbour, not an individual tenant.
// https://www.shhk.gov.cn/zjhk/001003/001003001/20170417/9f1b4199-e29b-4bd2-9df5-031cfcd302a4.html
// See design/space/references/hongkou-river.md and the night view from
// 1777 Binjiang Avenue. The original 56 m height, twelve levels, cornice
// projections, rooftop screens, blind positions and lighting are estimates.
const way = 1322937148;
const base = 5.65, roof = 56, pitch = (roof - 2.3 - base) / 11;

// Zero-based spans [first, end) selected from dark cells in the original
// terraces mesh. Row order and mullion spacing follow waterfront() in
// design/space/scripts/hongkou_towers.py. None replaces the 397 old panes.
type Span = [first: number, end: number];
const offices: Record<number, Span[][]> = {
  2: [
    [[1, 5], [10, 13], [25, 28], [34, 37]],
    [[1, 3], [11, 17], [25, 28], [34, 38]],
    [[2, 5], [20, 23], [25, 28]],
    [[17, 21], [34, 36]],
    [[0, 3], [4, 6], [15, 18], [24, 29], [32, 34]],
    [[1, 6], [7, 11], [25, 29], [33, 36]],
    [[6, 9], [16, 19], [28, 32], [35, 38]],
    [[6, 8], [24, 27]],
    [[10, 16], [25, 29], [34, 36]],
    [[8, 12], [21, 24], [31, 34]],
    [[3, 8], [12, 17], [23, 28]],
  ],
  1: [
    [[0, 3]], [[8, 11]], [[5, 8]], [[2, 5]], [[2, 5], [8, 11]], [[0, 3]],
    [[0, 3]], [[7, 11]], [[3, 5]], [[6, 11]], [[6, 10]],
  ],
  3: [
    [[9, 12]], [[5, 7]], [[0, 3]], [[0, 4]], [[5, 8]], [[4, 8]],
    [[3, 5]], [[1, 4]], [[9, 12]], [[1, 3]], [[7, 10]],
  ],
  5: [
    [[6, 9]], [[3, 5]], [[6, 8]], [[4, 8]], [[1, 4]], [[7, 9]],
    [[6, 11]], [[2, 5]], [[8, 11]], [[3, 4]], [[5, 8]],
  ],
  11: [
    [[0, 3]], [[6, 9]], [[7, 10]], [[4, 8]], [[9, 11]], [[7, 10]],
    [[0, 4]], [[1, 4]], [[3, 5]], [[4, 7]], [[0, 3]],
  ],
};

export const bankN10: ShanghaiSite = {
  key: 'bankN10', ways: [], requires: [way],
  build(lots, material) {
    const { g, outline, finish, group } = block('North Bund west of SDIC', [956.17664, 128.04955], lots, material);
    const source = outline(way);
    // Keep vertex zero and the Blender site's winding after axis conversion.
    const plan = [source[0], ...source.slice(1).reverse()];
    const edges = plan.map(([x, z], i) => {
      const b = plan[(i + 1) % plan.length], w = length(plan[i], b);
      const c = (b[0] - x) / w, s = (b[1] - z) / w;
      const at: Face = (u, y, d = 0) => [x + c * u - s * d, y, z + s * u + c * d];
      const count = Math.round(w / 1.62);
      return { c, s, at, count, unit: w / count };
    });
    if (edges.length !== 12 || edges[2].count !== 38 || [12, 12, 14, 13].some(
      (n, i) => edges[[1, 3, 5, 11][i]].count !== n)) {
      throw Error('Recheck river-148 against the existing curtain-wall grid');
    }
    const layers: Members[] = [];
    const layer = (role: string, color: number, metal: number, rough: number, power = 0) => {
      const m = new Members(g, finish(role, color, metal, rough, power));
      layers.push(m);
      return m;
    };
    const shadow = layer('recessed shade', 0x273746, .19, .42);
    const bronze = layer('anodised bronze', 0x916e47, .52, .32, .027);
    const pewter = layer('silver pressure caps', 0x91a3aa, .56, .33, .019);
    const sill = layer('pale stone fascia', 0xcebf9c, .2, .54, .084);
    const wash = layer('reflected amber', 0xedb869, .17, .43, .595);
    const amber = layer('gold soffit', 0xffcf80, .1, .36, 1.26);
    const white = layer('warm white diffuser', 0xffe1a0, .09, .31, 1.81);
    const office = layer('lit office', 0xffdeb0, .16, .44, .686);
    const cool = layer('sky lit office', 0xb4d3e6, .12, .39, .428);
    const blind = layer('closed blinds', 0x7f8384, .19, .55, .228);

    // Form a continuous section through the T-shaped plan. At the two
    // narrow returns the mitres turn inward, with no floating end pieces.
    const corners = plan.map(([x, z], i) => {
      const a = edges[(i + edges.length - 1) % edges.length], b = edges[i];
      const t = 1 / (1 + a.c * b.c + a.s * b.s);
      return (y: number, d: number): Vec3 => [x - (a.s + b.s) * t * d, y, z + (a.c + b.c) * t * d];
    });
    type Step = [dy: number, out: number, finish: Members];
    function section(y: number, [h, depth]: Point, steps: Step[]) {
      let lower = corners.map(p => p(y + h, depth));
      for (const [dy, d, m] of steps) {
        const upper = corners.map(p => p(y + dy, d));
        for (let i = 0; i < corners.length; i++) {
          const j = (i + 1) % corners.length;
          m.quad(lower[i], lower[j], upper[j], upper[i]);
        }
        lower = upper;
      }
    }
    // Return the original stone toe through grade. Leave lobby glass,
    // entrances and the lower light channel at +5.16 m untouched.
    section(0, [-1.06 - g.group.position.y, .237], [
      [.092, .237, shadow], [.15, .207, pewter], [.15, .168, bronze],
    ]);

    // Retain each original 470 mm luminous strip at +45 mm relative to
    // the slab. Bracket it with a projecting lower reflector and a folded
    // upper sill. The two sections start inside the existing pewter rail.
    for (let j = 1; j <= 11; j++) {
      const y = base + pitch * j;
      const accent = j === 11 || j % 3 === 0;
      section(y, [-.472, .399], [
        [-.495, .834, bronze], [-.509, 1.028, wash],
        [-.314, 1.028, accent ? white : amber], [-.303, .818, wash], [-.303, .415, bronze],
      ]);
      section(y, [.306, .431], [
        [.359, .942, wash], [.654, .942, accent ? amber : wash],
        [.715, .865, sill], [.715, .055, pewter],
      ]);
    }
    // The old roof wash begins at +55.3515 m. Face only the stone below
    // it. The upper coping returns onto the original roof plate.
    section(roof, [-1.607, .523], [
      [-1.592, .989, bronze], [-1.446, 1.136, amber],
      [-.879, 1.136, white], [-.81, .972, wash], [-.81, .542, bronze],
    ]);
    section(roof, [-.024, .531], [
      [.053, .862, pewter], [.219, .862, amber], [.278, .711, bronze],
      [.278, -.37, pewter], [-.025, -.37, shadow],
    ]);

    // The original vertical bronze flats are 148 mm wide, interrupted by a
    // deeper 449 mm pier every fifth light. Return their sides into the
    // existing metal. Each extrusion stops short of the luminous rail.
    function jamb(at: Face, x: number, y: number, primary: boolean) {
      const l = x + (primary ? .047 : .014), r = x + (primary ? .444 : .131);
      const b = y + (y === base ? .015 : .671), t = y + pitch - .486;
      const back = primary ? .61 : .093, front = primary ? .768 : .316;
      const a = at(l, b, front), c = at(r, b, front), A = at(l, t, front), C = at(r, t, front);
      shadow.quad(at(l, b, back), a, A, at(l, t, back));
      shadow.quad(c, at(r, b, back), at(r, t, back), C);
      (primary ? bronze : pewter).quad(a, c, C, A);
      // Only the lowest row starts above open glass instead of a folded sill.
      if (y === base) bronze.quad(at(l, b, back), at(r, b, back), c, a);
    }

    // Each bay has a recessed light plane seated between two returns.
    // Vary the blind drop and the lit ceiling width by suite. Contiguous
    // groups share a colour, including the stacked riverside bays.
    function room(edge: number, row: number, col: number, suite: number) {
      const { at, unit } = edges[edge];
      const l = col * unit + (col % 5 ? .163 : .502), r = (col + 1) * unit - .058;
      const y = base + pitch * row, lo = y + 1.105, hi = y + pitch - .785;
      const shade = (suite + 3 * col) % 7;
      const lowered = shade < 2 ? .44 + .313 * shade : .095;
      const header = hi - lowered;
      const panel = (m: Members, b: number, t: number, left = l, right = r) =>
        m.quad(at(left, b, .159), at(right, b, .159), at(right, t, .159), at(left, t, .159));
      const quiet = suite % 6 === 0;
      const lit = quiet ? blind : suite % 5 === 1 ? cool : office;
      const cut = shade === 0 || shade === 4 ? l + .264 * (r - l) : l;
      if (cut > l) panel(shadow, lo, header, l, cut);
      panel(lit, lo, header - .289, cut);
      panel(quiet ? cool : shade === 2 ? white : office, header - .289, header, cut);
      panel(blind, header, hi);
      // The two cheeks, sill and soffit go back into the wall.
      // Their edges face inward towards the visible recess.
      shadow.quad(at(l, lo, -.014), at(l, hi, -.014), at(l, hi, .329), at(l, lo, .329));
      bronze.quad(at(r, lo, .329), at(r, hi, .329), at(r, hi, -.014), at(r, lo, -.014));
      pewter.quad(at(l, lo, .348), at(r, lo, .348), at(r, lo, -.014), at(l, lo, -.014));
      (quiet ? shadow : wash).quad(at(l, hi, -.014), at(r, hi, -.014), at(r, hi, .352), at(l, hi, .352));
    }
    for (const [key, floors] of Object.entries(offices)) {
      const index = Number(key), { count, at, unit } = edges[index];
      floors.forEach((spans, row) => {
        for (let j = 0; j < count; j++) jamb(at, unit * j, base + pitch * row, j % 5 === 0);
        for (const [first, end] of spans) {
          const stacked = index === 2 && first === 25 && row <= 2;
          const suite = stacked ? 13 : first * 7 + row * 13 + index;
          for (let j = first; j < end; j++) room(index, row, j, suite);
        }
      });
    }

    // Two low banks of roof screening on the broad south arm, set back
    // from the parapet. The tall north return stays clear of these frames.
    function screen(a: number, b: number, d: number, h: number, cells: number) {
      const { at } = edges[2];
      const width = b - a, mid = (a + b) / 2;
      solid(shadow, at, [mid, roof + h / 2 - .032, d - 2.31], [width, h, 4.62]);
      solid(pewter, at, [mid, roof + h + .019, d - 2.31], [width + .27, .146, 4.9]);
      for (let i = 0; i <= cells; i++) {
        const x = a + width * i / cells;
        solid(bronze, at, [x, roof + h / 2 - .01, d + .146], [.099, h, .342]);
        if (i < cells) {
          const height = roof + h - .314;
          const end = a + width * (i + 1) / cells;
          (i % 4 === 2 ? office : wash).quad(at(x, height, d + .089), at(end, height, d + .089),
            at(end, height + .274, d + .089), at(x, height + .274, d + .089));
        }
      }
      for (let j = 1; j < 5; j++) {
        solid(pewter, at, [mid, roof + (h - .29) * j / 5, d + .118], [width, .072, .256]);
      }
    }
    screen(4.35, 19.87, -4.14, 1.61, 12);
    screen(24.65, 44.81, -3.06, 2.14, 16);
    for (const m of layers) m.flush();
    return group();
  },
};
