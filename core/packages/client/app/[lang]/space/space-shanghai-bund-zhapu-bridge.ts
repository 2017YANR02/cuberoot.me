import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { works } from './space-shanghai-bund-zhapu-bridge-kit';
import { spans } from './space-shanghai-bund-zhapu-bridge-spans';
import { deck } from './space-shanghai-bund-zhapu-bridge-deck';
import { parapets } from './space-shanghai-bund-zhapu-bridge-parapets';
import { shore } from './space-shanghai-bund-zhapu-bridge-quays';

// Zhapu Road Bridge, 1927. See the Hongkou municipal record for the
// 17.7 / 36.6 / 17.7 m concrete spans and the 2.6 / 12.9 / 2.6 m deck.
// Pier profiles, underdeck framing and the night lighting are estimates.
export function bundZhapuBridge(lots:Lot,material:MaterialFactory,font:Font) {
  const k=works('Zhapu Road Bridge',[0,0],lots,material,font);
  spans(k);
  deck(k);
  parapets(k);
  return k.build();
}

// Separate the two promenades for local visibility and walk collision.
export function bundZhapuNorth(lots:Lot,material:MaterialFactory,font:Font) {
  return shore(works('North Suzhou Road lantern walk',[-66,-26],lots,material,font),-1);
}
export function bundZhapuSouth(lots:Lot,material:MaterialFactory,font:Font) {
  return shore(works('Zhapu Creek garden walk',[14,47],lots,material,font),1);
}
