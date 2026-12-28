import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { standardChartered } from './space-shanghai-standard-chartered';
import { jinSui } from './space-shanghai-jin-sui';
import { ruiYuan } from './space-shanghai-rui-yuan';
import { marineTower } from './space-shanghai-marine-tower';
import { centuryFinance } from './space-shanghai-century-finance';
import { pudongFinanceStreet, pudongFinanceLanes } from './space-shanghai-pudong-finance-street';
import { pudongCenturyStreet } from './space-shanghai-pudong-century-street';
import { bundMagnoliaStreet, bundMagnoliaNorth } from './space-shanghai-bund-magnolia-street';
import { jhotelSuite } from './space-shanghai-jhotel-suite';
import { jhotelSky } from './space-shanghai-jhotel-sky';
import { jhotelDining } from './space-shanghai-jhotel-dining';
import { bundPeninsulaHall } from './space-shanghai-bund-peninsula-hall';
import { bundPeninsulaSuite } from './space-shanghai-bund-peninsula-suite';
import { riverWingRoom } from './space-shanghai-river-wing-room';
import { grandTowerClub } from './space-shanghai-grand-tower-club';
import { shangriLobby } from './space-shanghai-shangri-lobby';
import { kempinskiLobby } from './space-shanghai-kempinski-lobby';
import { kempinskiSuite } from './space-shanghai-kempinski-suite';
import { ritzLobby } from './space-shanghai-ritz-lobby';
import { ritzSuite } from './space-shanghai-ritz-suite';
import { conferenceLobby } from './space-shanghai-conference-lobby';
import { orientalHotelRoom } from './space-shanghai-oriental-hotel-room';
import { swfcSuite } from './space-shanghai-swfc-suite';
import { swfcSkyLobby } from './space-shanghai-swfc-lobby';
import { jinmaoSuite } from './space-shanghai-jinmao-suite';
import { bundBanyan } from './space-shanghai-bund-banyan';
import { bundOceanHotel } from './space-shanghai-bund-ocean-hotel';
import { bundParkland, bundParklandEast, bundParklandRopes } from './space-shanghai-bund-parkland';
import { bundBright } from './space-shanghai-bund-bright';
import { bundMetropole } from './space-shanghai-bund-metropole';
import { bundRenaissance } from './space-shanghai-bund-renaissance';
import { bundRiverHotel } from './space-shanghai-bund-river-hotel';
import { bundSouthFifteen } from './space-shanghai-bund-south-fifteen';
import { bundMarinaCentre } from './space-shanghai-bund-marina-centre';
import { bundMarinaTwins } from './space-shanghai-bund-marina-twins';
import { worldPlaza } from './space-shanghai-world-plaza';
import { bundPostBridge } from './space-shanghai-bund-post-bridge';
import { bundRiversideSouth } from './space-shanghai-bund-riverside-south';
import { bundLanding } from './space-shanghai-bund-landing';
import { bundMarina } from './space-shanghai-bund-marina';
import { bundMarinaNorth } from './space-shanghai-bund-marina-north';
import { bundPierEast } from './space-shanghai-bund-pier-east';
import { bundRaffles } from './space-shanghai-raffles-podium';
import { bundYesong } from './space-shanghai-bund-yesong';
import { bundOcean } from './space-shanghai-bund-ocean';
import { expoCenter } from './space-shanghai-expo-center';
import { bundPierWest } from './space-shanghai-bund-pier-west';
import { bundShiliupu } from './space-shanghai-bund-shiliupu';
import { bundShiliupuPort } from './space-shanghai-bund-shiliupu-port';
import { huanengTower } from './space-shanghai-huaneng';
import { worldFinance } from './space-shanghai-world-finance';
import { newShanghai } from './space-shanghai-new-shanghai';
import { merchantsTower } from './space-shanghai-merchants-tower';
import { infoTower } from './space-shanghai-info-tower';
import { chinaPavilion } from './space-shanghai-china-pavilion';
import { expoArena } from './space-shanghai-expo-arena';
import { bundPost } from './space-shanghai-bund-post';
import { bundNewAsia } from './space-shanghai-bund-new-asia';
import { bundPort } from './space-shanghai-bund-port';
import { bundTerminal } from './space-shanghai-bund-terminal';
import { bundCentre } from './space-shanghai-bund-centre';
import { bundWestin } from './space-shanghai-bund-westin';
import { bundJiushi } from './space-shanghai-bund-jiushi';
import { sseTower } from './space-shanghai-sse-tower';
import { cdbTower } from './space-shanghai-cdb-tower';
import { insuranceTower } from './space-shanghai-insurance-tower';
import { hangSeng } from './space-shanghai-hang-seng';
import { whiteMagnolia } from './space-shanghai-white-magnolia';
import { magnoliaMall, magnoliaMallOpenings } from './space-shanghai-magnolia-mall';
import { wShanghai } from './space-shanghai-w-hotel';
import { bellagioBund } from './space-shanghai-bellagio';
import { bundHyatt } from './space-shanghai-bund-hyatt';
import { bundStRegis } from './space-shanghai-south-stregis';
import { bundIndigo } from './space-shanghai-south-indigo';
import { bundBfc, bundBfcCourt, bundBfcNorth } from './space-shanghai-bund-bfc';
import { fosunArt } from './space-shanghai-fosun-art';
import { powerArt } from './space-shanghai-power-art';
import { mandarinWays } from './space-shanghai-north';
import { mandarinEntry } from './space-river-mandarin-podium';
import { mandarinLobby } from './space-shanghai-mandarin-lobby';
import { mandarinSuite } from './space-shanghai-mandarin-suite';
import { regentPudong } from './space-shanghai-regent-pudong';
import { qiantanWaldorf } from './space-shanghai-qiantan-waldorf';

