import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { bundFlag } from './space-bund-flag';
import { heritageFinish } from './space-bund-heritage-finish';
import { between, block, length, lettering, localFace, type Lot, type Point } from './space-shanghai-block';
import { buildingFrame, roofMetal } from './space-shanghai-facades';
import type { MaterialFactory } from './space-shanghai-geometry';
import { architecturalGlass } from './space-shanghai-glass';
import type { Vec3 } from './space-state';

type Mat = THREE.Material;
const sides = [-1, 1];
const pi = Math.PI;
const range = (count: number) => Array.from({ length: count }, (_, i) => i);

// Add to the original Commercial Bank, root/147/8/4. Use its elevation frame
// throughout: x grows south, y is before its .94 correction and -z faces the
// river. The correction and yaw are baked once into these new meshes only.
// Reference elevation: Suicasmo, China Merchants Bank Building, Shanghai,
// 2025-05-01. Older Asisbiz views also show the side returns and ridge.
export function commercialDetail(lots: Lot, material: MaterialFactory, font: Font) {
  const lot = lots.get('way/178408827')!;
  const north = lot.points[10], south = lot.points[9];
  const anchor = between(north, south, .5), width = length(north, south);
  const yaw = -Math.atan2(south[1] - north[1], south[0] - north[0]);
  const plan = buildingFrame(anchor, yaw).plan(lot).points;
  const { g, finish, group } = block('Commercial Bank of China, 6 Bund', anchor, lots, material);
  const axis = [-.405, -.368, -.241, -.203, -.0715, 0, .0715, .203, .241, .368, .405].map(k => k * width);
  const groups = [axis.slice(0, 2), axis.slice(2, 4), axis.slice(4, 7), axis.slice(7, 9), axis.slice(9)];
  const left = plan[8][0], right = plan[7][0], wing = -Math.min(plan[8][1], plan[7][1]);
  const wingWidth = right - left, wingCentre = (right + left) / 2;
  const stone = heritageFinish(finish('lime render', 0xb4b2a7, .02, .87, .035), 'granite');
  const trim = heritageFinish(finish('architraves', 0xd1cdbf, .02, .8, .044), 'trim');
  const cream = heritageFinish(finish('fillets and carving', 0xe0ddcf, .025, .75, .049), 'trim');
  const reveal = heritageFinish(finish('cut stone returns', 0x999689, .021, .85, .026), 'granite');
  const shaft = heritageFinish(finish('grey portal shafts', 0x858184, .079, .48, .046), 'column');
  const marble = heritageFinish(finish('window colonnettes', 0xcec9bb, .043, .77, .05), 'column');
  const plinth = heritageFinish(finish('dressed plinth', 0x88877d, .045, .79, .028), 'granite');
  const step = heritageFinish(finish('threshold', 0xa6a49c, .052, .74, .037), 'paving');
  const slate = heritageFinish(finish('gable ends', 0x44494b, .16, .7, .018), 'slate');
  const trays = roofMetal((...args) => finish('dormer valleys', ...args), 0x454b4d, .18, 110);
  const lead = finish('lead flashings', 0x696b68, .42, .55, .032);
  const zinc = finish('rainwater goods', 0x272829, .4, .43, .038);
  const voids = finish('deep recesses', 0x171b19, .075, .86, .013);
  const bronze = heritageFinish(finish('dark bronze joinery', 0x443728, .39, .45, .05), 'bronze');
  const edge = heritageFinish(finish('patinated beads', 0x766448, .49, .43, .09), 'bronze');
  const brass = heritageFinish(finish('polished door pulls', 0xe8b866, .6, .27, .19), 'bronze');
  const glass = [
    heritageFinish(finish('shadow glass', 0x1c282f, .13, .275, .017), 'window'),
    heritageFinish(finish('sky glass', 0x49616a, .11, .25, .029), 'window'),
    heritageFinish(finish('sheer blinds', 0x6b7371, .09, .36, .058), 'window'),
    heritageFinish(finish('warm sash', 0x76614f, .14, .335, .34), 'window'),
  ];
  const frosted = finish('opaque lower shop lights', 0x3b5051, .11, .38, .039);
  const guard = architecturalGlass(finish('clear balcony screen', 0x9cbdc2, .19, .2, .001));
  const lamp = finish('recessed uplights', 0xffd5a0, .06, .43, 1.62);
  const enamel = finish('enamel number plate', 0x1c4569, .12, .47, .12);

  const box = (x: number, y: number, out: number, w: number, h: number, d: number, m: Mat) =>
    g.box([w, h, d], [x, y, -out], m);
  const post = (x: number, low: number, high: number, out: number, w: number, d: number, m: Mat) =>
    box(x, (low + high) / 2, out, w, high - low, d, m);
  const turning = (x: number, out: number, section: Point[], m: Mat, segments = 14) =>
    g.add(new THREE.LatheGeometry(section.map(([r, y]) => new THREE.Vector2(r, y)), segments), m, [x, 0, -out]);
  const round = (x: number, y: number, out: number, r: number, h: number, m: Mat, n = 12) =>
    g.add(new THREE.CylinderGeometry(r, r, h, n), m, [x, y, -out]);
  function ledge(a: Point, b: Point, y: number, h: number, d: number, m: Mat) {
    const [x, z] = between(a, b, .5);
    const angle = -Math.atan2(b[1] - a[1], b[0] - a[0]);
    g.add(new THREE.BoxGeometry(length(a, b), h, d).rotateY(angle), m, [x, y, z]);
  }
  const shape = (path: Point[]) => new THREE.Shape(path.map(([x, y]) => new THREE.Vector2(x, y)));
  const carve = (profile: THREE.Shape, back: number, face: number, m: Mat) =>
    g.add(new THREE.ExtrudeGeometry(profile, { depth: face - back, bevelEnabled: false }), m, [0, 0, -face]);
  const arc = (x: number, spring: number, r: number, n = 18): Point[] =>
    range(n + 1).map(i => [x - r * Math.cos(pi * i / n), spring + r * Math.sin(pi * i / n)]);
  function band(inner: Point[], outer: Point[], back: number, face: number, m: Mat) {
    carve(shape([...inner, ...outer.toReversed()]), back, face, m);
  }

  function foliateCapital(x: number) {
    // Rolled leaves grow from a short collar. The centre fold and the
    // turned-out tips catch different light from the flanking lobes.
    const relief = [
      [.282, 3.319, .017], [.309, 3.418, .046], [.378, 3.528, .073],
      [.414, 3.56, .056], [.42, 3.539, .039], [.392, 3.511, .018], [.311, 3.483, .013],
    ];
    const pos: number[] = [], uv: number[] = [], index: number[] = [];
    for (const [row, [r, y, half]] of relief.entries()) {
      for (const [col, u] of [-1, -.47, 0, .47, 1].entries()) {
        const v = col === 2 ? r + .017 : col % 2 ? r - .004 : r - .024;
        pos.push(u * half, y + (row === 2 && col % 2 ? .022 : 0), v);
        uv.push(col / 4, row / (relief.length - 1));
        if (row && col) {
          const j = row * 5 + col;
          index.push(j - 6, j - 5, j, j - 6, j, j - 1);
        }
      }
    }
    const leaf = new THREE.BufferGeometry();
    leaf.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    leaf.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    leaf.setIndex(index);
    leaf.computeVertexNormals();
    for (const i of range(12)) {
      const a = pi * i / 6;
      g.add(leaf.clone().rotateY(a), cream, [x, 0, -.58]);
      if (i % 2 === 0) {
        const bud = new THREE.SphereGeometry(.037, 6, 4).scale(.84, 1.12, 1);
        g.add(bud, trim, [x + .351 * Math.sin(a + pi / 12), 3.541, -.58 + .351 * Math.cos(a + pi / 12)]);
      }
    }
    leaf.dispose();
  }

  function portico() {
    // The three low lamps in the older scene were directly on the doorstep.
    // A continuous granite landing clears their 0.378 m lenses, then five
    // risers descend to the pavement. No freestanding object in the openings.
    const top = .414, pavement = -.44 / .94, rise = (top - pavement) / 5;
    const pitch = width * .075, widthAtDoor = pitch * 3 + .94;
    for (const i of range(5)) {
      const high = top - i * rise, end = .931 + .239 * i, start = i ? end - .265 : -.56;
      const span = widthAtDoor + i * .083;
      box(0, (high + pavement - .071) / 2, (start + end) / 2, span, high - pavement + .071, end - start, step);
      box(0, high - .032, end + .012, span + .018, .044, .042, plinth);
      if (i) box(0, high + .007, end - .067, span - .18, .016, .027, reveal);
    }
    const colX = [-1.5, -.5, .5, 1.5].map(k => k * pitch);
    const spring = 3.768, half = widthAtDoor / 2, clear = .916;
    const head: Point[] = [[-half, spring]];
    for (const k of [-1, 0, 1]) {
      const x = k * pitch;
      head.push(...arc(x, spring, clear, 24));
      for (const [a, b, front, m] of [
        [clear - .01, .978, 1.048, cream], [.993, 1.025, 1.026, reveal],
        [1.027, 1.109, 1.071, trim], [1.111, 1.14, 1.098, cream],
      ] as const) band(arc(x, spring, a, 24), arc(x, spring, b, 24), .931, front, m);
      band(arc(x, spring, .769, 24), arc(x, spring, .937, 24), .031, .466, reveal);
      band(arc(x, spring, .802, 24), arc(x, spring, .834, 24), .44, .504, trim);
      round(x, 4.666, .691, .087, .046, bronze, 16);
      round(x, 4.642, .691, .064, .015, lamp);
      // Recessed double-leaf bronze doors sit behind the stone barrel soffits.
      const cx = k * axis[6], w = width * .054, pull = k === 0 ? brass : edge;
      box(cx, 1.986, -.328, w, 3.122, .055, glass[k === -1 ? 1 : 0]);
      for (const s of sides) {
        const leaf = cx + s * .407;
        post(cx + s * .824, .403, 3.568, -.17, .093, .25, bronze);
        post(cx + s * .759, .405, 3.485, -.085, .036, .125, edge);
        post(cx + s * .044, .406, 3.181, -.184, .076, .202, bronze);
        box(leaf, .579, -.204, .708, .315, .174, bronze);
        box(leaf, .516, -.095, .622, .126, .045, edge);
        for (const y of [.786, 1.22, 1.69, 2.165, 2.642, 3.077]) box(leaf, y, -.226, .723, .045, .092, bronze);
        post(leaf, .727, 3.111, -.245, .03, .083, bronze);
        for (const y of [1.47, 2.05]) {
          box(cx + s * .125, y, -.15, .169, .057, .117, edge);
          box(cx + s * .154, y, -.048, .048, .043, .145, pull);
        }
        round(cx + s * .154, 1.76, .023, .023, .675, pull);
        for (const y of [.961, 1.935, 2.873]) {
          round(cx + s * .754, y, -.021, .017, .123, edge, 8);
          box(cx + s * .729, y, -.085, .078, .089, .107, bronze);
        }
      }
      for (const [y, h] of [[3.154, .092], [3.527, .072]]) box(cx, y, -.156, w, h, .22, bronze);
      for (const j of [-2, -1, 0, 1, 2]) post(cx + j * .272, 3.159, 3.52, -.21, .032, .132, bronze);
      const sr = 4.45 - w / 2;
      band(arc(cx, sr, .689), arc(cx, sr, .875), -.222, .122, bronze);
      band(arc(cx, sr, .686), arc(cx, sr, .714), .111, .155, edge);
      for (const a of [pi / 4, pi / 2, 3 * pi / 4])
        g.beam([cx, sr, .073], [cx + .742 * Math.cos(a), sr + .742 * Math.sin(a), .073], .037, bronze, .059);
      box(cx, .434, -.178, w, .047, .37, edge);
      for (const s of sides) {
        const u = x + s * .645;
        box(u, .433, .544, .19, .026, .085, bronze);
        box(u, .45, .544, .142, .012, .047, lamp);
      }
    }
    head.push([half, spring], [half, 5.09], [-half, 5.09]);
    carve(shape(head), .078, .968, stone);
    for (const x of colX) {
      box(x, .466, .583, .674, .112, .654, plinth);
      turning(x, .58, [[.312, .51], [.312, .57], [.272, .617], [.261, .649], [.258, .689],
        [.24, 3.274], [.252, 3.309], [.257, 3.345]], shaft, 24);
      turning(x, .58, [[.24, 3.272], [.291, 3.281], [.291, 3.334], [.274, 3.357],
        [.327, 3.502], [.385, 3.575], [.389, 3.615], [.355, 3.642]], trim, 24);
      foliateCapital(x);
      box(x, 3.681, .58, .777, .109, .812, cream);
      box(x, 3.765, .58, .888, .058, .911, trim);
      box(x, 3.805, .58, .901, .024, .903, edge);
    }
    // Preserve the old balcony and return its coping along the two ends.
    // The modern clear panels are independently glazed above the coping.
    for (const [y, w, h, out, d, m] of [
      [4.917, widthAtDoor + .04, .036, .978, .095, reveal],
      [4.983, widthAtDoor + .115, .082, 1.019, .149, trim],
      [5.077, widthAtDoor + .246, .07, 1.027, .197, cream],
      [5.184, 8.706, .173, .982, .31, trim], [5.282, 8.743, .029, 1.06, .167, lead],
      [5.731, 8.699, .887, .79, .369, stone], [6.173, 8.832, .05, .935, .344, trim],
      [6.277, 9.17, .122, .943, .358, cream], [6.35, 9.08, .03, .914, .317, lead],
    ] as const) box(0, y, out, w, h, d, m);
    for (const s of sides) {
      box(s * 4.245, 5.737, .336, .181, .894, .712, stone);
      box(s * 3.973, 6.601, .49, .019, .499, .757, guard);
      box(s * 3.975, 6.852, .491, .025, .015, .775, lead);
    }
    for (const j of range(6)) {
      const x = (j - 2.5) * 1.324;
      box(x, 6.602, .881, 1.305, .507, .017, guard);
      box(x, 6.856, .881, 1.318, .014, .027, lead);
      for (const s of sides) box(x + s * .49, 6.383, .881, .078, .05, .054, zinc);
    }
    // On the two reveals, with the historic name kept off the shop fronts.
    const street = localFace(0, 0, pi);
    const plaque = 4.364;
    box(plaque, 1.946, .104, .812, .605, .136, trim);
    box(plaque, 1.946, .177, .742, .534, .027, cream);
    lettering(g, street, font, '上海外滩建筑群', [-plaque, 2.039, .193], .622, .076, bronze, .009);
    lettering(g, street, font, '中国通商银行大楼', [-plaque, 1.877, .193], .582, .052, bronze, .009);
    for (const i of sides) for (const j of sides)
      box(plaque + i * .35, 1.946 + j * .242, .196, .019, .019, .013, brass);
    box(-4.347, 2.136, .103, .385, .324, .116, cream);
    box(-4.347, 2.136, .164, .36, .306, .016, enamel);
    lettering(g, street, font, '中山东一路', [4.347, 2.222, .182], .29, .044, cream, .007);
    // The enamel numeral is flat, without the bevel of the stone plaque.
    const six = new THREE.ExtrudeGeometry(font.generateShapes('6', 1), { depth: .008, bevelEnabled: false, curveSegments: 2 });
    six.computeBoundingBox();
    const height = six.boundingBox!.getSize(new THREE.Vector3()).y;
    six.center().scale(.145 / height, .145 / height, 1).rotateY(pi);
    g.add(six, cream, [-4.347, 2.078, -.176]);
  }

  // Panes remain in the original reveals. Keep the deeper, fitted muntins
  // visible through each grid except where a new pane closes a former shop.
  function sash(x: number, sill: number, head: number, w: number, out: number,
    columns: number, rows: number, m: Mat, { transom = .76, top = head } = {}) {
    const y = sill + (head - sill) * transom;
    // The original pierced wall masks the upper corners. Keep the pane
    // continuous through the arch to avoid a second set of reflected blinds.
    post(x, sill, top, out, w, .026, m);
    // Deepen the vertical bars from the glass to clear both of the old
    // 0.420 and 0.438 m rebates on the front of the window.
    const frame = out + .078;
    for (const i of range(columns + 1)) {
      const upright = i === 0 || i === columns ? .048 : i * 2 === columns ? .038 : .023;
      post(x + (i / columns - .5) * (w - .044), sill, head, frame, upright, .136, bronze);
    }
    for (const j of range(rows + 1)) {
      const level = j < rows - 2 ? THREE.MathUtils.lerp(sill, y, j / (rows - 2))
        : THREE.MathUtils.lerp(y, head, (j - rows + 2) / 2);
      const h = j === rows - 2 ? .056 : j === rows || !j ? .041 : .025;
      box(x, level, frame + .047, w, h, .08, bronze);
    }
    box(x, y + .027, frame + .084, w - .074, .013, .019, edge);
  }

  function mullion(x: number, low: number, high: number, out: number, r: number, existing = false) {
    if (!existing) {
      box(x, low + .077, out, r * 2.15, .19, r * 2.56, trim);
      turning(x, out, [[r * 1.24, low + .149], [r * 1.24, low + .204], [r, low + .263],
        [r * .91, high - .176], [r * 1.13, high - .142]], marble, 10);
    }
    turning(x, out, [[r * .93, high - .186], [r * 1.25, high - .169],
      [r * 1.21, high - .135], [r * 1.48, high - .074], [r * 1.51, high - .026]], trim, 10);
    box(x, high - .012, out, r * 3.33, .067, r * 3.39, cream);
    for (const s of sides) {
      const leaf = new THREE.OctahedronGeometry(r * .59).scale(.83, 1.19, .7).rotateZ(-s * .36);
      g.add(leaf, cream, [x + s * r * .595, high - .096, -out - r * 1.18]);
    }
  }

  // Trim two adjacent arch mouldings exactly at their common cusp. The
  // segmental first-floor heads have short straight returns at both ends.
  function coupledHead(pair: number[], lower: boolean) {
    const [a, b] = pair, mid = (a + b) / 2, half = (b - a) / 2;
    const spring = lower ? 3.863 : 8.36;
    function contour(r: number): Point[] {
      const sweep = Math.acos(-half / r);
      const first: Point[] = range(13).map(i => {
        const t = sweep * i / 12;
        const u = -r * Math.cos(t);
        const y = lower ? r * Math.sin(t) : (r - .25) * (1 - (u / r) ** 2);
        return [a + u, spring + y];
      });
      return [...first, ...first.slice(0, -1).reverse().map(([x, y]): Point => [2 * mid - x, y])];
    }
    band(contour(.631), contour(.669), .119, .303, trim);
    band(contour(.681), contour(.721), .116, .273, cream);
    for (const s of sides) {
      const x = mid + s * (half + .677);
      box(x + s * .03, spring - .04, .226, .26, .068, .192, trim);
      box(x + s * .035, spring + .029, .25, .283, .049, .21, cream);
      if (!lower) post(x, 8.19, spring + .014, .221, .08, .119, trim);
    }
  }

  function groundPair(pair: number[]) {
    const [a, b] = pair, mid = (a + b) / 2, w = width * .031;
    coupledHead(pair, true);
    // Suicasmo's 2025 image shows plain dark and frosted lights, without
    // the wordmarks seen on the earlier Asisbiz elevation. These inserts
    // precede the 0.192 m inscription plane, leaving that asset untouched.
    for (const x of pair) {
      post(x, .937, 4.481, -.133, w + .019, .028, glass[0]);
      post(x, .969, 3.228, -.089, w - .036, .026, x > 0 ? frosted : glass[0]);
      const spring = 4.45 - w / 2;
      for (const s of sides) post(x + s * (w / 2 - .034), .938, spring + .008, .007, .059, .216, bronze);
      box(x, 3.233, -.006, w, .073, .167, bronze);
      box(x, 3.272, .032, w - .05, .011, .042, edge);
      // The older square vents project into the fanlights. A deeper curved
      // head covers their low edge while the jambs stay as slim as before.
      const rebate = (extra: number): Point[] => arc(x, spring, w / 2 - .061 + extra)
        .map(([u, y]) => [u, spring + (y - spring) * .72]);
      post(x, 3.261, spring + .349, -.026, .021, .095, zinc);
      band(rebate(0), arc(x, spring, w / 2 + .033), -.157, .134, bronze);
      band(rebate(-.01), rebate(.012), .125, .149, edge);
      box(x, .988, -.014, w, .086, .155, bronze);
      box(x, .819, .593, w + .192, .068, .069, cream);
    }
    const half = (b - a) / 2 + .52;
    box(mid, .476, .22, 2 * half + .388, .413, .335, stone);
    box(mid, .665, .351, 2 * half + .431, .063, .24, trim);
    box(mid, .046, .318, 2 * half + .407, .499, .451, plinth);
    box(mid, -.307, .249, 2 * half + .46, .468, .622, reveal);
    for (const x of [a - .596, mid, b + .596]) {
      mullion(x, .135, 3.92, .331, .095);
      box(x, .203, .467, .226, .196, .288, trim);
    }
  }

  function upperOrders(pair: number[], central: boolean) {
    const mid = (pair[0] + pair.at(-1)!) / 2;
    const w = width * (central ? .054 : .031);
    for (const x of pair) {
      const i = axis.indexOf(x), spring = 8.675 - w * .18;
      const shade = [0, 2, 1, 0, 1, 0, 2, 3, 0, 1, 0][i];
      sash(x, 6.043, spring, w - .021, -.534, 4, 7, glass[shade], { top: 8.687 });
      post(x, spring, 8.643, -.426, .03, .069, bronze);
      if (central) {
        const shallow = (r: number): Point[] => range(15).map(j => {
          const u = (j - 7) / 7;
          return [x + r * u, spring - .054 + (r - .438) * (1 - u * u)];
        });
        band(shallow(w * .5 + .142), shallow(w * .5 + .194), .168, .326, cream);
        band(shallow(w * .5 + .201), shallow(w * .5 + .243), .122, .271, trim);
      } else {
        sash(x, 10.516, 12.792, w - .017, -.536, 4, 7, glass[[1, 1, 0, 2, 0, 0, 0, 1, 3, 2, 1][i]]);
      }
      const pointWidth = w * .84, top = i === 5 ? 17.825 : 16.825;
      const foot = top - pointWidth * .72;
      const bottom = i === 5 ? 14.594 : 14.592;
      sash(x, bottom, foot, pointWidth - .024, -.535, central ? 4 : 2, 4, glass[i % 3], { transom: .53, top: top + .015 });
      for (const s of sides) {
        const a: Vec3 = [x + s * pointWidth * .281, foot, .415];
        g.beam(a, [x + s * pointWidth * .276, foot + pointWidth * .213, .415], .024, bronze, .042);
        g.beam([a[0], foot + pointWidth * .208, .415], [x, top - .052, .415], .024, bronze, .042);
      }
    }
    if (!central) {
      coupledHead(pair, false);
      const half = (pair[1] - pair[0]) / 2 + .62;
      for (const s of sides) {
        const x = mid + s * half;
        mullion(x, 5.455, 8.197, .264, .071);
        mullion(x, 10.067, 12.429, .246, .074);
        post(x + .124 * s, 12.422, 13.188, .222, .103, .161, trim);
        box(x + .15 * s, 12.43, .238, .334, .064, .192, cream);
        const outer = mid + s * (width * .0575 - .11);
        box(outer, 10.335, .206, .16, .25, .346, stone);
        box(outer, 10.24, .244, .223, .11, .381, trim);
      }
      box(mid, 10.156, .258, width * .115 + .091, .083, .471, trim);
      box(mid, 13.138, .199, 2 * half + .332, .106, .163, cream);
      box(mid, 13.003, .241, 2 * half + .182, .053, .128, trim);
      mullion(mid, 5.425, 8.368, .301, .118, true);
      mullion(mid, 10.07, 12.525, .244, .098, true);
      mullion(mid, 14.454, 16.167, .29, .098, true);
    }
  }

  function fourLightWindow() {
    // The central third storey has four openings, unlike the triplets above
    // and below. A complete projecting frame clears the old 0.384 m capitals.
    const pitch = 1.723, w = 1.328, face = .653;
    const screen = shape([[-3.668, 10.14], [3.668, 10.14], [3.668, 13.316], [-3.668, 13.316]]);
    for (const [i, k] of [-1.5, -.5, .5, 1.5].entries()) {
      const x = k * pitch;
      screen.holes.push(shape([[x - w / 2, 10.471], [x + w / 2, 10.471], [x + w / 2, 12.828], [x - w / 2, 12.828]]));
      sash(x, 10.462, 12.841, w + .022, .422, 4, 7, glass[[1, 2, 3, 1][i]]);
      box(x, 10.468, .578, w + .091, .078, .31, trim);
      box(x, 10.267, .673, w - .042, .221, .061, stone);
    }
    carve(screen, .041, face, stone);
    for (const j of [-2, -1, 0, 1, 2]) {
      const x = j * pitch;
      mullion(x, 10.128, 12.244, .713, .104);
      post(x, 12.254, 12.938, .676, .213, .109, trim);
      box(x, 10.038, .633, .264, .116, .245, cream);
    }
    for (const [y, h, d, m] of [
      [10.11, .101, .81, trim], [12.912, .106, .76, trim], [13.031, .064, .773, cream],
      [13.213, .136, .683, stone], [13.322, .083, .824, trim], [13.394, .043, .862, cream],
    ] as const) box(0, y, d / 2, 7.502, h, d, m);
    for (const s of sides) {
      mullion(s * 3.382, 5.961, 8.207, .277, .088);
      mullion(s * 1.151, 5.96, 8.303, .321, .128, true);
      mullion(s * 3.332, 14.435, 15.835, .261, .082);
    }
  }

  function annexe() {
    const w = wingWidth * .2;
    for (const [i, t] of [.24, .5, .76].entries()) {
      const x = left + wingWidth * t;
      post(x, .968, 4.447, wing - .522, w - .019, .029, i ? frosted : glass[0]);
      for (const [bottom, head] of [[6.04, 8.656], [10.342, 12.958]])
        sash(x, bottom, head, w - .017, wing - .533, 4, 7, glass[i === 2 || bottom < 9 ? 0 : 1]);
      for (const y of [5.53, 9.987]) {
        box(x, y, wing + .229, w + .13, .408, .123, stone);
        box(x, y - .2, wing + .283, w + .153, .045, .133, cream);
      }
    }
    for (const y of [4.39, 8.635, 12.896]) {
      const span = wingWidth * .724;
      box(wingCentre, y + .244, wing + .212, span + .35, .114, .219, trim);
      box(wingCentre, y + .334, wing + .234, span + .483, .061, .267, cream);
      for (const s of sides) {
        const x = wingCentre + s * (span / 2 + .111);
        post(x, y - .335, y + .213, wing + .193, .142, .17, trim);
        box(x + s * .069, y - .35, wing + .198, .318, .085, .238, cream);
      }
    }
    for (const k of [7, 9]) for (const y of [4.968, 9.61, 14.123]) {
      ledge(plan[k - 1], plan[k], y, .185, .381, trim);
      ledge(plan[k - 1], plan[k], y + .135, .081, .507, cream);
    }
    box(wingCentre, .056, wing + .14, wingWidth + .054, 1.129, .283, stone);
    box(wingCentre, .724, wing + .162, wingWidth + .032, .171, .337, trim);
  }

  function cornices() {
    // Upper and lower spandrels alternate small square vents with stepped
    // corbels. Only the highest cornice has the continuous row of dentils.
    function course(a: number, b: number, y: number) {
      const x = (a + b) / 2, span = b - a;
      box(x, y - .25, .218, span + .037, .318, .419, stone);
      box(x, y - .396, .395, span + .013, .047, .147, trim);
      box(x, y - .095, .46, span + .02, .046, .135, reveal);
      box(x, y + .056, .524, span + .034, .044, .219, cream);
      box(x, y + .221, .563, span + .016, .038, .216, lead);
      if (y > 8) box(x, y - .532, .082, span + .041, .333, .089, stone);
    }
    function vent(x: number, y: number) {
      box(x, y - .245, .427, .261, .238, .057, reveal);
      box(x, y - .244, .459, .223, .21, .032, voids);
      for (const s of [-1, 0, 1]) box(x, y - .244 + .058 * s, .479, .22, .015, .035, zinc);
    }
    function bracket(x: number, y: number) {
      box(x, y - .333, .458, .137, .183, .154, trim);
      box(x, y - .248, .512, .175, .132, .125, cream);
      box(x, y - .166, .531, .219, .05, .17, trim);
      box(x, y - .089, .536, .246, .089, .19, cream);
    }
    for (const s of sides) {
      course(s < 0 ? -width / 2 : 4.06, s < 0 ? -4.06 : width / 2, 4.95);
      for (const [a, b] of [[4.062, 5.98], [8.316, 11.326], [13.5, 16.078]]) {
        const x = s * (a + b) / 2;
        for (const y of [3.869, 8.19, 12.407]) {
          const extend = a < 5 && y === 8.19 ? .731 : 0;
          box(x - s * extend / 2, y, .093, b - a + extend, .076, .127, stone);
          box(x - s * extend / 2, y + .037, .119, b - a + extend + .036, .027, .109, trim);
        }
        box(x, -.223, .091, b - a, .586, .143, plinth);
        box(x, .076, .114, b - a + .056, .066, .187, reveal);
      }
      for (const y of [3.866, 8.189, 12.406]) {
        const x = wingCentre + s * (wingWidth * .43);
        box(x, y, wing + .105, wingWidth * .145, .055, .128, trim);
      }
    }
    course(-width / 2, width / 2, 9.65);
    for (const [i, bays] of groups.entries()) {
      if (i === 2) continue;
      const mid = (bays[0] + bays[1]) / 2;
      for (const y of [4.95, 9.65]) {
        for (const u of [mid - 1.266, mid, mid + 1.266]) bracket(u, y);
        for (const u of bays) vent(u, y);
      }
      for (const [bottom, center] of [[5.378, 5.588], [9.996, 10.178]]) {
        box(mid, center, .24, 2.565, .456, .184, stone);
        box(mid, bottom, .296, 2.716, .081, .217, trim);
        box(mid, bottom - .066, .318, 2.801, .047, .226, cream);
        for (const x of bays) box(x, center, .339, .955, .34, .049, trim);
      }
    }
    for (const i of [-2, -1, 0, 1, 2]) bracket(i * 1.723, 9.65);
    for (const i of [-1.5, -.5, .5, 1.5]) vent(i * 1.723, 9.65);
    box(0, 9.78, .589, 7.495, .147, .39, trim);
    box(0, 9.867, .681, 7.552, .044, .248, cream);
    box(0, 14.008, .413, width + .082, .056, .141, trim);
    box(0, 14.243, .55, width + .148, .049, .231, cream);
    box(0, 14.377, .529, width + .227, .037, .252, lead);
    // Small fittings sit on the cornice, outside the beam of the original
    // scene's upward-facing lenses. Recess their luminous face into a hood.
    for (const x of axis) for (const y of [5.2, 9.9, 14.4]) {
      if (Math.abs(x) < 4 && y < 6) continue;
      const depth = y === 9.9 && Math.abs(x) < 4 ? .809 : .69;
      box(x, y + .031, depth, .251, .152, .064, lead);
      box(x, y + .119, depth + .012, .223, .029, .092, zinc);
      box(x, y + .139, depth - .021, .18, .021, .051, lamp);
    }
  }

  function rainwater(x: number) {
    // The outer pair encloses the original black pipes at +/- .32 of
    // the frontage. The inner pair flanks the portico in the May photograph.
    const offset = .186;
    round(x, 6.867, offset, .067, 13.625, zinc);
    for (const y of [.34, 1.974, 3.845, 4.504, 5.272, 6.19, 8.144, 9.163, 9.968, 10.784, 12.349, 13.309]) {
      box(x, y, .133, .237, .062, .165, lead);
      round(x, y, offset, .087, .087, zinc);
      round(x, y + .048, offset, .082, .019, lead);
      for (const s of sides) box(x + s * .099, y, .219, .027, .038, .024, zinc);
    }
    turning(x, offset, [[.064, 13.57], [.092, 13.606], [.098, 13.737], [.183, 13.837],
      [.192, 13.938], [.219, 13.974], [.216, 14.111]], zinc);
    box(x, 13.789, .185, .256, .083, .252, zinc);
    g.beam([x, .087, -.186], [x, -.123, -.339], .149, zinc, .149, true);
    round(x, -.19, .34, .077, .193, zinc);
    round(x, -.273, .34, .094, .047, lead);
    box(x, -.469, .34, .416, .05, .357, plinth);
    box(x, -.438, .34, .318, .018, .29, voids);
    for (const j of range(6)) box(x + (j - 2.5) * .052, -.428, .34, .019, .021, .302, lead);
  }

  function fittings() {
    // Camera at the north return of the balcony and two pendant fittings
    // on the lower cornice, visible in the 2025 view.
    const base: Vec3 = [-4.294, 5.399, -1.004];
    const centre = new THREE.Vector3(-4.457, 5.565, -1.184);
    const look = new THREE.Vector3(-.63, -.445, -.61).normalize();
    const rotation = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), look);
    const at = (d: number) => centre.clone().addScaledVector(look, d).toArray();
    box(-4.278, 5.393, .972, .162, .148, .093, trim);
    g.beam(base, centre.toArray(), .051, lead, .051, true);
    g.add(new THREE.BoxGeometry(.132, .118, .283), cream, centre.toArray(), rotation);
    g.add(new THREE.BoxGeometry(.162, .033, .346).translate(0, .067, .028), trim, centre.toArray(), rotation);
    g.add(new THREE.CylinderGeometry(.042, .042, .038, 12).rotateX(pi / 2), voids, at(.154), rotation);
    g.add(new THREE.CylinderGeometry(.029, .029, .011, 12).rotateX(pi / 2), glass[0], at(.177), rotation);
    for (const [x, offset] of [[-13.928, 0], [17.019, wing]]) {
      box(x, 4.638, offset + .48, .193, .084, .519, trim);
      round(x, 4.551, offset + .693, .043, .126, cream);
      turning(x, offset + .693, [[.09, 4.387], [.107, 4.423], [.089, 4.496], [.048, 4.519]], cream);
      const dome = new THREE.SphereGeometry(.089, 12, 6, 0, 2 * pi, pi / 2, pi / 2);
      g.add(dome, voids, [x, 4.399, -offset - .693]);
    }
  }

  function sideWindows() {
    // Match the exact centres and 1.55 x 2.5 m casements retained on the
    // six return walls. Glass fits between the old panes and their bars.
    for (const i of [0, 2, 3, 4, 6, 10]) {
      const a = plan[i], b = plan[i + 1], count = Math.floor(length(a, b) / 3.6);
      const angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
      const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -angle);
      ledge(a, b, -.215, .515, .258, plinth);
      ledge(a, b, .093, .101, .344, reveal);
      for (const bay of range(count)) {
        const [x, z] = between(a, b, (bay + .5) / count);
        const item = (u: number, y: number, out: number, w: number, h: number, d: number, m: Mat) => {
          const position = new THREE.Vector3(u, y, out).applyQuaternion(q);
          g.add(new THREE.BoxGeometry(w, h, d), m, [x + position.x, y, z + position.z], q);
        };
        for (const [row, y] of [2.7, 7.35, 11.65].entries()) {
          const tint = (i * 7 + bay * 5 + row * 3) % 17;
          item(0, y, .092, 1.552, 2.499, .016, glass[tint === 3 ? 3 : tint < 5 ? 1 : 0]);
          for (const s of sides) item(.38 * s, y, .116, .03, 2.511, .042, bronze);
          for (const u of [-.85, -.45, -.05, .8]) item(0, y + u, .119, 1.558, .032, .062, bronze);
          item(0, y - 1.322, .192, 1.921, .06, .071, reveal);
        }
      }
    }
  }

  function turret(x: number, outside: boolean) {
    // On the centre pair the moulding stops in a hanging pendant above
    // the lintels. The two end turrets reach down to the string course.
    const base = outside ? 9.35 : 10.185, out = .25;
    turning(x, out, [[.015, base], [.05, base + .059], [.087, base + .179], [.153, base + .35],
      [.183, base + .378], [.187, base + .421], [.143, base + .44], [.259, base + .622],
      [.289, base + .649], [.293, base + .723], [.274, base + .764], [.274, 11.305]], trim);
    turning(x, out, [[.279, 11.251], [.315, 11.298], [.319, 11.376], [.278, 11.419],
      [.278, 13.789], [.333, 13.84], [.336, 13.972], [.31, 14.001], [.31, 14.177],
      [.279, 14.252], [.274, 16.305]], marble, 20);
    for (const y of [11.358, 13.927, 14.156, 16.314]) {
      const r = y > 13.8 ? .361 : .335;
      turning(x, out, [[r - .052, y - .069], [r, y - .026], [r, y + .021], [r - .05, y + .062]], cream, 18);
    }
    round(x, 16.474, out, .385, .098, stone, 20);
    for (const i of range(16)) {
      const a = i * pi / 8;
      const tooth = new THREE.BoxGeometry(.057, .092, .108).rotateY(a);
      g.add(tooth, trim, [x + Math.sin(a) * .343, 16.57, -.25 + Math.cos(a) * .343]);
    }
    turning(x, out, [[.07, 17.818], [.104, 17.946], [.093, 18.036], [.052, 18.159]], cream);
    round(x, 18.533, out, .017, .263, lead, 6);
  }

  function pointedWindow(x: number, i: number) {
    const w = (i > 3 && i < 7 ? .054 : .031) * width * .84;
    const tip = i === 5 ? 17.825 : 16.825;
    const spring = tip - .72 * w;
    const arch = (extra: number): Point[] => {
      const r = w / 2 + extra;
      const a: Point[] = range(10).map(j => {
        const t = j / 9;
        return [x - r * (1 - t * t), spring + (tip + extra - spring) * (1.1667 * t - .1667 * t * t)];
      });
      return [...a, ...a.slice(0, -1).reverse().map(([u, y]): Point => [2 * x - u, y])];
    };
    band(arch(.082), arch(.145), .167, .301, cream);
    for (const s of sides) {
      const u = x + s * (w / 2 + .109);
      box(u, spring + .016, .242, .168, .061, .163, trim);
      box(u, spring - .046, .275, .148, .035, .12, cream);
    }
  }

  function roof() {
    // The retained mesh has two pitched sheets without end closures. Its
    // dormers all terminate at z=3.4. Intersect each valley with the pitch,
    // keeping the central dormer below the far face of the old 21.7 m ridge.
    const ridge = 8.1, eaves = 14.15, slope = 7.55 / 6.9;
    const roofZ = (y: number) => 1.2 + (y - eaves) / slope;
    const pitchEnd = (x: number, thick: number, outline: Point[], m: Mat) => {
      const geo = new THREE.ExtrudeGeometry(shape(outline), { depth: thick, bevelEnabled: false });
      geo.translate(0, 0, -thick / 2).rotateY(-pi / 2);
      g.add(geo, m, [x, 0, 0]);
    };
    const valleyPanel = (a: Vec3, b: Vec3, c: Vec3) => {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c], 3));
      // Carry the original standing-seam coordinates through the extension.
      geo.setAttribute('uv', new THREE.Float32BufferAttribute([a, b, c].flatMap(([x, , z]) => [x / width, z / 15]), 2));
      geo.computeVertexNormals();
      g.add(geo, trays);
    };
    for (const s of sides) {
      const x = s * (width / 2 - .058);
      // The southern access to the dining terrace fits below the original
      // slopes. Its new jambs, glazing and reveals belong to bund06Terrace.
      // Keep the north gable and the flashing along both rakes untouched.
      const sill = s > 0 ? 17.176 : 14.101;
      const ratio = (sill - 14.101) / (21.69 - 14.101);
      const start = (z: number): Point => [THREE.MathUtils.lerp(z, ridge, ratio), sill];
      pitchEnd(x, .111, [start(1.158), [ridge, 21.69], start(15.043)], slate);
      for (const z of [1.173, 15.022]) g.beam([x, 14.18, z], [x, 21.741, ridge], .142, lead);
      for (const d of [1.21, 14.99]) box(x, 14.202, -d, .192, .171, .165, lead);
      turret(s * width * .493, true);
      turret(s * width * .128, false);
    }
    for (const [i, bays] of groups.entries()) {
      const x = (bays[0] + bays.at(-1)!) / 2;
      const main = i === 2, half = width * (main ? .128 : .0575);
      const peak = main ? 22.1 : 18.7, junction = Math.min(21.62, peak);
      const a: Vec3 = [x, peak, 3.4], b: Vec3 = [x, junction, roofZ(junction)];
      for (const s of sides) {
        const end = x + s * half, c: Vec3 = [end, 16.5, 3.4];
        if (s === 1) valleyPanel(a, b, c);
        else valleyPanel(a, c, b);
        pitchEnd(end, .146, [[1.842, 14.765], [1.842, 16.499], [3.417, 16.499]], stone);
        box(end, 16.475, -1.893, .219, .115, 3.093, lead);
        g.beam([end, 16.553, 3.396], [x, junction + .054, b[2]], .081, lead);
        g.beam([end, 16.439, -.374], [x, peak + .009, -.374], .065, cream);
        // Small clips hold a separate air terminal conductor above each rake.
        const low: Vec3 = [end + .051 * s, 16.781, -.084];
        const high: Vec3 = [x, peak + .392, -.084];
        g.beam(low, high, .022, zinc, .022, true);
        for (const j of range(main ? 5 : 2)) {
          const t = (j + .5) / (main ? 5 : 2);
          g.beam([THREE.MathUtils.lerp(low[0], high[0], t), THREE.MathUtils.lerp(low[1], high[1], t), low[2]],
            [THREE.MathUtils.lerp(end, x, t), THREE.MathUtils.lerp(16.53, peak, t), -.084], .028, lead);
        }
      }
      g.beam([x, peak + .018, .441], [x, peak + .018, 3.431], .104, lead);
      g.beam([x, peak + .024, 3.398], [x, junction + .024, b[2]], .093, lead);
      turning(x, .04, [[.207, peak - .107], [.172, peak + .213], [.195, peak + .249],
        [.189, peak + .293], [.115, peak + .312], [.091, peak + .47]], cream);
      round(x, peak + .746, .04, .014, .219, lead, 6);
      if (!main) {
        box(x, 17.694, -.137, .182, .527, .06, voids);
        for (const j of range(5)) box(x, 17.51 + j * .094, -.092, .147, .021, .046, lead);
        box(x, 17.278, .122, 2.198, .043, .139, trim);
        box(x, 17.325, .096, 2.126, .028, .104, reveal);
      }
    }
    axis.forEach(pointedWindow);
    for (const [y, span] of [[18.634, 4.922], [20.606, 2.064]]) {
      box(0, y, .124, span, .053, .147, trim);
      box(0, y - .044, .082, span + .083, .025, .076, reveal);
    }
    band(arc(0, 19.945, .69), arc(0, 19.945, .749), .143, .245, trim);
    for (const s of sides) post(s * .718, 18.653, 19.947, .199, .066, .088, trim);

    // Parapet panels, rolled ridge, narrow retaining rail and a pair of
    // gutters follow the existing continuous lower eave behind the gables.
    for (const [u, v] of [
      [-.493, -.444], [-.329, -.2795], [-.1645, -.128], [.128, .1645], [.2795, .329], [.444, .493],
    ]) {
      const x = (u + v) * width / 2, span = (v - u) * width;
      const outside = Math.abs(x) > 14.5;
      box(x, 14.661, -.029, span, .828, .233, stone);
      box(x, 15.112, .038, span + .052, .061, .305, cream);
      if (outside) for (const j of [-1, 0, 1]) box(x + j * .384, 14.716, .115, .123, .632, .116, trim);
    }
    box(wingCentre, 14.693, wing - .043, wingWidth - .133, .846, .238, stone);
    box(wingCentre, 15.146, wing + .018, wingWidth + .18, .082, .399, trim);
    box(0, 21.697, -ridge, width + .106, .161, .222, lead);
    for (const j of range(21)) {
      const x = (j / 20 - .5) * (width - .317);
      box(x, 21.749, -ridge, .112, .085, .277, lead);
      round(x, 21.935, -ridge, .0165, .446, zinc, 6);
    }
    box(0, 22.145, -ridge, width - .269, .033, .038, zinc);
    for (const z of [1.19, 15.032]) {
      box(0, 14.208, -z, width - .08, .102, .257, lead);
      box(0, 14.271, -z, width - .187, .022, .178, zinc);
    }
    // Keep the unrecorded rear roof clear. Only continue the mapped edge
    // and weathering course, with a higher parapet round the south terrace.
    for (const i of [0, 1, 2, 3, 4, 5, 6, 8, 10]) {
      const terrace = i === 5 || i === 6 || i === 8;
      const high = terrace ? 15.067 : 14.651;
      const a = plan[i], b = plan[i + 1];
      ledge(a, b, (14.092 + high) / 2, high - 14.092, .21, stone);
      ledge(a, b, high + .017, .082, .282, trim);
      ledge(a, b, high + .079, .049, .243, lead);
      if (!terrace) for (const y of [4.936, 9.631, 14.118]) ledge(a, b, y, .141, .319, trim);
    }
    g.extrude({ points: [plan[0], plan[1], plan[2], plan[3], plan[4], [18.65, 15.173], [-16.026, 15.173]] }, 14.113, .084, step);
    g.extrude({ points: [[16.197, -2.484], [21.968, -2.454], [21.681, 14.208], [16.197, 14.208]] }, 14.101, .122, step);
  }

  portico();
  for (const [i, bays] of groups.entries()) {
    if (i !== 2) groundPair(bays);
    upperOrders(bays, i === 2);
  }
  fourLightWindow();
  annexe();
  cornices();
  for (const s of sides) {
    rainwater(s * width * .32);
    rainwater(s * width * .155);
  }
  fittings();
  sideWindows();
  roof();
  const result = group();
  result.position.y = 0;
  for (const mesh of result.children as THREE.Mesh[]) {
    mesh.geometry.scale(1, .94, 1).rotateY(yaw);
    mesh.geometry.computeBoundingSphere();
  }
  // The flag uses a city-wide wind direction. Add it after rotating the
  // architectural batches so the direction stays consistent along the Bund.
  const mast = new THREE.Vector3(-2.63, 21.54 * .94, 7.929).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
  bundFlag(g, finish, mast.toArray(), 2.64, 1.68);
  return group();
}
