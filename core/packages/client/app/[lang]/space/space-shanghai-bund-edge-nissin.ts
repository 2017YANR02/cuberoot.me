import { CylinderGeometry } from 'three';
import { hands, nissinKit, rect, type Nissin } from './space-bund-nissin-kit';
import { block, front, onFace, type Face, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// Guangdong Road entrance below the canopy. The paired amber lights and
// stair markers are visible in smartshanghai.com/venue/7218/5_on_the_Bund
// and shanghainavi.com/miru/428/. Spacing follows the model's six panes.
function grille({ box, relief, m }: Nissin, f: Face) {
  relief(f, rect(0, 2.19, 3.087, 3.569), -.798, .093, m.bronze,
    [rect(0, 2.096, 3.136, 3.522)]);
  box(f, 0, 3.109, -.699, 2.163, .014, .024, m.copper);
  for (const side of hands) {
    const centre = side * .59;
    relief(f, rect(centre, .779, 3.128, 3.537), -.781, .096, m.iron,
      [rect(centre, .721, 3.165, 3.494)]);
    relief(f, rect(centre, .746, 3.152, 3.507), -.696, .024, m.copper,
      [rect(centre, .713, 3.171, 3.488)]);
    for (let i = -2; i <= 2; i++) {
      const x = centre + i * .142;
      for (const y of [3.246, 3.413]) {
        const lozenge = (a: number, b: number): Plan =>
          [[x-a,y],[x,y-b],[x+a,y],[x,y+b]];
        relief(f, lozenge(.07, .08), -.715, .032, m.bronze, [lozenge(.054, .064)]);
        relief(f, lozenge(.056, .067), -.728, .018, (i % 2 ? y > 3.3 : y < 3.3) ? m.gold : m.copper);
      }
      relief(f, [[x-.026,3.329],[x,3.299],[x+.026,3.329],[x,3.359]], -.702, .026, m.light);
    }
  }
}

// Return the darker rails to the glass, and seat the existing pulls on
// through-bolts. Keep all hardware behind the original handle projection.
function landing({ box, relief, g, m }: Nissin, f: Face, side: number) {
  const x = side * .558;
  relief(f, rect(x, 1.084, 1.586, 3.596), -3.519, .067, m.bronze,
    [rect(x, .966, 1.822, 2.527), rect(x, .966, 2.617, 3.531)]);
  for (const [low, high] of [[1.812, 2.538], [2.604, 3.542]])
    relief(f, rect(x, .987, low, high), -3.463, .022, m.copper,
      [rect(x, .951, low+.019, high-.019)]);
  box(f, x, 1.71, -3.451, 1.018, .154, .018, m.iron);
  box(f, x, 1.776, -3.442, .988, .011, .008, m.copper);
  for (const y of [2.064, 2.632]) {
    const disc = (r: number, h: number, z: number) =>
      new CylinderGeometry(r, r, h, 12).rotateX(Math.PI/2).translate(side*.063, y, z);
    onFace(g, f, disc(.043, .028, -3.444), m.iron);
    onFace(g, f, disc(.025, .055, -3.44), m.gold);
  }
  for (let i = 0; i <= 6; i += 2) {
    const d = -1.149 - i*.257, y = .864 + i*.136;
    box(f, side*1.098, y, d, .034, .093, .147, m.iron);
    box(f, side*1.079, y, d, .017, .055, .114, m.copper);
    box(f, side*1.069, y-.005, d, .009, .024, .081, m.light);
  }
}

const way = 178408821;
export const nissinEdge: ShanghaiSite = {
  key: 'nissinEdge',
  ways: [],
  requires: [way],
  build(lots, material, font) {
    const site = block('Bund 5 Guangdong Road porch fittings', [-1209.25, 1882.75], lots, material);
    const k = nissinKit(site, font);
    const p = site.outline(way), f = front(p[4], p[1]);
    grille(k, f);
    for (const side of hands) landing(k, f, side);
    return site.group();
  },
};
