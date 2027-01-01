import { withLuochengWest, luochengWestActive } from './space-shanghai-huabin-longchuan-luocheng-road';
import { longchuanActive, withLongchuanRoads } from './space-shanghai-huabin-longchuan-roads';
import { huabinSites, leftBankSites, rightBankSites } from './space-shanghai-banks31';
import { artTower, campusShell } from './space-xuhui-shells';
import { riverfrontSites } from './space-xuhui-riverfront';
import { airfieldSites } from './space-xuhui-airfield';
import { boulevardSites } from './space-xuhui-boulevard';
import { gateMSites } from './space-xuhui-dome-mall';
import { domeSites } from './space-xuhui-dome';
import { theatreSites } from './space-xuhui-theatre';
import { luminaSites } from './space-xuhui-lumina';
import { twinsSites } from './space-xuhui-twins';
import { mediaSites } from './space-xuhui-media';
import { tankSites } from './space-xuhui-tanks';
import { alibabaGardens } from './space-xuhui';
import { unionChurch } from './space-bund-union';
import { creekMouth } from './space-bund-creek-mouth';
import { receptionHall } from './space-bund-reception';
import { redHall } from './space-bund-red-hall';
import { heroes } from './space-bund-heroes';
import { panorama } from './space-bund-panorama';
import { consulate } from './space-bund-consulate';
import { suzhouQuay } from './space-bund-quay';
import { waibaiduDetails } from './space-bund-waibaidu';
import { broadway } from './space-bund-broadway';
import { regentInteriors } from './space-bund-regent-interiors';
import { regent } from './space-bund-regent';
import { astorHouse } from './space-bund-astor';
import shimaoGarden from './space-shanghai-shimao-garden-plan.json';
import { shimaoSites } from './space-shanghai-shimao';
import { liangyou } from './space-shanghai-liangyou';
import lookouts from './space-shanghai-lookouts-plan.json';
import yangjiadu from './space-shanghai-yangjiadu-plan.json';
import coalGallery from './space-shanghai-coal-plan.json';
import artMuseum from './space-shanghai-art-museum-plan.json';
import bankGarden from './space-shanghai-bank-garden-plan.json';
import eastGarden from './space-shanghai-east-garden-plan.json';
import willow from './space-shanghai-willow-plan.json';
import { jinMaoGallery } from './space-shanghai-jinmao-gallery';
import { swfcPodium } from './space-shanghai-swfc-podium';
import type { Lot, Plan } from './space-shanghai-block';
import type { ShanghaiRoad } from './space-shanghai-bridges';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { MaterialFactory, ShanghaiPolygon } from './space-shanghai-geometry';
import dbsCourt from './space-shanghai-dbs-court-plan.json';
import jinmaoYard from './space-shanghai-jinmao-yard-plan.json';
import jinmaoCourts from './space-shanghai-jinmao-courts-plan.json';
import swfcYard from './space-shanghai-swfc-yard-plan.json';
import { centralGreen } from './space-shanghai-central-green';
import parkGround from './space-shanghai-park-ground-plan.json';
import parkCanopy from './space-shanghai-park-canopy-plan.json';
import parkHouses from './space-shanghai-park-houses-plan.json';
import chenResidence from './space-shanghai-park-chen-plan.json';
import dongcheng from './space-shanghai-dongcheng-plan.json';
import westAvenue from './space-shanghai-west-avenue-plan.json';
import crossWest from './space-shanghai-cross-west-plan.json';
import crossCore from './space-shanghai-cross-core-plan.json';
import crossNorth from './space-shanghai-cross-north-plan.json';
import crossSouth from './space-shanghai-cross-south-plan.json';
import crossOuter from './space-shanghai-cross-outer-plan.json';
import pierPlaza from './space-shanghai-pier-plaza-plan.json';
import pearlGarden from './space-shanghai-pearl-garden-plan.json';
import { pingAn } from './space-shanghai-ping-an';
import { bankShanghai } from './space-shanghai-bos';
import { bea } from './space-shanghai-bea';
import { taiping } from './space-shanghai-taiping';
import { brics } from './space-shanghai-brics';
import { archSites } from './space-shanghai-arch';
import { financePlazaSites } from './space-shanghai-finance-plaza';
import { fortuneSites } from './space-shanghai-fortune';
import { yanlordSites } from './space-shanghai-yanlord';
import { estateSites } from './space-shanghai-estate';
import { northSites } from './space-shanghai-north';
import { civicSite } from './space-shanghai-civic';
import { mansionClub } from './space-shanghai-mansion-garden';
import { mansionWest, mansionSouth, mansionEast } from './space-shanghai-mansion';
import { oceanCourt } from './space-shanghai-ocean-club';
import { oceanWest, oceanNorth, oceanEast, oceanSouth } from './space-shanghai-ocean';
import { towerOpening } from './space-shanghai-tower-well';
import { towerPodium } from './space-shanghai-tower-podium';
import towerGround from './space-shanghai-tower-ground-plan.json';
import { pearlRing } from './space-shanghai-ring';
import { dongchangWaterfront } from './space-shanghai-marina';
import marina from './space-shanghai-marina-plan.json';
import arrivals from './space-shanghai-arrivals-plan.json';
import { skyGarden, arrivalCourts } from './space-shanghai-dongchang-garden';
import { youlongWindows } from './space-shanghai-dongchang';
import youlong from './space-shanghai-youlong-plan.json';
import promenade from './space-shanghai-promenade-plan.json';
import ring from './space-shanghai-ring-plan.json';
import century from './space-shanghai-century-plan.json';
import station from './space-shanghai-station-plan.json';
import { fengheTower } from './space-shanghai-clock-plaza';
import clock from './space-shanghai-clock-plan.json';
import triangle from './space-shanghai-triangle-plan.json';
import { streetOpening } from './space-shanghai-ifc-court';
import { cruiseTerminal } from './space-shanghai-pearl-pier';
import terminal from './space-shanghai-pearl-pier-plan.json';
import northGarden from './space-shanghai-north-garden-plan.json';
import shipyardGarden from './space-shanghai-shipyard-garden-plan.json';
import moonGarden from './space-shanghai-moon-garden-plan.json';
import rampWalk from './space-shanghai-binjiang-north-plan.json';
import b4Plaza from './space-shanghai-b4-forecourts-plan.json';
import b5Plaza from './space-shanghai-b5-forecourts-plan.json';
import mandarinGarden from './space-shanghai-riverside-bank-plan.json';
import { mandarinGardenDetails } from './space-shanghai-mandarin-garden-detail';
import twinGarden from './space-shanghai-riverside-twin-plan.json';
import yanlordGarden from './space-shanghai-yanlord-garden-plan.json';
import fortuneGarden from './space-shanghai-fortune-seaview-garden-plan.json';
import plazaGarden from './space-shanghai-fortune-plaza-garden-plan.json';
import archGarden from './space-shanghai-shanghai-arch-garden-plan.json';
import dongchangPark from './space-shanghai-dongchang-park-plan.json';
import laobaiduPark from './space-shanghai-laobaidu-park-plan.json';
import mamPark from './space-shanghai-museum-park-plan.json';
import quays from './space-shanghai-quays-plan.json';
import { conventionCenter } from './space-shanghai-convention';
import { museumPudong } from './space-shanghai-map';
import { coffeePavilion } from './space-shanghai-coffee';
import { westTower } from './space-shanghai-map-stone';
import vent from './space-shanghai-vent-plan.json';
import shops from './space-shanghai-shops-plan.json';
import binjiang from './space-shanghai-binjiang-plan.json';
import northGrove from './space-shanghai-north-grove-plan.json';
import southGrove from './space-shanghai-south-grove-plan.json';
import wharf from './space-shanghai-wharf-plan.json';
import { pudongCustoms } from './space-shanghai-customs';
import { wanxiang } from './space-shanghai-wanxiang';
import { superBrand } from './space-shanghai-super-brand';
import { ifcResidence } from './space-shanghai-ifc-residence';
import { ifcMall } from './space-shanghai-ifc-mall';
import { applePudong } from './space-shanghai-apple';
import { ifcNorth, ifcSouth } from './space-shanghai-ifc';
import { hotelPodium } from './space-shanghai-hotel-podium';
import { grandTower } from './space-shanghai-grand-tower';
import { bundHeritageSites } from './space-bund-heritage-sites';
import { riverWing } from './space-shanghai-river-wing';
import { mirae } from './space-shanghai-mirae';
import { aurora, citigroup } from './space-shanghai-waterfront';
import { bundAdditions, pudongAdditions, xuhuiAdditions } from './space-shanghai-riverfront-additions';
import { bundLandmarks, pudongLandmarks } from './space-shanghai-riverfront';
import { attachMandarinLighting } from './space-shanghai-mandarin-lighting';
import { yuSites } from './space-shanghai-yu';

