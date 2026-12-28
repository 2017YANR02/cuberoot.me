import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { museumKit } from './space-shanghai-bund-communications-exhibit-kit';
import { partitions } from './space-shanghai-bund-communications-exhibit-plan';
import { lighting } from './space-shanghai-bund-communications-exhibit-ceiling';
import { projection } from './space-shanghai-bund-communications-exhibit-projection';
import { screens } from './space-shanghai-bund-communications-exhibit-displays';
import { artifacts } from './space-shanghai-bund-communications-exhibit-cases';
import { paintings } from './space-shanghai-bund-communications-exhibit-paintings';
import { sculpture } from './space-shanghai-bund-communications-exhibit-sculpture';
import { tail } from './space-shanghai-bund-communications-exhibit-vanes';

// Ground floor of the former Bank of Communications at No. 14. The gallery
// re-opened in May 2025. Fixtures follow the Shanghai Federation of Trade
// Unions, Jiefang Daily and USST photographs. The circulation is fitted to
// the existing shell and the bank's turn beyond the light well.
export function bundCommunicationsExhibit(lots:Lot,material:MaterialFactory,font:Font) {
  const k=museumKit(lots,material,font);
  partitions(k);
  lighting(k);
  projection(k);
  screens(k);
  artifacts(k);
  paintings(k);
  sculpture(k);
  tail(k);
  return k.done();
}
