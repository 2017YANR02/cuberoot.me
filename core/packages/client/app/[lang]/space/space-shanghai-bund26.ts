import type { Mesh } from 'three';
import { hsbc26 } from './space-bund-hsbc-26';
import { applyHsbcGlass } from './space-bund-hsbc-glass';
import { queueNewsFinish } from './space-bund-news-wear';
import { queueNissinWindows } from './space-bund-nissin-glass';
import { queuePalaceFinish } from './space-bund-palace-river-finish';
import { applyPeaceRiverGlass } from './space-bund-peace-river-glass';
import { ampire26 } from './space-shanghai-bund-26-ampire';
import { apartments26 } from './space-shanghai-bund-26-apartments';
import { asia26 } from './space-shanghai-bund-26-asia';
import { boc26 } from './space-shanghai-bund-26-boc';
import { chartered26, queueCharteredFinish } from './space-shanghai-bund-26-chartered';
import { commercial26 } from './space-shanghai-bund-26-commercial';
import { applyCommunicationsFinish, communications26 } from './space-shanghai-bund-26-communications';
import { consulate26 } from './space-shanghai-bund-26-consulate';
import { council26 } from './space-shanghai-bund-26-council';
import { glen26 } from './space-shanghai-bund-26-glen';
import { hami26, queueHamiFinish } from './space-shanghai-bund-26-hami';
import { indochine26 } from './space-shanghai-bund-26-indochine';
import { jardine26 } from './space-shanghai-bund-26-jardine';
import { lanxin26 } from './space-shanghai-bund-26-lanxin';
import { maison26 } from './space-shanghai-bund-26-maison';
import { merchants26 } from './space-shanghai-bund-26-merchants';
import { news26 } from './space-shanghai-bund-26-news';
import { nissin26, queueNissinFinish } from './space-shanghai-bund-26-nissin';
import { palace26 } from './space-shanghai-bund-26-palace';
import { peninsula26, queuePeninsulaFinish } from './space-shanghai-bund-26-peninsula';
import { queueRockMuseumFinish, rockMuseum26 } from './space-shanghai-bund-26-rockmuseum';
import { applyRussoFinish, russo26 } from './space-shanghai-bund-26-russo';
import { applyServiceFinish, service26 } from './space-shanghai-bund-26-service';
import { queueTaiwanFinish, taiwan26 } from './space-shanghai-bund-26-taiwan';
import { queueTelegraphFinish, telegraph26 } from './space-shanghai-bund-26-telegraph';
import { queueThreeFolds, three26 } from './space-shanghai-bund-26-three';
import { yangtze26 } from './space-shanghai-bund-26-yangtze';
import { yifeng26 } from './space-shanghai-bund-26-yifeng';
import { yokohama26 } from './space-shanghai-bund-26-yokohama';
import { queueYwcaFinish, ywca26 } from './space-shanghai-bund-26-ywca';
import { peace26 } from './space-shanghai-bund-craft-peace';
import { waldorf26 } from './space-shanghai-bund-craft-waldorf';
import { customs26 } from './space-shanghai-bund13-windows';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// At a 50 degree vertical FOV, an 80 mm steel glazing bar subtends one
// pixel at roughly 93 m on a 1080p display. The tall banks of windows
// remain readable for longer. The city adjusts these ranges for zoom.
const near = (site: ShanghaiSite, maxDistance: number) => ({ ...site, maxDistance });

// South to north. The original buildings retain their footprints and walks.
export const bund26: ShanghaiSite[] = [
  near(asia26, 92),
  near(waldorf26, 112),
  near(three26, 94),
  near(nissin26, 104),
  near(commercial26, 76),
  near(telegraph26, 62),
  near(merchants26, 108),
  near(hsbc26, 185),
  near(customs26, 195),
  near(communications26, 120),
  near(service26, 112),
  near(russo26, 112),
  near(taiwan26, 76),
  near(news26, 82),
  near(chartered26, 96),
  near(palace26, 126),
  near(peace26, 150),
  near(boc26, 145),
  near(yokohama26, 140),
  near(yangtze26, 92),
  near(jardine26, 66),
  near(glen26, 70),
  near(indochine26, 70),
  near(peninsula26, 58),
  near(consulate26, 58),
  near(maison26, 62),
  // Historic buildings around Yuanmingyuan Road. The bow window needs a
  // short cutoff even at maximum zoom to retain depth against the old glass.
  near(yifeng26, 52),
  near(ampire26, 31),
  near(apartments26, 60),
  near(ywca26, 58),
  near(rockMuseum26, 54),
  near(hami26, 30),
  near(council26, 54),
  near(lanxin26, 60),
];

// Bind the original Blender finishes once. The stream swaps geometry on
// these meshes and retains the material and its live time-of-day uniform.
export function applyBund26Glass(mesh: Mesh, night: { value: number }, finishes?: (() => void)[]) {
  applyHsbcGlass(mesh);
  applyCommunicationsFinish(mesh);
  applyServiceFinish(mesh);
  applyRussoFinish(mesh);
  applyPeaceRiverGlass(mesh, night);
  if (finishes) {
    queueThreeFolds(mesh, finishes);
    queueNissinFinish(mesh, finishes);
    queueNissinWindows(mesh, finishes);
    queueTelegraphFinish(mesh, finishes);
    queueTaiwanFinish(mesh, finishes);
    queueNewsFinish(mesh, finishes);
    queueCharteredFinish(mesh, finishes);
    queuePalaceFinish(mesh, finishes);
    queuePeninsulaFinish(mesh, finishes);
    queueRockMuseumFinish(mesh, finishes);
    queueHamiFinish(mesh, finishes);
    queueYwcaFinish(mesh, finishes);
  }
}
