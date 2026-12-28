export type AtlasRegionId =
  | 'world' | 'eastAsia' | 'yellowSea' | 'haizhouBay' | 'liandao'
  | 'xuhuiTanks' | 'xuhuiAirfield' | 'puxiRiverfront' | 'northBund'
  | 'magnolia' | 'pudongRiverfront' | 'lujiazui';

export type AtlasBounds = readonly [west: number, south: number, east: number, north: number];

export type AtlasRegion = {
  id: AtlasRegionId;
  kind: 'region' | 'scene';
  bounds: AtlasBounds;
  source: 'earth' | 'asia' | 'bay' | 'coast' | 'liandao' | 'space';
  label: { zh: string; en: string };
  detail: { zh: string; en: string };
  focus: readonly [longitude: number, latitude: number];
  zoom: number;
  sceneId?: string;
  status?: 'inProgress' | 'complete' | 'review';
};

// Keep these extents in sync with the image sources in globe.ts. They are
// geographic metadata for overlays and agents, not a second map projection.
export const atlasRegions: readonly AtlasRegion[] = [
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
    focus: [119.42843, 34.77575], zoom: 14.65,
  },
  // These are the real Shanghai scene blocks already represented by the
  // local Space assets. Their scene IDs are the handoff point for opening the
  // corresponding three-dimensional view from the atlas.
  {
    id: 'xuhuiTanks', kind: 'scene', bounds: [121.444, 31.157, 121.458, 31.171], source: 'space',
    label: { zh: '徐汇滨江油罐', en: 'Xuhui tank meadow' }, detail: { zh: '油罐、花坡与亲水平台', en: 'Tanks, meadow and river platforms' },
    focus: [121.451, 31.164], zoom: 15.4, sceneId: 'tankMeadow', status: 'complete',
  },
  {
    id: 'xuhuiAirfield', kind: 'scene', bounds: [121.449, 31.170, 121.466, 31.183], source: 'space',
    label: { zh: '徐汇滨江机场跑道', en: 'Xuhui airfield' }, detail: { zh: '塔楼、跑道与机场步道', en: 'Tower, runway and airfield walk' },
    focus: [121.457, 31.177], zoom: 15.1, sceneId: 'xuhui', status: 'complete',
  },
  {
    id: 'puxiRiverfront', kind: 'scene', bounds: [121.455, 31.190, 121.482, 31.218], source: 'space',
    label: { zh: '浦西滨江', en: 'Puxi riverfront' }, detail: { zh: '西岸道路、绿化与岸线建筑', en: 'West-bank streets, planting and façades' },
    focus: [121.469, 31.204], zoom: 14.6, sceneId: 'westBundRun', status: 'complete',
  },
  {
    id: 'northBund', kind: 'scene', bounds: [121.478, 31.238, 121.505, 31.270], source: 'space',
    label: { zh: '北外滩', en: 'North Bund' }, detail: { zh: '白玉兰、码头与航运建筑', en: 'Magnolia, piers and shipping buildings' },
    focus: [121.493, 31.253], zoom: 14.7, sceneId: 'bundNorthEnd', status: 'complete',
  },
  {
    id: 'magnolia', kind: 'scene', bounds: [121.490, 31.247, 121.501, 31.258], source: 'space',
    label: { zh: '白玉兰广场', en: 'White Magnolia Plaza' }, detail: { zh: '裙房、塔楼与江岸机位', en: 'Podium, tower and river cameras' },
    focus: [121.496, 31.253], zoom: 16.1, sceneId: 'whiteMagnolia', status: 'complete',
  },
  {
    id: 'pudongRiverfront', kind: 'scene', bounds: [121.500, 31.205, 121.532, 31.242], source: 'space',
    label: { zh: '浦东滨江', en: 'Pudong riverfront' }, detail: { zh: '浦东岸线、酒店与高层建筑', en: 'Pudong riverfront, hotels and towers' },
    focus: [121.517, 31.224], zoom: 14.3, sceneId: 'alibabaRiverside', status: 'complete',
  },
  {
    id: 'lujiazui', kind: 'scene', bounds: [121.490, 31.220, 121.525, 31.255], source: 'space',
    label: { zh: '陆家嘴', en: 'Lujiazui' }, detail: { zh: '陆家嘴塔楼与沿江天际线', en: 'Lujiazui towers and skyline' },
    focus: [121.506, 31.240], zoom: 15.2, sceneId: 'tankSkyline', status: 'complete',
  },
] as const;

function contains(bounds: AtlasBounds, longitude: number, latitude: number) {
  return longitude >= bounds[0] && longitude <= bounds[2] &&
    latitude >= bounds[1] && latitude <= bounds[3];
}

function area(bounds: AtlasBounds) {
  return Math.max(0, bounds[2] - bounds[0]) * Math.max(0, bounds[3] - bounds[1]);
}

function focusDistance(region: AtlasRegion, longitude: number, latitude: number) {
  const dLongitude = region.focus[0] - longitude;
  const dLatitude = region.focus[1] - latitude;
  return dLongitude * dLongitude + dLatitude * dLatitude;
}

// Return the most specific known region. The world fallback keeps callers
// total when a map camera is outside the local imagery.
export function atlasRegionAt(longitude: number, latitude: number): AtlasRegionId {
  const matches = atlasRegions.filter(item => item.id !== 'world' && contains(item.bounds, longitude, latitude));
  const scenes = matches.filter(item => item.kind === 'scene');
  // Shanghai scene bounds intentionally overlap at the river and skyline.
  // When several scene blocks contain a point, the nearest declared focus is
  // the stable reverse lookup that agrees with the marker the user selected.
  const region = (scenes.length ? scenes : matches)
    .sort((a, b) => focusDistance(a, longitude, latitude) - focusDistance(b, longitude, latitude)
      || area(a.bounds) - area(b.bounds))[0];
  return region?.id ?? 'world';
}

export function atlasRegion(id: AtlasRegionId) {
  return atlasRegions.find(item => item.id === id) ?? atlasRegions[0];
}
