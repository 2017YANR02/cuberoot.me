import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { amber26 } from './space-shanghai-north26-amber';
import { astor26 } from './space-shanghai-north26-astor';
import { banyan26 } from './space-shanghai-north26-banyan';
import { bellagio26 } from './space-shanghai-north26-bellagio';
import { broadway26 } from './space-shanghai-north26-broadway';
import { cruise26 } from './space-shanghai-north26-cruise';
import { ferry26 } from './space-shanghai-north26-ferry';
import { greenland26 } from './space-shanghai-north26-greenland';
import { huishan26, huishanSpurs26 } from './space-shanghai-north26-huishan';
import { hyatt26 } from './space-shanghai-north26-hyatt';
import { inlet26 } from './space-shanghai-north26-inlet';
import { lester26 } from './space-shanghai-north26-lester';
import { lock26 } from './space-shanghai-north26-lock';
import { magnolia26 } from './space-shanghai-north26-magnolia';
import { marina26 } from './space-shanghai-north26-marina';
import { marinaCentre26 } from './space-shanghai-north26-marina-centre';
import { marinaNorth26 } from './space-shanghai-north26-marina-north';
import { marinaTwins26 } from './space-shanghai-north26-marina-twins';
import { ocean26 } from './space-shanghai-north26-ocean';
import { oceanHotel26 } from './space-shanghai-north26-ocean-hotel';
import { pavilion26 } from './space-shanghai-north26-pavilion';
import { piers26 } from './space-shanghai-north26-piers';
import { port26 } from './space-shanghai-north26-port';
import { pujiang26, pujiangNear26 } from './space-shanghai-north26-pujiang';
import { raffles26 } from './space-shanghai-north26-raffles';
import { rafflesBands26, rafflesWest26 } from './space-shanghai-north26-raffles-west';
import { regent26 } from './space-shanghai-north26-regent';
import { ruifeng26 } from './space-shanghai-north26-ruifeng';
import { sdic26 } from './space-shanghai-north26-sdic';
import { hongkouShells } from './space-shanghai-north26-shells';
import { magnoliaStage26 } from './space-shanghai-north26-stage';
import { wHotel26 } from './space-shanghai-north26-w';
import { westSdic26 } from './space-shanghai-north26-west-sdic';
import { yesong26 } from './space-shanghai-north26-yesong';

// The baked buildings retain ownership of every lot. Both city loaders
// can attach these independent details without replacing the base shells.
// Distances are measured to the detail's bounds. Keep fittings near the
// active street or terrace, and reserve the longer reach for roof profiles.
const near = (site: ShanghaiSite, maxDistance: number) => ({ ...site, maxDistance });
export const north26Sites: (ShanghaiSite & { maxDistance: number; onlyMissingLot?: string })[] = [
  ...hongkouShells,
  near(bellagio26, 235), near(broadway26, 310), near(astor26, 145), near(regent26, 145), near(hyatt26, 305),
  near(magnolia26, 95), near(magnoliaStage26, 128), near(pavilion26, 150), near(wHotel26, 95),
  near(greenland26, 245), near(lester26, 155), near(yesong26, 108), near(amber26, 125),
  near(cruise26, 185), ...piers26.map(site => near(site, 180)), near(port26, 255), near(ocean26, 225),
  near(rafflesWest26, 265), near(raffles26, 245), near(rafflesBands26, 680),
  near(banyan26, 215), near(oceanHotel26, 370), near(marina26, 140), near(marinaTwins26, 240),
  near(marinaCentre26, 225), near(marinaNorth26, 220), near(pujiang26, 415), near(pujiangNear26, 110), near(huishan26, 105),
  near(inlet26, 320), near(lock26, 220), near(ferry26, 110),
  near(sdic26, 455), near(westSdic26, 300), near(huishanSpurs26, 320), near(ruifeng26, 110),
];
