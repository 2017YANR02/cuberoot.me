import type { ShanghaiSite } from './space-shanghai-lujiazui';
import {
  east, eastEaves, eastKey, eastLots, laneAxis,
} from './space-shanghai-banks31-shiliupu-danfeng-lane-plan';
import { frontage, rear } from './space-shanghai-banks31-shiliupu-lane-front';
import { neighbourhood, row } from './space-shanghai-banks31-shiliupu-lane-kit';
import { stack, tiledRoof } from './space-shanghai-banks31-shiliupu-lane-roof';
import { drain } from './space-shanghai-banks31-shiliupu-lane-windows';

export const danfengEast: ShanghaiSite = {
  key: eastKey, ways: eastLots,
  build(lots, material, font) {
    const k = neighbourhood('Danfeng Road east houses', laneAxis, [-798.33, 2720.84], lots, material, font);
    east.forEach(([street, wing], i) => {
      const shop = row(k, street), court = row(k, wing, true);
      const [front, back] = eastEaves[i];
      const wide = i === 0;
      shop.body(front, wide ? k.brick : k.lime);
      tiledRoof(k, shop, front, wide ? 1.536 : 1.369, false, .601);
      frontage(k, shop.face, shop.w, front, [4, 3, 2][i], 7 + 4 * i, wide ? 'white' : 'timber', .388);
      rear(k, shop.left, shop.d, front, 2, 4 + i, i === 1);
      rear(k, shop.right, shop.d, front, 2, i, i !== 2);
      court.body(back, i === 1 ? k.brick : k.shutter);
      tiledRoof(k, court, back, 1.178 + i * .197, i === 2, .282, i === 1 ? 1 : 0);
      stack(k, court, i === 1 ? 3.616 : -1.198, -.816, back + 1.534);
      const n = [2, 4, 4][i];
      rear(k, court.face, court.w, back, n, i + 3, i === 1);
      rear(k, court.back, court.w, back, n, i + 1, i !== 1);
      rear(k, court.left, court.d, back, 2, 7 + i);
      drain(k, court.face, court.w * .291, back, .294);
    });
    return k.complete();
  },
};
