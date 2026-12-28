import * as THREE from 'three';
import { atriumKit, both, sector } from './space-bund-peace-atrium-kit';
import { block, onFace, ribbon, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// The two views of the Bund silver reliefs show a round black clamp over
// each exhibition frame, a light under its nose and a folded lower rest.
// https://zephyroustravels.com/2025/06/11/__trashed-2/amp/
// Fit the ironwork to the existing 569 x 836 mm easels in impressionsOfTheBund.
export const peaceRooms: ShanghaiSite = {
  key: 'peaceRooms', ways: [], requires: ['relation/2376366'],
  build(lots, material) {
    const { g, m, box, light, finishGroup } = atriumKit(
      block('Peace Hotel rotunda exhibition fittings', [-1386, 1367], lots, material));
    for (const bay of [7, 3]) for (const side of both) {
      const wall = sector(bay);
      const f: Face = (u, y, d) => wall(side * 2.12 + u, y, d);

      // Jaws are seated in the back of the lamp holder. A turned pivot and
      // recessed screw are visible above the top rail, facing the gallery.
      for (const s of both) {
        g.beam(f(s * .032, 1.479, .452), f(s * .015, 1.562, .493), .019, m.iron, .032);
      }
      const pivot = (back: number, front: number, r: number, top: number, mat: THREE.Material) =>
        onFace(g, f, new THREE.CylinderGeometry(top, r, front - back, 16)
          .rotateX(Math.PI / 2).translate(0, 1.568, (back + front) / 2), mat);
      pivot(.459, .508, .042, .049, m.iron);
      pivot(.506, .518, .047, .038, m.iron);
      pivot(.516, .521, .028, .026, m.bronze);
      pivot(.52, .529, .021, .019, m.iron);
      box(f, m.bronze, 0, 1.568, .529, .021, .0035, .003);

      // Flared metal hood around the old rectangular opal lens. Leave the
      // light aperture open and bake only the bounce from that same lamp.
      const rim = (y: number, w: number, d: number) =>
        [[-w, -d], [w, -d], [w, d], [-w, d], [-w, -d]].map(([u, z]) => f(u, y, .584 + z));
      const outer = rim(1.407, .047, .038);
      ribbon(g, outer, rim(1.436, .041, .031), m.iron);
      ribbon(g, rim(1.407, .04, .031), outer, m.bronze);
      ribbon(g, rim(1.429, .037, .028), rim(1.407, .04, .031), m.iron);
      light(f(0, 1.358, .627), .077);

      // The tray catches both inclined legs below the frame. Its two
      // turned-up clips grip the cream margin below the printed panel.
      box(f, m.iron, 0, .581, .524, .596, .019, .116);
      box(f, m.iron, 0, .586, .582, .591, .024, .009);
      for (const s of both) {
        const x = s * .176;
        box(f, m.iron, x, .598, .561, .037, .04, .015);
        box(f, m.bronze, x, .616, .552, .034, .009, .023);
        box(f, m.iron, x, .566, .525, .047, .028, .067);
      }
    }
    return finishGroup();
  },
};
