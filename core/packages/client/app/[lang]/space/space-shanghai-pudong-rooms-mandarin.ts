import * as THREE from 'three';
import { block, localFace, type Point } from './space-shanghai-block';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { floorY } from './space-shanghai-mandarin-lobby-kit';
import hotels from './space-shanghai-north-hotels.json';

// Classic tea service, photo 7 and the champagne pairing in
// https://pierreblake.com/afternoon-tea-in-shanghai-at-the-mandarin-oriental/
// The cups, tiered stand and teapot belong to the lounge. Quantities, glass
// profiles, garnishes and positions are estimates for the existing oval table.
export const mandarinRoomDetail: ShanghaiSite = {
  key: 'mandarinRoomDetail',
  ways: [],
  requires: hotels.mandarin.ways,
  build(lots, material) {
    const { g, finish, group } = block('Riviera Lounge classic tea',
      hotels.mandarin.anchor as Point, lots, material);
    const cane = finish('woven willow', 0x985b30, .03, .75, .37);
    const crust = finish('baked scones', 0xe79e4b, .03, .67, .45);
    const cream = finish('ivory cream and linen', 0xffefd7, .015, .66, .43);
    const berry = finish('red fruit', 0xb6223d, .04, .29, .44);
    const gold = finish('champagne', 0xe8b55a, .16, .23, .57);
    const crystal = architecturalGlass(finish('stemware', 0xd8e9ea, .13, .16, .12));

    // Match lobbyStudio's gallery axis and the first tea setting in riviera().
    const base = hotels.mandarin.parts.find(p => p.id === 'hotel-lobby')!.base;
    const [ox, oz] = base[48];
    const axis = Math.atan2(base[41][1] - oz, base[41][0] - ox);
    const [x, , z] = localFace(ox, oz, axis)(-8.709, 0, -15.57);
    const yaw = axis - 1.382, table = localFace(x, z, yaw);
    const add = (m: THREE.Material, shape: THREE.BufferGeometry, u: number, h: number, v: number) =>
      g.add(shape.rotateY(-yaw), m, table(u, floorY + .4995 + h, v));
    const turned = (pairs: Point[], n = 16) =>
      new THREE.LatheGeometry(pairs.map(([r, h]) => new THREE.Vector2(r, h)), n);
    const rim = (r: number, wire: number) => new THREE.TorusGeometry(r, wire, 5, 20).rotateX(Math.PI / 2);

    // Two flutes against the sofa, behind the service stand.
    for (const [u, v] of [[-.098, -.308], [.009, -.322]]) {
      add(crystal, new THREE.CylinderGeometry(.032, .036, .005, 16), u, .002, v);
      add(crystal, turned([[.026, .004], [.006, .011], [.003, .024], [.003, .085],
        [.006, .095], [.019, .108], [.027, .126], [.026, .199], [.022, .232]]), u, 0, v);
      add(crystal, rim(.022, .0014), u, .232, v);
      add(gold, new THREE.CylinderGeometry(.0257, .017, .072, 16), u, .1405, v);
      add(cream, rim(.0244, .0012), u, .176, v);
    }

    // Tapered glasses of layered fruit and cream between the saucers.
    for (const [u, v] of [[.06, .199], [.169, .303]]) {
      add(crystal, new THREE.CylinderGeometry(.032, .029, .009, 16), u, .004, v);
      add(crystal, turned([[.031, .008], [.035, .09], [.038, .115]]), u, 0, v);
      add(crystal, rim(.038, .0019), u, .115, v);
      for (let i = 0; i < 5; i++) {
        const r = .0305 + .0011 * i;
        add(i % 2 ? berry : cream, new THREE.CylinderGeometry(r + .0012, r, .021, 16),
          u, .018 + .02 * i, v);
      }
      for (let j = 0; j < 5; j++) {
        const a = j * Math.PI * .4;
        add(berry, new THREE.SphereGeometry(.012, 8, 5).scale(1, 1.27, 1),
          u + .019 * Math.cos(a), .118, v + .019 * Math.sin(a));
      }
      add(cream, new THREE.SphereGeometry(.011, 8, 5).scale(1, 1.74, 1), u, .124, v);
    }

    // The basket sits on the free end by the teapot spout. The lining
    // turns over the woven lip, leaving its lower courses exposed.
    const u = .433, v = -.054;
    add(cane, new THREE.CylinderGeometry(.098, .093, .011, 20), u, .005, v);
    for (let j = 0; j < 6; j++) add(cane, rim(.096 + .003 * j, .006),
      u, .011 + .0105 * j, v);
    for (let i = 0; i < 20; i++) {
      const a = i * Math.PI / 10;
      const stake = new THREE.CylinderGeometry(.0039, .0039, .061, 6).rotateZ(-.26).rotateY(-a);
      add(cane, stake, u + .107 * Math.cos(a), .036, v + .107 * Math.sin(a));
    }
    add(cream, new THREE.CylinderGeometry(.094, .091, .027, 20), u, .023, v);
    const lining = turned([[.122, .067], [.113, .079], [.103, .067], [.086, .031]], 40);
    const positions = lining.getAttribute('position');
    for (let i = 0; i < positions.count; i++) {
      const a = Math.atan2(positions.getZ(i), positions.getX(i));
      const rise = Math.max(0, positions.getY(i) - .032);
      positions.setY(i, positions.getY(i) + rise * (.19 * Math.sin(4 * a) + .09 * Math.sin(10 * a)));
    }
    lining.computeVertexNormals();
    add(cream, lining, u, 0, v);
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + .37;
      const cx = u + .061 * Math.cos(a), cz = v + .061 * Math.sin(a);
      const scone = turned([[.029, .035], [.038, .042], [.04, .056], [.037, .061],
        [.041, .065], [.04, .079], [.034, .086]], 12);
      add(crust, scone, cx, 0, cz);
      add(crust, new THREE.SphereGeometry(.035, 12, 6).scale(1, .32, 1), cx, .084, cz);
      for (let j = 0; j < 4; j++) {
        const b = a + j * 1.97;
        add(cane, new THREE.IcosahedronGeometry(.004, 0),
          cx + .019 * Math.sin(b), .093, cz + .019 * Math.cos(b));
      }
    }
    return group();
  },
};
