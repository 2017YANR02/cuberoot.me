import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { shengKit } from './space-shanghai-bund05-sheng-kit';
import { diningRoom } from './space-shanghai-bund05-sheng-room';
import { seats } from './space-shanghai-bund05-sheng-dining';
import { details } from './space-shanghai-bund05-sheng-decor';

// Fifth-floor east hall, 20 Guangdong Road. Wu Yunpeng's floor plan at
// https://www.sohu.com/a/501610718_121123921 sets the positions. PROL and
// SmartShanghai document the windows, pendants, chairs and table service.
export function bund05Sheng(lots:Lot,material:MaterialFactory,_font:Font) {
  const k=shengKit(lots,material);
  diningRoom(k);
  seats(k);
  details(k);
  return k.done();
}
