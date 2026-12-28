import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { waldorfSite } from './space-shanghai-qiantan-waldorf-kit';
import { guestDecks } from './space-shanghai-qiantan-waldorf-decks';
import { arrival } from './space-shanghai-qiantan-waldorf-arrival';
import { lobby } from './space-shanghai-qiantan-waldorf-lobby';
import { riverRoom } from './space-shanghai-qiantan-waldorf-room';

// TJAD's as-built section for Origin New Bund 13-01 gives 13 floors,
// a 57.30 m structure and 60 m overall. Use OSM way 1064509399 for its
// footprint and street directions. The two inland offices are separate lots.
// Form and fit-out follow KPF, Hilton and CCD's completed-project photos.
export function qiantanWaldorf(lots: Lot, material: MaterialFactory, font: Font) {
  const k=waldorfSite(lots,material,font);
  guestDecks(k);
  arrival(k);
  lobby(k);
  riverRoom(k);
  return k.group();
}
