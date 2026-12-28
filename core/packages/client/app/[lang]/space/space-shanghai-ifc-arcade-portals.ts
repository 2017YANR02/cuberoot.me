import type { Material } from 'three';
import { between, length, wall, type Point } from './space-shanghai-block';
import type { CityGeometry } from './space-shanghai-geometry';

// The west leaf sits wholly on facet 3 of the curved facade. It ends at
// vertex 3, leaving the original vertical mullion in the centre of the lobby.
export const ifcDoors = {
  west: { edge: 3, bay: 2, pitch: 18.9 / 6, sill: .098, height: 3.81 },
  east: { edge: 22, bay: 3, pitch: 15.45 / 6, sill: .091, height: 4.598 },
} as const;

// Keep the shop-wall UV datum on both sides of each cut. The head stops
// inside the existing bronze lintel and the jambs retain the steel posts.
export function ifcDoorSkin(g: CityGeometry, edge: number, a: Point, b: Point, lo: number, hi: number, m: Material) {
  const d = edge === ifcDoors.west.edge ? ifcDoors.west : edge === ifcDoors.east.edge ? ifcDoors.east : undefined;
  if (!d) return wall(g, [a, b], lo, hi, m, undefined, false);
  const span = length(a, b);
  const left = (d === ifcDoors.west ? 0 : span / 2 - d.pitch) + .065;
  const right = left + d.pitch - .13;
  const foot = d.sill + d.height - .047;
  wall(g, [a, b], foot, hi, m, undefined, false);
  wall(g, [a, between(a, b, left / span)], lo, foot, m, undefined, false);
  wall(g, [between(a, b, right / span), b], lo, foot, m, undefined, false, right);
}
