// The atlas, deep links, saved sessions, controls and scene must agree on
// which modes can drive, park and board from a river landing.
export const ROAD_VEHICLES = ['bike', 'motorcycle', 'car'] as const;
export type Vehicle = typeof ROAD_VEHICLES[number];
export function isRoadVehicle(value: unknown): value is Vehicle {
  return ROAD_VEHICLES.some(mode => value === mode);
}
export const travelModes = ['walk', ...ROAD_VEHICLES, 'ship', 'drone'] as const;
export type TravelMode = typeof travelModes[number];
export const SPACE_NAVIGATIONS = ['orbit', ...travelModes] as const;
export type Navigation = typeof SPACE_NAVIGATIONS[number];
export const controlModes = [...travelModes, 'indoorDrone', 'cruise'] as const;
export type ControlMode = typeof controlModes[number];
