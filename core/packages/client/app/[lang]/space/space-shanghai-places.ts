import { SHANGHAI_VIEWS, type ShanghaiView } from './space-shanghai';
import riverfront from './space-shanghai-riverfront-places.json';

export type District = 'west' | 'bund' | 'pudong';
export const areaNames = {
  west: { zh: '徐汇滨江', en: 'Xuhui' },
  bund: { zh: '外滩', en: 'Bund' },
  pudong: { zh: '浦东', en: 'Pudong' },
} as const;

const riverDistrict = new Map<ShanghaiView, District>();

export function district(key: ShanghaiView): District {
  const assigned = riverDistrict.get(key);
  if (assigned) return assigned;
  if (/^(alibaba|tank|westBund|xuhui|xujiahui)/.test(key)) return 'west';
  if (SHANGHAI_VIEWS[key].tour === 'waibaidu' ||
      /^(whiteMagnolia|magnoliaMall|wShanghai|bellagio|chartered|fenghua|fosunArt|powerArt)/.test(key) ||
      /^(northBund|bund|waibaidu|peace|hsbc|customs|commercialBank|westTunnel|shiliupu|yuGarden)/.test(key)) return 'bund';
  return 'pudong';
}

type Place = {
  cover: ShanghaiView;
  title: { zh: string; en: string };
  match?: RegExp;
  views: ShanghaiView[];
};
function place(cover: ShanghaiView, zh: string, en: string, match: RegExp): Place {
  return { cover, title: { zh, en }, match, views: [] };
}

