import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { teaRooms } from './space-shanghai-banks31-shiliupu-gucheng-cafe';
import { pavilionFrame } from './space-shanghai-banks31-shiliupu-gucheng-decks';
import { westGallery } from './space-shanghai-banks31-shiliupu-gucheng-gallery';
import { pavilion } from './space-shanghai-banks31-shiliupu-gucheng-kit';
import { danfengKey, danfengWay } from './space-shanghai-banks31-shiliupu-gucheng-levels';
import { gardenWalk } from './space-shanghai-banks31-shiliupu-gucheng-ramp';
import { pondFlight, stoneFlight } from './space-shanghai-banks31-shiliupu-gucheng-steps';

export const danfeng: ShanghaiSite = {
  key: danfengKey, ways: [danfengWay],
  build(lots, material, font) {
    const k = pavilion(lots, material, font);
    gardenWalk(k);
    westGallery(k);
    stoneFlight(k);
    pondFlight(k);
    pavilionFrame(k);
    teaRooms(k);
    return k.complete();
  },
};
