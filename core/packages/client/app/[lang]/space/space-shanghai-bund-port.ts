import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { portSite } from './space-shanghai-bund-port-kit';
import { envelope, plantDeck } from './space-shanghai-bund-port-envelope';
import { entry } from './space-shanghai-bund-port-entry';
import { lobby } from './space-shanghai-bund-port-lobby';
import { riverOffice } from './space-shanghai-bund-port-office';

// SIPG headquarters, 358 Dongdaming Road. The independent glass
// passenger terminal belongs to the neighbouring lot on Taiping Road.
export function bundPort(lots: Lot, material: MaterialFactory, font: Font) {
  const port = portSite(lots,material,font);
  envelope(port);
  plantDeck(port);
  entry(port);
  lobby(port);
  riverOffice(port);
  return port.build();
}
