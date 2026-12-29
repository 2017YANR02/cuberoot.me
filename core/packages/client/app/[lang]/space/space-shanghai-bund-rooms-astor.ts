import * as THREE from 'three';
import { centre, lobby, pair, shift } from './space-bund-astor-kit';
import { angle } from './space-shanghai-astor-exhibit-plan';
import { block, onFace, panel } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// Peacock Hall entry, design/space/references/bund-astor.md. Follow the
// open wooden doors in museumLobby's threshold. The brass mounts and raised
// mouldings are estimates scaled to the existing 548 mm pull on each leaf.
export const astorRooms: ShanghaiSite = {
  key: 'astorRooms', ways: [], requires: [293504494],
  build(lots, material) {
    const { g, finish, group } = block('Astor House Peacock Hall door fittings', [-1240, 812], lots, material);
    const walnut = finish('walnut panels', 0x613620, .1, .44, .06);
    const edge = finish('polished oak', 0x8e4e2b, .09, .37, .078);
    const dark = finish('ebony rebate', 0x32221d, .12, .48, .045);
    const brass = finish('antique brass', 0x9c6d35, .53, .36, .125);
    const gilt = finish('burnished trim', 0xe6b562, .43, .3, .18);
    const doorway = lobby(centre[0], -13.344);
    for (const side of pair) {
      const leaf = shift(doorway, side * 1.377, 0, -.484, side * Math.PI / 2);
      const handle = shift(leaf, -side * .537, 1.896, 0);
      // Bridge the empty space between the original rail and the pull.
      // Keep all new hardware inside the outer radius of the grip.
      panel(g, leaf, [.194, .815, .083], [-side * .593, 1.758, 0], walnut);
      panel(g, leaf, [.028, .768, .023], [-side * .629, 1.758, .05], edge);
      panel(g, handle, [.078, .504, .016], [0, -.01, .047], dark);
      panel(g, handle, [.065, .466, .013], [0, -.01, .058], brass);
      for (const end of pair) {
        const y = end * .222;
        const boss = (rear: number, front: number, depth: number, z: number, mat: THREE.Material) => {
          const turn = new THREE.CylinderGeometry(front, rear, depth, 16).rotateX(Math.PI / 2);
          onFace(g, handle, turn.translate(0, y, z), mat);
        };
        boss(.042, .038, .021, .06, brass);
        boss(.034, .028, .008, .073, gilt);
        boss(.022, .014, .036, .093, brass);
        g.add(new THREE.CylinderGeometry(.024, .024, .029, 12), gilt, handle(0, y, .113));
        // Two inset fields on the solid lower panel, below the glazing.
        const field = shift(leaf, end * .324, 1.012, 0);
        panel(g, field, [.609, .413, .022], [0, 0, .034], dark);
        panel(g, field, [.545, .344, .022], [0, 0, .049], walnut);
        for (const sign of pair) {
          panel(g, field, [.033, .382, .03], [sign * .283, 0, .05], edge);
          panel(g, field, [.542, .034, .034], [0, sign * .176, .054], edge);
          panel(g, field, [.023, .297, .014], [sign * .239, 0, .064], dark);
          panel(g, field, [.463, .021, .013], [0, sign * .137, .063], dark);
        }
      }
    }
    const result = group();
    for (const mesh of result.children as THREE.Mesh[]) mesh.geometry.rotateY(-angle);
    return result;
  },
};
