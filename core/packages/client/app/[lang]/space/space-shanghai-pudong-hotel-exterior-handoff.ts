/**
 * Standalone handoff data for the Pudong riverside hotel exterior pass.
 *
 * This file is intentionally not imported by the scene registry. It gives a
 * film or review loader one source of truth for the existing hotel roots,
 * their additive entrance and riverside platform modules, and useful cameras.
 * The formal Shanghai scene remains the authoritative geometry source.
 */

export type PudongHotelExteriorHandoff = {
  key: string;
  nameZh: string;
  nameEn: string;
  anchor: readonly [number, number];
  footprints: readonly (number | string)[];
  existingModules: readonly string[];
  entranceCameras: readonly string[];
  riverCameras: readonly string[];
  loadPolicy: 'reuse-formal-scene' | 'load-increment-when-missing';
  notes: string;
};

/**
 * Existing formal roots and reviewed additive modules. The Mandarin root is
 * already complete in the current Blender GLB, so an increment must never
 * instantiate another hotel body or another garden slab.
 */
export const pudongHotelExteriorHandoff: readonly PudongHotelExteriorHandoff[] = [
  {
    key: 'mandarin',
    nameZh: '浦东文华东方酒店',
    nameEn: 'Mandarin Oriental Pudong',
    anchor: [399.7, 876],
    footprints: ['relation/12898502', 'way/965030432'],
    existingModules: [
      'northSites.mandarin',
      'mandarinEntry',
      'mandarinFinish',
      'mandarinExteriorDetail',
      'mandarinEdge',
      'mandarinGardenDetails',
      'mandarinLightingRig',
    ],
    entranceCameras: ['mandarinWaterWall', 'mandarinEntry', 'mandarinDoor', 'mandarinBell'],
    riverCameras: ['mandarinGardenPatio', 'mandarinGardenPath', 'mandarinQuaySteps', 'mandarinBridgeSeats', 'mandarinRiverGrove'],
    loadPolicy: 'reuse-formal-scene',
    notes: 'Reuse the formal mandarin and mandarinGarden roots. Do not append a second podium or garden slab.',
  },
  {
    key: 'shangrila',
    nameZh: '浦东香格里拉酒店',
    nameEn: 'Pudong Shangri-La',
    anchor: [-456.75, 1754.25],
    footprints: ['way/281580982', 'way/281583582'],
    existingModules: ['riverWing', 'hotelPodium', 'shangrilaEdge', 'riverWingRoofReturns'],
    entranceCameras: ['shangriLobbyDoor'],
    riverCameras: ['shangriTerrace', 'shangriEaves'],
    loadPolicy: 'load-increment-when-missing',
    notes: 'The independent Pudong hotel increment already contains the arrival door wings and River Wing roof returns.',
  },
  {
    key: 'kempinski',
    nameZh: '上海凯宾斯基大酒店',
    nameEn: 'Grand Kempinski Shanghai',
    anchor: [65.9, 1039.6],
    footprints: ['way/967281056'],
    existingModules: ['northSites.kempinski', 'kempinskiArrivalFountain', 'kempinskiFinish'],
    entranceCameras: ['kempinskiEntry', 'kempinskiLobbyDoor'],
    riverCameras: ['grandKempinski'],
    loadPolicy: 'load-increment-when-missing',
    notes: 'Use the existing Kempinski body. The independent increment adds the arrival fountain, canopy supports and planters only.',
  },
  {
    key: 'regentPudong',
    nameZh: '上海浦东丽晶酒店',
    nameEn: 'Regent Shanghai Pudong',
    anchor: [601.025, 1897.025],
    footprints: [113520430, 956369929],
    existingModules: ['regentPudong', 'regentEdge', 'regentFinish'],
    entranceCameras: ['regentPudongEntry', 'pudongRegentDoor'],
    riverCameras: ['pudongRegentSkyline', 'pudongRegentPearl'],
    loadPolicy: 'reuse-formal-scene',
    notes: 'This hotel is already registered in the formal riverfront pass. Keep the existing body and arrival edge together.',
  },
];

/** Existing independent asset that can be loaded only when the corresponding
 * roots are missing from the target review scene. It does not contain the
 * Mandarin root, which is already present in the formal GLB. */
export const pudongHotelExteriorIncrement = {
  path: '.tmp/cache/pudong-hotels-increment.glb',
  rootName: 'Pudong riverfront hotel exteriors increment',
  includedKeys: ['shangrila', 'kempinski'],
  excludedKeys: ['mandarin', 'regentPudong'],
} as const;

/** Mandarin-only fallback for a review scene that predates the current
 * `shanghai.glb` export. It contains additive exterior detail modules, not a
 * replacement hotel body or garden plan. */
export const mandarinHotelExteriorIncrement = {
  path: '.tmp/cache/mandarin-pudong-exterior-increment.glb',
  rootName: 'Mandarin Oriental Pudong exterior increment',
  includedKeys: ['mandarinEntry', 'mandarinFinish', 'mandarinEdge', 'mandarinExteriorDetail'],
  loadGuard: 'Load only when authored/pudong/mandarin is absent from the target scene',
} as const;

export function handoffForPudongHotel(key: string) {
  return pudongHotelExteriorHandoff.find(site => site.key === key);
}
