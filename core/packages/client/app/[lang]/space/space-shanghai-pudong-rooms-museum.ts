import * as THREE from 'three';
import { block, onFace, panel, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { lobbyFloor } from './space-shanghai-map-arrival-kit';
import { east } from './space-shanghai-map-gallery-kit';

// The museum section of the May 2024 accessibility visit records walking
// stick loans at the low information desk, alongside wheelchairs and buggies.
// https://www.toutiao.com/article/7370878090098065955/
// https://www.museumofartpd.org.cn/visit
// Models, finishes, count and clip positions are estimates. Use the short
// end of the existing east desk, leaving the visitor side free.
export const museumRoomDetail: ShanghaiSite = {
  key: 'museumRoomDetail',
  ways: [],
  requires: [803292747],
  build(lots, material) {
    const { g, finish, group } = block('MAP east desk walking sticks', [-680, 1464], lots, material);
    const steel = finish('brushed aluminium', 0xb8bcbb, .64, .26, .18);
    const rubber = finish('rubber tips and wrist cords', 0x23252a, .06, .68, .075);
    const wood = finish('polished walnut', 0x915432, .08, .29, .163);
    const enamel = finish('teal enamel', 0x347472, .31, .244, .158);
    const brass = finish('brass ferrules', 0xca9c53, .624, .314, .197);

    // The cabinet end is at d=12.762. Positive depth projects towards the
    // stroller bay. The clips hold the shafts 139 mm off the cabinet.
    const rack: Face = (u, y, out = 0) => east(u, y, out - 12.623);
    const rail = .622;
    panel(g, rack, [.426, .071, .014], [3.706, rail, -.133], steel);
    for (const u of [3.518, 3.894]) {
      const screw = new THREE.CylinderGeometry(.006, .006, .004, 10).rotateX(Math.PI / 2);
      onFace(g, rack, screw.translate(u, rail, -.125), rubber);
    }

    function stick(u: number, grip: number, hooked: boolean) {
      const face: Face = (x, y, out = 0) => rack(u + x, y, out);
      const ring = (m: THREE.Material, lo: number, hi: number, bottom: number, top = bottom) => {
        const tube = new THREE.CylinderGeometry(top, bottom, hi - lo, 14);
        onFace(g, face, tube.translate(0, (lo + hi) / 2, 0), m);
      };
      // A split spring clip with the open jaw facing outwards.
      panel(g, face, [.025, .026, .115], [0, rail, -.070], steel);
      const arc = new THREE.Shape();
      const opening = .794;
      arc.absarc(0, 0, .016, opening, 2 * Math.PI - opening, false);
      arc.absarc(0, 0, .0113, 2 * Math.PI - opening, opening, true);
      arc.closePath();
      const clip = new THREE.ExtrudeGeometry(arc, { depth: .034, bevelEnabled: false, curveSegments: 9 });
      onFace(g, face, clip.rotateZ(-Math.PI / 2).rotateX(-Math.PI / 2).translate(0, rail - .017, 0), steel);

      const foot = lobbyFloor;
      ring(rubber, foot, foot + .014, .021, .02);
      ring(rubber, foot + .013, foot + .048, .02, .012);
      for (let i = 0; i < 3; i++) {
        const h = foot + .014 + i * .008;
        ring(rubber, h, h + .004, .021 - i * .0018);
      }
      const joint = hooked ? .398 : .473;
      const neck = grip - (hooked ? .058 : .029);
      ring(steel, foot + .046, joint + .006, .0089);
      ring(hooked ? enamel : rubber, joint, neck + .006, .0117);
      ring(rubber, joint - .012, joint + .016, .0128, .014);
      ring(steel, joint + .013, joint + .021, .0146);
      // Locking pin and the unused adjustment holes on the outer tube.
      for (let i = 0; i < 5; i++) {
        const pin = i === (hooked ? 1 : 3);
        const cap = new THREE.CylinderGeometry(.0034, .0034, pin ? .006 : .002, 8);
        onFace(g, face, cap.rotateX(Math.PI / 2).translate(0, joint + .043 + i * .022, .0116),
          pin ? brass : hooked ? rubber : steel);
      }
      ring(brass, neck - .01, neck + .004, .014);
      ring(wood, neck + .003, neck + .018, .014, .016);
      const points = hooked
        ? [[0, -.054], [.012, -.021], [.046, 0], [.083, -.013], [.101, -.048], [.092, -.083]]
        : [[-.039, -.015], [-.022, -.004], [0, 0], [.034, -.004], [.079, -.006], [.098, -.019]];
      const handle = new THREE.CatmullRomCurve3(points.map(([x, y]) => new THREE.Vector3(x, grip + y, 0)));
      onFace(g, face, new THREE.TubeGeometry(handle, 24, .016, 12), wood);
      for (const p of [handle.points[0], handle.points[handle.points.length - 1]]) {
        onFace(g, face, new THREE.SphereGeometry(.016, 12, 8).translate(p.x, p.y, p.z), wood);
      }
      // Loop both ends of the wrist cord into the eye under the grip.
      ring(brass, neck - .048, neck - .034, .0135);
      const cord = new THREE.CatmullRomCurve3([
        [-.009, 0, .007], [-.032, -.031, .016], [-.067, -.146, .026],
        [-.058, -.182, .024], [-.034, -.176, .023], [-.021, -.097, .017], [-.008, 0, .009],
      ].map(([x, y, z]) => new THREE.Vector3(x, neck - .041 + y, z)));
      onFace(g, face, new THREE.TubeGeometry(cord, 24, .003, 6), rubber);
    }
    stick(3.59, 1.05, false);
    stick(3.817, .969, true);
    return group();
  },
};