// A site may contain an outline of the whole development AND multiple
// building:part polygons. Consume all of them together or retain the complete
// fallback. In particular, an absent tower must not erase its neighbours.
export type ShanghaiSite = {
  key: string; ways: (number | string)[];
  // A separately editable interior needs the same lot check as its
  // exterior. Only the exterior owns the old footprint faces.
  requires?: (number | string)[];
  walks?: number[]; openings?: Plan[]; replanted?: string[]; greens?: string[];
  build(lots: Lot, material: MaterialFactory, font: Font, roads: ShanghaiRoad[], map?: ShanghaiPolygon[], source?: 'bootstrap' | 'blender'): ReturnType<typeof aurora>;
};
const regentWays = [293504479, 446933512, 405326599];
const xuhui: ShanghaiSite[] = [
  ...huabinSites,
  ...xuhuiAdditions,
  { key: 'xuhuiX', ways: [863990764], build: artTower },
  { key: 'xuhuiY', ways: [792384120], build: campusShell(false) },
  { key: 'xuhuiZ', ways: [745277169,745277170,745277171,792384114,792384115], build: campusShell(true) },
  { key: 'alibabaGardens', ways: [], build: alibabaGardens },
  ...tankSites,
  ...boulevardSites,
  ...riverfrontSites,
  ...airfieldSites,
  ...domeSites,
  ...gateMSites,
  ...theatreSites,
  ...twinsSites,
  ...luminaSites,
  ...mediaSites,
];
const bundSites: ShanghaiSite[] = [
  ...leftBankSites,
  ...yuSites,
  ...bundHeritageSites,
  ...bundLandmarks,
  ...bundAdditions,
  { key: 'regent', ways: regentWays, build: regent },
  { key: 'regentInteriors', ways: [], requires: regentWays, build: regentInteriors },
  { key: 'broadway', ways: [488961017, 744512992], build: broadway },
  { key: 'astor', ways: [293504494], build: astorHouse },
  { key: 'heroes', ways: [524424597, 524424600, 524424604], build: heroes },
  { key: 'panorama', ways: [446943992, 293504473], build: panorama },
  { key: 'consulate', ways: [24476069], build: consulate },
  { key: 'unionChurch', ways: [11636804,177928803], build: unionChurch },
  { key: 'waibaiduDetails', ways: [], requires: [293504494], build: waibaiduDetails },
  { key: 'creekMouth', ways: [178564468], build: creekMouth },
  { key: 'redHall', ways: [446933532, 446933542, 446933529, 446933510], build: redHall },
  { key: 'receptionHall', ways: [446933498, 446933515, 446933516, 446933519, 446933527, 446933539, 446933540, 446933543], build: receptionHall },
  { key: 'suzhouQuay', ways: [], requires: [24476069, 293504494], build: suzhouQuay },
];

