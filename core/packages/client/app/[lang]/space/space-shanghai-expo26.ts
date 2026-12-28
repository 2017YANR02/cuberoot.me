import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Group, Object3D } from 'three';
import { applyExpo26Bootstrap } from './space-shanghai-expo26-lighting';
import { finishWoodBridge as fitWoodBridge } from './space-shanghai-qiantan-wood-bridge';
import { expoIntercontinentalTowerDetails } from './space-shanghai-expo-intercontinental-tower';
import { expoArenaShellDetails } from './space-shanghai-expo-arena-shell';
import { expoCenterFacadeDetails } from './space-shanghai-expo-center-facades';
import { expoAxisSunDetails } from './space-shanghai-expo-axis-sun';
import { expoExhibitionScreenDetails } from './space-shanghai-expo-exhibition-screens';
import { expoComacDetails } from './space-shanghai-bank-h06-details';
import { chinaPavilionCrownDetails } from './space-shanghai-china-pavilion-crown';
import { grandOperaFanDetails } from './space-shanghai-shanghai-grand-opera-fan';
import { pudongG10RiverfrontLowrise } from './space-shanghai-pudong-riverfront-lowrise';
import { yaolong16Details } from './space-shanghai-yaolong16-detail';
import { yaolongWestDetails } from './space-shanghai-yaolong-west-detail';
import { houtanArcadeDetails } from './space-shanghai-houtan-arcade-detail';
import { expoJussDetails } from './space-shanghai-expo-juss-details';
import { expoFranceDetails } from './space-shanghai-expo-france-details';
import { wangjiang15Details } from './space-shanghai-wangjiang15-detail';
import { yaohuaAngledDetails } from './space-shanghai-yaohua-angled-detail';
import { yaohuaCraneDetails } from './space-shanghai-yaohua-crane-details';
import { pudongHoutanHut } from './space-shanghai-pudong-houtan-hut';
import { fehorizonFrontDetails } from './space-shanghai-fehorizon-front';
import { qiantanRiverfrontPublicSafe } from './space-shanghai-qiantan-riverfront-public-safe';
import { qiantanMediaRiverDetails } from './space-shanghai-qiantan-media-river-details';
import { qiantanWaldorfRiverDetails } from './space-shanghai-qiantan-waldorf-river-details';
import { qiantanOriginT1Details } from './space-shanghai-qiantan-origin-t1-details';
import { qiantanOriginWestDetails } from './space-shanghai-qiantan-origin-west-details';
import { qiantanOriginParkBridge } from './space-shanghai-qiantan-origin-park-bridge';
import { crownRoofDetails } from './space-shanghai-oriental-sports-shell';
import { crownLakeDetails } from './space-shanghai-south-sports-detail';
import { magnoliaArchDetails, magnoliaLakeDetails } from './space-shanghai-bank-e01';
import { qiantanCenterFacadeDetails } from './space-shanghai-qiantan-center-facade';
import { qiantanSkDetails } from './space-shanghai-qiantan-sk-details';
import { qiantanTaikooWestDetails } from './space-shanghai-qiantan-taikoo-lanes';
import { qiantanShangriLaArrivalDetails } from './space-shanghai-qiantan-shangrila-podium';
import { qiantanArtyzenEntryDetails } from './space-shanghai-qiantan-artyzen-arrival';

// Ordinary additions depend on the actual parent structure, including in
// the reduced district preview. Distances start at the nearest box edge.
// The four long views retain their details after the mobile camera pullback.
const detail = (site: ShanghaiSite, baseSite: string, maxDistance: number) =>
  ({ ...site, baseSite, maxDistance });

export const expo26Sites: (ShanghaiSite & { baseSite?: string; maxDistance: number })[] = [
  detail(expoIntercontinentalTowerDetails, 'expoIntercontinental', 270),
  detail(expoArenaShellDetails, 'expoArena', 300),
  detail(expoCenterFacadeDetails, 'expoCenter', 500),
  detail(expoAxisSunDetails, 'expoAxisRoof', 220),
  detail(chinaPavilionCrownDetails, 'chinaPavilion', 350),
  detail(expoExhibitionScreenDetails, 'expoExhibition', 490),
  detail(expoComacDetails, 'bankH06', 230),
  detail(grandOperaFanDetails, 'shanghaiGrandOpera', 550),
  detail(pudongG10RiverfrontLowrise, 'bankG10', 220),
  detail(yaolong16Details, 'bankAC02', 200),
  detail(yaolongWestDetails, 'bankAC07', 250),
  detail(houtanArcadeDetails, 'bankAC09', 240),
  detail(expoJussDetails, 'bankG09', 250),
  detail(expoFranceDetails, 'expoFrance', 200),
  detail(wangjiang15Details, 'bankAC01', 180),
  detail(yaohuaAngledDetails, 'bankG08', 200),
  detail(yaohuaCraneDetails, 'bankQ01', 240),
  detail(pudongHoutanHut, 'bankAC08', 170),
  detail(fehorizonFrontDetails, 'bankG01', 220),
  // Independent public path. The park footprint checks its map location.
  { key: 'qiantanRiverfront', ways: [], maxDistance: 335, requires: [865188886], build: qiantanRiverfrontPublicSafe },
  detail(qiantanMediaRiverDetails, 'qiantanMedia', 265),
  detail(qiantanWaldorfRiverDetails, 'qiantanWaldorf', 330),
  detail(qiantanOriginT1Details, 'bankO01', 170),
  detail(qiantanOriginWestDetails, 'bankO03', 205),
  detail(qiantanOriginParkBridge, 'bankO03', 275),
  detail(crownRoofDetails, 'orientalSports', 300),
  detail(crownLakeDetails, 'orientalSportsLakefront', 230),
  detail(magnoliaLakeDetails, 'bankE01', 350),
  detail(magnoliaArchDetails, 'bankE01', 220),
  detail(qiantanCenterFacadeDetails, 'qiantanCenter', 470),
  detail(qiantanSkDetails, 'qiantanSk', 165),
  detail(qiantanTaikooWestDetails, 'qiantanTaikooStone', 400),
  detail(qiantanShangriLaArrivalDetails, 'qiantanShangriLa', 290),
  detail(qiantanArtyzenEntryDetails, 'qiantanArtyzen', 250),
];

// The loop crosses two distinct sites. A worker preview may contain only
// the bend, in which case both original rails must stay closed.
export function finishWoodBridge(group: Object3D) {
  const stone=group.parent?.children.find(o=>o.userData.spacePudongSite==='qiantanTaikooStone');
  if (!stone || stone.position.distanceToSquared(group.position)>.000001 ||
      (stone.userData.spaceName ?? stone.name)!=='Taikoo Li Qiantan Stone') return;
  if (group.userData.spaceId!==undefined && (
    stone.userData.spaceId!=='authored/pudong/qiantanTaikooStone' ||
    stone.userData.spaceFootprints!=='way/1206370537,way/1206370536,way/1206364719' ||
    stone.userData.spaceLujiazuiRevision!=='riverfront-20261226'
  )) return;
  return fitWoodBridge(group);
}

export function bindExpo26Bridge(parent: Group, source: 'bootstrap'|'blender') {
  if (source==='bootstrap') applyExpo26Bootstrap(parent);
  const root=parent.children.find(o=>o.userData.spaceId==='root') ?? parent;
  const group=root.children.find(o=>o.userData.spacePudongSite==='bankE02');
  if (group) finishWoodBridge(group);
}
