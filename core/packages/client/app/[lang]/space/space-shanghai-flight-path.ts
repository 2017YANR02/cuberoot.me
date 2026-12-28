import cameras from './space-shanghai-cameras.json';
import type { SHANGHAI_VIEWS, ShanghaiView } from './space-shanghai';
import { visitForView } from './space-shanghai-visits';

type Point = { x: number; y: number; z: number };
type Shot = 'circle' | 'flyby';
type Path = readonly [
  orbitRadius: number, orbitHeight: number, entryDegrees: number,
  passRadius: number, passHeight: number, passDegrees: number,
];

const views = cameras as typeof SHANGHAI_VIEWS;

// Old camera sets predate walkSites / subject. Only match named buildings.
// Regional panoramas, the Waibaidu Bridge and West Bund keep their own routes.
const legacy: [RegExp, ShanghaiView][] = [
  [/^regent(?!Pudong)/, 'regentSky'],
  [/^broadway/, 'broadwayCrown'],
  [/^astor/, 'astorSky'],
  [/^union/, 'unionSky'],
  [/^peace/, 'peace'],
  [/^panorama/, 'panoramaCrown'],
  [/^redHall/, 'redHall'],
  [/^reception/, 'receptionHall'],
  [/^heroes/, 'heroes'],
  [/^pearl(Deck|Base)?$/, 'pearl'],
  [/^pearlParkBridge$/, 'pearlPark'],
  [/^jinmao/, 'jinmao'],
  [/^swfc/, 'swfc'],
  [/^(tower(Podium|Terrace|Court|Office|Hotel)|shanghai(Tower|Crown|Spiral|Turbines|Eye|Observatory|Facade|SkyGarden|Atrium))$/, 'shanghaiTower'],
  [/^(ifc|ifcMall|flair|applePudong)$/, 'ifc'],
  [/^(shangri|grandTower)/, 'grandTower'],
  [/^aurora/, 'aurora'],
  [/^(conference|orientalHotel)/, 'conferenceGlobe'],
  [/^museum/, 'museumPudong'],
  [/^aquarium/, 'oceanAquarium'],
  [/^dbs(Terrace|Garden)$/, 'xingzhan'],
  [/^yingchuan$/, 'chenCourtyard'],
  [/^foxconn/, 'foxconnPlaza'],
  [/^kempinski/, 'grandKempinski'],
  [/^merchants(Bridge|Crown)?$/, 'merchants'],
  [/^twinStar/, 'twinStar'],
  [/^boc(Shoulder|Crown)$/, 'bocTower'],
  [/^bocom/, 'bocomTower'],
  [/^tomson/, 'tomson'],
  [/^noahs/, 'noahsClub'],
  [/^mansion/, 'skylineMansion'],
  [/^ocean(Terrace|Balcony|Clubs|Walk|Pool)$/, 'oceanOne'],
  [/^yanlord/, 'yanlordRiver'],
  [/^fortune(Terrace|Crown|Gate)/, 'fortuneSeaview'],
  [/^fortune(Glass|Stair)/, 'fortunePlaza'],
  [/^comac/, 'comac'],
  [/^arch(Terraces|Frames|Balcony|Gate|Court|Club|Villas|Residence)$/, 'shanghaiArch'],
  [/^bea/, 'bea'],
  [/^taiping/, 'taipingCrown'],
  [/^brics/, 'brics'],
  [/^pingAn/, 'pingAn'],
  [/^bos/, 'bankShanghai'],
  [/^azia/, 'azia'],
  [/^golden/, 'golden'],
  [/^oneLujiazui/, 'oneLujiazui'],
  [/^jasper/, 'jasper'],
  [/^portRoof$/, 'portBuilding'],
  [/^gala/, 'galaHall'],
  [/^pufa/, 'pufaTower'],
  [/^cficRoof$/, 'infoCenter'],
  [/^uob/, 'uob'],
  [/^minsheng/, 'minsheng'],
  [/^huaxia/, 'huaxia'],
  [/^liangyou/, 'liangyou'],
  [/^art(Museum|Door|River|Cables)$/, 'artMuseum'],
  [/^shimao(One|Lobby|Windows|Glass|Crown|Oculus|Roof)$/, 'shimaoNorth'],
  [/^shimaoEight$/, 'shimaoSeven'],
];

