import { arenaCourses, arenaFloor } from './space-shanghai-swfc-deck-plan';

// Metres in the existing SWFC diagonal frame. The lower two runs are
// staggered as on map_94f.png; the shared top landing is on map_97f.png.
// Horizontal starts, tread counts and the unlabelled transfer height are
// fitted to the existing 94F double-height room and 97F finished structure.
export const mid = arenaCourses[3] - arenaFloor;
export const underside = 438.65 - arenaFloor;
export const bridge = 439 - arenaFloor;
export const tile = .024;
export const upper = bridge + tile;
export const landing = .86;
export const halfRun = .786;
export const bottomRuns = [
  { u: 16.34, z: 5.52 },
  { u: 18.52, z: 3.2 },
] as const;
export const low = { run: 7.92, rise: mid, steps: 22 };
export const high = { run: 28.16, rise: upper - mid, steps: 68 };
export const start = 24.92;
export const gate = start + landing;
export const pitch = high.rise / high.run;
export const grade = (u: number) => mid + (start-u)*pitch;
export type Slot = { min: number; max: number; half: number };
export const hatch: Slot = { min: 7.27, max: 17.45, half: 1.826 };
export const mouth: Slot = { min: start-high.run-landing, max: 5.12, half: 1.635 };
