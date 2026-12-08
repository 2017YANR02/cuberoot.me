import { teacherWidgetSource, type TeacherProfileCustomBlock } from '@cuberoot/shared/platform';
import type { EmbedAutomaticTitles } from './teacher-embed-input';

export type EmbedPlace = { name: string; coordinates: readonly [number, number]; detail?: string };

// Approximate city centers for immediate results. Specific addresses come from OpenStreetMap search.
const cities: readonly (readonly [string, string, number, number])[] = [
  ['北京', 'Beijing', 39.9042, 116.4074], ['上海', 'Shanghai', 31.2304, 121.4737],
  ['广州', 'Guangzhou', 23.1291, 113.2644], ['深圳', 'Shenzhen', 22.5431, 114.0579],
  ['杭州', 'Hangzhou', 30.2741, 120.1551], ['成都', 'Chengdu', 30.5728, 104.0668],
  ['重庆', 'Chongqing', 29.563, 106.5516], ['南京', 'Nanjing', 32.0603, 118.7969],
  ['武汉', 'Wuhan', 30.5928, 114.3055], ['西安', 'Xi’an', 34.3416, 108.9398],
  ['长沙', 'Changsha', 28.2282, 112.9388], ['郑州', 'Zhengzhou', 34.7466, 113.6254],
  ['天津', 'Tianjin', 39.0842, 117.201], ['苏州', 'Suzhou', 31.2989, 120.5853],
  ['青岛', 'Qingdao', 36.0671, 120.3826], ['宁波', 'Ningbo', 29.8683, 121.544],
  ['厦门', 'Xiamen', 24.4798, 118.0894], ['福州', 'Fuzhou', 26.0745, 119.2965],
  ['济南', 'Jinan', 36.6512, 117.1201], ['合肥', 'Hefei', 31.8206, 117.2272],
  ['南昌', 'Nanchang', 28.682, 115.8582], ['昆明', 'Kunming', 25.0389, 102.7183],
  ['贵阳', 'Guiyang', 26.647, 106.6302], ['南宁', 'Nanning', 22.817, 108.3665],
  ['海口', 'Haikou', 20.044, 110.1999], ['石家庄', 'Shijiazhuang', 38.0428, 114.5149],
  ['太原', 'Taiyuan', 37.8706, 112.5489], ['沈阳', 'Shenyang', 41.8057, 123.4315],
  ['大连', 'Dalian', 38.914, 121.6147], ['长春', 'Changchun', 43.8171, 125.3235],
  ['哈尔滨', 'Harbin', 45.8038, 126.535], ['呼和浩特', 'Hohhot', 40.8426, 111.7492],
  ['兰州', 'Lanzhou', 36.0611, 103.8343], ['西宁', 'Xining', 36.6171, 101.7782],
  ['银川', 'Yinchuan', 38.4872, 106.2309], ['乌鲁木齐', 'Ürümqi', 43.8256, 87.6168],
  ['拉萨', 'Lhasa', 29.652, 91.1721], ['香港', 'Hong Kong', 22.3193, 114.1694],
  ['澳门', 'Macau', 22.1987, 113.5439], ['台北', 'Taipei', 25.033, 121.5654],
  ['东京', 'Tokyo', 35.6762, 139.6503], ['大阪', 'Osaka', 34.6937, 135.5023],
  ['首尔', 'Seoul', 37.5665, 126.978], ['新加坡', 'Singapore', 1.3521, 103.8198],
  ['曼谷', 'Bangkok', 13.7563, 100.5018], ['吉隆坡', 'Kuala Lumpur', 3.139, 101.6869],
  ['悉尼', 'Sydney', -33.8688, 151.2093], ['伦敦', 'London', 51.5072, -.1276],
  ['巴黎', 'Paris', 48.8566, 2.3522], ['柏林', 'Berlin', 52.52, 13.405],
  ['纽约', 'New York', 40.7128, -74.006], ['洛杉矶', 'Los Angeles', 34.0522, -118.2437],
  ['旧金山', 'San Francisco', 37.7749, -122.4194], ['多伦多', 'Toronto', 43.6532, -79.3832],
];

function cityKey(text: string) {
  return text.normalize('NFKD').toLowerCase().replace(/[\p{M}’'\s]/gu, '').replace(/市$/, '');
}

export function localEmbedPlaces(query: string, language: 'zh' | 'en', exact = false): EmbedPlace[] {
  const term = cityKey(query.trim());
  const matches = (name: string) => exact ? cityKey(name) === term : cityKey(name).includes(term);
  if (!term) return [];
  return cities.filter(([zh, en]) => matches(zh) || matches(en)).slice(0, 5)
    .map(([zh, en, lat, lon]) => ({ name: language === 'zh' ? zh : en, coordinates: [lat, lon] }));
}

const placeCache = new Map<string, EmbedPlace[]>();

export async function searchEmbedPlaces(query: string, language: 'zh' | 'en', signal: AbortSignal): Promise<EmbedPlace[]> {
  const key = `${language}:${query.toLowerCase()}`;
  const cached = placeCache.get(key);
  if (cached) return cached;
  const params = new URLSearchParams({ q: query, limit: '5' });
  if (language === 'en') params.set('lang', 'en');
  const response = await fetch(`https://photon.komoot.io/api/?${params}`, { signal, credentials: 'omit' });
  if (!response.ok) return [];
  const { features } = await response.json() as {
    features?: { properties?: { name?: string; city?: string; state?: string; country?: string }; geometry?: { coordinates?: [number, number] } }[];
  };
  const results = (features ?? []).flatMap(({ geometry, properties }) => {
    const [lon, lat] = geometry?.coordinates ?? [];
    if (!properties?.name || typeof lat !== 'number' || typeof lon !== 'number' || !teacherWidgetSource(`${lat}, ${lon}`)) return [];
    const { name, city, state, country } = properties;
    const detail = [...new Set([city, state, country].filter(value => value && value !== name))].join(', ');
    return [{ name, detail, coordinates: [lat, lon] as const }];
  });
  if (placeCache.size >= 50) placeCache.delete(placeCache.keys().next().value!);
  placeCache.set(key, results);
  return results;
}

function sameCityCoordinates(first: readonly [number, number], second: readonly [number, number]) {
  return Math.abs(first[0] - second[0]) < .001 && Math.abs(first[1] - second[1]) < .001;
}

export function localEmbedCityName(coordinates: readonly [number, number], language: 'zh' | 'en') {
  const city = cities.find(([, , lat, lon]) => sameCityCoordinates([lat, lon], coordinates));
  return city?.[language === 'zh' ? 0 : 1];
}

export function savedMapTitles(block: TeacherProfileCustomBlock): EmbedAutomaticTitles {
  const source = teacherWidgetSource(block.source ?? '');
  if (source?.type !== 'map') return {};
  const titles: EmbedAutomaticTitles = {};
  for (const [language, key] of [['zh', 'titleZh'], ['en', 'titleEn']] as const) {
    const title = block[key];
    if (localEmbedPlaces(title, language, true).some(place =>
      sameCityCoordinates(place.coordinates, source.coordinates))) titles[key] = title;
  }
  return titles;
}
