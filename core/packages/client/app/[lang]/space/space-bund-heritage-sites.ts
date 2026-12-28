import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { bindBundFrontage } from './space-bund-heritage-frontage';
import { bundRoadwayWalks } from './space-bund-roadway-plan';
import { asiaBuilding } from './space-bund-asia';
import { shanghaiClub } from './space-bund-shanghai-club';
import { threeBund } from './space-bund-three';
import { nissinBund } from './space-bund-nissin';
import { commercialDetail } from './space-bund-commercial-detail';
import { greatNorthern } from './space-bund-telegraph';
import { merchantsBund } from './space-bund-merchants';
import { hsbcDetails } from './space-bund-hsbc';
import { customsDetail } from './space-bund-clock-detail';
import { communicationsBank } from './space-bund-communications';
import { bundService } from './space-bund-service';
import { russoBank } from './space-bund-russo';
import { taiwanBank } from './space-bund-taiwan-bank';
import { newsBuilding } from './space-bund-news';
import { charteredBuilding } from './space-bund-chartered';
import { charteredHall } from './space-bund-chartered-hall';
import { palaceHotel } from './space-bund-palace';
import { sassoonDetails } from './space-bund-sassoon';
import { peaceAtrium } from './space-bund-peace-atrium';
import { peaceArcade } from './space-bund-peace-arcade';
import { peaceJazz } from './space-bund-peace-jazz';
import { bankChina } from './space-bund-bank-china';
import { yokohamaBank } from './space-bund-yokohama';
import { yangtzeInsurance } from './space-bund-yangtze';
import { jardineHouse } from './space-bund-jardine';
import { glenLine } from './space-bund-glen';
import { indochineBank } from './space-bund-indochine';
import { peninsulaBund } from './space-bund-peninsula';
import { yifengBund } from './space-bund-yifeng';
import { ampireBund } from './space-bund-ampire';
import { rockMuseum } from './space-bund-rock-museum';
import { hamiBund } from './space-bund-hami';
import { ywcaBund } from './space-bund-ywca';
import { yuanmingApartments } from './space-bund-yuanming';
import { councilBund } from './space-bund-council';
import { lanxinBund } from './space-bund-lanxin';
import { zhenguangBund } from './space-bund-zhenguang';
import { signalTower } from './space-bund-signal';
import { rockLane } from './space-bund-rock-lane';
import { bundSidewalk } from './space-bund-bundwalk';
import { bundAvenueLights } from './space-bund-avenues';
import { bundTrees } from './space-bund-plane-trees';
import { bundStreetware } from './space-bund-streetware';
import { bundStreetSigns } from './space-bund-avenues-signs';
import { bundRoadway } from './space-bund-roadway';
import { nanjingPromenade } from './space-bund-nanjing';
import { chenSquare } from './space-bund-chen-square';
import { bundFinance } from './space-bund-finance';
import { bundFlowerwall } from './space-bund-flowerwall';
import { bundPromenade } from './space-bund-promenade';
import { bundRiverStairs } from './space-bund-river-stairs';
import { esplanadeLights } from './space-bund-esplanade-lights';
import { esplanadeSeats } from './space-bund-esplanade-seats';
import { huangpuPark } from './space-bund-huangpu-park';
import { butterfieldSwire22 } from './space-bund-fenghua';

// A replacement owns its complete OSM footprint. Additions have no footprint
// and rely on the original host. The same builder supplies Blender and the
// browser detail worker, including the placement of the local lighting pool.
function frontage(key: string, number: number, ways: number[], create: ShanghaiSite['build']): ShanghaiSite {
  return {
    key, ways,
    build(lots, material, font, roads, polygons) {
      const group = create(lots, material, font, roads, polygons);
      bindBundFrontage(group, lots, number);
      return group;
    },
  };
}