// Each entry is fitted against the exported city, including the entire
// approach from the outside camera. Angles are signed, distances in metres.
const paths: Partial<Record<ShanghaiView, Path>> = {
  // BEGIN SURVEY
  alibabaXBladesRidge: [32, 70, 42, 48, 26, 82],
  alibabaYTerraces: [68, 65, 42, 48, 24, 82],
  alibabaYTerracesLawn: [52, 64, 42, 48, 51, 82],
  alibabaYTerracesSolar: [68, 72, 42, 48, 64, -82],
  alibabaZIntakesBridge: [68, 108, 12, 48, 58, -60],
  artMuseum: [76, 36, 42, 48, 24, -82],
  astorSky: [48, 52, 42, 48, 34, 82],
  aurora: [216, 206, 42, 172, 98, 82],
  azia: [96, 164, 42, 80, 141, -82],
  bankShanghai: [68, 135, 42, 172, 125, -60],
  bea: [60, 116, 42, 100, 105, -82],
  bellagio: [116, 69, 42, 92, 51, -82],
  bocTower: [52, 122, 42, 136, 115, -82],
  bocomTower: [56, 134, 42, 104, 124, -60],
  brics: [72, 119, 42, 124, 106, 82],
  broadwayCrown: [68, 79, 42, 48, 62, -82],
  bundBanyanBow: [76, 44, 42, 60, 25, -82],
  bundBanyanCrown: [68, 75, 42, 52, 55, -82],
  bundBfc: [164, 185, 42, 172, 93, 82],
  bundBfcNorth: [92, 89, 42, 108, 58, -82],
  bundBright: [160, 118, 42, 124, 79, 82],
  bundCentre: [216, 161, 42, 172, 109, -82],
  bundCssc: [60, 68, 42, 48, 32, -60],
  bundDongjiadu: [216, 211, 42, 172, 159, -82],
  bundFrancisRoof: [68, 36, 42, 40, 24, -82],
  bundGuildRoof: [68, 36, 42, 52, 24, -82],
  bundHyatt: [152, 120, 42, 120, 65, -82],
  bundIndigo: [84, 75, 42, 92, 56, -82],
  bundJiushi: [72, 106, -42, 136, 93, -82],
  bundLandingQuay: [68, 36, 42, 48, 24, -82],
  bundLinjiang: [76, 61, 42, 60, 43, -82],
  bundMagnoliaOverview: [176, 126, 42, 164, 92, 82],
  bundMarina: [100, 132, 42, 112, 96, -82],
  bundMarinaCentre: [60, 70, 42, 84, 57, -82],
  bundMarinaNorth: [56, 62, 42, 52, 26, 82],
  bundMarinaTwins: [76, 102, 42, 72, 32, -82],
  bundMetropoleSky: [68, 80, 42, 48, 58, -82],
  bundNewAsiaSky: [68, 41, 42, 48, 24, 82],
  bundOcean: [40, 62, 42, 84, 56, 82],
  bundOceanHotel: [104, 80, 42, 84, 56, -82],
  bundParklandAir: [72, 54, 42, 48, 40, -82],
  bundParklandRopes: [68, 36, 42, 56, 24, -82],
  bundPeninsulaCourt: [68, 59, 42, 48, 50, 82],
  bundPierEastAir: [68, 44, 42, 60, 32, -82],
  bundPierWestAir: [68, 59, 42, 48, 43, -82],
  bundPort: [92, 114, 42, 120, 80, -82],
  bundPostBridgeAerial: [76, 77, 25, 60, 56, -82],
  bundPostClock: [68, 55, 42, 48, 39, -82],
  bundQinFerry: [80, 36, 42, 48, 24, -82],
  bundQinHospital: [68, 36, 42, 48, 24, -82],
  bundQinPierAir: [100, 62, 42, 80, 45, -82],
  bundRaffles: [220, 174, -25, 172, 120, 82],
  bundRenaissance: [88, 64, 42, 72, 43, -82],
  bundRiverHotelCrown: [84, 88, -42, 48, 66, -82],
  bundRiversideSouth: [68, 36, 42, 48, 24, -82],
  bundShiliupuPort: [104, 58, 42, 80, 42, -82],
  bundShuyin: [64, 44, 63, 44, 32, -82],
  bundSouthFifteenCrown: [68, 85, 25, 48, 49, -105],
  bundStRegis: [108, 81, 42, 120, 48, 82],
  bundTerminalAir: [56, 114, 42, 48, 38, -82],
  bundWaldorf: [100, 82, 42, 80, 60, 82],
  bundWaterhouseRoofline: [68, 40, 42, 48, 30, -82],
  bundWestin: [108, 69, 42, 84, 52, -82],
  bundYangpuDock: [68, 36, 42, 52, 26, -82],
  bundYangpuDouyin: [132, 91, 42, 104, 66, -82],
  bundYangpuSoundOver: [68, 36, 42, 48, 24, -82],
  bundYangpuStageTrusses: [68, 36, 42, 48, 24, -82],
  bundYesong: [56, 40, 42, 48, 24, -82],
  bundZhapuBridgeAerial: [72, 68, 42, 56, 49, -82],
  cdbTowerCrown: [64, 172, 42, 48, 155, -82],
  centuryFinance: [124, 130, 42, 100, 81, 82],
  charteredSky: [84, 91, 42, 96, 82, 82],
  chenCourtyard: [68, 36, 42, 48, 24, -82],
  chinaLife: [68, 258, 42, 56, 226, -82],
  chinaPavilion: [168, 81, 42, 132, 54, -82],
  citigroup: [156, 205, 42, 144, 96, 82],
  comac: [44, 66, 42, 56, 42, 60],
  conferenceGlobe: [68, 57, 42, 52, 33, -82],
  customs: [80, 61, 42, 64, 41, 82],
  expoArenaRoof: [152, 93, 42, 120, 68, -82],
  expoAxis: [84, 85, -42, 56, 62, 135],
  expoAxisRoof: [132, 68, 42, 104, 49, -82],
  expoAxisRoofFromEast: [136, 71, 42, 104, 39, 82],
  expoCenter: [220, 81, 42, 172, 51, -82],
  expoExhibition: [220, 123, 42, 172, 90, -82],
  expoFrance: [68, 36, 42, 56, 24, -82],
  expoIntercontinental: [140, 88, 42, 112, 54, -82],
  expoMarquis: [156, 122, 42, 124, 84, -82],
  expoShip: [160, 63, 42, 128, 39, -82],
  expoStar: [76, 36, 42, 60, 24, -82],
  fenghuaAerial: [68, 58, 42, 48, 57, 82],
  fortunePlaza: [176, 121, 42, 172, 43, -82],
  fortuneSeaview: [212, 124, 42, 172, 73, -82],
  fosunArtSky: [64, 78, 42, 48, 32, -82],
  foxconnPlaza: [132, 177, 42, 104, 52, 60],
  galaHall: [44, 36, 42, 72, 24, -82],
  golden: [64, 119, 42, 172, 111, -45],
  grandKempinski: [140, 177, 42, 96, 67, 82],
  grandTower: [68, 188, 42, 52, 167, -82],
  hangSeng: [108, 196, 42, 140, 107, -82],
  heroes: [96, 53, 42, 76, 30, -82],
  hsbc: [84, 91, 42, 76, 28, -82],
  huanengTower: [52, 111, 42, 132, 104, -82],
  huangpuStreetRoof: [40, 65, 42, 48, 48, -82],
  huaxia: [76, 196, 42, 60, 148, -82],
  icbc: [80, 261, 42, 64, 241, -82],
  ifc: [196, 187, 42, 172, 141, -82],
  infoCenter: [108, 103, 42, 88, 57, -82],
  infoTower: [116, 161, 42, 140, 136, 60],
  insuranceTower: [124, 198, 42, 116, 101, 82],
  jasper: [104, 196, 25, 96, 116, 82],
  jinSui: [64, 130, 42, 64, 55, -60],
  jinmao: [124, 253, 42, 360, 239, -35],
  liangyou: [68, 87, 42, 64, 34, -45],
  longMuseum: [68, 38, 42, 52, 28, -82],
  longWharf: [76, 42, 42, 60, 31, -82],
  lujiazuiTowerWalkOverview: [52, 58, 42, 48, 43, -82],
  magnoliaMallRoof: [124, 73, 90, 68, 54, 82],
  mandarinHotel: [116, 72, 42, 120, 49, -82],
  marineTowerCrown: [44, 109, 42, 48, 99, -82],
  merchants: [124, 132, 42, 132, 104, -82],
  merchantsTower: [68, 105, 42, 116, 93, -82],
  minsheng: [48, 179, 42, 48, 168, 82],
  mirae: [44, 114, 25, 152, 120, -82],
  museumPudong: [104, 65, 42, 80, 24, -60],
  newShanghai: [68, 111, 42, 104, 118, -82],
  noahsClub: [72, 45, 42, 60, 33, -82],
  oceanAquarium: [68, 49, 42, 60, 36, -82],
  oceanOne: [132, 132, 42, 132, 77, -82],
  oneLujiazui: [108, 203, 42, 92, 140, -82],
  orientalSports: [152, 69, 42, 120, 51, -82],
  panoramaCrown: [52, 112, 42, 48, 99, -82],
  peace: [60, 82, -90, 112, 52, -60],
  pearl: [220, 298, 42, 368, 257, -35],
  pearlCapsuleMast: [68, 347, 42, 48, 330, -82],
  pearlJoint: [68, 103, 42, 48, 76, 45],
  pearlPark: [76, 53, 42, 72, 39, -82],
  pingAn: [116, 131, 42, 132, 105, -82],
  polyPudongQuay: [108, 64, 42, 88, 49, -82],
  polyPudongTowers: [132, 105, 42, 104, 73, -82],
  portBuilding: [112, 107, 42, 96, 75, -82],
  powerArt: [188, 119, 42, 152, 74, -82],
  pudongAlipay: [48, 64, 42, 88, 56, 82],
  pudongCustoms: [64, 129, 42, 52, 114, -82],
  pudongFinanceJunction: [124, 72, -12, 124, 40, 45],
  pudongLMall: [80, 71, 42, 96, 47, -82],
  pudongPorsche: [76, 108, 42, 72, 54, 82],
  pudongPubin: [80, 41, 42, 64, 30, -82],
  pudongShimao: [88, 74, 42, 68, 53, -82],
  pudongTaikang: [148, 141, 42, 116, 105, -82],
  pudongTailong: [104, 62, 42, 80, 37, -82],
  pudongTomson: [68, 73, 42, 72, 57, -82],
  pufaTower: [80, 127, 42, 140, 97, -82],
  qiantanArtyzen: [92, 81, 42, 72, 59, -82],
  qiantanCenter: [212, 208, 42, 168, 157, -82],
  qiantanMedia: [88, 88, 42, 104, 43, -82],
  qiantanShangriLa: [116, 88, 42, 100, 61, -82],
  qiantanSk: [220, 195, 42, 172, 142, -82],
  qiantanTaikooStone: [212, 180, 90, 144, 132, -82],
  qiantanWaldorf: [68, 88, 42, 128, 43, -82],
  qichangBridgePanorama: [164, 140, 42, 128, 103, -82],
  qichangCustomsRoof: [68, 36, 42, 48, 24, -82],
  qichangFerry: [68, 36, 42, 48, 24, -82],
  qichangVillasAerial: [72, 48, 42, 48, 35, -82],
  receptionHall: [160, 104, 42, 128, 74, -82],
  redHall: [48, 49, 12, 48, 25, -82],
  regentPudong: [128, 150, 42, 148, 121, -82],
  regentSky: [52, 67, 42, 68, 49, -82],
  ruiYuan: [48, 74, 42, 64, 64, 82],
  ruiming: [68, 76, 42, 100, 56, -82],
  shanghaiArch: [96, 86, 42, 76, 39, -82],
  shanghaiGrandOpera: [220, 104, 42, 172, 76, -82],
  shanghaiTower: [148, 369, 42, 432, 352, -35],
  shimaoNorth: [120, 181, 42, 108, 101, -82],
  shimaoSeven: [124, 169, 42, 100, 92, -82],
  shimaoSouth: [120, 177, -90, 152, 90, -60],
  shimaoThree: [84, 152, 42, 76, 95, -82],
  skylineMansion: [232, 246, 25, 172, 180, -82],
  sseTower: [68, 138, 42, 88, 101, -82],
  standardChartered: [36, 120, 42, 92, 60, 82],
  superBrand: [120, 59, 42, 88, 27, -82],
  swfc: [128, 296, 42, 416, 283, -35],
  taipingCrown: [68, 207, 42, 52, 190, -82],
  tomson: [92, 146, 42, 172, 91, 82],
  twinStar: [144, 149, 42, 172, 118, -82],
  unionSky: [52, 47, 42, 48, 34, -82],
  uob: [92, 73, 42, 84, 52, -82],
  wShanghai: [108, 113, 42, 144, 90, -82],
  wanxiang: [116, 80, 42, 92, 52, -82],
  westBundArtHallRoof: [88, 79, 42, 64, 58, -82],
  westBundCmg: [88, 99, 42, 132, 81, 82],
  westBundIntercity: [68, 37, 42, 52, 24, -82],
  westBundLonghuaNorth: [108, 78, 42, 84, 57, -82],
  westBundMuseum: [88, 46, 42, 68, 34, -82],
  westBundOrbit: [68, 36, 42, 48, 24, -82],
  westGroveTower: [84, 44, 42, 48, 24, -82],
  westTunnel: [88, 46, 42, 80, 38, -82],
  whiteMagnolia: [220, 226, 25, 304, 180, -35],
  worldFinance: [64, 117, 42, 148, 108, 82],
  worldPlaza: [176, 142, 42, 144, 99, -82],
  worldPlazaCrown: [68, 182, 42, 52, 165, -82],
  xingzhan: [72, 136, 25, 84, 58, -60],
  yanlordRiver: [216, 148, 42, 360, 71, 35],
  zhenguangExplore: [32, 46, 42, 48, 24, 60],
  // END SURVEY
};

