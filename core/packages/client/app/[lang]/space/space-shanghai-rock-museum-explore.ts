import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { libraryKit } from './space-shanghai-rock-museum-explore-kit';
import { libraryStacks } from './space-shanghai-rock-museum-explore-stacks';
import { readingBays, periodicals } from './space-shanghai-rock-museum-explore-reading';
import { libraryRoom } from './space-shanghai-rock-museum-explore-room';
import { museumStair } from './space-shanghai-rock-museum-explore-stair';
import { terrace } from './space-shanghai-rock-museum-explore-terrace';

// Rockbund Art Museum, 20 Huqiu Road. Floor 6 was converted from a café
// to a research library in 2025. Roll's plan and Yan Tao's photographs:
// https://roll-office.org/en/projects/ram-library
// The light well, roof, windows, terrace slab and stair openings stay in rockMuseum.
export function rockMuseumExplore(lots: Lot, material: MaterialFactory, font: Font) {
  const k = libraryKit(lots, material, font);
  museumStair(k);
  libraryRoom(k);
  libraryStacks(k);
  readingBays(k);
  periodicals(k);
  terrace(k);
  return k.finish();
}
