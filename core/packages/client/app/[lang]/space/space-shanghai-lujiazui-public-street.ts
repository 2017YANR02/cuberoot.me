import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { avenueKit } from './space-shanghai-lujiazui-public-street-kit';
import { sunkenHall } from './space-shanghai-lujiazui-public-street-hall';
import { tradePassages } from './space-shanghai-lujiazui-public-street-tunnels';
import { publicAvenue } from './space-shanghai-lujiazui-public-street-avenue';

// The two Jin Mao courts are the pieces exposed to daylight. Their existing
// slabs, stairs and balustrades carry the path through the underground hall.
export function lujiazuiPublicStreet(lots: Lot, material: MaterialFactory, font: Font) {
  const kit = avenueKit(lots,material,font);
  sunkenHall(kit);
  tradePassages(kit);
  publicAvenue(kit);
  return kit.group();
}
