import type { Lot, Plan, Point } from './space-shanghai-block';
import { length, localFace, offsetPoint } from './space-shanghai-block';
import { axis, eastTower, levels, span, westTower } from './space-bund-palace-kit';

// Hotel numbering starts at G (the boutiques), then 1 (the exhibition hall).
// The east kitchen and dining room are on 3, the fourth occupied storey.
// Swatch Art Peace Hotel, bilingual brochure, pp. 20-23, artist floor plan.
// https://www.swatch-art-peace-hotel.com/sites/default/files/files/module/file-box/peacehotel_2018_web.pdf#page=11
export const level = 3;
export const floor = levels[level] - .34;
export const clear = levels[level+1] - levels[level] - .671;
export const sill = .79;
export const head = levels[level+1] - levels[level] - .918;
export const datum: Point = [axis,-8.5];
export const pi = Math.PI;
export const both = [-1,1] as const;

// Keep the original facade's seed numbers. Only panels behind an actual
// room are transparent. The stair between the kitchen and the dining table
// still has its outer glass and its opaque inner enclosure.
const clearLights = new Set([
  1, 3, 18, 20, 22,                 // Nanjing Road, apartment 38, workshop
  27,                                // projecting bay, southeast dining room
  38, 39, 40, 41, 42, 43, 44, 45,   // corner kitchen and library
  55, 56, 57, 68, 69, 70, 71, 72, 73, // south-facing communal spaces
]);
export function residenceWindow(row: number, seed: number) {
  return row === level && clearLights.has(seed);
}

export function survey(lots: Lot) {
  const ring = lots.get('way/177998982')?.points;
  if (!ring) throw new Error('Missing Palace Hotel footprint');
  // Use the same east abutment and direction as palaceKit. Geometry is
  // authored westwards from the tangent of the oriel, with north positive.
  let east = ring[0], west = ring[1];
  for (let i=1; i<ring.length; ++i) {
    if (length(ring[i-1],ring[i])>length(east,west)) [east,west]=[ring[i-1],ring[i]];
  }
  if (east[0]<west[0]) [east,west]=[west,east];
  if (Math.abs(length(east,west)-span)>.15) throw new Error('Check Palace Hotel frontage');
  const angle = Math.atan2(west[1]-east[1],west[0]-east[0]);
  return { angle, project: localFace(...east,angle) };
}

export function inset(ring: Plan, by: number): Plan {
  const loop=[ring[ring.length-1],...ring,ring[0]];
  return ring.map((_,i)=>offsetPoint(loop,i+1,-by));
}

// The central staircase and eastern escape stair have their own enclosing
// walls. The oak floor stops at the landing, never crossing the stairwell.
export const deck: Plan = [
  [-2.78,-17.23],[-4.048,-10.85],[2.35,-10.85],[2.35,-7.05],
  [-4.804,-7.05], ...eastTower,...westTower,
  [77.04,-17.05],[40.33,-17.05],[40.33,-10.14],[30.47,-10.14],[30.47,-17.23],
];
export const apartment38: Plan = [
  [11.47,-11.71],[16.68,-13.40],[16.68,-.29],[11.47,-.29],
];