export const bundHeritageSites: ShanghaiSite[] = [
  frontage('asiaBuilding', 1, [178410323], asiaBuilding),
  frontage('shanghaiClub', 2, [178410325], shanghaiClub),
  frontage('threeBund', 3, [178408816], threeBund),
  frontage('nissinBund', 5, [178408821], nissinBund),
  frontage('greatNorthern', 7, [178408810], greatNorthern),
  frontage('merchantsBund', 9, [178408820], merchantsBund),
  frontage('communicationsBank', 14, [178405872], communicationsBank),
  frontage('bundService', 15.1, [178405874], bundService),
  frontage('russoBank', 15, [178405875], russoBank),
  frontage('taiwanBank', 16, [1196704496], taiwanBank),
  frontage('newsBuilding', 17, [1196704497], newsBuilding),
  frontage('charteredBuilding', 18, [1196704498], charteredBuilding),
  frontage('palaceHotel', 19, [177998982], palaceHotel),
  frontage('bankChina', 23, [177995050, 177995048, 177998983], bankChina),
  frontage('yokohamaBank', 24, [177993356], yokohamaBank),
  frontage('yangtzeInsurance', 26, [177931019], yangtzeInsurance),
  frontage('jardineHouse', 27, [177930855], jardineHouse),
  frontage('glenLine', 28, [177930858], glenLine),
  frontage('indochineBank', 29, [177930859], indochineBank),
  { key: 'fenghua22', ways: [495105937], build: (lots, material, font) => butterfieldSwire22(lots, material, font, { way: 495105937 }) },

  { key: 'commercialDetail', ways: [], requires: [178408827], build: commercialDetail },
  { key: 'hsbcDetails', ways: [], requires: ['relation/2380996'], build: hsbcDetails },
  { key: 'customsDetail', ways: [], requires: [178407318], build: customsDetail },
  { key: 'charteredHall', ways: [], requires: [1196704498], build: charteredHall },
  { key: 'sassoonDetails', ways: [], requires: ['relation/2376366'], build: sassoonDetails },
  { key: 'peaceAtrium', ways: [], requires: ['relation/2376366'], build: peaceAtrium },
  { key: 'peaceArcade', ways: [], requires: ['relation/2376366'], build: peaceArcade },
  { key: 'peaceJazz', ways: [], requires: ['relation/2376366'], build: peaceJazz },

  { key: 'peninsulaBund', ways: [177929888, 177929849, 446944635, 177929846, 177929845, 177929848], greens: ['way/1287049300'], replanted: ['way/1287049300'], build: peninsulaBund },
  { key: 'yifengBund', ways: [177930861], build: yifengBund },
  { key: 'ampireBund', ways: [380339971], build: ampireBund },
  { key: 'rockMuseum', ways: [446934758], build: rockMuseum },
  { key: 'hamiBund', ways: [11636786], build: hamiBund },
  { key: 'ywcaBund', ways: [11636772], build: ywcaBund },
  { key: 'yuanmingApartments', ways: [446934760], build: yuanmingApartments },
  { key: 'councilBund', ways: [11636796], build: councilBund },
  { key: 'lanxinBund', ways: [446934736], build: lanxinBund },
  { key: 'zhenguangBund', ways: [446934740, 494084421], build: zhenguangBund },
  { key: 'rockLane', ways: [], build: rockLane },

  { key: 'signalTower', ways: [440730276], build: signalTower },
  { key: 'bundSidewalk', ways: [], build: bundSidewalk },
  { key: 'bundAvenueLights', ways: [], build: bundAvenueLights },
  { key: 'bundTrees', ways: [], build: bundTrees },
  { key: 'bundStreetware', ways: [], build: bundStreetware },
  { key: 'bundStreetSigns', ways: [], build: bundStreetSigns },
  { key: 'bundRoadway', ways: [], walks: bundRoadwayWalks, build: bundRoadway },
  { key: 'nanjingPromenade', ways: [], build: nanjingPromenade },
  { key: 'chenSquare', ways: [], build: chenSquare },
  { key: 'bundFinance', ways: [], build: bundFinance },
  { key: 'bundFlowerwall', ways: [], build: (lots, material, font) => bundFlowerwall(lots, material, font, 0) },
  { key: 'bundFlowerwallSouth', ways: [], build: (lots, material, font) => bundFlowerwall(lots, material, font, 1) },
  { key: 'bundPromenade', ways: [160033736], build: bundPromenade },
  { key: 'bundRiverStairs', ways: [], build: bundRiverStairs },
  { key: 'esplanadeLights', ways: [], build: esplanadeLights },
  { key: 'esplanadeSeats', ways: [], build: esplanadeSeats },
  { key: 'huangpuPark', ways: [], build: huangpuPark },
];
