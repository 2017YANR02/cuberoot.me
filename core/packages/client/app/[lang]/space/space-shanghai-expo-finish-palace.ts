import type { Face } from './space-shanghai-block';
import { faces, pavilion, signs, type Paint, type Pavilion } from './space-shanghai-china-pavilion-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// He Jingtang describes the 2.7 m square ventilation seals at the rafter ends.
// https://expo2010.sina.com.cn/site/reports/20100510/18098631.shtml
// Retain the existing grille() lettering, border and recessed field. Close
// their exposed edges on the lowest tier visible from the +9 m platform.
function sealReturns(k: Pavilion, face: Face, u: number) {
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  const ring = (r: number, depth: number) => corners.map(([x, y]) =>
    face(u + x * r, 31.95 + y * r, 40.5 + depth));
  function rim(material: Paint, outer: number, z0: number, inner: number, z1: number) {
    const a = ring(outer, z0), b = ring(inner, z1);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      k.quad(material, a[i], a[j], b[j], b[i]);
    }
  }
  // Estimate the turned edge from the 28 mm relief of the metal cladding.
  // It lands on the beam face and meets the original 12 mm inset surround.
  rim(k.m.underside, 1.305, 0, 1.305, .028);
  rim(k.m.reds[0], 1.305, .028, 1.222, .028);
  rim(k.m.underside, 1.222, .028, 1.173, .012);
  const border = 6 * .174;
  rim(k.m.seal, border + .046, .012, border + .046, .029);
  rim(k.m.seal, border - .046, .029, border - .046, .012);
}

export const expoFinishPalace: ShanghaiSite = {
  key: 'chinaPavilionSealReturns',
  ways: [],
  requires: [206382288],
  build(lots, material) {
    const k = pavilion(lots, material);
    faces.forEach((face, side) => {
      // First register of brackets() in space-shanghai-china-pavilion-crown.
      const offsets = side % 2 ? [20.25, 28.35] : [16.2, 22.95, 29.7, 36.45];
      for (const offset of offsets) for (const sign of signs) sealReturns(k, face, sign * offset);
    });
    const group = k.build();
    group.name = 'China Art Museum | Lower ventilation seal frames';
    return group;
  },
};
