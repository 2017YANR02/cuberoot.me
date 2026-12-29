import * as THREE from 'three';
import { block, localFace, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// Circular metal canopy above the raised drop-off at 99 Fucheng Road.
// https://www.iwenbo.fun/museum/1190.html
// https://m.bijingdi.com/jingdian/988.html
// The folded perimeter and joint widths are estimates. Match auroraBase's
// 48-sided roof and keep the return over the connecting porch unmodified.
export const auroraEdge: ShanghaiSite = {
  key: 'auroraEdge',
  ways: [],
  requires: [164970992, 520990198, 520990199, 520990200],
  build(lots, material) {
    const { g, finish, group } = block('Aurora Plaza drop-off eaves', [-365.25, 1875.75], lots, material);
    const silver = finish('folded rim', 0xcdd1ce, .66, .22, .16);
    const champagne = finish('satin metal', 0xc7ae87, .58, .31, .19);
    const bronze = finish('soffit trays', 0x957653, .45, .39, .19);
    const centre = localFace(-18.1, -23.64, 1.16)(0, 0, 6.15);
    const pitch = Math.PI / 24;

    // A radial section swept between adjacent roof vertices. Terminate the
    // folded ends on either side of each seam and recalculate face normals.
    function course(section: Point[], paint: THREE.Material, joint: number) {
      const shape = new THREE.Shape(section.map(([r, y]) => new THREE.Vector2(r, y)));
      const plate = new THREE.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false });
      // The first free chord beyond the south stone return is number 11.
      for (let i = 11; i < 35; i++) {
        const part = plate.clone(), p = part.getAttribute('position');
        for (let j = 0; j < p.count; j++) {
          const r = p.getX(j), a = pitch * (i + p.getZ(j)) + (p.getZ(j) ? -joint : joint);
          p.setXYZ(j, r * Math.cos(a), p.getY(j), r * Math.sin(a));
        }
        part.computeVertexNormals();
        g.add(part, paint, centre);
      }
      plate.dispose();
    }

    // Fold both lips into the existing rim. The small recess under the
    // upper hem leaves the original dark backing visible between panels.
    course([[7.272, 7.931], [7.371, 7.931], [7.395, 8.172],
      [7.361, 8.204], [7.272, 8.204]], champagne, .00145);
    course([[7.304, 8.244], [7.389, 8.244], [7.43, 8.266],
      [7.43, 8.305], [7.304, 8.305]], silver, .00085);
    course([[7.064, 7.829], [7.33, 7.829], [7.4, 7.862],
      [7.4, 7.914], [7.271, 7.914], [7.271, 7.883], [7.064, 7.883]], silver, .00085);

    // Two annular runs on the underside, clear of the 6.85 and 4.03 m
    // light rings, the six column heads and the original downlights.
    course([[6.098, 7.832], [6.098, 7.798], [6.124, 7.776],
      [6.712, 7.776], [6.737, 7.798], [6.737, 7.832]], bronze, .0022);
    course([[6.949, 7.827], [6.949, 7.791], [6.972, 7.769],
      [7.106, 7.769], [7.124, 7.791], [7.124, 7.827]], champagne, .00145);
    return group();
  },
};
