import type { Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';
import { main } from './space-xuhui-dome-mall-one';
import { arc } from './space-xuhui-kit';
import { plot } from './space-xuhui-plot';
import { between, right } from './space-xuhui-survey';

// HCCH, Gate M BLDG1 street elevations and detail by Tian Fangfang:
// https://www.gooood.cn/west-bund-dream-center-bldg1bldg3-by-hcch-studio.htm
// Copper-coloured aluminium trim under the existing corner canopy. The
// estimated 49 mm fold fits between the light at .956 m and the 1.109 m
// edge of hood() in dome-mall-one. Both lips enter the soffit at y=4.009.
function course(d: number, y: number): Vec3[] {
  const path: Plan = [
    ...arc(-11.623, 11.623, 10.412 + d, 0, -right, 11),
    [-32.543, 1.211 - d], [-42.396 - .586 * d, 8.498 - .766 * d],
  ];
  const points = path.map(([x, z]) => main(x, z));
  // Stop just inside both copper end plates to avoid coplanar caps.
  const last = points.length - 1;
  points[0] = between(points[0], points[1], .006);
  points[last] = between(points[last], points[last - 1], .001);
  return points.map(([x, z]) => [x, y, z]);
}

export const westFinishGate1: ShanghaiSite = {
  key: 'westFinishGate1', ways: [], requires: [863990744],
  build: plot('Gate M 1 copper hem', [124, 330], p => {
    p.paint('copper', 0xa86244, .535, .416, .114);
    p.paint('fold', 0x834733, .48, .49, .054);
    const bands = [
      course(1.005, 4.015), course(1.009, 3.984), course(1.025, 3.971),
      course(1.078, 3.96), course(1.1, 3.975), course(1.106, 4.014),
    ];
    const last = bands[0].length - 1;
    for (let j = 1; j < bands.length; j++) {
      const a = bands[j - 1], b = bands[j];
      for (let i = 0; i < last; i++) {
        p.quad(j <= 2 ? 'fold' : 'copper', a[i], a[i + 1], b[i + 1], b[i]);
      }
      if (j > 1) {
        p.tri('fold', bands[0][0], a[0], b[0]);
        p.tri('fold', bands[0][last], b[last], a[last]);
      }
    }
  }),
};
