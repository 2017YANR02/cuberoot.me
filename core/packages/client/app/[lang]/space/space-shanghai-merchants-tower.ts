import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { clubFloor } from './space-shanghai-merchants-tower-club';
import { crown } from './space-shanghai-merchants-tower-crown';
import { entry } from './space-shanghai-merchants-tower-entry';
import { facade } from './space-shanghai-merchants-tower-facade';
import { merchantsKit } from './space-shanghai-merchants-tower-kit';
import { lobby } from './space-shanghai-merchants-tower-lobby';
import { officeSuite } from './space-shanghai-merchants-tower-office';

// China Merchants Tower, 161 Lujiazui East Road. CVU records 38 occupied
// and main service storeys and a 186 m tip. The local map's 168 m is near
// the truss head, not the mast tip. Tenant layouts are photo-based estimates.
export function merchantsTower(lots: Lot, material: MaterialFactory, font: Font) {
  const site = merchantsKit(lots, material, font);
  facade(site);
  crown(site);
  entry(site);
  lobby(site);
  officeSuite(site);
  clubFloor(site);
  return site.group();
}
