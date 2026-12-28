import * as THREE from 'three';
import { lettering, type Face } from './space-shanghai-block';
import names from './space-shanghai-inscriptions.json';
import { carvings } from './space-bund-hami-carving';
import { bay, pair, seq, sconceHeight, wings, type Kit } from './space-bund-hami-kit';
import { shopfronts } from './space-bund-hami-shops';

const entry = 1.263;
const inner = 2.367, outer = 10.839, shoulder = 6.883;
const display = 3.181, shopDoor = 1.768, sill = 1.327;

// Close views of the granite entry, X-pattern transom and the five
// suspended globes from Shanghai Housing and ROCKBUND's building archive.
// https://sghexport.shobserver.com/html/baijiahao/2022/11/13/900553.html
// https://www.xiaoyuzhoufm.com/episode/69bbfea53c625cc5ae2b5eb7
export function portals(k: Kit) {
  const { street: f, half, g, font, m, box, pane, frame, disc, solid, bar, label, moulding } = k;
  const { shield, swag, keystone } = carvings(k);
  const displayEdge = bay - display / 2, displayEnd = bay + display / 2;
  const doorEdge = wings - shopDoor / 2, doorEnd = wings + shopDoor / 2;
  const lamps = [inner, shoulder, outer];

  function plinth(x: number, width: number, top: number, lampX: number) {
    pane(f, x, (top - .239) / 2, -.009, width, top + .239, m.joint);
    const courses = [[-.231,.605],[.616,1.261],[1.272,top]];
    for (const [i, [low, high]] of courses.entries()) {
      const count = width > 2.65 ? 3 : width > 1.68 ? 2 : 1;
      const pitch = width / count;
      for (const j of seq(count)) {
        const dx = (j - (count - 1) / 2) * pitch;
        box(f, x + dx, (high + low) / 2, .005 + .008 * i, pitch - .009, high - low, .095, m.granite, lampX);
      }
    }
  }

  function pier(left: number, right: number, lampX: number) {
    const w = right - left, x = (left + right) / 2;
    plinth(x, w, 1.757, lampX);
    box(f, x, 2.893, -.156, w, 2.275, .343, m.plaster, lampX);
    box(f, x, 1.846, .034, w + .032, .173, .136, m.trim, lampX);
    box(f, x, 1.964, .019, w + .009, .072, .099, m.shade, lampX);
    frame(f, x, 2.788, .031, w - .214, 1.517, .045, .064, m.trim, lampX);
    frame(f, x, 2.788, .027, w - .329, 1.407, .014, .044, m.plaster, lampX);
    for (const y of [2.442, 3.073]) box(f, x, y, .022, w - .007, .009, .013, m.shade, lampX);
    box(f, x, 3.584, .044, w + .013, .055, .138, m.trim, lampX);
    box(f, x, 3.906, .045, w + .008, .048, .11, m.shade, lampX);
    box(f, x, 3.974, .061, w + .022, .104, .139, m.trim, lampX);
    disc(f, lampX, sconceHeight, .113, .087, .094, .179, m.iron);
    const tube = (y: number, h: number, r: number, mat: THREE.Material) =>
      g.add(new THREE.CylinderGeometry(r, r, h, 14), mat, f(lampX, y, .219));
    tube(sconceHeight, .282, .094, m.iron);
    for (const s of pair) tube(sconceHeight + s * .14, .012, .063, m.lamp);
  }

  for (const s of pair) {
    const ranges = [[1.733, displayEdge], [displayEnd, doorEdge], [doorEnd, half]];
    ranges.forEach(([a, b], i) => pier(s < 0 ? -b : a, s < 0 ? -a : b, s * lamps[i]));
    plinth(s * bay, display, sill, s * shoulder);
    box(f, s * bay, sill + .006, -.093, display + .023, .07, .411, m.granite);
    box(f, s * shoulder, 2.786, .036, .052, 1.591, .071, m.trim, s * shoulder);
    const x = s * inner;
    // Each shield sits above the inner sconce. Split the frieze at
    // the joints so adjacent fittings have independent light coordinates.
    for (const [a, b, u] of [[1.785, 3.622, inner], [3.622, 7.534, shoulder], [7.534, half, outer]]) {
      const mid = s * (a + b) / 2, w = b - a;
      const easing = u === outer ? .004 : 0;
      box(f, mid + s * easing / 2, 4.588, -.082, w + easing, 1.126, .247, m.plaster, u * s);
      box(f, mid, 4.089, .079, w - .008, .055, .091, m.shade, u * s);
      box(f, mid, 4.168, .07, w - .002, .082, .143, m.trim, u * s);
      box(f, mid, 4.316, .051, w - .009, .028, .049, m.trim, u * s);
    }
    for (const u of [7.56, 10.79]) box(f, s * u, 4.636, .062, .713, .577, .107, m.plaster);
    box(f, s * 7.562, 4.316, .113, .802, .079, .087, m.trim);
    shield(x, 4.662, .117);
    swag(s * 3.082, 4.837, .077, .556, .365, 12);
    lettering(g, f, font, 'SOMEKH', [s * 5.428, 4.597, .056], 3.051, .152, m.bronze, .034);
    for (const u of [2.342, 6.477, 11.524]) {
      box(f, s * u, 5.321, .291, .178, .097, .161, m.iron);
      const spot = new THREE.CylinderGeometry(.071, .054, .161, 9).rotateX(-.413);
      g.add(spot, m.iron, f(s * u, 5.389, .278));
      g.add(new THREE.CylinderGeometry(.061, .064, .017, 9).rotateX(-.413), m.lamp, f(s * u, 5.463, .245));
    }
    // Small metal plaques, subordinate to the original lettering above.
    const bronze = s > 0;
    box(f, x, 2.831, .081, .434, .691, .052, bronze ? m.brass : m.iron);
    frame(f, x, 2.831, .102, .441, .705, .014, .025, m.bronze);
    for (const dx of pair) for (const dy of pair) disc(f, x + dx * .183, 2.831 + dy * .313, .114, .008, .008, .01, m.brass, 6);
    if (bronze) {
      label(f, names.bundDistrictHeritage, [x, 2.994, .106], .359, .043, m.bronze, .044, .004);
      label(f, names.bundSomekh, [x, 2.848, .106], .311, .063, m.bronze, .164, .004);
      label(f, '149', [x, 2.717, .106], .107, .036, m.bronze, .056, .004);
    } else {
      label(f, 'ROCKBUND', [x, 2.866, .106], .343, .055, m.ivory);
      box(f, x, 2.748, .111, .226, .007, .007, m.brass);
    }
  }
  box(f, 0, 4.676, -.061, 3.577, .954, .293, m.plaster);
  lettering(g, f, font, names.bundSomekh, [0, 4.76, .101], 1.862, .281, m.bronze, .045);
  moulding(f, 0, 2 * half, [[4.992,-.166],[4.992,.118],[5.035,.17],[5.051,.28],[5.158,.339],
    [5.212,.34],[5.229,.411],[5.274,.411],[5.274,-.143]], m.trim);
  for (const s of pair) {
    const x = s * (entry + 1.733) / 2;
    box(f, x, 1.759, -.116, 1.733 - entry, 4.09, .51, m.granite, inner * s);
    box(f, x, 1.519, .131, .466, .427, .101, m.shade, inner * s);
    box(f, x, 1.521, .175, .367, .317, .059, m.granite, inner * s);
    solid(f, [[x - .146, 1.397], [x + .136, 1.397], [x - .146, 1.645]], .198, .021, m.shade, inner * s);
    box(f, x, 1.375, .194, .267, .026, .071, m.granite, inner * s);
    box(f, x, 1.29, .155, .159, .068, .093, m.shade, inner * s);
    box(f, x, 1.036, .149, .112, .401, .064, m.granite, inner * s);
    frame(f, x, 1.031, .181, .107, .381, .016, .024, m.shade, inner * s);
    box(f, s * 1.664, 2.743, .138, .033, 2.04, .052, m.shade, inner * s);
  }
  box(f, 0, 3.999, -.106, 3.611, .457, .538, m.granite);
  for (const s of pair) {
    box(f, s * 1.29, 4.089, .164, .745, .033, .049, m.shade);
    box(f, s * .591, 4.121, .156, .656, .037, .062, m.shade);
    bar(f, [s * .947, 4.076], [s * .894, 4.135], .168, .033, .046, m.shade);
  }
  box(f, 0, 4.188, .159, 3.413, .043, .111, m.shade);
  box(f, 0, 4.258, .127, 3.507, .079, .31, m.plaster);
  box(f, 0, 4.338, .181, 3.713, .097, .515, m.trim);
  box(f, 0, 4.409, .23, 3.802, .053, .543, m.shade);
  box(f, 0, 4.452, .23, 3.854, .047, .584, m.trim);
  for (const s of pair) {
    box(f, s * 1.202, 4.221, .324, .312, .183, .146, m.shade);
    box(f, s * 1.202, 4.233, .378, .259, .134, .128, m.trim);
  }
  keystone();
  vestibule(k);
  shopfronts(k, display, shopDoor, sill);
}

