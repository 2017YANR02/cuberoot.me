import * as THREE from 'three';
import { pitch, radius } from './space-bund-astor-kit';
import { angle, cornerBay } from './space-shanghai-astor-exhibit-plan';
import { block, localFace, onFace, panel, type Face, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// Huangpu and Daming Road photographs in design/space/references/bund-astor.md.
// The three pediments, arch stones and turret already belong to the main site.
// Joinery and fittings are estimated against its 16-bay street elevation.
export const astorHouseCraft: ShanghaiSite = {
  key: 'astorHouseCraft', ways: [], requires: [293504494],
  build(lots, material) {
    const { g, finish, group } = block('Astor House street gables', [-1240, 812], lots, material);
    const stone = finish('washed stone', 0xbbaa94, .03, .83, .095);
    const teak = finish('attic casements', 0x70452c, .15, .56, .038);
    const glass = finish('attic glass', 0x394c55, .13, .31, .12);
    const iron = finish('projector housings and flashing', 0x393832, .51, .44, .032);
    const lens = finish('warm lenses', 0xffd398, .08, .33, 1.72);
    const street = (bay: number) => localFace(radius + bay * pitch, 0, 0);
    const box = (f: Face, x: number, y: number, z: number,
      w: number, h: number, d: number, m: THREE.Material) => panel(g, f, [w, h, d], [x, y, z], m);

    // Lower tympanum face at .526 m, upper niche backing at .558 m.
    // Fit the sashes between the existing archivolts without crossing the
    // floodlight bracket at the foot of the upper niche.
    function gable(f: Face) {
      const section = (points: Point[], z: number, depth: number, m: THREE.Material) => {
        const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
        const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
        onFace(g, f, geo.translate(0, 0, z), m);
      };
      const fan = (r: number) => Array.from({ length: 13 }, (_, i): Point => {
        const a = (i - 6) * Math.PI / 12;
        return [r * Math.sin(a), 21.61 + r * Math.cos(a)];
      });
      // Seat the pane 8 mm inside each end of the 1.22 m timber rail.
      const halfRail = .61, pane = halfRail - .008;
      section([[-pane, 20.74], ...fan(pane), [pane, 20.74]], .549, .033, glass);
      section([...fan(.616), ...fan(.56).reverse()], .572, .049, teak);
      box(f, 0, 21.61, .601, 1.23, .065, .071, teak);
      box(f, 0, 21.454, .59, .052, 1.431, .06, teak);
      box(f, 0, 20.77, .596, 2 * halfRail, .071, .067, teak);
      box(f, 0, 20.701, .604, 1.41, .091, .21, stone);

      box(f, 0, 18.635, .532, 1.184, 1.272, .044, glass);
      box(f, 0, 18.641, .576, .073, 1.281, .084, teak);
      box(f, 0, 18.916, .584, 1.18, .062, .079, teak);
      for (const s of [-1, 1]) {
        box(f, s * .586, 21.172, .592, .068, .884, .065, teak);
        box(f, s * .57, 18.633, .571, .071, 1.293, .082, teak);
        box(f, s * .695, 18.64, .598, .182, 1.373, .19, stone);
        box(f, s * .633, 18.64, .68, .043, 1.354, .067, stone);
      }
      for (const y of [18.011, 19.267]) box(f, 0, y, .577, 1.183, .084, .076, teak);
      box(f, 0, 17.932, .611, 1.672, .105, .265, stone);
      box(f, 0, 19.364, .594, 1.593, .117, .219, stone);
    }
    gable(street(2));
    gable(street(14));
    gable(localFace(0, -(17.46 + radius) / 2, Math.PI / 2));

    // The parapet steps up above each column, clear of the pipe heads at 21.118 m.
    // The four stone consoles bridge the gap from keystone to oriel sill.
    for (let i = 4; i <= 12; i++) {
      const f = street(i);
      box(f, 0, 21.567, -.031, .456, .856, .486, stone);
      box(f, 0, 21.945, -.016, .532, .12, .552, stone);
      box(f, 0, 22.027, -.02, .596, .064, .619, iron);
    }
    for (const i of [5, 6, 9, 10]) {
      const f = street(i + .5);
      box(f, 0, 13.904, .206, .397, .073, .452, stone);
      const nose = new THREE.CylinderGeometry(.149, .149, .317, 10);
      onFace(g, f, nose.rotateZ(Math.PI / 2).translate(0, 13.824, .231), stone);
    }

    // Upward-facing rectangular LED fittings on the 17.8 m ledge.
    // The lower parapet, column feet and lantern have their own lamps.
    function projector(f: Face, x: number) {
      box(f, x, 17.817, .45, .276, .048, .238, iron);
      box(f, x, 17.907, .451, .082, .152, .079, iron);
      const tilt = (geo: THREE.BoxGeometry) => geo.rotateX(-.46).translate(x, 18.009, .448);
      onFace(g, f, tilt(new THREE.BoxGeometry(.376, .125, .291)), iron);
      onFace(g, f, tilt(new THREE.BoxGeometry(.314, .018, .225).translate(0, .065, 0)), lens);
    }
    for (let i = 4; i <= 12; i++) projector(street(i), 0);
    for (let i = 0; i < 3; i++) {
      const f = cornerBay(i);
      for (const s of [-1, 1]) projector(f, s * .831);
    }
    projector(street(0), .47);
    projector(street(16), -.47);
    projector(localFace(0, -17.46, Math.PI / 2), .47);

    const result = group();
    for (const mesh of result.children as THREE.Mesh[]) mesh.geometry.rotateY(-angle);
    return result;
  },
};
