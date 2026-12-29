import { isRoadVehicle } from './space-travel-modes';
import records from './space-shanghai-landmarks.json';
import { walkTours } from './space-bund-trails';
import type { SpacePlayerSnapshot } from './space-save';
import { SHANGHAI_VIEWS, type ShanghaiView } from './space-shanghai';
import { district, placeForView, places } from './space-shanghai-places';
import { featuredStarts, highlights } from './space-shanghai-landmarks-featured';

export type LandmarkDistrict = 'west' | 'bund' | 'pudong';
export type LandmarkMode = 'district' | 'landmark' | 'entrance' | 'walk' | 'interior';
export type LandmarkSourceStatus = 'place-directory' | 'camera-preset' | 'district-directory';

export type ShanghaiLandmark = {
  id: string;
  sceneId: string;
  cameraId: ShanghaiView;
  district: LandmarkDistrict;
  mode: LandmarkMode;
  label: { zh: string; en: string };
  placeId?: string;
  placeLabel?: { zh: string; en: string };
  sourceStatus: LandmarkSourceStatus;
};

export const shanghaiRoutes: { title: ShanghaiLandmark['label']; stops: ShanghaiView[] }[] = [
  { title: { zh: '外白渡桥到外滩', en: 'Waibaidu Bridge to the Bund' },
    stops: ['suzhouQuay','regentDoor','astorGate','waibaiduWalk','bundWaterfront','peaceAtrium','bundPanorama'] },
  { title: { zh: '北外滩码头', en: 'North Bund docks' },
    stops: ['whiteMagnoliaStreet','whiteMagnoliaStage','bundLanding','bundMarina','bundQinFerry','bundYangpuDock'] },
  { title: { zh: '船厂 1862', en: 'Shipyard 1862' },
    stops: ['shipyardBridge','bundEastMarinaAcross','mifaSign','mifaHall','mifaHallRiver','lujiazuiWaterfrontWalk'] },
  { title: { zh: '陆家嘴天际线', en: 'Lujiazui skyline' },
    stops: ['pearl','jinmao','swfc','shanghaiTower','shanghaiDeck'] },
  { title: { zh: '徐汇西岸', en: 'West Bund' },
    stops: ['westBundMuseum','tankMeadow','westBundRun','westBundTheatreEntry','westBundDreamWalk'] },
  { title: { zh: '前滩滨江', en: 'Qiantan waterfront' },
    stops: ['qiantanRiverfront','qiantanFriendshipHall','orientalSports','qiantanTaikooStone'] },
  { title: { zh: '黄浦江上的桥', en: 'Bridges of the Huangpu' }, stops: ['yangpu','nanpu','lupu','xupu'] },
];

const byCamera = new Map<string, ShanghaiLandmark>();
for (const record of records as ShanghaiLandmark[]) {
  if (Object.hasOwn(SHANGHAI_VIEWS, record.cameraId)) byCamera.set(record.cameraId, record);
}
// Keep newly added building covers and every route stop discoverable, even
// before their entrances and room details have been catalogued.
const tourStarts = new Set<ShanghaiView>(walkTours.map(tour => tour.key));
const covers: ShanghaiView[] = ['northBund', ...highlights, ...featuredStarts, ...tourStarts,
  ...Object.values(places).flat().map(place => place.cover), ...shanghaiRoutes.flatMap(route => route.stops)];
for (const cameraId of covers) {
  if (byCamera.has(cameraId) || !Object.hasOwn(SHANGHAI_VIEWS, cameraId)) continue;
  const { zh, en, inside } = SHANGHAI_VIEWS[cameraId];
  const place = placeForView.get(cameraId);
  const sceneId = place?.cover ?? cameraId;
  byCamera.set(cameraId, {
    id: sceneId + ':' + cameraId, sceneId, cameraId, district: district(cameraId),
    mode: inside ? 'interior' : tourStarts.has(cameraId) ? 'walk' : 'landmark', label: { zh, en }, placeId: place?.cover,
    placeLabel: place?.title, sourceStatus: place ? 'place-directory' : 'camera-preset',
  });
}

export const shanghaiLandmarks: readonly ShanghaiLandmark[] = [...byCamera.values()];
const byId = new Map(shanghaiLandmarks.map(record => [record.id, record]));

export function landmarkById(id: string) {
  return byId.get(id);
}

export function landmarkForCamera(cameraId: string) {
  return byCamera.get(cameraId);
}

export function landmarksForDistrict(district: LandmarkDistrict) {
  return shanghaiLandmarks.filter(record => record.district === district);
}

/** The target remains fixed in orbit after a flight, including the wider
 * mobile framing. Photos can return to any preset, even outside the POIs. */
export function arrivedCamera(player: SpacePlayerSnapshot) {
  if (player.navigation !== 'orbit' || !Object.hasOwn(SHANGHAI_VIEWS, player.view)) return;
  const key = player.view as ShanghaiView;
  const { target } = SHANGHAI_VIEWS[key];
  return target.every((value, i) => Math.abs(player.target[i] - value) < .1) ? key : undefined;
}

/** In free travel the last selected view is stale. Compare real eye positions
 * in metres, rejecting other floors before checking horizontal proximity. */
export function landmarkAt(player: SpacePlayerSnapshot, origin?: {x:number; y?:number; z:number}) {
  if (player.navigation === 'orbit') {
    const key = arrivedCamera(player);
    return key && byCamera.get(key);
  }
  // In chase view use the vehicle on the street, with the same eye height
  // as a pedestrian. The camera itself may be on the other side of a wall.
  const x = origin?.x ?? player.position[0], z = origin?.z ?? player.position[2];
  const y = origin?.y === undefined ? player.position[1] : origin.y + 1.65;
  const vehicle = isRoadVehicle(player.navigation) || player.navigation === 'ship';
  let nearest: ShanghaiLandmark | undefined;
  let distance = Infinity;
  for (const landmark of shanghaiLandmarks) {
    const { camera, inside } = SHANGHAI_VIEWS[landmark.cameraId];
    if (vehicle && (inside || landmark.mode === 'interior')) continue;
    const dy = y - camera[1];
    if (Math.abs(dy) > 1.8) continue;
    const d = (x-camera[0])**2 + (z-camera[2])**2 + dy**2;
    if (d > (inside ? 2.5 : 6)**2) continue;
    if (d < distance || (d === distance && player.view === landmark.cameraId)) {
      nearest = landmark;
      distance = d;
    }
  }
  return nearest;
}

function normalize(value: string) {
  return value.normalize('NFKC').toLowerCase().replace(/[\s'-]/g, '');
}

/** Search labels and camera IDs without changing the underlying POI records. */
export function discoverShanghaiLandmarks(query: string, district?: LandmarkDistrict) {
  const needle = normalize(query.trim());
  if (!needle) return [] as ShanghaiLandmark[];
  return shanghaiLandmarks.filter(record => {
    if (district && record.district !== district) return false;
    return [record.id, record.sceneId, record.cameraId, record.label.zh, record.label.en,
      record.placeLabel?.zh ?? '', record.placeLabel?.en ?? ''].some(value => normalize(value).includes(needle));
  });
}
