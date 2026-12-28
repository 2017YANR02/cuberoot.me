import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { alipaySite } from './space-shanghai-pudong-alipay-kit';
import { tower } from './space-shanghai-pudong-alipay-facade';
import { arrival } from './space-shanghai-pudong-alipay-entrance';
import { lobby } from './space-shanghai-pudong-alipay-lobby';
import { exhibition } from './space-shanghai-pudong-alipay-lab';
import { workplace } from './space-shanghai-pudong-alipay-office';

// Pudong Financial Plaza office tower 2, Nanquan North Road 447.
// OSM way/899205733 is the only block replaced by this group.
export function pudongAlipay(lots: Lot, material: MaterialFactory, font: Font) {
  const site = alipaySite(lots, material, font);
  tower(site);
  arrival(site);
  lobby(site);
  exhibition(site);
  workplace(site);
  return site.finishSite();
}