const sites: ShanghaiSite[] = [
  ...rightBankSites,
  ...bundSites,
  ...xuhui,
  { key:'pingAn', ways:[164958064,164958063,164958065,164958066,165170316,520990201], build:pingAn },
  { key:'bos', ways:[166602811,166602829,'relation/12980923'], walks:[965004770,965004771], build:bankShanghai },
  { key:'bea', ways:[446935274,525374010,525374011,964446750], build:bea },
  { key:'taiping', ways:[135635393], build:taiping },
  { key:'brics', ways:[375966620,964446742], build:brics },
  ...archSites,
  ...financePlazaSites,
  ...fortuneSites,
  ...yanlordSites,
  ...estateSites,
  ...shimaoSites,
  { ...civicSite('shimaoGarden',shimaoGarden), replanted: ['way/369549361','way/369549367','way/620285533','way/620285535','way/1429697334','way/1429697398','way/1429697405','way/1429697407'] },
  civicSite('lookouts',lookouts),
  { key:'liangyou', ways:[1429697339], build:liangyou },
  civicSite('yangjiadu',yangjiadu),
  civicSite('coalGallery',coalGallery),
  civicSite('artMuseum',artMuseum),
  civicSite('bankGarden',bankGarden),
  civicSite('eastGarden',eastGarden),
  { ...civicSite('willow',willow), replanted:['way/47280147','way/965081086','way/965081087','way/194474148','way/167055324'] },
  ...northSites,
  ...pudongLandmarks,
  ...pudongAdditions,
  { ...civicSite('dbsCourt',dbsCourt), openings: dbsCourt.cuts as Plan[] },
  { ...civicSite('jinmaoYard',jinmaoYard), replanted: ['way/165367182', 'way/165367185', 'way/961656407', 'way/961656411'], greens: ['way/165367182', 'way/165367185', 'way/961656407', 'way/961656411'] },
  { ...civicSite('jinmaoCourts',jinmaoCourts), openings: jinmaoCourts.cuts as Plan[] },
  { ...civicSite('swfcYard',swfcYard), replanted: ['way/167061758', 'way/167061742', 'way/167061753', 'way/965081084', 'way/965081080', 'way/965081078'] },
  civicSite('parkGround',parkGround,centralGreen),
  { ...civicSite('parkCanopy',parkCanopy), replanted: ['way/40779542', 'way/166544904', 'way/166544906', 'way/166544769', 'way/1287594072', 'way/1287594073', 'way/1287594074'] },
  civicSite('parkHouses',parkHouses),
  civicSite('chenResidence',chenResidence),
  civicSite('dongcheng',dongcheng),
  civicSite('westAvenue',westAvenue),
  civicSite('crossWest',crossWest),
  civicSite('crossCore',crossCore),
  civicSite('crossNorth',crossNorth),
  civicSite('crossSouth',crossSouth),
  civicSite('crossOuter',crossOuter),
  { ...civicSite('pierPlaza',pierPlaza), replanted:['way/965081054','way/965081055','way/965081056'] },
  { ...civicSite('pearlGarden',pearlGarden), replanted:['way/47280263'] },
  { key: 'mansionClub', ways: [961322834], build: mansionClub },
  { key: 'mansionWest', ways: ['relation/12918192'], build: mansionWest },
  { key: 'mansionSouth', ways: ['relation/12918190'], build: mansionSouth },
  { key: 'mansionEast', ways: ['relation/12918191'], build: mansionEast },
  { key: 'oceanCourt', ways: [961322837,961322838,961322860], build: oceanCourt },
  { key: 'oceanWest', ways: [961322843], build: oceanWest },
  { key: 'oceanNorth', ways: [961322841], build: oceanNorth },
  { key: 'oceanEast', ways: [961322842], build: oceanEast },
  { key: 'oceanSouth', ways: [961322844], build: oceanSouth },
  { key: 'jinmaoGallery', ways: [], build: jinMaoGallery },
  { key: 'swfcPodium', ways: [165591946], build: swfcPodium },
  { key: 'towerPodium', ways: [967281057,961634158], openings: [towerOpening], build: towerPodium },
  civicSite('towerGround',towerGround),
  civicSite('dongchangQuay',marina,dongchangWaterfront),
  civicSite('youlong',youlong,youlongWindows),
  civicSite('dongchangBridge',promenade,skyGarden),
  civicSite('dongchangArrivals',arrivals,arrivalCourts),
  civicSite('pearlPier',terminal,cruiseTerminal),
  civicSite('rampWalk',rampWalk),
  civicSite('b4Plaza',b4Plaza),
  civicSite('b5Plaza',b5Plaza),
  { ...civicSite('mandarinGarden',mandarinGarden,mandarinGardenDetails), replanted:['way/959649121','way/965030440','way/965030446','way/965030447','way/965030448'] },
  { ...civicSite('twinGarden',twinGarden), replanted:['way/965030420','way/965030423','way/965030424'] },
  { ...civicSite('yanlordGarden',yanlordGarden), replanted:['way/754483189','way/754483190','way/754765336','way/754765344','way/948913519'] },
  { ...civicSite('fortuneGarden',fortuneGarden), replanted:['way/964452011','way/964452013'] },
  { ...civicSite('plazaGarden',plazaGarden), replanted:['way/964420130','way/964420131'] },
  civicSite('archGarden',archGarden),
  { ...civicSite('dongchangPark',dongchangPark), replanted:['way/135720480','way/903809250'] },
  { ...civicSite('laobaiduPark',laobaiduPark), replanted:['way/189577230'] },
  { ...civicSite('mamPark',mamPark), replanted:['way/189577231'] },
  civicSite('northQuays',quays),
  { ...civicSite('northGarden',northGarden), replanted:['relation/12981054'] },
  { ...civicSite('shipyardGarden',shipyardGarden), replanted:['relation/12898501'] },
  civicSite('moonGarden',moonGarden),
  { key: 'conference', ways: [40778072,164972685,164972678], build: conventionCenter },
  { key: 'museumPudong', ways: [803292747], build: museumPudong },
  civicSite('westTunnel',vent,westTower),
  civicSite('fuduQuay',shops,coffeePavilion),
  civicSite('fuduPark',wharf),
  civicSite('binjiang',binjiang),
  civicSite('northGrove',northGrove),
  civicSite('southGrove',southGrove),
  { key: 'pudongCustoms', ways: [165166879,520990205,520990206,520990207,553680683,165166861,965081037], build: pudongCustoms },
  { key: 'wanxiang', ways: [165166856,520990203,520990204], build: wanxiang },
  civicSite('clockPlaza',clock,fengheTower),
  civicSite('floatingCourt',station),
  civicSite('centuryWalk',century),
  { ...civicSite('pearlRing',ring,pearlRing), replanted:['way/165367190'] },
  { ...civicSite('triangleGarden',triangle), replanted:['relation/12980921'] },
  { key: 'superBrand', ways: [40779113,520958000,520958001,165166873,165166875,165166872,165166863],
    walks: [306811427], build: superBrand },
  { key: 'ifcResidence', ways: [165166878], build: ifcResidence },
  { key: 'ifcMall', ways: [526005642,164968677], build: ifcMall },
  { key: 'ifcPlaza', ways: [255624910], walks: [166128035,166128038], openings: [streetOpening], build: applePudong },
  { key: 'ifcNorth', ways: [423304682], build: ifcNorth },
  { key: 'ifcSouth', ways: [164968674], build: ifcSouth },
  { key: 'hotelPodium', ways: [964446762], build: hotelPodium },
  { key: 'grandTower', ways: [281583582, 524099461, 524099462], build: grandTower },
  { key: 'riverWing', ways: [281580982], build: riverWing },
  { key: 'citigroup', ways: [446935273, 520990202, 164970991], build: citigroup },
  { key: 'mirae', ways: [164968799, 164968798, 448242492], build: mirae },
  { key: 'aurora', ways: [164970992, 520990198, 520990199, 520990200], build: aurora },
];

