// Only layout.tsx (a server component) reads the full camera catalogue. The
// map receives the projected destinations, not the city renderer or its JSON.
import cameras from '../space-shanghai-cameras.json';
import type { ShanghaiView } from '../space-shanghai';
import { regionAt } from './map-regions';
import pier from './liandao.json';
import { geographic } from './coordinates';

export type AtlasBounds = readonly [west: number, south: number, east: number, north: number];
export type AtlasFocus = readonly [longitude: number, latitude: number];
type Text = { zh: string; en: string };
type Region = { id: string; label: Text; detail: Text; bounds: AtlasBounds; focus: AtlasFocus; zoom: number };

const areas = [
  {
    id: 'world', kind: 'region', bounds: [-180, -85.051129, 180, 85.051129], source: 'earth',
    label: { zh: '世界', en: 'World' }, detail: { zh: '全球概览', en: 'Global overview' },
    focus: [104.5, 34.5], zoom: 1.7,
  },
  {
    id: 'eastAsia', kind: 'region', bounds: [90, 11.178402, 146.25, 55.776573], source: 'asia',
    label: { zh: '东亚', en: 'East Asia' }, detail: { zh: '东亚区域影像', en: 'East Asia imagery' },
    focus: [118.5, 34.5], zoom: 5.6,
  },
  {
    id: 'yellowSea', kind: 'region', bounds: [116.71875, 33.137551, 122.34375, 36.597889], source: 'bay',
    label: { zh: '黄海', en: 'Yellow Sea' }, detail: { zh: '黄海区域影像', en: 'Yellow Sea imagery' },
    focus: [119.43, 34.78], zoom: 8.4,
  },
  {
    id: 'haizhouBay', kind: 'region', bounds: [118.979272234, 34.405992113, 119.877587518, 35.143857285], source: 'coast',
    label: { zh: '黄海沿岸', en: 'Yellow Sea coast' }, detail: { zh: '连云港沿岸影像', en: 'Lianyungang coast imagery' },
    focus: [119.43, 34.78], zoom: 10.6,
  },
  {
    id: 'liandao', kind: 'region', bounds: [119.316140465, 34.68346448, 119.540719286, 34.867931392], source: 'liandao',
    label: { zh: '连岛', en: 'Liandao' }, detail: { zh: '渔港与灯塔', en: 'Harbour and lighthouse' },
    focus: [pier.lon, pier.lat], zoom: 14.65,
  },
] as const satisfies readonly (Region & {kind: 'region'; source: string})[];

// Bounds describe the neighbourhood used for the map label, not a collision
// boundary or a second copy of the streaming manifest.
function scene<const Id extends string>(id: Id, sceneId: ShanghaiView, label: Text, zoom: number,
  radius: number, anchor: 'camera' | 'target' = 'camera') {
  const view = cameras[sceneId];
  const [x, , z] = view[anchor];
  const bounds: AtlasBounds = [...geographic(x - radius, z + radius), ...geographic(x + radius, z - radius)];
  return {
    id, kind: 'scene' as const, source: 'space' as const, status: 'complete' as const,
    sceneId, anchor, focus: geographic(x, z), bounds, zoom, label,
    detail: { zh: view.zh, en: view.en },
  };
}

