import * as THREE from 'three';
import { block, curvedFront, localFace, onFace, panel, roundedPlan, scaled, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// The contractor describes the exterior stainless brackets and the 23 m podium.
// https://www.zjszzs.com/product/641.html?productCateId=83
// Fit the east entrance to the original Mirae tower grid. Bracket sections,
// fork plates and folded edges are estimates from the existing posts and stays.
export const miraeFacade: ShanghaiSite = {
  key: 'miraeEntranceSteelwork',
  ways: [],
  requires: [164968799, 164968798, 448242492],
  build(lots, material) {
    const { g, finish, group } = block('Mirae Asset east canopy fittings', [-327.6922, 1796.62], lots, material);
    const steel = finish('polished brackets', 0xc9dedd, .71, .25, .083);
    const inset = finish('recessed channels', 0x1a363e, .31, .41, .03);
    const site = localFace(0, 0, -15.27575 * Math.PI / 180);
    const base = scaled(roundedPlan(site, 22.43445, 23.03968, 4.14834, 104), .892);
    const skin = curvedFront(base, 0);

    // Close the gap between each of the seven east posts and the two slab
    // bands. Posts are radial offsets of the grid, even in the rounded bays.
    for (let i = -12; i <= 12; i += 4) {
      const [x, z] = base[(i + base.length) % base.length];
      const axis = localFace(x, z, Math.atan2(z, x) - Math.PI / 2);
      const reach = .058 * Math.hypot(x, z) - .22;
      for (const y of [7.61, 15.18]) {
        panel(g, axis, [.47, .44, .16], [0, y - .09, .151], inset);
        panel(g, axis, [.34, .114, reach], [0, y + .052, .115 + reach / 2], steel);
        g.beam(axis(0, y - .275, .16), axis(0, y - .046, reach), .108, steel, .146);
      }
    }

    // The four original rods run from (5.79, 5.58) to (9.46, .12) in
    // height and projection. Locate the lower pin above the canopy's top skin.
    for (const i of [-6, -3, 3, 6]) {
      const u = i * 2.18;
      const depth = (y: number) => 5.58 - (y - 5.79) * (5.58 - .12) / (9.46 - 5.79);
      panel(g, skin, [.48, .61, .21], [u, 9.35, .068], inset);
      panel(g, skin, [.48, .105, .78], [u, 6.285, 4.76], inset);
      for (const y of [6.44, 9.32]) {
        const d = depth(y);
        for (const side of [-1, 1]) {
          panel(g, skin, [.061, .269, .43], [u + side * .107, y, d], steel);
        }
        const pin = new THREE.CylinderGeometry(.064, .064, .367, 10).rotateZ(Math.PI / 2);
        onFace(g, skin, pin.translate(u, y, d), inset);
        const dir = y > 8 ? -1 : 1;
        const sleeve = (t: number) => skin(u, y + dir * t, depth(y + dir * t));
        g.beam(sleeve(.105), sleeve(.393), .164, steel, .164, true);
      }
    }

    // Follow the same chord ends as the illuminated fascia, stopping one
    // segment short of the southern pavilion. The two light strips stay exposed.
    function fold(section: Point[], surface: THREE.Material) {
      const shape = new THREE.Shape(section.map(([d, y]) => new THREE.Vector2(-d, y)));
      const step = 19 / 16;
      const profile = new THREE.ExtrudeGeometry(shape, { steps: 31, depth: 31 * step, bevelEnabled: false });
      onFace(g, skin, profile.rotateY(Math.PI / 2).translate(-15 * step, 0, 0), surface);
    }
    fold([[6.36, 5.797], [6.434, 5.797], [6.434, 6.285], [6.36, 6.285]], inset);
    fold([[6.31, 5.757], [6.51, 5.757], [6.48, 5.809], [6.31, 5.809]], steel);
    fold([[6.31, 6.267], [6.51, 6.267], [6.50, 6.312], [6.31, 6.312]], steel);
    return group();
  },
};