// The first match owns the camera. Each area ends with a wider collection
// so a new preset is immediately reachable even before it gets a cover.
export const places: Record<District, Place[]> = {
  west: [
    place('tankTulips', '油罐艺术中心', 'Tank Shanghai', /^(tank|alibabaTanks)/),
    place('alibabaCourt', '阿里巴巴滨江园区', 'Alibaba Riverside Campus', /^alibaba/),
    place('westBundDome', '西岸穹顶艺术中心', 'West Bund Dome', /^westBundDome/),
    place('westBundTheatre', '西岸大剧院', 'West Bund Grand Theatre', /^westBundTheatre/),
    place('westBundDream', '西岸梦中心', 'Gate M Dream Center', /^westBund(Gate|Dream|Dock|Waves|Factory|Silo|Wharf)/),
    place('westBundApron', '龙华机场', 'Longhua Airport', /^westBund(Air|Heli|Apron|Bend)/),
    place('westBundAI', '西岸智塔与凤巢', 'AI Tower and AI Plaza', /^westBundAI/),
    place('westBundMediaPort', '西岸传媒港', 'West Bund Media Port', /^westBundMedia/),
    place('westBundLumina', '星扬西岸中心', 'Lumina Shanghai', /^westBundLumina/),
    place('westBundRun', '滨江步道与街区', 'Waterfront and streets', /.*/),
  ],
  bund: [
    place('bundMagnoliaStreet', '北外滩白玉兰街区', 'Magnolia neighbourhood', /^bundMagnolia/),
    place('bundPeninsulaLobby', '上海半岛酒店', 'The Peninsula Shanghai', /^bundPeninsula/),
    place('bundPostBridge', '四川路桥', 'Sichuan Road Bridge', /^bundPostBridge/),
    place('bundMetropole', '锦江都城新城饭店', 'Metropolo Xin Cheng Hotel', /^bundMetropole/),
    place('bundRenaissance', '上海豫园万丽酒店', 'Renaissance Shanghai Yu Garden Hotel', /^bundRenaissance/),
    place('bundRiverHotel', '上海外滩东方美仑美奂酒店', 'MaxX by Steigenberger Shanghai on the Bund', /^bundRiverHotel/),
    place('bundSouthFifteen', '外滩华融大厦', 'Huarong Building', /^bundSouthFifteen/),
    place('bundMarinaCentre', '嘉昱大厦与建投书局', 'Jiayu Building and JIC Books', /^bundMarinaCentre/),
    place('bundMarinaTwins', '西港池东岸双楼', 'West Marina twin buildings', /^bundMarinaTwins/),
    place('bundParkland', '北外滩航海公园', 'North Bund Maritime Park', /^bundParkland/),
    place('bundBright', '光明金融大厦', 'Guangming Building', /^bundBright/),
    place('bundBanyan', '上海外滩悦榕庄', 'Banyan Tree Shanghai On The Bund', /^bundBanyan/),
    place('bundOceanHotel', '上海远洋宾馆', 'Ocean Hotel Shanghai', /^bundOceanHotel/),
    place('bundRaffles', '北外滩来福士', 'Raffles City The Bund', /^bundRaffles/),
    place('bundYesong', '耶松船厂旧址', 'Former Yesong Shipyard', /^bundYesong/),
    place('bundOcean', '远洋大厦', 'Shanghai Ocean Plaza', /^bundOcean(?!Hotel)/),
    place('bundPierWest', '北外滩登船厅', 'North Bund boarding halls', /^bundPier(West|East)/),
    place('bundShiliupuPort', '十六铺码头与游船', 'Shiliupu Cruise Terminal', /^(bundShiliupu|shiliupu|bundRiversideSouth)/),
    place('bundLanding', '国客中心亲水平台', 'Passenger wharf', /^bundLanding/),
    place('bundMarinaNorth', '太平航运大厦', 'PIL Building', /^bundMarinaNorth/),
    place('bundMarina', '国航中心西港池', 'West Marina', /^bundMarina/),
    place('bundHyatt', '上海外滩茂悦大酒店', 'Hyatt on the Bund', /^bundHyatt/),
    place('bundPost', '上海邮政总局大楼', 'Shanghai General Post Office', /^bundPost/),
    place('bundNewAsia', '上海外滩郁锦香新亚酒店', 'Golden Tulip New Asia Hotel', /^bundNewAsia/),
    place('bundPort', '国际港务大厦', 'SIPG Tower', /^bundPort/),
    place('bundTerminal', '北外滩一滴水', 'Water Drop on the North Bund', /^bundTerminal/),
    place('bundCentre', '外滩中心办公塔', 'Bund Center office tower', /^bundCentre/),
    place('bundWestin', '上海外滩中心威斯汀大饭店', 'The Westin Bund Center', /^bundWestin/),
    place('bundJiushi', '久事大厦', 'Jiushi Tower', /^bundJiushi/),
    place('waibaiduWalk', '外白渡桥', 'Waibaidu Bridge', /^(waibaidu|bundNorthEnd|bundJunction)/),
    place('whiteMagnolia', '白玉兰广场', 'White Magnolia Plaza', /^(whiteMagnolia|magnoliaMall)/),
    place('wShanghai', '上海外滩 W 酒店', 'W Shanghai The Bund', /^wShanghai/),
    place('bellagio', '上海苏宁宝丽嘉酒店', 'Bellagio Shanghai', /^bellagio/),
    place('peaceAtrium', '和平饭店', 'Fairmont Peace Hotel', /^peace/),
    place('charteredSky', '外滩十八号', 'Bund 18', /^chartered/),
    place('fenghua22', '外滩二十二号丰华大楼', 'Bund 22', /^fenghua/),
    place('bundBfc', '外滩金融中心', 'Bund Finance Center', /^bundBfc/),
    place('fosunArt', '复星艺术中心', 'Fosun Foundation', /^fosunArt/),
    place('bundStRegis', '上海外滩瑞吉酒店', 'The St. Regis on the Bund', /^bundStRegis/),
    place('bundIndigo', '上海外滩英迪格酒店', 'Hotel Indigo Shanghai on the Bund', /^bundIndigo/),
    place('powerArt', '上海当代艺术博物馆', 'Power Station of Art', /^powerArt/),
    place('regentRoom', '丽晶客房与套房', 'Regent rooms and suites', /^regent(Room|Window|View|Tea|Gull|Duvet|Minibar|BarDetails|Bath|Vanity|Dressing|Rose|Suite|Piano|Harp|PrivateDining|DrawingRoom|Master|Divan|Spa|Twin|Steam)/),
    place('regent', '海鸥丽晶酒店', 'Regent Shanghai', /^regent/),
    place('astor', '浦江饭店', 'Astor House Hotel', /^astor/),
    place('broadway', '上海大厦与海湾大厦', 'Broadway and Panorama', /^(broadway|panorama)/),
    place('consulate', '领事馆与外滩源', 'Consulates and Waitanyuan', /^(consulate|union|waitanyuan)/),
    place('suzhouQuay', '苏州河与黄浦公园', 'Suzhou Creek and Huangpu Park', /^(suzhou|quay|creek|heroes)/),
    place('redHall', '北外滩与世界会客厅', 'North Bund and Grand Halls', /^(redHall|reception|northBund)/),
    place('yuGarden', '豫园', 'Yu Garden', /^yuGarden/),
    place('bund', '外滩建筑与江景', 'Bund landmarks and river views', /.*/),
  ],
  pudong: [
    place('jhotelSky', '上海中心 J 酒店', 'J Hotel Shanghai Tower', /^jhotel/),
    place('standardChartered', '渣打银行大厦', 'Standard Chartered Tower', /^standardChartered/),
    place('jinSui', '金穗大厦', 'Jin Sui Tower', /^jinSui/),
    place('ruiYuan', '瑞苑公寓', 'Ruiyuan Apartments', /^ruiYuan/),
    place('marineTower', '中国船舶大厦', 'China Shipbuilding Tower', /^marineTower/),
    place('centuryFinance', '数智金融大厦', 'Digital Finance Tower', /^centuryFinance/),
    place('pudongFinanceRing', '陆家嘴环路北段', 'North Lujiazui Ring Road', /^pudongFinance/),
    place('pudongCenturyStreet', '陆家嘴环路南段', 'South Lujiazui Ring Road', /^pudongCentury/),
    place('shangriLobby', '浦东香格里拉', 'Pudong Shangri-La', /^(shangri|grandTower|riverWing)/),
    place('kempinskiLobby', '上海凯宾斯基大酒店', 'Grand Kempinski', /^(grandKempinski|kempinski)/),
    place('ritzLobby', '浦东丽思卡尔顿酒店', 'The Ritz-Carlton Pudong', /^ritz/),
    place('conferenceLobby', '东方滨江大酒店', 'Oriental Riverside Hotel', /^(conference|orientalHotel)/),
    place('jinmaoSuite', '上海金茂君悦大酒店', 'Grand Hyatt Shanghai', /^jinmaoSuite/),
    place('swfcSkyLobby', '上海柏悦酒店', 'Park Hyatt Shanghai', /^swfc(Suite|SkyLobby|SkyCheckIn|SkyTea|SkyWindow|SkyLifts|LivingRoom)/),
    place('worldPlaza', '世界广场', 'Shanghai World Plaza', /^worldPlaza/),
    place('expoCenter', '上海世博中心', 'Shanghai Expo Center', /^expoCenter/),
    place('huanengTower', '华能联合大厦', 'Huaneng Union Tower', /^huaneng/),
    place('worldFinance', '世界金融大厦', 'World Finance Tower', /^worldFinance/),
    place('newShanghai', '新上海国际大厦', 'New Shanghai International Tower', /^newShanghai/),
    place('merchantsTower', '招商局大厦', 'China Merchants Tower', /^merchantsTower/),
    place('infoTower', '上海信息大楼', 'Shanghai Information Tower', /^infoTower/),
    place('chinaPavilion', '中华艺术宫', 'China Art Museum', /^chinaPavilion/),
    place('expoArena', '梅赛德斯-奔驰文化中心', 'Mercedes-Benz Arena', /^expoArena/),
    place('sseTower', '上海证券大厦', 'Shanghai Stock Exchange Building', /^sseTower/),
    place('cdbTower', '国家开发银行大厦', 'China Development Bank Tower', /^cdbTower/),
    place('insuranceTower', '中国保险大厦', 'China Insurance Building', /^insuranceTower/),
    place('hangSeng', '恒生银行大厦', 'Hang Seng Bank Tower', /^hangSeng/),
    place('mandarinSuite', '上海浦东文华东方酒店', 'Mandarin Oriental Pudong', /^mandarin/),
    place('regentPudong', '上海浦东丽晶酒店', 'Regent Shanghai Pudong', /^(regentPudong|pudongRegent)/),
    place('qiantanWaldorf', '上海前滩华尔道夫酒店', 'Waldorf Astoria Qiantan', /^qiantanWaldorf/),
    place('pearl', '东方明珠与滨江公园', 'Oriental Pearl and park', /^(pearl|oceanAquarium|aquarium)/),
    place('shanghaiTower', '上海中心', 'Shanghai Tower', /^(tower|shanghai(?!Arch|Star))/),
    place('jinmao', '金茂大厦', 'Jin Mao Tower', /^jinmao/),
    place('swfc', '上海环球金融中心', 'World Financial Center', /^swfc/),
    place('centralGreen', '陆家嘴中心绿地', 'Central Green', /^(centralGreen|sailCanopy|oasis|bronzeBulls|coffeeCube|wuMemorial|chenCourtyard|yingchuan|dongcheng|dbs|fenghe|lujiazuiWest)/),
    place('ifc', '国金中心与商圈', 'IFC and shopping district', /^(ifc|flair|applePudong|superBrand|clockPlaza|wanxiang|pudongCustoms|shangri|grandTower|orientalHotel|conference)/),
    place('museumPudong', '浦东美术馆与沿江步道', 'Museum of Art and promenade', /^(museum|fudu|coffeePavilion|pierLounge|shanghaiStar|starDeck|shipyard|taitong|youlong|dongchang|starOfPu|noahs|aurora)/),
    place('pudongNorth', '陆家嘴北岸', 'North Lujiazui', /^(pudongNorth|foxconn|infoCenter|xingzhan|grandKempinski|kempinski|merchants|twinStar|mandarin|northWindow)/),
    place('tomson', '汤臣一品与沿江住宅', 'Tomson and riverside residences', /^(tomson|skylineMansion|mansion|ocean|yanlord|fortune|shanghaiArch|arch|qingxinLake)/),
    place('shimaoRiver', '世茂滨江花园', 'Shimao Riviera', /^shimao/),
    place('artMuseum', '老白渡与杨家渡', 'Laobaidu and Yangjiadu', /^(art|coal|laobaidu|yangjiadu|liangyou|willow|lookout|weifang|eastGarden|binjiangLight|lantern)/),
    place('yangpu', '跨江大桥与前滩', 'Bridges and Qiantan', /^(nanpu|lupu|yangpu|xupu|qiantan)/),
    place('bocTower', '金融区与办公楼', 'Financial district', /^(boc|bea|citi|mirae|comac|taiping|brics|pingAn|bos|bank|azia|golden|oneLujiazui|jasper|port|gala|baibu|pufa|cfic|plaza|icbc|chinaLife|ruiming|uob|minsheng|huaxia)/),
    place('lujiazui', '陆家嘴与黄浦江全景', 'Lujiazui and Huangpu panoramas', /.*/),
  ],
};

export const keys = Object.keys(SHANGHAI_VIEWS) as ShanghaiView[];
export const placeForView = new Map<ShanghaiView, Place>();
// Explicit membership takes precedence over the broad legacy prefixes.
// A single building can have separate entrances for the lobby and upper floors.
for (const entry of riverfront) {
  const area = entry.district as District;
  const views = entry.views.filter((key): key is ShanghaiView => Object.hasOwn(SHANGHAI_VIEWS, key));
  if (!views.length) continue;
  const group: Place = {
    cover: views.find(key => key === entry.cover) ?? views[0],
    title: { zh: entry.zh, en: entry.en },
    views,
  };
  places[area].splice(places[area].length - 1, 0, group);
  for (const key of views) {
    riverDistrict.set(key, area);
    placeForView.set(key, group);
  }
}
for (const key of keys) {
  if (placeForView.has(key)) continue;
  const group = places[district(key)].find(group => group.match?.test(key))!;
  group.views.push(key);
  placeForView.set(key, group);
}
export const districts = Object.keys(places) as District[];