function vestibule(k: Kit) {
  const { street: f, g, m, box, frame, disc, label, bar } = k;
  const far = 7.38;
  // All geometry behind the door is confined to the photographed sight
  // line. The floor rises twice and stops at the dark interior landing.
  box(f, 0, .009, -.226, 2 * entry, .099, .834, m.granite);
  for (const [j, z] of [-.456, -.743, -2.061, -2.375].entries()) {
    const height = .064 + .147 * (j + 1), w = j < 2 ? 1.881 : 2.748;
    box(f, 0, height / 2, z, w, height, .381, m.granite);
    box(f, 0, height - .027, z + .185, w + .042, .052, .059, m.trim);
  }
  box(f, 0, .174, -1.368, 2.514, .357, 1.129, m.granite);
  box(f, 0, .351, -1.368, 1.881, .029, 1.094, m.plum);
  box(f, 0, .576, -4.843, 3.287, .154, 5.018, m.oak);
  box(f, 0, 3.943, -3.731, 3.457, .224, 7.457, m.lobby);
  box(f, 0, 2.139, -far, 3.416, 3.618, .155, m.oak);
  box(f, .316, 1.772, -far + .105, 1.524, 2.341, .078, m.canvas);
  frame(f, .316, 1.774, -far + .197, 1.659, 2.428, .069, .183, m.oak);
  box(f, -.929, 2.174, -far + .181, 1.001, 3.284, .145, m.lobby);
  box(f, -.922, 1.864, -far + .254, .921, 2.399, .118, m.oak);
  box(f, .935, 3.381, -far + .996, 1.101, .686, 1.913, m.oak);
  for (const s of pair) {
    box(f, 1.302 * s, 1.94, -.908, .129, 3.861, 1.298, m.oak);
    box(f, 1.61 * s, 2.068, -4.346, .174, 3.675, 6.138, m.lobby);
    box(f, 1.424 * s, 1.955, -1.533, .381, 3.812, .115, m.lobby);
    box(f, 1.509 * s, .772, -4.371, .107, .462, 6.032, m.oak);
    for (const z of [-2.655, -5.327]) {
      box(f, 1.504 * s, 1.927, z, .143, 2.723, 1.295, m.oak);
      box(f, 1.425 * s, 1.892, z, .065, 2.459, 1.099, m.canvas);
    }
  }
  for (const [j, z] of [-.782, -1.995, -3.561, -5.173, -6.951].entries()) {
    const y = 3.343 - j * .013;
    g.beam(f(0, 3.847, z), f(0, y + .144, z), .021, m.bronze, .021, true);
    g.add(new THREE.CylinderGeometry(.105, .074, .108, 10), m.brass, f(0, y + .224, z));
    g.add(new THREE.SphereGeometry(.194, 14, 9), m.lamp, f(0, y, z));
  }
  const fan = 3.297;
  // The deep granite jambs form the reveal and meet the ironwork directly.
  frame(f, 0, 1.894, -.149, 2 * entry, 3.781, .106, .224, m.iron);
  box(f, 0, 2.986, -.109, 2 * entry, .17, .187, m.iron);
  box(f, 0, 3.643, -.109, 2 * entry, .232, .194, m.iron);
  k.pane(f, 0, fan, -.176, 2.326, .499, m.clear);
  label(f, '149', [0, 2.988, -.012], .218, .086, m.brass, .103, .013);
  const segments = [[-1.044,.192],[-.466,.383],[0,.424],[.466,.383],[1.044,.192]];
  for (const [x, w] of segments) {
    frame(f, x, fan, -.111, w + .062, .438, .029, .111, m.iron);
    for (const s of pair) bar(f, [x - w / 2, fan + s * .191], [x + w / 2, fan - s * .191], -.077, .015, .027, m.iron);
    disc(f, x, fan, -.048, .035, .035, .052, m.bronze, 10);
  }
  const ring = new THREE.TorusGeometry(.198, .009, 5, 24);
  k.add(f, ring.translate(0, fan, -.048), m.iron);
  for (const s of pair) {
    box(f, s * .811, fan, -.126, .244, .511, .197, m.iron);
    box(f, s * 1.147, 1.545, -.16, .089, 2.869, .126, m.iron);
    const leaf: Face = (u, y, out = 0) => f(s * .904 + .583 * u + .81247 * s * out, y,
      .092 - .81247 * s * u + .583 * out);
    box(leaf, 0, 1.536, 0, .833, 2.791, .081, m.iron);
    for (const [y, h] of [[.628,.686],[1.612,1.024],[2.562,.482]]) {
      box(leaf, 0, y, .044, .644, h, .014, m.iron);
      frame(leaf, 0, y, .054, .672, h + .028, .031, .027, m.canvas);
      frame(leaf, 0, y, .057, .608, h - .039, .013, .017, m.iron);
      frame(leaf, 0, y, -.043, .663, h + .027, .03, .042, m.canvas);
    }
    for (const h of [.312, 1.386, 2.71]) {
      g.add(new THREE.CylinderGeometry(.023, .024, .152, 8), m.bronze, leaf(s * .404, h, .043));
    }
    const u = -.307 * s;
    for (const h of [1.029, 1.834]) box(leaf, u, h, .119, .043, .046, .154, m.brass);
    g.beam(leaf(u, .947, .19), leaf(u, 1.911, .19), .035, m.brass, .035, true);
  }
}
