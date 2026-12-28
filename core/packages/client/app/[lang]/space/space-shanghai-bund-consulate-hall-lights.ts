import * as THREE from 'three';
import { both, floor, gallery, high, lid, pi, type Frame, type House } from './space-shanghai-bund-consulate-hall-kit';
import { pictureFrame } from './space-shanghai-bund-consulate-hall-house';

type Palette = House['m'];

function pendant(f: Frame, m: Palette, drop: number, arms = 0) {
  const seal = arms ? .432 : .229;
  f.turn(m.mould, 0, 0, 0, [[.107, -.106], [.177, -.076], [seal * .815, -.067],
    [seal, -.031], [seal, .003]], 12);
  f.turn(m.brass, 0, 0, 0, [[.024, -drop], [.024, -.205], [.099, -.176], [.141, -.089]], 8);
  f.turn(m.brass, 0, -drop, 0, [[.056, -.244], [.119, -.139], [.072, -.033], [.061, .102], [.094, .149], [.023, .167]], 8);
  const k = arms ? .177 : .217;
  f.ball(m.lamp, 0, -drop - .289, 0, k, k * 1.09, k, 1);
  f.ball(m.gilding, 0, -drop - .29 - k, 0, .041, .071, .041);
  f.glow(0, -drop - .447, 0);
  for (let j = 0; j < arms; j++) {
    const branch = f.at(0, -drop, 0, pi * 2 * j / arms);
    const arm = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, -.084, 0),
      new THREE.Vector3(.443, -.267, 0), new THREE.Vector3(.506, .071, 0));
    branch.shape(m.brass, new THREE.TubeGeometry(arm, 5, .019, 4, false));
    branch.turn(m.gilding, .506, .043, 0, [[.013, 0], [.084, .04], [.071, .064]], 7);
    branch.ball(m.lamp, .506, .161, 0, .09, .12, .09);
  }
}

function sconce(f: Frame, m: Palette) {
  f.ball(m.brass, 0, 0, .023, .121, .19, .046);
  f.line(m.brass, [0, -.047, .054], [0, -.114, .226], .037);
  f.line(m.brass, [0, -.119, .226], [0, .085, .228], .029);
  f.turn(m.gilding, 0, .032, .228, [[.016, -.007], [.081, .041], [.094, .059]], 7);
  f.ball(m.lamp, 0, .193, .228, .118, .161, .118);
  f.glow(0, .157, .401);
}

// The actual fixed spots are selected by the room controller. Most fittings
// have only a luminous surface and short-range authored bounce on neighbours.
export function fittings({ main, m }: House) {
  for (const sign of both) {
    pendant(main.at(sign * 3.714, lid, 12.521), m, .957, 6);
    pendant(main.at(sign * 3.641, high - .001, 11.207), m, .876);
    pendant(main.at(sign * 3.607, high - .001, 42.191), m, 1.183, 6);
    for (const z of [27.089, 31.151]) {
      const x = sign * 7.321;
      sconce(main.at(x, floor + 2.208, z, sign * pi / 2), m);
      sconce(main.at(x, gallery + 2.103, z, sign * pi / 2), m);
    }
    for (const y of [floor, gallery]) {
      const west = main.at(sign * 7.318, y + 2.019, 42.148, sign * pi / 2);
      sconce(west, m);
    }
  }
  pendant(main.at(.07, lid, 20.561), m, .922);
  pendant(main.at(.036, lid, 35.106), m, .817);
  pendant(main.at(0, lid, 42.151), m, 1.108, 6);
  pendant(main.at(-4.22, high, 21.817), m, 1.917);
  for (const s of both) {
    // A lamp on either side of the stair window, above the half-landing.
    sconce(main.at(-7.311, 5.984, 20.775 + s * 2.604, -pi / 2), m);
  }
  // Narrow gypsum fillets frame the three principal ceilings. The beads
  // follow the actual room edges rather than a square repeated ceiling tile.
  for (const [z, span, top] of [[12.746, 6.072, lid], [11.227, 7.876, high], [42.212, 9.291, high], [42.19, 9.192, lid]]) {
    for (const s of both) {
      main.box(m.mould, 0, top - .036, z + s * span / 2, 13.963, .076, .116);
      main.box(m.mould, s * 6.927, top - .036, z, .109, .077, span - .118);
      main.box(m.gauze, 0, top - .019, z + s * (span / 2 - .105), 13.685, .04, .032);
      main.box(m.gauze, s * 6.816, top - .019, z, .031, .041, span - .257);
    }
  }
  for (const s of both) {
    for (const z of [39.577, 44.917]) {
      for (const y of [floor, gallery]) {
        const f = main.at(s * 7.319, y + 2.578, z, s * pi / 2);
        pictureFrame(f, m.mould, 3.745, 2.328, .063, .068);
        pictureFrame(f.at(0, 0, -.009), m.gauze, 3.542, 2.124, .021, .049);
      }
    }
  }
}
