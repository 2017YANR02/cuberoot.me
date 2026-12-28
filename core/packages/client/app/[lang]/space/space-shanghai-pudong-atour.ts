import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { atourKit } from './space-shanghai-pudong-atour-kit';
import { street } from './space-shanghai-pudong-atour-street';
import { lobby } from './space-shanghai-pudong-atour-lobby';
import { dining } from './space-shanghai-pudong-atour-dining';
import { bedroom } from './space-shanghai-pudong-atour-bedroom';
import { bathroom } from './space-shanghai-pudong-atour-bath';
import { terrace } from './space-shanghai-pudong-atour-terrace';

// Atour X Hotel, 550 Pucheng Road. The raised entrance, vaulted gallery,
// breakfast lounge and garden room follow the photos of this branch.
// The frontage is fixed by way/1429697292. Storey heights, the connections
// between public rooms and the exact third-floor bay are estimates.
// https://hotels.ctrip.com/hotels/97391117.html
// https://shanghailujiazui.hotelatour.cn/picture-1.html
// https://shanghailujiazui.hotelatour.cn/picture-2.html
export function pudongAtour(lots: Lot, material: MaterialFactory, font: Font) {
  const site = atourKit(lots,material,font);
  street(site);
  lobby(site);
  dining(site);
  bedroom(site);
  bathroom(site);
  terrace(site);
  return site.build();
}
