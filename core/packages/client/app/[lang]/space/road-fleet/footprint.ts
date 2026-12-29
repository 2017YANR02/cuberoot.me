import { specs, tractorAntennaHeight, type FleetModel } from './kit';

// Collision coordinates share the model's ground origin at mid-wheelbase.
// The tractor's front ballast reaches -2.68 m and the lowered hitch +2.69 m.
const footprints = {
  u9x: { ...specs.u9x, model: 'u9x', exitZ: .07 },
  tractor: { ...specs.tractor, model: 'tractor', height: tractorAntennaHeight, length: specs.tractor.length + .5, exitZ: .145 },
} as const satisfies Record<FleetModel, object>;

export type FleetFootprint = (typeof footprints)[FleetModel];

export function fleetFootprint(model: FleetModel): FleetFootprint {
  return footprints[model];
}