export function shanghaiFlightLaunch(view: string): ShanghaiView | undefined {
  if (!Object.hasOwn(views, view)) return;
  const key = view as ShanghaiView;
  const outside = visitForView(key)?.outside;
  if (outside) return outside;
  const preset = views[key];
  const site = preset.walkSites?.[0] ?? preset.subject;
  // The St Regis portrait is at 17.99 m. BFC North has no indoor landing.
  if (site === 'bundStRegis' || site === 'bundBfcNorth') return site;
  if (paths[key] || (preset.subject && !preset.walkSites && !preset.inside && preset.camera[1] >= 19)) return key;
  return legacy.find(([match]) => match.test(key))?.[1];
}

const radians = Math.PI / 180;
const angularSpeed = .22;
const sweep = (u: number) => u * (.2 + .8 * u);

function curve(start: Point, centre: Point, radius: number, height: number, degrees: number) {
  const dx = start.x - centre.x, dz = start.z - centre.z;
  const from = Math.hypot(dx, dz);
  const angle = Math.atan2(dx, dz), arc = degrees * radians;
  // A monotone approach in polar coordinates. Both radial and vertical
  // speeds vanish at the tangent, so the orbit has no recurring altitude bob.
  return (u: number, extra: number, out: Point) => {
    const s = 1 - (1 - u) ** 3;
    const r = from + (radius - from) * s;
    const a = angle + arc * sweep(u) + Math.sign(arc) * extra / radius;
    out.x = centre.x + r * Math.sin(a);
    out.y = start.y + (height - start.y) * s;
    out.z = centre.z + r * Math.cos(a);
  };
}

