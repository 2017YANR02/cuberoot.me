import * as THREE from 'three';
import { block, localFace } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { hotelLevel, ritzSuiteWindow } from './space-shanghai-ritz-lobby-apertures';
import { bathroom } from './space-shanghai-ritz-suite-kit';
import type { Vec3 } from './space-state';

// White orchids on the bathroom vanity in the hotel's gallery (SHASZ 9852).
// https://www.ritzcarlton.com/en/hotels/shasz-the-ritz-carlton-shanghai-pudong/photos/
// Adapt that arrangement to the Pearl suite's existing vase. Bloom sizes
// and branching are estimates relative to its 189 mm neck-to-base height.
export const ifcRoomDetail: ShanghaiSite = {
  key: 'ifcRoomDetail',
  ways: [],
  requires: [164968674],
  build(lots, material) {
    const { edge, row } = ritzSuiteWindow;
    const ring = lots.get('way/164968674')!.points;
    const a = ring[edge + 1], b = ring[edge];
    const angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const suite = localFace(0, 0, angle);
    // The mirrored basin faces into the room. Use the tip of the existing
    // stem as the origin so even the smallest curved petals stay local.
    const [x, y, z] = suite(bathroom + .073 + .155, 1.469, 3.137 + .42);
    const { g, finish, group } = block('IFC Pearl suite vanity orchid', [a[0] + x, a[1] + z], lots, material);
    g.group.position.y += hotelLevel(row) + .36 + y;
    const bearing = Math.PI / 2 - angle;
    const stalk = finish('olive spike', 0x768043, 0, .61, .28);
    const bud = finish('unopened buds', 0xd9de9d, 0, .48, .32);
    const ivory = finish('porcelain white petals', 0xfffcf5, 0, .56, .39);
    const cream = finish('cream sepals', 0xefe6ce, 0, .57, .34);
    const lip = finish('saffron lips', 0xf6ae36, 0, .52, .34);
    ivory.side = cream.side = lip.side = THREE.DoubleSide;

    const spike = new THREE.CatmullRomCurve3([
      [0, -.001, 0], [.014, .063, .011], [.06, .106, .024],
      [.135, .127, .032], [.211, .123, .044], [.28, .091, .053],
    ].map(([u, v, w]) => new THREE.Vector3(u, v, w)));
    g.add(new THREE.TubeGeometry(spike, 24, .0021, 7).rotateY(bearing), stalk);
    function branch(t: number, end: Vec3) {
      const start = spike.getPoint(t), tip = new THREE.Vector3(...end);
      const elbow = start.clone().lerp(tip, .54);
      elbow.y += .012;
      const curve = new THREE.QuadraticBezierCurve3(start, elbow, tip);
      g.add(new THREE.TubeGeometry(curve, 6, .00155, 6).rotateY(bearing), stalk);
    }

    function bloom(t: number, centre: Vec3, scale: number, yaw: number, roll: number) {
      branch(t, centre);
      function place(geo: THREE.BufferGeometry, m: THREE.Material) {
        geo.scale(scale, scale, scale).rotateZ(roll).rotateY(yaw).translate(...centre).rotateY(bearing);
        g.add(geo, m);
      }
      // Each flared petal cups towards the viewer, then curls back.
      // Leave finite widths at both ends to survive vertex welding.
      function petal(m: THREE.Material, turn: number, length: number, radius: number, lift: number) {
        const geo = new THREE.PlaneGeometry(1, 1, 6, 8);
        const p = geo.getAttribute('position');
        for (let i = 0; i < p.count; i++) {
          const u = p.getX(i) * 2, v = p.getY(i) + .5;
          const w = .077 + Math.sqrt(Math.sin(v * Math.PI)) * (.61 + .76 * v);
          const curl = .008 * v * u * u + .004 * Math.sin(Math.PI * v);
          p.setXYZ(i, radius * w * u, length * v, lift * v + curl);
        }
        geo.computeVertexNormals();
        place(geo.rotateZ(turn), m);
      }
      petal(cream, 0, .048, .016, -.004);
      for (const sign of [-1, 1]) {
        petal(cream, sign * 2.43, .046, .014, -.008);
        petal(ivory, sign * 1.31, .049, .024, .009);
        petal(lip, sign * 2.79, .019, .006, .022);
      }
      place(new THREE.SphereGeometry(.006, 10, 6).scale(1, .94, 1.73).translate(0, 0, .008), ivory);
    }
    bloom(.22, [-.023, .075, .06], 1, -.2, .15);
    bloom(.43, [.055, .156, .067], 1.04, .24, -.21);
    bloom(.61, [.123, .076, .086], .98, -.17, .19);
    bloom(.77, [.205, .148, .075], .85, .42, -.24);
    for (const [t, u, v, w, radius] of [[.88, .244, .087, .085, .015], [.99, .29, .071, .065, .011]]) {
      const point: Vec3 = [u, v, w];
      branch(t, point);
      g.add(new THREE.SphereGeometry(radius, 10, 7).scale(1, 1.26, .92)
        .rotateZ(.54).translate(...point).rotateY(bearing), bud);
    }
    return group();
  },
};
