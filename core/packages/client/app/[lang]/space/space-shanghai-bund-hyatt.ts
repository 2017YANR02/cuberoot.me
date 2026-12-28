import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { pair, workshop } from './space-shanghai-bund-hyatt-kit';
import { forecourt, podium } from './space-shanghai-bund-hyatt-podium';
import { arrivalHall } from './space-shanghai-bund-hyatt-lobby';
import { riverSuite } from './space-shanghai-bund-hyatt-room';
import { vue } from './space-shanghai-bund-hyatt-vue';
import { tower, wingPlan } from './space-shanghai-bund-hyatt-towers';

// No. 199 Huangpu Road. The mapped 32 storeys use a generic 3.2 m
// pitch. The actual twin towers rise to 120 m above the entrance.
export function bundHyatt(lots: Lot, material: MaterialFactory, font: Font) {
  const site=workshop(lots,material,font);
  podium(site);
  forecourt(site);
  arrivalHall(site);
  for (const side of pair) {
    const wing=wingPlan(site,side);
    tower(site,wing);
    if (wing.west) vue(site,wing);
    else riverSuite(site,wing);
  }
  return site.complete();
}
