import { SHANGHAI_VIEWS, type ShanghaiView } from './space-shanghai';

export type District = 'west' | 'bund' | 'pudong';
export const areaNames = {
  west: { zh: '徐汇滨江', en: 'Xuhui' },
  bund: { zh: '外滩', en: 'Bund' },
  pudong: { zh: '浦东', en: 'Pudong' },
} as const;

export function district(key: ShanghaiView): District {
  if (/^(alibaba|tank|westBund|xuhui|xujiahui)/.test(key)) return 'west';
  if (SHANGHAI_VIEWS[key].tour === 'waibaidu' ||
      /^(northBund|bund|waibaidu|peace|hsbc|customs|commercialBank|westTunnel)/.test(key)) return 'bund';
  return 'pudong';
}

type Place = {
  cover: ShanghaiView;
  title: { zh: string; en: string };
  match: RegExp;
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
    place('westBundDream', '西岸梦中心', 'Gate M Dream Center', /^westBund(Gate|Dream|Dock|Waves)/),
    place('westBundApron', '龙华机场', 'Longhua Airport', /^westBund(Air|Heli|Apron|Bend)/),
    place('westBundAI', '西岸智塔与凤巢', 'AI Tower and AI Plaza', /^westBundAI/),
    place('westBundMediaStair', '西岸传媒港', 'West Bund Media Port', /^westBundMedia/),
    place('westBundLumina', '星扬西岸中心', 'Lumina Shanghai', /^westBundLumina/),
    place('westBundRun', '滨江步道与街区', 'Waterfront and streets', /.*/),
  ],
  bund: [
    place('waibaiduWalk', '外白渡桥', 'Waibaidu Bridge', /^(waibaidu|bundNorthEnd|bundJunction)/),
    place('regentRoom', '丽晶客房与套房', 'Regent rooms and suites', /^regent(Room|Window|View|Tea|Gull|Duvet|Minibar|BarDetails|Bath|Vanity|Dressing|Rose|Suite|Piano|Harp|PrivateDining|DrawingRoom|Master|Divan|Spa|Twin|Steam)/),
    place('regent', '海鸥丽晶酒店', 'Regent Shanghai', /^regent/),
    place('astor', '浦江饭店', 'Astor House Hotel', /^astor/),
    place('broadway', '上海大厦与海湾大厦', 'Broadway and Panorama', /^(broadway|panorama)/),
    place('consulate', '领事馆与外滩源', 'Consulates and Waitanyuan', /^(consulate|union|waitanyuan)/),
    place('suzhouQuay', '苏州河与黄浦公园', 'Suzhou Creek and Huangpu Park', /^(suzhou|quay|creek|heroes)/),
    place('redHall', '北外滩与世界会客厅', 'North Bund and Grand Halls', /^(redHall|reception|northBund)/),
    place('bund', '外滩建筑与江景', 'Bund landmarks and river views', /.*/),
  ],
  pudong: [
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
for (const key of keys) {
  places[district(key)].find(group => group.match.test(key))!.views.push(key);
}
export const districts = Object.keys(places) as District[];
export const groupCovers = new Set(districts.flatMap(area => places[area].map(group => group.cover)));
