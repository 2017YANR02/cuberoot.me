import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { pierBoat } from './space-shanghai-bund-qin-pier-boat';
import { pierBridge } from './space-shanghai-bund-qin-pier-bridge';
import { pierFront } from './space-shanghai-bund-qin-pier-front';
import { pierGallery } from './space-shanghai-bund-qin-pier-gallery';
import { pierGarden } from './space-shanghai-bund-qin-pier-garden';
import { pierHall } from './space-shanghai-bund-qin-pier-hall';
import { pierKit } from './space-shanghai-bund-qin-pier-kit';
import { pierQuay } from './space-shanghai-bund-qin-pier-quay';
import { pierRoof } from './space-shanghai-bund-qin-pier-roof';

// Yangpu, No. 32 Qinhuangdao Road. The passenger terminal (307126048)
// and its 2018 bridge (991965604) are independent of the ferry at No. 1.
export function bundQinPier(lots: Lot, material: MaterialFactory, font: Font) {
  const k=pierKit(lots,material,font);
  pierFront(k);
  pierRoof(k);
  pierGallery(k);
  pierHall(k);
  pierBridge(k);
  pierGarden(k);
  pierQuay(k);
  pierBoat(k);
  return k.group();
}
