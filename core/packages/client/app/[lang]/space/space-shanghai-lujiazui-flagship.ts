import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, type Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import clock from './space-shanghai-clock-plan.json';
import { shopKit, lightShop } from './space-shanghai-lujiazui-flagship-kit';
import { storefront } from './space-shanghai-lujiazui-flagship-portal';
import { salesRoom } from './space-shanghai-lujiazui-flagship-hall';
import { fixtures } from './space-shanghai-lujiazui-flagship-fixtures';

// The old clockPlaza group owns both original parcels, all exterior walls,
// roof plate, lettering, plaza, clock and both ends of the display gallery.
// https://www.msweekly.com/show.html?id=23471
// https://www.targetti.com/en/Projects/Disney-flagship-store-Shanghai
export function lujiazuiFlagship(lots:Lot,material:MaterialFactory,_font:Font) {
  const site=block('Fenghe Road flagship',[clock.anchor[0],clock.anchor[1]],lots,material);
  const k=shopKit(site);
  salesRoom(k);
  fixtures(k);
  const group=site.group();
  lightShop(group,k.glow);
  return group;
}

// Keep the transoms, open sliding leaves and canopy in the exterior stream.
export function lujiazuiFlagshipPortal(lots:Lot,material:MaterialFactory,_font:Font) {
  const site=block('Fenghe flagship portal',[clock.anchor[0],clock.anchor[1]],lots,material);
  storefront(site);
  return site.group();
}
