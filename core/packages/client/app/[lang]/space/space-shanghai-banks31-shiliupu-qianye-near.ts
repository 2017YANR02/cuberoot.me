import { brackets } from './space-shanghai-banks31-shiliupu-qianye-eaves';
import { gallery } from './space-shanghai-banks31-shiliupu-qianye-gallery';
import { hall } from './space-shanghai-banks31-shiliupu-qianye-kit';
import { panels } from './space-shanghai-banks31-shiliupu-qianye-panel';
import { qianyeKey, qianyeWay } from './space-shanghai-banks31-shiliupu-qianye-plan';
import { tablets } from './space-shanghai-banks31-shiliupu-qianye-tablet';
import type { StreetDetail } from './space-shanghai-banks31-shiliupu-street-kit';

// Only movable panels, trim and display surfaces are range-limited.
// The shell always includes every wall and column used by the walker.
export const qianyeHall: StreetDetail = {
  key: 'shiliupuQianyeHall', ways: [], requires: [qianyeWay], baseSite: qianyeKey, maxDistance: 582,
  build(lots, material, font) {
    const k = hall(lots, material, font);
    tablets(k, k.f, 5.821);
    brackets(k);
    panels(k);
    gallery(k);
    return k.complete();
  },
};
