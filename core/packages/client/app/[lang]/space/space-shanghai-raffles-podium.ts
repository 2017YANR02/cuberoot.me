import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { arrivals } from './space-shanghai-raffles-podium-arrivals';
import { halls } from './space-shanghai-raffles-podium-atrium';
import { camp } from './space-shanghai-raffles-podium-camp';
import { eventCourt } from './space-shanghai-raffles-podium-event';
import { elevations } from './space-shanghai-raffles-podium-facade';
import { galleries } from './space-shanghai-raffles-podium-galleries';
import { podiumKit } from './space-shanghai-raffles-podium-kit';
import { roofPark } from './space-shanghai-raffles-podium-park';
import { showroom } from './space-shanghai-raffles-podium-showroom';
import { shops } from './space-shanghai-raffles-podium-shops';

// Pelli Clarke & Partners' section, ground plan and roof photograph
// https://www.sohu.com/a/492277782_121124642
// Benoy's three courts, the shops and public wayfinding plan
// https://www.sohu.com/a/477314143_141121
export function bundRaffles(lots: Lot, material: MaterialFactory, font: Font) {
  const k=podiumKit(lots,material,font);
  halls(k);
  elevations(k);
  galleries(k);
  arrivals(k);
  shops(k);
  showroom(k);
  eventCourt(k);
  roofPark(k);
  camp(k);
  return k.done();
}
