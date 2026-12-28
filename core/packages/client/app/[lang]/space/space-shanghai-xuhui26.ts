import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { xuhuiAliCourses, xuhuiAliLouvers } from './space-shanghai-xuhui26-ali';
import { xuhuiAliApron } from './space-shanghai-xuhui26-ali-apron';
import { xuhuiAliPits } from './space-shanghai-xuhui26-ali-pits';
import { xuhuiAliRoofs } from './space-shanghai-xuhui26-ali-roofs';
import { xuhuiAliCircle } from './space-shanghai-xuhui26-alix-circle';
import { xuhuiArtGables } from './space-shanghai-xuhui26-art';
import { xuhuiBeltRail } from './space-shanghai-xuhui26-beipiao';
import { xuhuiBoardwalkFeet } from './space-shanghai-xuhui26-boardwalk';
import { xuhuiChuteRims } from './space-shanghai-xuhui26-chutes';
import { xuhuiHallN, xuhuiHallNFittings } from './space-shanghai-xuhui26-hall-n';
import { xuhuiHopperEnds } from './space-shanghai-xuhui26-hopper';
import { xuhuiLongFacade } from './space-shanghai-xuhui26-long';
import { xuhuiMangoDetail, xuhuiMangoTowers } from './space-shanghai-xuhui26-mango';
import { xuhuiMuseumWings } from './space-shanghai-xuhui26-museum';
import { xuhuiPavilionEaves } from './space-shanghai-xuhui26-pavilion';
import { xuhuiProjectSoffit } from './space-shanghai-xuhui26-project';
import { xuhuiQuayPots } from './space-shanghai-xuhui26-quay-pots';
import { xuhuiPlazaCanopy } from './space-shanghai-xuhui26-square';
import { xuhuiFirstEntrance } from './space-shanghai-xuhui26-tank1';
import { xuhuiSecondSpiral } from './space-shanghai-xuhui26-tank2';
import { xuhuiThirdOculus } from './space-shanghai-xuhui26-tank3';
import { xuhuiFourthRim } from './space-shanghai-xuhui26-tank4';
import { xuhuiFifthStage } from './space-shanghai-xuhui26-tank5';
import { xuhuiTerminal } from './space-shanghai-xuhui26-terminal';

// At a 50 degree vertical FOV a 100 mm bracket is about one pixel at
// 115 m on a 1080p screen. Keep the larger shapes visible from the river.
const within = (site: ShanghaiSite, maxDistance: number) => ({ ...site, maxDistance });

// These details sit on the authored exterior in both city load paths.
// The original sites retain their footprints and walkable surfaces.
export const xuhui26Sites: ShanghaiSite[] = [
  within(xuhuiAliCourses, 328),
  within(xuhuiAliLouvers, 116),
  within(xuhuiAliRoofs, 435),
  within(xuhuiAliApron, 542),
  within(xuhuiAliPits, 129),
  within(xuhuiAliCircle, 476),
  within(xuhuiFirstEntrance, 102),
  within(xuhuiSecondSpiral, 192),
  within(xuhuiThirdOculus, 88),
  within(xuhuiFourthRim, 115),
  within(xuhuiFifthStage, 180),
  within(xuhuiPlazaCanopy, 131),
  within(xuhuiProjectSoffit, 113),
  within(xuhuiBoardwalkFeet, 147),
  within(xuhuiTerminal, 510),
  within(xuhuiMuseumWings, 318),
  within(xuhuiArtGables, 264),
  within(xuhuiHallN, 1540),
  within(xuhuiHallNFittings, 178),
  // The survey lots stop at the twelve-metre podium. Preserve the
  // stepped silhouette of both towers in long views down the river.
  within(xuhuiMangoTowers, 12000),
  within(xuhuiMangoDetail, 326),
  within(xuhuiLongFacade, 106),
  within(xuhuiHopperEnds, 135),
  within(xuhuiChuteRims, 104),
  within(xuhuiBeltRail, 90),
  within(xuhuiPavilionEaves, 172),
  within(xuhuiQuayPots, 125),
];
