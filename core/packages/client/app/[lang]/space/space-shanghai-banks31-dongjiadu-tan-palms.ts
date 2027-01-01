import { DoubleSide } from 'three';
import type { Landscape } from './space-shanghai-banks31-jiangnan-landscape';
import { localFace, type Point } from './space-shanghai-block';
import { ellipse, loft } from './space-shanghai-raffles-one-kit';
import type { Members } from './space-shanghai-tower-members';

export function datePalm(k: Landscape, green: Members, [x, z]: Point, y: number, size: number) {
  green.material.side = DoubleSide;
  const f = localFace(x, z, 0), seed = x * .857 + z;
  const trunk = y + size * .936;
  const rows: Point[] = [[y - .135, .287], [y + .145, .201]];
  for (let j = 0; j < 6; j++) {
    const h = y + size * (.249 + j * .122);
    rows.push([h, .151 + .012 * j], [h + size * .067, .194 + .013 * j]);
  }
  rows.push([trunk, .177]);
  loft(k.bark, f, 0, 0, ellipse(2, 2, 8), rows);
  // Alternate longer drooping outer fronds with a short upright crown.
  // Narrow gaps and folded tips preserve the pinnae against the sky.
  for (let i = 0; i < 17; i++) {
    const g = localFace(x, z, seed + i * 2.39996), t = (i + .25) / 17;
    const reach = size * (1.149 - t * .621 + .077 * Math.sin(i + seed));
    function blade(j: number, s: number) {
      const p = j / 12;
      const b = (.046 + .18 * Math.sin(p * Math.PI)) * size;
      const side = s * b * (j % 2 ? .931 : .443);
      const lift = size * (p * (1.301 + t * .996) - p * p * (1.544 - t * .314));
      return g(p * reach + .796 * Math.abs(side), trunk + lift - Math.abs(side) * .778, side);
    }
    for (let j = 0; j < 12; j++) {
      green.quad(blade(j, -1), blade(j, 0), blade(j + 1, 0), blade(j + 1, -1));
      green.quad(blade(j, 0), blade(j, 1), blade(j + 1, 1), blade(j + 1, 0));
    }
  }
}