// Each footprint has one owner. A shared podium may provide the plan for
// another building or room, but is only retired from the city base once.
export const bundLandmarks: ShanghaiSite[] = [
  { key: 'bundMagnoliaStreet', ways: [], requires: [442978944, 442978949, 1318376929, 1318376930], build: bundMagnoliaStreet },
  { key: 'bundMagnoliaNorth', ways: [], requires: [442978944, 442978949, 1318376929, 1318376930], build: bundMagnoliaNorth },
  { key: 'bundPeninsulaHall', ways: [], requires: [177929846], build: bundPeninsulaHall },
  { key: 'bundPeninsulaSuite', ways: [], requires: [177929888], build: bundPeninsulaSuite },
  { key: 'bundBanyan', ways: [534041279], build: bundBanyan },
  { key: 'bundOceanHotel', ways: [310766269], build: bundOceanHotel },
  { key: 'bundParkland', ways: [], walks: [761660742, 761660743, 761660744], build: bundParkland },
  { key: 'bundParklandEast', ways: [], walks: [657099833], build: bundParklandEast },
  { key: 'bundParklandRopes', ways: [], build: bundParklandRopes },
  { key: 'bundBright', ways: [1156865543], build: bundBright },
  { key: 'bundMetropole', ways: [232498681, 380340032], build: bundMetropole },
  { key: 'bundRenaissance', ways: [369237839], build: bundRenaissance },
  { key: 'bundRiverHotel', ways: [446933545], build: bundRiverHotel },
  { key: 'bundSouthFifteen', ways: [446933520], build: bundSouthFifteen },
  { key: 'bundMarinaCentre', ways: [1318770895], build: bundMarinaCentre },
  { key: 'bundMarinaTwins', ways: [], build: bundMarinaTwins },
  { key: 'bundPostBridge', ways: [], requires: [11629370], walks: [177594560, 1467932127, 1467932132, 177594558, 24474697], build: bundPostBridge },
  { key: 'bundRiversideSouth', ways: [850733206], walks: [850733209, 850733210, 850733211, 850733216, 850733218, 850733219, 850733221, 850733222, 850733223], build: bundRiversideSouth },
  { key: 'bundLanding', ways: [], build: bundLanding },
  { key: 'bundMarina', ways: [], build: bundMarina },
  { key: 'bundMarinaNorth', ways: [], build: bundMarinaNorth },
  { key: 'bundPierEast', ways: [656626143], walks: [656626155], build: bundPierEast },
  { key: 'bundRaffles', ways: ['relation/19215203'], requires: ['relation/19215204', 730914401], build: bundRaffles },
  { key: 'bundYesong', ways: [446939505], build: bundYesong },
  { key: 'bundOcean', ways: [446937832], build: bundOcean },
  { key: 'bundPierWest', ways: [656626142], walks: [656626154, 657099834], build: bundPierWest },
  { key: 'bundShiliupu', ways: [], requires: [515758765, 515758786], build: bundShiliupu },
  { key: 'bundShiliupuPort', ways: [515758765, 515758786], build: bundShiliupuPort },
  { key: 'bundPost', ways: [11629370], build: bundPost },
  { key: 'bundNewAsia', ways: [130396592], build: bundNewAsia },
  { key: 'bundPort', ways: [177714724, 177714739], build: bundPort },
  { key: 'bundTerminal', ways: [656626139], build: bundTerminal },
  { key: 'bundCentre', ways: [10726438], build: bundCentre },
  { key: 'bundWestin', ways: [325216963], build: bundWestin },
  { key: 'bundJiushi', ways: [206160228, 447024800], build: bundJiushi },
  { key: 'bellagioBund', ways: [744266710], build: bellagioBund },
  { key: 'bundHyatt', ways: [189037696, 446937834, 446937836], build: bundHyatt },
  { key: 'whiteMagnolia', ways: [442978949], build: whiteMagnolia },
  { key: 'magnoliaMall', ways: [1318376929, 1318376930], openings: magnoliaMallOpenings, build: magnoliaMall },
  { key: 'wShanghai', ways: [442978944, 520206090, 1318376931], requires: [1318376930], build: wShanghai },
  { key: 'bundStRegis', ways: [520214802], build: bundStRegis },
  { key: 'bundIndigo', ways: [142741996], build: bundIndigo },
  { key: 'bundBfc', ways: [447024817, 447024809, 520214805, 520214806], build: bundBfc },
  { key: 'bundBfcNorth', ways: [447024813, 447024814, 447024801, 447024802, 447024808, 447024815],
    openings: [bundBfcCourt], build: bundBfcNorth },
  { key: 'fosunArt', ways: [520214798], build: fosunArt },
  { key: 'powerArt', ways: [298132744, 298132743, 835404105], build: powerArt },
];

