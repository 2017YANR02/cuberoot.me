import { CylinderGeometry } from 'three';
import { both } from './space-bund-russo-kit';
import { between, block, front, onFace, panel, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// No. 15, the two recessed windows flanking the pediment. The May 2025
// photograph shows small inclined fittings at the ends of both sills.
// https://commons.wikimedia.org/wiki/File:Former_Russo-Chinese_Bank_Building,_Shanghai_20250501.jpg
// Estimate the head diameter and tilt from the 2.402 m window opening.
const bank = 178405875;

export const waldorfFinish: ShanghaiSite = {
  key: 'russoSillLights', ways: [], requires: [bank],
  build(lots, material) {
    const [,, south, north] = lots.get('way/' + bank)!.points;
    const { g, finish, group, outline } = block('Bund 15 recessed window uplights',
      between(south, north, .5), lots, material);
    g.group.position.y = -.44;
    const [,, se, ne] = outline(bank);
    const street = front(ne, se);
    const housing = finish('painted metal', 0xc2b7a4, .27, .45, .095);
    const dark = finish('pivot and bezel', 0x50483e, .46, .41, .043);
    const lens = finish('warm glass', 0xffdf9c, .087, .37, 2.7);

    // The gallery is set back 374 mm. Sink each mounting plate 5 mm
    // into the sill and keep the pivot just outside the clear glazing.
    for (const bay of both) for (const side of both) {
      const x = bay * 5.63 + side * 1.193;
      const base: Face = (u, y, d = 0) => street(x + u, 4.895 + y, -.154 + d);
      panel(g, base, [.123, .021, .123], [0, .0055, 0], housing);
      for (const s of both) {
        panel(g, base, [.046, .067, .012], [0, .045, s * .056], housing);
      }
      const axle = new CylinderGeometry(.014, .014, .135, 8).rotateX(Math.PI / 2);
      onFace(g, base, axle.translate(0, .069, 0), dark);
      const angle = side * .53;
      const c = Math.cos(angle), s = Math.sin(angle);
      const head: Face = (u, y, d = 0) => base(c * u - s * y, .069 + s * u + c * y, d);
      onFace(g, head, new CylinderGeometry(.051, .038, .074, 12).translate(0, .006, 0), housing);
      onFace(g, head, new CylinderGeometry(.054, .053, .018, 12).translate(0, .049, 0), dark);
      onFace(g, head, new CylinderGeometry(.041, .042, .009, 12).translate(0, .059, 0), lens);
    }
    return group();
  },
};
