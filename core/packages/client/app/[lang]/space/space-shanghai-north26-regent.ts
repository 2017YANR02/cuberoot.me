import * as THREE from 'three';
import { regentDatum } from './space-bund-regent-ground';
import { drum } from './space-bund-regent-kit';
import { block, localFace, onFace, type Point } from './space-shanghai-block';
import type { CityGeometry } from './space-shanghai-geometry';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// Harmonia's lower shelf, blade supports and offset parasols, pp. 5–6
// of the hotel's March 2025 event brochure (design/space/references/bund-regent.md).
// The terrace, single glass skin, top cap, umbrella cloth and mast stay in
// the authored Regent. The metal sections and crank dimensions are estimates.
const deck = 5.1;
type Metals = { bronze: THREE.Material; pale: THREE.Material; dark: THREE.Material };

// Coordinates of each profile are inset from the glass and height above deck.
// Extrude along the straight river rail, including its two closed ends.
function terraceRail(g: CityGeometry, metals: Metals) {
  const halfSpan = 15.311, glass = 20.303;
  const count = Math.ceil(2 * halfSpan / 1.633);
  function section(x: number, span: number, points: Point[], finish: THREE.Material) {
    const shape = new THREE.Shape(points.map(([d, y]) => new THREE.Vector2(d, y)));
    const bar = new THREE.ExtrudeGeometry(shape, { depth: span, bevelEnabled: false });
    g.add(bar.rotateY(Math.PI / 2), finish, [x - span / 2, deck, glass]);
  }

  // Stay inside the original posts, clear of the outermost planter at Z 20.167.
  section(0, 2 * halfSpan, [
    [.018, .905], [.108, .905], [.116, .911], [.116, .925], [.018, .925],
  ], metals.dark);
  section(0, 2 * halfSpan + .012, [
    [.015, .924], [.12, .924], [.12, .93], [.115, .935], [.019, .935], [.015, .931],
  ], metals.pale);
  for (let i = 0; i <= count; i++) {
    const x = halfSpan * (2 * i / count - 1);
    // Each narrow blade connects the lower shelf to the existing channel.
    // The angled cleat stops behind the leading fold of the shelf.
    g.box([.074, .046, .089], [x, deck + .093, glass - .053], metals.dark);
    g.box([.032, .802, .055], [x, deck + .507, glass - .041], metals.bronze);
    section(x, .041, [
      [.052, .806], [.069, .806], [.113, .897], [.113, .907], [.052, .907],
    ], metals.bronze);
  }
}

function parasolFittings(g: CityGeometry, metals: Metals) {
  // Follow upperTerrace and parasol in space-bund-regent-terrace/seating.
  // The western foot sits inside the planter line. Keep both bases intact.
  for (const [table, hand] of [[-2.6, 1], [13, -1]]) {
    const mast = localFace(table + 1.852 * hand, 19.161, hand > 0 ? 0 : Math.PI);
    const hub = deck + 2.367;
    const axle = (x: number, y: number, z: number, r: number, d: number, m: THREE.Material) => {
      const part = new THREE.CylinderGeometry(r, r, d, r > .04 ? 16 : 10).rotateX(Math.PI / 2);
      onFace(g, mast, part.translate(x, y, z), m);
    };
    drum(g, mast(0, deck + 2.817), .061, .058, metals.dark, .057, 10);
    drum(g, mast(0, hub), .061, .176, metals.bronze, .062, 10);
    axle(0, hub, 0, .073, .15, metals.dark);
    for (const side of [-1, 1]) {
      axle(0, hub, side * .077, .048, .012, metals.bronze);
      axle(0, hub, side * .086, .018, .01, metals.pale);
    }
    // The handle folds back alongside the mast instead of crossing the fabric.
    const a = mast(0, hub, -.093 * hand), b = mast(-.085, hub - .118, -.093 * hand);
    g.beam(a, b, .019, metals.bronze, .014);
    axle(-.085, hub - .118, -.058 * hand, .016, .095, metals.dark);
    drum(g, mast(-1.852, deck + 2.914), .074, .064, metals.dark, .079, 10);
    drum(g, mast(-1.852, deck + 3.151), .063, .057, metals.bronze, .046, 10);
  }
}

export const regent26: ShanghaiSite = {
  key: 'regentTerraceMetalwork',
  ways: [],
  requires: [293504479, 446933512, 405326599],
  build(lots, material) {
    const { g, finish, group } = block('Regent Harmonia terrace', regentDatum, lots, material);
    const metals = {
      bronze: finish('satin champagne', 0xc2a16c, .42, .31, .14),
      pale: finish('shelf cap', 0xc9bca6, .5, .33, .126),
      dark: finish('patinated bronze', 0x564840, .46, .34, .041),
    };
    terraceRail(g, metals);
    parasolFittings(g, metals);
    return group();
  },
};