// Pin street views at the photographer's feet. Two portraits look across the
// river, so pin those at the actual landmark instead of the distant lens.
export const atlasScenes = [
  scene('northBund', 'bundLanding', { zh: '北外滩', en: 'North Bund' }, 15.8, 460),
  scene('magnolia', 'whiteMagnolia', { zh: '白玉兰广场', en: 'White Magnolia Plaza' }, 16, 180, 'target'),
  scene('bund', 'bundNewsFront', { zh: '外滩', en: 'The Bund' }, 14.8, 520),
  scene('lujiazui', 'lujiazui', { zh: '陆家嘴', en: 'Lujiazui' }, 14.6, 860, 'target'),
  scene('pudongRiverfront', 'lujiazuiWaterfrontWalk', { zh: '浦东滨江', en: 'Pudong riverfront' }, 15.3, 510),
  scene('yuGarden', 'yuGardenLake', { zh: '豫园', en: 'Yu Garden' }, 15.8, 230),
  scene('jingan', 'jinganTempleGate', { zh: '静安寺', en: "Jing'an Temple" }, 15.8, 190),
  scene('shiliupu', 'shiliupuQuayView', { zh: '十六铺', en: 'Shiliupu' }, 15.2, 230, 'target'),
  scene('dongjiadu', 'bundDongjiaduRiver', { zh: '董家渡', en: 'Dongjiadu' }, 15.2, 530, 'target'),
  scene('bansongyuan', 'powerArtBend', { zh: '半淞园', en: 'Bansongyuan' }, 15.2, 430, 'target'),
  scene('jiangnan', 'bundJiangnanDock', { zh: '江南船坞', en: 'Jiangnan Docks' }, 15.2, 490, 'target'),
  scene('laobaidu', 'laobaiduQuayView', { zh: '老白渡', en: 'Laobaidu' }, 15.2, 410, 'target'),
  scene('tangqiao', 'tangqiaoEmbankment', { zh: '塘桥滨江', en: 'Tangqiao' }, 15.2, 405, 'target'),
  scene('nanmatou', 'nanmatouSkyline', { zh: '南码头', en: 'Nanmatou' }, 15.2, 500, 'target'),
  scene('huabin', 'huabinGarden', { zh: '华滨家园', en: 'Huabin Jiayuan' }, 16.2, 155, 'target'),
  scene('expo', 'expoExhibitionNorth', { zh: '世博园区', en: 'Expo district' }, 14.7, 750),
  scene('houtan', 'bankAH02', { zh: '后滩公园', en: 'Houtan Park' }, 15.3, 460),
  scene('qiantan', 'qiantanRiverfront', { zh: '前滩', en: 'Qiantan' }, 15.4, 500),
  scene('xuhuiAirfield', 'westBundAirTower', { zh: '龙华机场', en: 'Longhua Airport' }, 16.7, 125),
  scene('puxiRiverfront', 'westBundRun', { zh: '浦西滨江', en: 'West Bund waterfront' }, 16.7, 100),
  scene('xuhuiTanks', 'tankMeadow', { zh: '油罐艺术中心', en: 'Tank Shanghai' }, 16.7, 125),
  scene('alibaba', 'alibabaCourt', { zh: '阿里巴巴滨江园区', en: 'Alibaba Riverside Campus' }, 16.7, 105),
  scene('westBundDream', 'westBundDreamWalk', { zh: '西岸梦中心', en: 'Gate M Dream Center' }, 16, 190),
  scene('westBundMediaPort', 'westBundMediaSteps', { zh: '西岸传媒港', en: 'West Bund Media Port' }, 15.8, 240),
] as const;

const west = Math.min(...atlasScenes.map(s => s.bounds[0]));
const south = Math.min(...atlasScenes.map(s => s.bounds[1]));
const east = Math.max(...atlasScenes.map(s => s.bounds[2]));
const north = Math.max(...atlasScenes.map(s => s.bounds[3]));
const shanghai = {
  id: 'shanghai', kind: 'region', source: 'space', bounds: [west, south, east, north],
  label: { zh: '上海', en: 'Shanghai' }, detail: { zh: '黄浦江两岸', en: 'Huangpu riverfront' },
  focus: [(west + east) / 2, (south + north) / 2], zoom: 11.25,
} as const;
export const atlasRegions = [...areas, shanghai, ...atlasScenes] as const;
export type AtlasScene = typeof atlasScenes[number];
export type AtlasRegion = typeof atlasRegions[number];
export type AtlasRegionId = AtlasRegion['id'];

export function atlasRegionAt(longitude: number, latitude: number): AtlasRegionId {
  return regionAt(atlasRegions, longitude, latitude).id;
}

export function atlasRegion(id: AtlasRegionId) {
  return atlasRegions.find(item => item.id === id) ?? atlasRegions[0];
}

// Text-only index for the review list, never a second set of map coordinates.
export function atlasSiteIndex() {
  return atlasScenes.map(({ id, sceneId, label }) => ({ id, sceneId, name: label.zh }));
}
