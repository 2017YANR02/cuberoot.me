import * as THREE from 'three';
import { broadwayCladding, broadwayHeading } from './space-bund-broadway-cladding';
import { frontZ, sides } from './space-bund-broadway-wall';
import { block, localFace, panel, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// Raised English letters and the white and gold geometric soffit at the
// North Suzhou Road entrance. Fillet widths, clips and corner cuts are
// estimates against the existing 1.225 m wide opal panels in marquee().
// https://linggu.org/2020/09/28/water-body-memories-of-suzhou-creek/
// https://broadway-mansions.shanghaicityhotels.com/data/Photos/OriginalPhoto/16352/1635245467.JPEG
export const broadwayFinish: ShanghaiSite = {
  key: 'broadwayFinish',
  ways: [],
  requires: [488961017, 744512992],
  build(lots, material) {
    const { g, finish, group } = block('Broadway Mansions canopy inlay', [-1295.1, 787.9], lots, material);
    const f = localFace(0, frontZ, 0);
    const brass = broadwayCladding(finish('gilt fillets', 0xd5a158, .56, .36, .29), 'metal');
    const bronze = finish('letter bed', 0x483b35, .56, .39, .087);

    // The original relief letters start in front of the bronze fascia.
    // Seat their backs on a continuous shallow tray between its two beads.
    panel(g, f, [4.52, .487, .029], [0, 4.597, 2.73], bronze);
    for (const s of sides) {
      panel(g, f, [4.546, .018, .038], [0, 4.597 + s * .241, 2.741], brass);
      panel(g, f, [.018, .466, .034], [s * 2.264, 4.597, 2.741], brass);
      // Anchor each coil to the lacquered return behind its innermost turn.
      const stud = (x: number, y: number, radius: number, dir: number, r: number, end: number) => {
        const d = end - 2.727;
        const start = radius * .12;
        g.add(new THREE.CylinderGeometry(r, r, d, 8).rotateX(Math.PI / 2), brass,
          f(x + dir * start * Math.cos(-2.22), y + start * Math.sin(-2.22), end - d / 2));
      };
      for (let i = 0; i < 6; i++) stud(s * (3.383 + .164 * i), 4.402, .065, s, .018, 2.815);
      for (const d of sides) stud(s * (3.793 + d * .532), 4.453, .173, s * d, .032, 2.802);
    }

    // Run a narrow mitred inlay just inside each steel frame, leaving
    // the luminous field and the four round downlights between rows clear.
    for (let i = -2; i <= 2; i++) for (const z of [.637, 1.99]) {
      const rim = (delta: number): Plan => {
        const a = .585 + delta, b = .349 + delta, cut = .101 + (2 - Math.SQRT2) * delta;
        return [[-a + cut, -b], [a - cut, -b], [a, -b + cut], [a, b - cut],
          [a - cut, b], [-a + cut, b], [-a, b - cut], [-a, -b + cut]]
          .map(([u, v]) => [i * 1.701 + u, frontZ + z + v]);
      };
      g.extrude({ points: rim(.0095), holes: [rim(-.0095)] }, 3.8945, .019, brass);
    }
    const result = group();
    for (const mesh of result.children as THREE.Mesh[]) mesh.geometry.rotateY(-broadwayHeading);
    return result;
  },
};