export function lujiazuiSites(polygons: ShanghaiPolygon[], roads: ShanghaiRoad[]) {
  const lots = new Map(polygons.filter(p => p.kind === 'building').map(p => [p.id, p]));
  // Keep the editor, worker and foreground generator on the same road
  // graph. A mismatched survey must not gain an unconnected bridge.
  if (lots.has('way/163798693')) roads = withLuochengWest(withLongchuanRoads(roads));
  const longchuan = longchuanActive(roads);
  const luocheng = longchuan && luochengWestActive(roads);
  return sites.flatMap(site => {
    if (site.key.startsWith('huabinLongchuanLuocheng') && !luocheng) return [];
    if (site.key.startsWith('huabinLongchuan') && !longchuan) return [];
    const { key, ways, walks = [], openings = [], replanted = [], greens = [], build } = site;
    const district = bundSites.includes(site) ? 'bund' : xuhui.includes(site) ? 'xuhui' : 'pudong';
    const osm = (way: number | string) => typeof way === 'number' ? 'way/' + way : way;
    if (site.requires && !site.requires.every(id => lots.has(osm(id)))) return [];
    const ids = ways.map(osm);
    if (!ids.every(id => lots.has(id))) return [];
    const create = (material: MaterialFactory, font: Font) => {
      const group = build(lots, material, font, roads, polygons);
      if (key === 'mandarin') attachMandarinLighting(group);
      if (district === 'bund' || district === 'xuhui') group.userData.spaceBundSite = key;
      else group.userData.spacePudongSite = key;
      return group;
    };
    return [{ key, district, ids, walks, openings, replanted, greens, create }];
  });
}
