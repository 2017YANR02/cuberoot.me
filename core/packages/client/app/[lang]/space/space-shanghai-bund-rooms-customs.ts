import * as THREE from 'three';
import { block, localFace, onFace, panel } from './space-shanghai-block';
import { cx, maritimeKit } from './space-shanghai-bund13-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// The north listening exhibit in Shanghai LOOK's 2025 survey (The Paper
// 31849203, photograph 361/158/442). Keep the black telephone, green plate,
// receiver, cord and ten finger wells from bund13-memory.telephone().
// The dial index, moulding profiles and fine hardware are estimated.
export const customsRooms: ShanghaiSite = {
  key: 'customsRooms', ways: [], requires: [178407318],
  build(lots, material) {
    const k = maritimeKit(block('Bund 13 rotary dial', [-1288.8, 1643.9], lots, material));
    const { g, m } = k;
    const f = localFace(cx - 6.218, 3.231, -Math.PI / 2);
    const y = 1.721;
    const face = (geometry: THREE.BufferGeometry, u: number, v: number, d: number, mat: THREE.Material) =>
      onFace(g, f, geometry.translate(u, v, d), mat);
    const bezel = (u: number, v: number, d: number, r: number, thickness: number,
      segments: number, mat: THREE.Material) =>
      face(new THREE.TorusGeometry(r, thickness, 6, segments), u, v, d, mat);
    const pin = (u: number, v: number, d: number, r: number, length: number, mat: THREE.Material) =>
      face(new THREE.CylinderGeometry(r, r, length, 12).rotateX(Math.PI / 2), u, v, d, mat);

    // The number strip is recessed behind the moving green wheel. Stop
    // short of the finger stop and keep the ten original well centres clear.
    const arc = new THREE.Shape();
    arc.absarc(0, 0, .151, .635, 5.262, false);
    arc.absarc(0, 0, .129, 5.262, .635, true);
    arc.closePath();
    face(new THREE.ExtrudeGeometry(arc, { depth: .007, bevelEnabled: false, curveSegments: 32 }),
      0, y, .39, m.ivory);
    bezel(0, y, .391, .154, .0035, 48, m.navy);
    bezel(0, y, .414, .126, .0025, 48, m.silver);
    bezel(0, y, .427, .048, .003, 32, m.caramel);
    // The typeface is inferred. Simple raised strokes keep the millimetre
    // index free of the sliver triangles in scaled-down sign lettering.
    const numbers = [
      [[-3,4],[0,7],[0,-7]],
      [[-4,4],[-2,7],[2,7],[4,4],[3,1],[-4,-7],[4,-7]],
      [[-4,6],[0,7],[4,4],[3,1],[0,0],[3,-1],[4,-4],[0,-7],[-4,-6]],
      [[2,-7],[2,7],[-4,-2],[4,-2]],
      [[4,7],[-3,7],[-4,1],[1,1],[4,-2],[2,-6],[-1,-7],[-4,-6]],
      [[3,7],[-1,6],[-4,1],[-4,-4],[0,-7],[4,-4],[3,0],[0,1],[-4,-1]],
      [[-4,7],[4,7],[-2,-7]],
      [[0,0],[-3,2],[-3,5],[0,7],[3,5],[3,2],[0,0],[-4,-3],[-3,-6],[0,-7],[3,-6],[4,-3],[0,0]],
      [[-3,-7],[1,-6],[4,-1],[4,4],[0,7],[-4,4],[-3,0],[0,-1],[4,1]],
      [[0,7],[-4,4],[-4,-4],[0,-7],[4,-4],[4,4]],
    ];
    for (let i = 0; i < 10; i++) {
      const angle = .756 + i * .487, c = Math.cos(angle), s = Math.sin(angle);
      bezel(.097 * c, y + .097 * s, .416, .0197, .0032, 16, m.navy);
      // Straight cast strokes keep the inside of sharp turns (1, 4 and
      // 7) from folding through the neighbouring segment.
      const path = numbers[i].map(([x, v]) => f(.14 * c + x * .001, y + .14 * s + v * .001, .3972));
      if (i === 9) path.push(path[0]);
      for (let j = 1; j < path.length; j++) {
        g.beam(path[j - 1], path[j], .0018, m.black, .0018, true);
      }
    }

    // Tie the finger stop to the drum and turn up its outer edge.
    pin(.13, 1.667, .418, .009, .059, m.navy);
    pin(.13, 1.667, .448, .0065, .004, m.silver);
    panel(g, f, [.007, .028, .034], [.045, 1.667, .44], m.silver);
    // Rolled ferrules where the handle meets the two Bakelite cups.
    for (const h of [1.812, 1.463]) {
      bezel(-.217, h, .265, .058, .005, 22, m.navy);
      bezel(-.217, h, .317, .046, .004, 22, m.black);
    }
    // The lower return has a shallow inset and a metal lip below the slot.
    for (const sign of [-1, 1]) {
      panel(g, f, [.222, .005, .009], [.014, 1.472 + sign * .041, .349], m.silver);
      panel(g, f, [.005, .084, .008], [.014 + sign * .108, 1.472, .349], m.navy);
      for (const h of [1.444, 1.5]) pin(.014 + sign * .096, h, .349, .004, .005, m.caramel);
    }
    panel(g, f, [.191, .005, .018], [.014, 1.467, .355], m.navy);
    k.light(f(0, 1.919, .241));
    return k.finishGroup();
  },
};
