import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { clubKit } from './space-bund-shanghai-club-kit';
import { shell } from './space-bund-shanghai-club-shell';
import { streetLevel } from './space-bund-shanghai-club-porch';
import { portico } from './space-bund-shanghai-club-front';
import { lobby } from './space-bund-shanghai-club-hall';
import { roof } from './space-bund-shanghai-club-roof';

// No. 2, the former Shanghai Club, including its north and south returns.
// SIADR's restoration photographs and the 23 m height establish the street
// range. Individual profiles, stair levels and the rear flats are estimates.
// https://www.siadr.com/projectdetails/5d9f348ee4d1cc023747fd7f/
// https://www.thepaper.cn/newsDetail_forward_23872945
export function shanghaiClub(lots: Lot, material: MaterialFactory, font: Font) {
  const k = clubKit(lots, material, font);
  shell(k);
  streetLevel(k);
  portico(k);
  lobby(k);
  roof(k);
  return k.done();
}
