import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { studio } from './space-shanghai-hang-seng-kit';
import { tower } from './space-shanghai-hang-seng-tower';
import { podium } from './space-shanghai-hang-seng-base';
import { hall } from './space-shanghai-hang-seng-hall';
import { riverMeeting } from './space-shanghai-hang-seng-meeting';

// Senmao's published elevation, floor plan and entrance plan:
// https://www.senmao-china.com/ and https://www.senmao-china.com/facility.html
// Roof profile and service wing: https://www.skyscrapercenter.com/building/hsbc-tower/1599
// All three mapped outlines belong to relation/12981307.
export function hangSeng(lots: Lot, material: MaterialFactory, font: Font) {
  const k = studio(lots, material, font);
  tower(k);
  podium(k);
  hall(k);
  riverMeeting(k);
  return k.done();
}
