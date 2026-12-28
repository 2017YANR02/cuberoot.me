import * as THREE from 'three';
import { heritageFinish } from './space-bund-heritage-finish';
import { block, length, onFace, panel, removeCollinearCaps, type Face, type Plan } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Huimin Road, second row back from the bend. The mapped house is unnamed.
// The district's conservation account describes pale blue-grey brick and
// narrow carved surrounds. The lane survey records two timber-framed floors.
// https://www.openstreetmap.org/way/1371845599
// https://www.shhk.gov.cn/xwzx/002006/20190508/7199b7c0-1af5-4569-b321-b3e6f25eeab3.html
// https://blog.sina.com.cn/s/blog_5d1bdf480102w2n8.html
// https://www.sohu.com/a/208203636_556717
// Six bays, courtyard depths, tile profile and individual openings are
// estimates for the interior row. No house number or commercial identity.
type Mat = THREE.Material;
type Aperture = [x: number, low: number, width: number, high: number];
const pair = [-1, 1] as const;
const court = 1.91, eaves = 6.94, crown = 9.17;
const buried = -.404; // The local origin is 352 mm above the street.

export const bankC10: ShanghaiSite = {
  key: 'bankC10',
  ways: [1371845599],
  build(lots, material) {
    const { g, finish, outline, group } = block('Huimin Road inner lane houses', [808, -68], lots, material);
    const [a, b, c, d] = outline(1371845599);
    const width = length(a, b), half = width / 2, bay = width / 6;
    const depth = (length(b, c) + length(a, d)) / 2, ridge = (depth + court) / 2;
    // Interpolate between surveyed edges to keep the skew of both gables.
    const lane: Face = (u, y, out = 0) => {
      const t = u / width + .5, s = -out / depth;
      const axis = (i: number) => (1 - s) * ((1 - t) * b[i] + t * a[i]) + s * ((1 - t) * c[i] + t * d[i]);
      return [axis(0), y, axis(1)];
    };
    const hall: Face = (x, y, o = 0) => lane(x, y, o - court);
    const rear: Face = (x, y, o = 0) => lane(-x, y, -depth - o);
    const brick = exteriorFinish(finish('blue grey brick', 0x9ea9a6, .046, .81, .139), 'brick');
    const red = exteriorFinish(finish('fired clay trim', 0xa65a44, .044, .733, .131), 'brick');
    const stone = heritageFinish(finish('carved stone', 0xd0c5ac, .081, .693, .225), 'granite');
    const tile = exteriorFinish(finish('grey clay roof tiles', 0x515d64, .057, .707, .107), 'tile');
    const wood = heritageFinish(finish('dark lacquer and timber', 0x382d2a, .123, .461, .101), 'wood');
    const paint = heritageFinish(finish('deep green joinery', 0x375b54, .124, .466, .129), 'wood');
    const brass = finish('cast brass', 0xb99053, .546, .325, .223);
    const glass = heritageFinish(finish('unlit sash', 0x526973, .307, .146, .072), 'window');
    const lit = heritageFinish(finish('warm interior', 0xb79b75, .119, .294, .786), 'window');
    const box = (f: Face, m: Mat, x: number, y: number, z: number, w: number, h: number, l: number) =>
      panel(g, f, [w, h, l], [x, y, z], m);

    function relief(f: Face, points: Plan, at: number, thick: number, m: Mat, holes: THREE.Path[] = []) {
      const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
      shape.holes = holes;
      const mesh = new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false, curveSegments: 10 });
      removeCollinearCaps(mesh);
      onFace(g, f, mesh.translate(0, 0, at), m);
    }
    const opening = ([x, lo, w, hi]: Aperture) => {
      const path = new THREE.Path();
      path.moveTo(x - w / 2, lo);
      path.lineTo(x + w / 2, lo);
      path.lineTo(x + w / 2, hi);
      path.lineTo(x - w / 2, hi);
      path.closePath();
      return path;
    };
    function screen(f: Face, h: number, cuts: Aperture[]) {
      // House the ends of the long walls inside the 203 mm gable returns.
      const end = half - .158;
      relief(f, [[-end, buried], [end, buried], [end, h], [-end, h]], -.216, .216, brick, cuts.map(opening));
    }

    // The sash sits well inside a cut reveal. Keep the warm backing visible
    // only through an opening and carry each transom into the masonry.
    function sash(f: Face, [x, lo, w, hi]: Aperture, count: number, glow: boolean) {
      const h = hi - lo, y = lo + h / 2;
      box(f, glow ? lit : glass, x, y, -.185, w + .023, h + .025, .037);
      for (let j = 0; j <= count; j++)
        box(f, j === 0 || j === count ? wood : paint, x + w * (j / count - .5), y, -.112, .067, h + .013, .123);
      for (const a of [0, .51, .791, 1])
        box(f, paint, x, lo + h * a, -.095, w + .033, .062, .132);
      box(f, stone, x, lo - .033, -.031, w + .259, .11, .317);
      box(f, red, x, hi + .106, .019, w + .322, .179, .063);
      for (const side of pair) {
        for (const k of [.064, .931])
          box(f, red, x + side * (w / 2 + .079), lo + k * h, .015, .15, .166, .052);
      }
    }

    // Stepped lintels, stone plinths and paired ring pulls face the narrow
    // lane. Each door opens onto its own unroofed light court.
    function gate(x: number, index: number) {
      const f: Face = (u, y, o = 0) => lane(u + x, y, o);
      box(f, stone, 0, -.27, .012, 1.754, .239, .463);
      for (const s of pair) {
        box(f, wood, s * .345, 1.005, -.101, .687, 2.337, .148);
        for (const h of [.086, 1.124, 1.917])
          box(f, paint, s * .345, h, -.018, .649, .081, .042);
        for (const x of [.064, .621])
          box(f, wood, s * x, 1.063, -.009, .058, 2.096, .05);
        box(f, stone, s * .773, 1.074, -.029, .198, 2.488, .322);
        box(f, stone, s * .781, .071, .006, .274, .451, .367);
        box(f, stone, s * .788, 2.091, .021, .263, .156, .361);
        box(f, brass, s * .161, 1.119, .004, .108, .151, .053);
        const ring = new THREE.TorusGeometry(.077, .0115, 5, 12);
        onFace(g, f, ring.translate(s * .161, 1.039, .034), brass);
      }
      box(f, stone, 0, 2.229, .026, 1.974, .157, .347);
      box(f, red, 0, 2.36, .039, 2.128, .121, .337);
      const rise = index % 2 ? .319 : .457;
      relief(f, [[-1.104, 2.409], [-.781, 2.543], [0, 2.543 + rise], [.781, 2.543], [1.104, 2.409]],
        -.154, .288, stone);
      relief(f, [[-.723, 2.483], [0, 2.427 + rise], [.723, 2.483]], .118, .045, red);
      const boss = new THREE.CylinderGeometry(.089, .108, .06, 8).rotateX(Math.PI / 2);
      onFace(g, f, boss.translate(0, 2.553 + .174 * rise, .167), stone);
      for (const s of pair) {
        const scroll: Plan = [[.099, .006], [.294, .014], [.422, .089], [.362, .085],
          [.32, .057], [.228, .053], [.14, .1]];
        relief(f, scroll.map(([u, v]) => [s * u, 2.5 + v * rise * 3]), .15, .047, stone);
      }
    }

    const doors: Aperture[] = [], frontCuts: Aperture[] = [], backCuts: Aperture[] = [];
    for (let i = 0; i < 6; i++) {
      const x = (i - 2.5) * bay;
      doors.push([x, -.165, 1.36, 2.166]);
      gate(x, i);
      const long: Aperture = [x, .106, 2.32, 2.961];
      const high: Aperture = [x, 4.066, 1.956, 6.29];
      frontCuts.push(long, high);
      sash(hall, long, 4, i === 1 || i === 4);
      sash(hall, high, 4, i % 3 !== 1);
      for (const s of pair) {
        const u = x + s * 1.34;
        box(hall, paint, u, 5.149, .041, .454, 2.049, .107);
        for (let j = 0; j < 9; j++)
          box(hall, wood, u, 4.321 + j * .206, .102, .357, .057, .029);
      }
      const kitchen: Aperture = [x + .591, .816, 1.193, 2.521];
      const stair: Aperture = [x, 4.181, 1.473, 6.017];
      const door: Aperture = [x - .917, -.241, .931, 2.506];
      backCuts.push(kitchen, stair, door);
      sash(rear, kitchen, 2, i === 2 || i === 5);
      sash(rear, stair, 3, i % 2 === 0);
      box(rear, paint, door[0], 1.129, -.117, .97, 2.778, .117);
      box(rear, stone, door[0], -.256, -.011, 1.156, .147, .358);
      box(rear, wood, door[0], 2.043, -.029, .848, .744, .095);
      box(rear, glass, door[0], 2.043, .017, .723, .604, .022);
      box(rear, wood, door[0], 2.041, .031, .781, .054, .034);
      box(rear, brass, door[0] + .325, .947, -.043, .044, .205, .091);
    }
    screen(lane, 2.398, doors);
    screen(hall, eaves, frontCuts);
    screen(rear, eaves, backCuts);
    box(lane, stone, 0, -.268, -court / 2, width - .128, .261, court + .047);
    // Break the pitched coping at each pediment to expose the carved face.
    for (let i = 0; i <= 6; i++) {
      const a = i === 0 ? -half + .014 : (i - 3.5) * bay + 1.023;
      const b = i === 6 ? half - .014 : (i - 2.5) * bay - 1.023;
      const x = (a + b) / 2;
      box(lane, red, x, 2.351, -.082, b - a, .121, .297);
      box(lane, tile, x, 2.434, -.094, b - a + .042, .091, .402);
      box(lane, tile, x, 2.493, -.106, b - a + .021, .067, .156);
    }
    for (let i = 1; i < 6; i++) {
      const x = (i - 3) * bay;
      box(lane, brick, x, 1.144, -court / 2, .158, 2.623, court - .142);
      box(lane, tile, x, 2.482, -court / 2, .211, .104, court - .159);
    }
    for (const f of [hall, rear]) {
      box(f, red, 0, 3.503, .016, width - .116, .135, .069);
      box(f, stone, 0, 3.613, .041, width - .078, .098, .128);
      box(f, wood, 0, eaves - .171, .065, width + .027, .189, .205);
    }

    // The two short elevations follow the side alleys. A round masonry
    // opening vents each end of the attic above the stair windows.
    for (const s of pair) {
      const f: Face = (x, y, o = 0) => lane(s * (half + o), y, s > 0 ? -x : x - depth);
      const along = (p: number) => s > 0 ? p : depth - p;
      const side: Plan = [[.009, buried + .005], [depth - .009, buried + .005],
        [depth - .009, eaves], [ridge, crown], [court + .009, eaves],
        [court + .009, 2.468], [.009, 2.468]];
      const cuts: Aperture[] = [[along(4.171), 4.242, 1.16, 6.106],
        [along(9.911), 4.242, 1.16, 6.106], [along(8.521), .881, 1.241, 2.698]];
      const eye = new THREE.Path();
      eye.absarc(along(ridge), 7.72, .386, 0, Math.PI * 2);
      relief(f, side.map(([x, y]) => [along(x), y]), -.203, .203, brick, [...cuts.map(opening), eye]);
      cuts.forEach((cut, i) => sash(f, cut, 2, s === 1 ? i === 0 : i === 1));
      const ring = new THREE.TorusGeometry(.437, .073, 6, 24);
      onFace(g, f, ring.translate(along(ridge), 7.72, .011), stone);
      box(f, wood, along(ridge), 7.72, -.181, .854, .854, .075);
      for (let j = -2; j <= 2; j++)
        box(f, paint, along(ridge), 7.72 + .139 * j, -.083, .817, .056, .16);
      box(f, stone, along(ridge), 3.607, .014, depth - court - .048, .116, .102);
      box(f, tile, depth / 2, -.039, .018, depth + .015, .737, .105);
      for (let j = 0; j < 9; j++) {
        for (const x of [court + .217, depth - .223])
          box(f, red, along(x), .581 + j * .728, .021, j % 2 ? .349 : .431, .228, .083);
      }
    }

    // Folded pan tiles between raised party walls. Both slopes share the
    // same ridge but project a different distance over the two lanes.
    const ribs = new Members(g, tile);
    const pitch = (crown - eaves) / (ridge - court);
    const left = court - .273, right = depth + .219;
    // Cut a continuous profile across the crest instead of overlapping two
    // rectangular verge caps at the ridge.
    const endView: Face = (x, y, o = 0) => lane(o, y, -x);
    function pitched(x: number, w: number, lo: number, hi: number, m: Mat, extend = 0) {
      const a = left - extend, b = right + extend;
      const e = crown - (ridge - a) * pitch, f = crown - (b - ridge) * pitch;
      relief(endView, [[a, e + lo], [ridge, crown + lo], [b, f + lo], [b, f + hi],
        [ridge, crown + hi], [a, e + hi]], x - w / 2, w, m);
    }
    pitched(0, width - .064, -.0875, .0615, tile);
    for (let j = 0; j <= 6; j++) {
      const x = (j - 3) * bay;
      pitched(x, .177, -.0815, .2795, brick, .011);
      pitched(x, .233, .2495, .3345, stone, .04);
    }
    for (const s of pair) {
      const edge = s === -1 ? left : right;
      const slope: Face = (x, y, o = 0) => lane(x, crown - pitch * s * (-o - ridge) + y, o);
      for (let j = 0; j < 108; j++) {
        const x = (j - 53.5) * width / 108;
        const p = (i: number, z: number) => slope(x + i * .057, i ? .054 : .123, -z);
        const lip = edge + s * .039;
        const l = Math.min(lip, ridge), r = Math.max(lip, ridge);
        for (const i of [-1, 0]) ribs.quad(p(i, l), p(i + 1, l), p(i + 1, r), p(i, r));
        ribs.triangle(p(s, lip), p(-s, lip), p(0, lip));
      }
      const h = crown - pitch * Math.abs(edge - ridge);
      box(lane, tile, 0, h - .031, -edge, width - .036, .167, .109);
    }
    ribs.flush();
    box(lane, tile, 0, crown + .11, -ridge, width + .114, .225, .318);
    for (const i of [-2, 0, 2]) {
      const x = i * bay, z = -ridge - 2.018;
      box(lane, red, x, crown - .348, z, .544, 1.32, .671);
      box(lane, stone, x, crown + .334, z, .657, .093, .785);
      box(lane, wood, x, crown + .436, z, .484, .138, .58);
      box(lane, tile, x, crown + .538, z, .598, .112, .714);
    }
    return group();
  },
};
