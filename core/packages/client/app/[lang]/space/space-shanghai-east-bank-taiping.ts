import * as THREE from 'three';
import { block, front, panel, planPoint, wordmark, type Face, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import layout from './space-shanghai-taiping.json';

// The two Yincheng Middle Road views show the bilingual stone, dark flower
// bed and three masts. Dimensions, planting and illumination are estimates.
// https://www.smartshanghai.com/venue/18798/taiping_finance_tower_yincheng_zhong_lu_
// Set the monument parallel to the existing east lobby, within the island
// between the two 4 m lanes of service way 964446745.
const [north, south] = layout.plates[0].xz as Plan;
const lobby = front(north, south);
const face: Face = (u, y, out = 0) => lobby(u, y, 11.5 + out);

// Clipped corners keep the kerb back from the bends at both ends.
function perimeter(width: number, depth: number): Plan {
  const w = width / 2, d = depth / 2, c = .32;
  return [[-w + c, -d], [w - c, -d], [w, -d + c], [w, d - c],
    [w - c, d], [-w + c, d], [-w, d - c], [-w, -d + c]]
    .map(([u, z]) => planPoint(face, u, z));
}

export const taipingFacade: ShanghaiSite = {
  key: 'taipingEntranceStone',
  ways: [],
  requires: [135635393],
  build(lots, material, font) {
    const { g, finish, group } = block('Taiping Finance Tower entrance island', [-17.25, 1926.05], lots, material);
    const granite = finish('honed granite', 0x34383a, .085, .42, .061);
    const shadow = finish('recessed plinth', 0x1c2123, .17, .61, .022);
    const steel = finish('satin masts', 0xc6cecf, .581, .319, .082);
    const letters = finish('raised lettering', 0xf1edda, .37, .287, .53);
    const green = finish('ground cover', 0x395936, .022, .84, .039);
    const violet = finish('violet flowers', 0x865490, .01, .8, .061);
    const yellow = finish('gold flowers', 0xf5bc41, .01, .79, .074);

    // Embed the base 40 mm below cityGround (-1 m) and retain the original top.
    g.extrude({ points: perimeter(9.28, 2.12) }, -.39, .532, shadow);
    g.extrude({ points: perimeter(9.42, 2.24), holes: [perimeter(9.09, 1.91)] }, .13, .237, granite);
    g.extrude({ points: perimeter(9.12, 1.94) }, .136, .185, green);
    panel(g, face, [7.86, 1.309, .426], [0, .953, -.054], granite);
    panel(g, face, [7.82, .051, .391], [0, 1.625, -.054], shadow);
    panel(g, face, [7.9, .083, .46], [0, 1.683, -.054], granite);
    // The name on the stone differs from the corporate mark on the crown.
    wordmark(g, face, font, '太平金融大厦', [0, 1.207, .157], 5.045, .526, letters,
      { depth: .041, weight: 0, spacing: .39, curveSegments: 2 });
    wordmark(g, face, font, 'TAIPING FINANCE TOWER', [0, .733, .158], 5.061, .193, letters,
      { depth: .027, weight: 0, spacing: .081, curveSegments: 2 });

    for (const u of [-2.92, 0, 2.92]) {
      const top = u === 0 ? 12.65 : 12.13;
      const pole = (y: number, d = 0) => face(u, y, -.613 + d);
      g.add(new THREE.CylinderGeometry(.172, .214, .19, 12), granite, pole(.399));
      g.add(new THREE.CylinderGeometry(.09, .156, .18, 12), steel, pole(.577));
      g.add(new THREE.CylinderGeometry(.043, .081, top - .65, 12), steel, pole((top + .65) / 2));
      g.add(new THREE.SphereGeometry(.083, 10, 6), letters, pole(top + .04));
      for (const y of [1.37, top - .104]) {
        g.beam(pole(y), pole(y, -.148), .041, steel);
      }
      g.beam(pole(1.37, -.126), pole(top - .104, -.126), .013, shadow);
    }

    // Keep the low planting below the English baseline, including the
    // raised clusters along the long front edge of the bed.
    for (let i = -19; i <= 19; i++) {
      const u = i * .221, d = .55 + .085 * Math.sin(i * 2.73);
      const h = .139 + .022 * Math.cos(i * 4.42);
      g.add(new THREE.IcosahedronGeometry(1).scale(.203, h, .283), green, face(u, .348, d));
      for (const side of [-1, 1]) {
        const bloom = new THREE.IcosahedronGeometry(1).scale(.11, .066, .113);
        g.add(bloom, side > 0 ? violet : yellow, face(u + side * .034, .331 + h, d + side * .118));
      }
    }
    return group();
  },
};
