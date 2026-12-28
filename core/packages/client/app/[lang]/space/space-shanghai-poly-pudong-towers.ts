import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { polyCourt } from './space-shanghai-poly-pudong-towers-court';
import { polyKit } from './space-shanghai-poly-pudong-towers-kit';
import { polyLobby } from './space-shanghai-poly-pudong-towers-lobby';
import { polyMeeting } from './space-shanghai-poly-pudong-towers-meeting';
import { polyPodium } from './space-shanghai-poly-pudong-towers-podium';
import { polyShafts } from './space-shanghai-poly-pudong-towers-shafts';

// 18 Dongfang Road. gmp plan, section and photographs by Hans Georg Esch.
// 142.80 m per Alexander Schober. Paired floor heights, staggered folds,
// internal fit-out and the exact level of the sample boardroom are estimates.
// https://www.gmp.de/en/projects/528/poly-plaza
// https://archeinblog.files.wordpress.com/2017/03/poly-plaza-1.pdf
// https://www.baoliguangchang.cn/
// https://www.pdblgc.cn/index.html
export function polyPudongTowers(lots:Lot, material:MaterialFactory, font:Font) {
  const k=polyKit(lots,material,font);
  polyShafts(k);
  polyPodium(k);
  polyLobby(k);
  polyCourt(k);
  polyMeeting(k);
  return k.complete();
}
