import * as THREE from 'three';
import { block, front, length, panel, type Face, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import layout from './space-shanghai-taiping.json';

// Yincheng Middle Road photographs show large grey paving units, dark
// stone and a full-height glazed lobby behind the entrance island.
// https://www.smartshanghai.com/venue/18798/taiping_finance_tower_yincheng_zhong_lu_
// The bay and column axes come from the existing Taiping shell. Door
// divisions, trim, lighting, stone courses and the grade are estimates.
const [north, south] = layout.plates[0].xz as Plan;
const lobby = front(north, south);
const span = length(north, south);
const bay = span / Math.round(span / 2.488);
const run = 4.78;
const paving: Face = (u, y, d = 0) => lobby(u, y + .021 - .36 * d / run, d);

export const museumEdge: ShanghaiSite = {
  key: 'museumEdge',
  ways: [],
  requires: [135635393],
  build(lots, material) {
    const { g, finish, group } = block('Taiping east entrance arcade', [-17.25, 1926.05], lots, material);
    const stone = finish('graphite granite', 0x40474b, .146, .384, .078);
    const grey = finish('flamed paving', 0xa3a5a3, .074, .66, .094);
    const ash = finish('honed paving', 0x848b90, .1, .512, .093);
    const steel = finish('folded stainless steel', 0xbcc4c7, .572, .266, .136);
    const bronze = finish('bronze reveals', 0x353638, .391, .339, .048);
    const lamp = finish('warm soffit slots', 0xffdea9, .067, .336, 1.21);

    // Joined bedding extends below street level (-1.002 m world). Recess
    // it 37 mm under the sloping granite, leaving the joints exposed.
    const width = 48.84;
    panel(g, paving, [width, .37, run + .11], [0, -.222, (run - .11) / 2], stone);
    for (let i = 0; i < 40; i++) {
      for (let j = 0; j < 5; j++) {
        const u = (i - 19.5) * width / 40, d = (j + .5) * run / 5;
        const band = j === 4 || i === 13 || i === 26;
        panel(g, paving, [width / 40 - .014, .049, run / 5 - .013], [u, -.0245, d], band ? ash : grey);
      }
    }
    // Stop the stone skirting inside the jambs so both thresholds follow
    // the paving grade without a raised step across the doorway.
    panel(g, lobby, [2 * bay, .147, .122], [0, .048, .054], stone);
    for (const sign of [-1, 1]) {
      const width = span / 2 - 2 * bay;
      panel(g, lobby, [width, .147, .122], [sign * (2 * bay + width / 2), .048, .054], stone);
      panel(g, paving, [bay - .275, .021, .309], [sign * 1.5 * bay, -.006, .149], steel);
    }

    // Plug the gap below the seven original octagonal piers. Maintain
    // their actual orientation, including the slight offset at each end.
    for (const [x, z] of layout.posts.slice(0, 7)) {
      const collar = (r: number, lo: number, hi: number, mat: THREE.Material) =>
        g.add(new THREE.CylinderGeometry(r, r, hi - lo, 8), mat, [x, (lo + hi) / 2, z]);
      collar(.532, -.208, .051, stone);
      collar(.495, .044, .393, stone);
      collar(.468, .384, .436, bronze);
      collar(.451, .432, .471, steel);
    }

    // Frame two bays of the original glazing below its 3.12 m rail.
    // No additional glass spans the doors and no new column enters the walk.
    for (const s of [-1, 1]) {
      const centre = s * 1.5 * bay;
      const door: Face = (u, y, d = 0) => lobby(centre + u, y, d);
      panel(g, door, [bay + .356, .354, .451], [0, 3.262, .218], stone);
      panel(g, door, [bay + .186, .104, .41], [0, 3.044, .209], steel);
      panel(g, door, [bay - .339, .038, .126], [0, 2.978, .292], lamp);
      panel(g, door, [bay - .294, .118, .135], [0, 2.937, .068], bronze);
      for (const sign of [-1, 1]) {
        const jamb = sign * bay / 2;
        panel(g, door, [.286, 3.13, .36], [jamb, 1.554, .174], stone);
        panel(g, door, [.047, 2.987, .277], [jamb - sign * .157, 1.491, .135], steel);
        panel(g, door, [.031, 2.944, .072], [sign * .024, 1.457, .034], steel);
        const u = sign * .149;
        for (const y of [.821, 1.746]) {
          panel(g, door, [.058, .057, .151], [u, y, .073], steel);
        }
        panel(g, door, [.037, 1.414, .046], [u, 1.284, .147], steel);
      }
    }

    // Close the soffit from the wall to the back of the existing canopy.
    // Leave its illuminated outer rim exposed.
    panel(g, lobby, [18.198, .22, 1.936], [-.243, 6.176, .948], bronze);
    for (let j = 0; j < 12; j++) {
      const u = -.243 + (j - 5.5) * 1.514;
      panel(g, lobby, [1.494, .085, 1.828], [u, 6.031, .952], steel);
      if (j % 3 === 1) panel(g, lobby, [.992, .039, .076], [u, 5.975, .937], lamp);
    }
    return group();
  },
};
