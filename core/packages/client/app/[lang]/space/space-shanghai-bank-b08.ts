import * as THREE from 'three';
import { heritageFinish } from './space-bund-heritage-finish';
import { block, length, localFace, offsetPoint, panel, type Face } from './space-shanghai-block';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';

// Eastern high-rise in the row north of the Mingjiang Qixingcheng garden.
// OSM records apartments, 31 levels and 93 m, but no individual street number.
// https://www.openstreetmap.org/way/612173027
// https://sh.jiwu.com/loupan/155746.html (garden elevations and lower storeys)
// https://www.fang.com/xiaoqu/sh-1210021031/ (north returns and silver cupolas)
// The three stair bays follow the mapped notches. Balcony curvature, windows,
// roof profiles and entrance dimensions are proportional estimates from photos.
const way = 612173027;
export const bankB08: ShanghaiSite = {
  key: 'bankB08', ways: [way],
  build(lots, material) {
    const { g, outline, finish, group } = block('Mingjiang garden east residence', [-776, -68], lots, material);
    const footprint = outline(way);
    const width = length(footprint[1], footprint[2]);
    if (footprint.length !== 16 || Math.abs(width - 61.79) > .12) throw Error('Check the east garden frontage');
    const ivory = finish('warm ivory render', 0xe1d7c5, .026, .79, .061);
    const stone = heritageFinish(finish('sandstone facing', 0xbca487, .04, .69, .052), 'granite');
    const white = finish('pale balcony edges', 0xf2ecdd, .096, .51, .092);
    const dark = finish('anodised frames', 0x344149, .38, .39, .019);
    const nickel = finish('spun alloy roofs', 0xa7adb0, .42, .381, .11);
    const glass = heritageFinish(finish('shaded bay panes', 0x476070, .238, .278, .024), 'window');
    const lit = heritageFinish(finish('evening curtains', 0x768487, .168, .379, .73), 'window');
    const cyan = heritageFinish(finish('blue crown panels', 0x348090, .321, .268, .071), 'window');
    const rail = architecturalGlass(finish('balcony screens', 0x9caeb1, .08, .24, .013));
    const bands = new Map<THREE.Material, number[]>();
    function quad(m: THREE.Material, a: Vec3, b: Vec3, c: Vec3, d: Vec3) {
      let list = bands.get(m);
      if (!list) bands.set(m, list = []);
      list.push(...a, ...b, ...c, ...a, ...c, ...d);
    }
    const side = (i: number) => {
      const a = footprint[i], b = footprint[(i + 1) % footprint.length];
      return localFace(a[0], a[1], Math.atan2(b[1] - a[1], b[0] - a[0]));
    };
    const front = side(1);
    const floor = (i: number) => i < 3 ? i * 3.04 : 9.12 + (i - 3) * 2.87;
    const roof = floor(31);
    function room(row: number, stack: number) {
      const n = Math.sin(53.781 * stack + 76.113 * row + stack * row * .327) * 1373.21;
      return n - Math.floor(n) < .257 ? lit : glass;
    }

    // The old building's origin is 35 cm above the bare earth here. Continue
    // the full traced footprint below grade and retain the original roof datum.
    g.extrude({ points: footprint }, -.43, roof + .43, ivory);
    const ring = [footprint[footprint.length - 1], ...footprint, footprint[0]];
    function moulding(m: THREE.Material, profile: [number, number][]) {
      const slice = (d: number, h: number) => footprint.map((_, i): Vec3 => {
        const [x, z] = offsetPoint(ring, i + 1, d);
        return [x, h, z];
      });
      let lower = slice(...profile[0]);
      for (const [d, y] of profile.slice(1)) {
        const upper = slice(d, y);
        for (let i = 0; i < lower.length; i++) {
          const j = (i + 1) % lower.length;
          quad(m, lower[i], lower[j], upper[j], upper[i]);
        }
        lower = upper;
      }
    }
    function course(bottom: number, top: number, depth: number, m: THREE.Material) {
      moulding(m, [[-.033, bottom], [depth, bottom + .023], [depth, top - .021], [-.03, top]]);
    }
    course(-.38, 9.08, .052, stone);
    course(9.018, 9.264, .193, white);
    course(floor(9) + .028, floor(18), .027, stone);
    course(floor(23) - .156, floor(23) + .106, .216, white);
    course(roof - .203, roof + .04, .271, white);
    moulding(white, [[.064, roof - .053], [.064, roof + .37], [.012, roof + .415],
      [-.217, roof + .415], [-.217, roof - .057]]);

    // A folded return anchors the south lights. The window shader handles
    // the reveal and curtain behind each sash.
    function sash(f: Face, x: number, w: number, lo: number, hi: number, m: THREE.Material, d = .088) {
      const l = x - w / 2, r = x + w / 2;
      const a = f(l, lo, d), b = f(r, lo, d);
      quad(m, a, b, f(r, hi, d), f(l, hi, d));
      quad(dark, f(l, lo - .041, -.032), f(r, lo - .041, -.032), b, a);
    }

    // The outer lights become tall blue ribbons at the upper belt. Below,
    // each three-sided oriel has a projecting pale sill and a dark head.
    function oriel(x: number, y: number, m: THREE.Material) {
      const path = (h: number) => [
        front(x - 1.103, h, -.064), front(x - .816, h, .594),
        front(x + .816, h, .594), front(x + 1.103, h, -.064),
      ];
      const foot = path(y + .306), lip = path(y + .515), head = path(y + 2.609);
      quad(white, foot[3], foot[2], foot[1], foot[0]);
      for (let i = 0; i < 3; i++) {
        quad(white, foot[i], foot[i + 1], lip[i + 1], lip[i]);
        quad(m, lip[i], lip[i + 1], head[i + 1], head[i]);
      }
      quad(dark, head[0], head[1], head[2], head[3]);
    }

    // The two lower glazed bands sit in broad painted spandrels above
    // the recessed garden frontage. Their bow continues up the balconies.
    const half = 4.795;
    const bow = (i: number) => 1.68 - .544 * (i / 2 - 1) ** 2;
    function gardenBay(x: number, unit: number) {
      const p = (i: number, y: number, back = false) =>
        front(x + (i / 2 - 1) * half, y, back ? -.16 : bow(i));
      const y = [2.781, 3.435, 5.021, 6.529, 8.227, floor(3) - .112];
      for (let i = 0; i < 4; i++) {
        quad(ivory, p(i, y[0], true), p(i + 1, y[0], true), p(i + 1, y[0]), p(i, y[0]));
      }
      const path = (h: number) => [p(0, h, true), p(0, h), p(1, h), p(2, h), p(3, h), p(4, h), p(4, h, true)];
      for (let k = 0; k < 5; k++) {
        const a = path(y[k]), b = path(y[k + 1]);
        for (let i = 0; i < 6; i++) {
          const m = k % 2 ? room(k, unit * 2 + (i < 3 ? 1 : 2)) : ivory;
          quad(m, a[i], a[i + 1], b[i + 1], b[i]);
        }
      }
      panel(g, front, [.195, 9.496, 1.895], [x, 4.341, .803], ivory);
      for (const s of [-1, 1]) {
        panel(g, front, [.274, 3.39, 1.315], [x + s * 4.711, 1.259, .553], ivory);
      }
    }

    // Each landing serves a mirrored pair. Follow the shallow bow of the
    // two decks continuously through their centre party wall. A few residents
    // have glazed in the upper part, leaving the same lower guard all along.
    function balcony(x: number, storey: number, unit: number) {
      const y = floor(storey);
      const point = (i: number, h: number, back = false) =>
        front(x + (i / 2 - 1) * half, y + h, back ? -.16 : bow(i));
      for (let i = 0; i < 4; i++) {
        const j = i + 1;
        const a = point(i, -.112), b = point(j, -.112), c = point(j, .138), d = point(i, .138);
        quad(white, a, b, c, d);
        quad(stone, point(i, -.112, true), point(j, -.112, true), b, a);
        quad(ivory, d, c, point(j, .138, true), point(i, .138, true));
        const left = point(i, 1.098), right = point(j, 1.098);
        quad(rail, d, c, right, left);
        quad(white, left, right, point(j, 1.158), point(i, 1.158));
        if ((storey * 7 + unit * 11 + (i < 2 ? 0 : 4)) % 13 < 4) {
          const soffit = floor(storey + 1) - y - (storey === 28 ? .135 : .112);
          quad(rail, point(i, 1.158), point(j, 1.158), point(j, soffit), point(i, soffit));
        }
      }
      for (const sign of [-1, 1]) {
        const i = sign < 0 ? 0 : 4;
        const l = (h: number) => point(i, h, sign < 0);
        const r = (h: number) => point(i, h, sign > 0);
        quad(white, l(-.112), r(-.112), r(.138), l(.138));
        quad(rail, l(.138), r(.138), r(1.136), l(1.136));
        const u = x + sign * 2.396;
        sash(front, u, 3.667, y + .154, y + 2.53, room(storey, 6 + unit * 2 + sign));
        const post = u + sign * .027;
        quad(white, front(post - .029, y + .127, 1.532), front(post + .029, y + .127, 1.532),
          front(post + .029, y + 1.14, 1.562), front(post - .029, y + 1.14, 1.562));
      }
    }

    for (let unit = 0; unit < 3; unit++) {
      const x = (unit + .5) * width / 3;
      gardenBay(x, unit);
      const mid = (floor(29) + floor(3)) / 2, height = floor(29) - floor(3);
      panel(g, front, [.18, height + .18, 1.865], [x, mid, .784], ivory);
      for (const s of [-1, 1]) {
        panel(g, front, [.18, height + .15, 1.31], [x + s * 4.859, mid, .52], ivory);
      }
      for (let row = 0; row < 31; row++) {
        const y = floor(row);
        for (const s of [-1, 1]) {
          for (let j = 0; j < 2; j++) {
            const u = x + s * (6.173 + 2.766 * j);
            const m = room(row, unit * 4 + s * (j + 1) + 37);
            if (row < 3) sash(front, u, 1.845, y + .625, y + 2.559, m);
            else if (row >= 23 && (j === 0 || unit === 0 && s < 0 || unit === 2 && s > 0)) {
              sash(front, u, 1.823, y + .126, y + 2.795, cyan, .134);
              sash(front, u, 1.853, y + 1.702, y + 1.797, dark, .152);
            } else oriel(u, y, m);
          }
          if (row === 0 || row >= 29) {
            const u = x + s * 2.41;
            sash(front, u, 4.354, y + .419, y + 2.492, room(row, 72 + s + unit * 3), .227);
            panel(g, front, [.072, 2.157, .326], [u, y + 1.482, .088], dark);
          }
        }
        if (row >= 3 && row < 29) balcony(x, row, unit);
      }
      // White returns frame the upper sunrooms and the aligned roof lanterns.
      panel(g, front, [9.673, .304, 1.701], [x, floor(29) + .017, .781], white);
      for (const s of [-1, 1]) {
        panel(g, front, [.206, 5.57, .521], [x + s * 4.654, floor(29) + 2.858, .218], ivory);
      }
      panel(g, front, [9.697, .252, .975], [x, roof - .084, .412], white);
      const hub = front(x, roof, -6.51);
      // Lathe the silver shell continuously so adjacent bands share edges.
      const circle = (y: number, r: number) => (i: number): Vec3 => {
        const a = i * Math.PI / 6;
        return [hub[0] + Math.sin(a) * r, y, hub[2] + Math.cos(a) * r];
      };
      let lower = circle(roof - .105, 3.135);
      const band = (y: number, r: number, m: THREE.Material) => {
        const upper = circle(y, r);
        for (let i = 0; i < 12; i++) quad(m, lower(i), lower(i + 1), upper(i + 1), upper(i));
        lower = upper;
      };
      band(90.291, 3.137, ivory);
      band(90.539, 3.201, white);
      band(91.18, 2.648, nickel);
      band(91.902, 1.829, nickel);
      band(92.358, .574, nickel);
      band(92.852, .469, dark);
      band(93, .588, nickel);
      for (let j = 1; j <= 9; j += 2) quad(nickel, lower(0), lower(j), lower(j + 1), lower(j + 2));
    }

    // East and west ends have only three files of windows. The north wall
    // follows the oblique service bays rather than flattening their returns.
    for (let i = 0; i < footprint.length; i++) {
      if (i === 1) continue;
      const f = side(i), span = length(footprint[i], footprint[(i + 1) % footprint.length]);
      const end = i === 0 || i === 2, core = i === 5 || i === 9 || i === 13;
      const count = end ? 3 : core ? 2 : Math.max(1, Math.round(span / 3.961));
      for (let row = core ? 1 : 0; row < 31; row++) {
        for (let j = 0; j < count; j++) {
          const u = end ? (i === 0 ? 1 : -1) * (2.138 + 2.645 * j) + (i === 0 ? 0 : span)
            : (j + .5) * span / count;
          const w = end ? j === 0 ? 1.916 : .73 : core ? 1.588 : span / count * .504;
          const y = floor(row);
          const m = room(row, 91 + i * 3 + j);
          if (core) sash(f, u, w, y + .628, y + 2.397, m);
          else {
            // Shallow tilted lights intersect the outer finish at the sill.
            const d = row < 3 ? .052 : row >= 9 && row < 18 ? .027 : 0;
            quad(m, f(u - w / 2, y + .628, d - .002), f(u + w / 2, y + .628, d - .002),
              f(u + w / 2, y + 2.397, d + .072), f(u - w / 2, y + 2.397, d + .072));
          }
        }
      }
      if (!core) continue;
      const x = span / 2;
      panel(g, f, [3.334, 2.744, .303], [x, 1.336, .117], dark);
      for (const s of [-1, 1]) {
        panel(g, f, [1.449, 2.336, .162], [x + .77 * s, 1.309, .239], lit);
        panel(g, f, [.046, .649, .122], [x + .14 * s, 1.28, .357], nickel);
        panel(g, f, [.185, 2.825, .563], [x + 1.796 * s, 1.328, .207], stone);
        g.beam(f(x + 1.619 * s, 3.785, .004), f(x + 1.619 * s, 2.827, 1.745), .059, dark);
      }
      panel(g, f, [4.264, .211, 2.17], [x, 2.828, .914], white);
      panel(g, f, [4.186, .066, .09], [x, 2.842, 1.995], dark);
      panel(g, f, [4.279, .549, 1.343], [x, -.198, .618], stone);
      panel(g, f, [4.591, .372, .56], [x, -.255, 1.546], stone);
      panel(g, f, [4.893, .203, .468], [x, -.318, 2.036], stone);
      panel(g, f, [span * .737, 1.763, 4.3], [x, roof + .771, -4.207], ivory);
      panel(g, f, [span * .769, .201, 4.577], [x, roof + 1.703, -4.21], white);
      for (let j = 0; j < 4; j++) {
        panel(g, f, [span * .39, .107, .192], [x, roof + .493 + j * .216, -2.019], dark);
      }
    }
    for (const [mat, xyz] of bands) {
      const geo = new THREE.BufferGeometry(), uv = [];
      for (let i = 0; i < xyz.length; i += 18) uv.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
      geo.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.computeVertexNormals();
      g.add(geo, mat);
    }
    return group();
  },
};
