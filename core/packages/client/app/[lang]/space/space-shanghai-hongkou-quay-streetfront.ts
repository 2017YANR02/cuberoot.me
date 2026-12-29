import { CylinderGeometry } from 'three';
import { curtain } from './space-shanghai-curtain';
import { block, front, length, panel, type Plan } from './space-shanghai-block';
import { huishanRiverWingRing } from './space-shanghai-hongkou-quay-riverwing';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// The curved west marina wing already has its structural shell in
// space-shanghai-hongkou-quay-court. This pass stays on the same footprint
// and adds the pedestrian-scale facade that reads from the shipyard camera.
// Bay widths, sill heights and rail positions are visual estimates from the
// public aerial view and the existing 4.22 m level rhythm.
export const huishanStreetfront: ShanghaiSite = {
  key: 'huishanEastStreetfront',
  ways: [],
  build(lots, material) {
    const { g, finish, group } = block('Huishan east marina streetfront details', [0, 0], lots, material);
    const ring: Plan = huishanRiverWingRing;
    const mullion = finish('Streetfront dark mullions', 0x28363d, .46, .39);
    const sill = finish('Streetfront pale sills', 0xb9b3a5, .08, .69, .045);
    const glass = curtain(finish('Streetfront lower glazing', 0x426878, .34, .24, .035), 'ifc');
    const warmGlass = curtain(finish('Streetfront warm shop glazing', 0x89634d, .27, .29, .17), 'dining');
    const rail = finish('Quay graphite rail', 0x4e5a5b, .52, .4);
    const brass = finish('Quay warm bollard caps', 0xa68159, .56, .34, .18);

    // The first three levels are the visible public frontage. Keep the
    // existing upper facade and shader grid untouched, then seat a second
    // pane layer just behind the original vertical ribs.
    for (let edge = 0; edge < ring.length; edge++) {
      const a = ring[edge], b = ring[(edge + 1) % ring.length];
      const f = front(a, b), span = length(a, b);
      const bays = Math.max(2, Math.round(span / 2.72));
      const pitch = span / bays;
      for (let i = 0; i < bays; i++) {
        const u = -span / 2 + (i + .5) * pitch;
        panel(g, f, [pitch - .22, 2.72, .025], [u, 2.44, .044], i % 5 === 2 ? warmGlass : glass);
        panel(g, f, [.075, 2.82, .145], [u - pitch / 2 + .11, 2.44, .106], mullion);
        panel(g, f, [pitch - .18, .11, .18], [u, .58, .072], sill);
      }
      panel(g, f, [span - .12, .085, .12], [0, 1.08, .103], mullion);
      panel(g, f, [span - .12, .085, .12], [0, 3.84, .103], mullion);
    }

    // A low guard follows the straight quay edge beside the garden. It is
    // deliberately sparse so the rail does not hide the lower windows.
    const quay: Plan = [[856.94, 101.4], [856.94, 169.86]];
    const q = front(quay[0], quay[1]), qSpan = length(quay[0], quay[1]);
    for (let i = 0; i <= 12; i++) {
      const u = -qSpan / 2 + qSpan * i / 12;
      panel(g, q, [.065, 1.06, .065], [u, .53, .19], rail);
      if (i < 12) {
        const next = qSpan / 12;
        panel(g, q, [next + .025, .062, .062], [u + next / 2, 1.07, .19], rail);
        panel(g, q, [next + .025, .046, .046], [u + next / 2, .24, .19], rail);
      }
      if (i % 3 === 0) {
        g.add(new CylinderGeometry(.125, .165, .62, 10), brass, q(u, .31, .19));
        g.add(new CylinderGeometry(.19, .19, .035, 10), brass, q(u, .63, .19));
      }
    }
    return group();
  },
};