export const pudongLandmarks: ShanghaiSite[] = [
  { key: 'standardChartered', ways: ['relation/12882160', 957643179, 957643178], build: standardChartered },
  { key: 'jinSui', ways: ['relation/12894549'], build: jinSui },
  { key: 'ruiYuan', ways: [369819131], build: ruiYuan },
  { key: 'marineTower', ways: [164972442], build: marineTower },
  { key: 'centuryFinance', ways: ['relation/12894550'], build: centuryFinance },
  { key: 'pudongFinanceStreet', ways: [], build: pudongFinanceStreet },
  { key: 'pudongFinanceLanes', ways: [], build: pudongFinanceLanes },
  { key: 'pudongCenturyStreet', ways: [], build: pudongCenturyStreet },
  { key: 'jhotelSuite', ways: [], requires: [165792123], build: jhotelSuite },
  { key: 'jhotelSky', ways: [], requires: [165792123], build: jhotelSky },
  { key: 'jhotelDining', ways: [], requires: [165792123], build: jhotelDining },
  { key: 'riverWingRoom', ways: [], requires: [281580982], build: riverWingRoom },
  { key: 'grandTowerClub', ways: [], requires: [281583582, 524099461, 524099462], build: grandTowerClub },
  { key: 'shangriLobby', ways: [], requires: [964446762], build: shangriLobby },
  { key: 'kempinskiLobby', ways: [], requires: [967281056], build: kempinskiLobby },
  { key: 'kempinskiSuite', ways: [], requires: [967281056], build: kempinskiSuite },
  { key: 'ritzLobby', ways: [], requires: [164968674], build: ritzLobby },
  { key: 'ritzSuite', ways: [], requires: [164968674], build: ritzSuite },
  { key: 'conferenceLobby', ways: [], requires: [40778072, 164972685, 164972678], build: conferenceLobby },
  { key: 'orientalHotelRoom', ways: [], requires: [40778072, 164972685, 164972678], build: orientalHotelRoom },
  { key: 'swfcSuite', ways: [], requires: [10691100], build: swfcSuite },
  { key: 'swfcSkyLobby', ways: [], requires: [10691100], build: swfcSkyLobby },
  { key: 'jinmaoSuite', ways: [], requires: [376075961], build: jinmaoSuite },
  { key: 'worldPlaza', ways: ['relation/12876241'], build: worldPlaza },
  { key: 'expoCenter', ways: [301872135], build: expoCenter },
  { key: 'huaneng', ways: ['relation/12981302'], build: huanengTower },
  { key: 'worldFinance', ways: ['relation/12981303'], build: worldFinance },
  { key: 'newShanghai', ways: ['relation/12981304'], build: newShanghai },
  { key: 'merchantsTower', ways: [164972436], build: merchantsTower },
  { key: 'infoTower', ways: [164972435, 525374006, 525374007, 525374008, 525374009], build: infoTower },
  { key: 'chinaPavilion', ways: [206382288], build: chinaPavilion },
  { key: 'expoArena', ways: [137230485], build: expoArena },
  { key: 'sseTower', ways: [1274074066, 153273252, 965047351], build: sseTower },
  { key: 'cdbTower', ways: ['relation/5496035'], build: cdbTower },
  { key: 'insuranceTower', ways: [135840678, 165592610, 165592617, 526195121], build: insuranceTower },
  { key: 'hangSeng', ways: ['relation/12981307'], build: hangSeng },
  { key: 'mandarinEntry', ways: [], requires: mandarinWays, build: mandarinEntry },
  { key: 'mandarinLobby', ways: [], requires: mandarinWays, build: mandarinLobby },
  { key: 'mandarinSuite', ways: [], requires: mandarinWays, build: mandarinSuite },
  { key: 'regentPudong', ways: [113520430, 956369929], build: regentPudong },
  { key: 'qiantanWaldorf', ways: [1064509399], build: qiantanWaldorf },
];
