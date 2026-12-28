import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { marketCourt } from './space-shanghai-bund-yangpu-douyin-court';
import { performanceCentre } from './space-shanghai-bund-yangpu-douyin-exhibition';
import { oldFactory } from './space-shanghai-bund-yangpu-douyin-factory';
import { marketHall } from './space-shanghai-bund-yangpu-douyin-hall';
import { shipyard } from './space-shanghai-bund-yangpu-douyin-kit';
import { mainOffice } from './space-shanghai-bund-yangpu-douyin-office';

export { yangpuDouyinCourt } from './space-shanghai-bund-yangpu-douyin-court';

// Old Shipyard, 178 Tianzhang Road. Replace only the obsolete industrial
// placeholder. The heritage docks, crane and riverside café are independent.
export function bundYangpuDouyin(lots:Lot,material:MaterialFactory,font:Font) {
  const site=shipyard(lots,material,font);
  mainOffice(site);
  performanceCentre(site);
  oldFactory(site);
  marketHall(site);
  marketCourt(site);
  return site.complete();
}
