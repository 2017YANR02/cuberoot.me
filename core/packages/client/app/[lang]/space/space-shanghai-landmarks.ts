import records from './space-shanghai-landmarks.json';

export type LandmarkDistrict = 'west' | 'bund' | 'pudong';
export type LandmarkMode = 'district' | 'landmark' | 'entrance' | 'walk' | 'interior';
export type LandmarkSourceStatus = 'place-directory' | 'camera-preset' | 'district-directory';

export type ShanghaiLandmark = {
  id: string;
  sceneId: string;
  cameraId: string;
  district: LandmarkDistrict;
  mode: LandmarkMode;
  label: { zh: string; en: string };
  placeId?: string;
  placeLabel?: { zh: string; en: string };
  sourceStatus: LandmarkSourceStatus;
};

/** Read-only POI records for the Shanghai scene. The camera preset remains the source of geometry. */
export const shanghaiLandmarks = records as readonly ShanghaiLandmark[];

const byId = new Map(shanghaiLandmarks.map(record => [record.id, record]));
const byCamera = new Map(shanghaiLandmarks.map(record => [record.cameraId, record]));

export function landmarkById(id: string) {
  return byId.get(id);
}

export function landmarkForCamera(cameraId: string) {
  return byCamera.get(cameraId);
}

export function landmarksForDistrict(district: LandmarkDistrict) {
  return shanghaiLandmarks.filter(record => record.district === district);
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