/** Start at the current pose, including after manual control or another shot.
 * sample() takes cumulative travel in metres. A completed pass returns true. */
export function createShanghaiFlight(view: string, mode: Shot, position: Point, target: Point) {
  const launch = shanghaiFlightLaunch(view);
  if (!launch) return;
  const [x, y, z] = views[launch].target;
  const centre = { x, y, z };
  const start = { x: position.x, y: position.y, z: position.z };
  const aim = { x: target.x, y: target.y, z: target.z };
  const plan = paths[launch];
  // Until a new building is surveyed, its exterior still defines the shot.
  const preset = views[launch].camera;
  const r = Math.max(60, Math.min(180, Math.hypot(preset[0] - x, preset[2] - z) * .65));
  const h = Math.max(45, preset[1], y + r * .4);
  const pass = mode === 'flyby';
  // The lower pass is clear from the portrait only. When switched on behind
  // the tower, use a finite arc on the surveyed orbit instead of descending
  // into an adjacent block to recreate the river-facing shot.
  const fromHome = Math.hypot(start.x-preset[0], start.y-preset[1], start.z-preset[2]) < .25;
  const lowPass = pass && fromHome;
  const radius = (lowPass ? plan?.[3] : plan?.[0]) ?? r;
  const height = (lowPass ? plan?.[4] : plan?.[1]) ?? h;
  const degrees = lowPass ? plan?.[5] ?? -90 : plan?.[2] ?? 45;
  const point = curve(start, centre, radius, height, degrees);

  // Resolve user panning via the shortest yaw, even if the camera faces away.
  const yaw = Math.atan2(aim.x - start.x, aim.z - start.z) - Math.atan2(x - start.x, z - start.z);
  const turn = Math.atan2(Math.sin(yaw), Math.cos(yaw));
  const pitch = (a: Point, b: Point) => Math.atan2(b.y-a.y, Math.hypot(b.x-a.x, b.z-a.z));
  const tilt = pitch(start, aim) - pitch(start, centre);
  const lookDistance = Math.hypot(aim.x-start.x, aim.y-start.y, aim.z-start.z);

  // Distance here is nominal travel at the chosen speed. Weight steeper
  // segments to cap vertical speed at 9 m/s without slowing the whole orbit.
  const steps = 128;
  const maxSpeed = Math.min(28, radius * angularSpeed);
  const lengths = new Float64Array(steps + 1);
  const p = { ...start };
  for (let i = 1; i <= steps; i++) {
    const px = p.x, py = p.y, pz = p.z;
    point(i / steps, 0, p);
    const ds = Math.hypot(p.x-px, p.y-py, p.z-pz, (p.y-py)*maxSpeed/9);
    const da = Math.abs(degrees) * radians * (sweep(i/steps) - sweep((i-1)/steps));
    lengths[i] = lengths[i-1] + Math.max(ds, da*maxSpeed/angularSpeed);
  }
  const approach = lengths[steps];
  const length = approach + (pass && !lowPass ? Math.max(0, 90 - Math.abs(degrees)) * radians * radius : 0);
  const reframe = Math.min(length, Math.max(36, radius * .8, maxSpeed * 3.5 * Math.max(Math.abs(turn), Math.abs(tilt))));
  const ramp = Math.min(length / 4, maxSpeed * .45);

  function sample(travel: number, eye: Point, look: Point) {
    if (travel <= 0) {
      eye.x = start.x; eye.y = start.y; eye.z = start.z;
      look.x = aim.x; look.y = aim.y; look.z = aim.z;
      return false;
    }
    // Ease out of a standstill and brake at the end of the pass only.
    const remaining = Math.max(0, length + 2*ramp - travel);
    const distance = travel < 2*ramp ? travel * travel / (4*ramp) :
      pass && remaining < 2*ramp ? length - remaining * remaining / (4*ramp) : travel - ramp;
    if (distance >= approach) {
      point(1, distance - approach, eye);
    } else {
      let lo = 0, hi = steps;
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        if (lengths[mid] <= distance) lo = mid;
        else hi = mid;
      }
      const t = (distance - lengths[lo]) / (lengths[hi] - lengths[lo]);
      point((lo + t) / steps, 0, eye);
    }
    if (distance < reframe && (aim.x !== x || aim.y !== y || aim.z !== z)) {
      const t = distance / reframe, blend = 1 - t*t*(3 - 2*t);
      const a = Math.atan2(x-eye.x, z-eye.z) + turn * blend;
      const b = pitch(eye, centre) + tilt * blend;
      const d = Math.hypot(x-eye.x, y-eye.y, z-eye.z) * (1-blend) + lookDistance * blend;
      look.x = eye.x + Math.sin(a) * Math.cos(b) * d;
      look.y = eye.y + Math.sin(b) * d;
      look.z = eye.z + Math.cos(a) * Math.cos(b) * d;
    } else {
      look.x = x; look.y = y; look.z = z;
    }
    return pass && distance >= length;
  }
  return { maxSpeed, sample };
}
