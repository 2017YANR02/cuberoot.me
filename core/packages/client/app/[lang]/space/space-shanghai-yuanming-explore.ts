import type { Mesh } from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { bakeInterior } from './space-bund-regent-interiors-light';
import { atelier } from './space-shanghai-yuanming-explore-kit';
import { rooms } from './space-shanghai-yuanming-explore-shell';
import { galleryStair } from './space-shanghai-yuanming-explore-stair';
import { perfumery } from './space-shanghai-yuanming-explore-perfumery';
import { salon } from './space-shanghai-yuanming-explore-salon';
import { penglai } from './space-shanghai-yuanming-explore-penglai';

// 115 Yuanmingyuan Road, BEAST's north entrance. Joint photographic basis:
// https://www.cosmopolitancn.com/cosmo/detail/46674
// https://us.trip.com/moments/detail/shanghai-2-142753115/
// The original storefront, stair porch, brickwork and upper sashes stay
// with yuanmingApartments. Fitting-out dimensions are photo estimates.
export function yuanmingExplore(lots: Lot, material: MaterialFactory, font: Font) {
  const k = atelier(lots, material, font);
  rooms(k);
  galleryStair(k);
  perfumery(k);
  penglai(k);
  salon(k);
  const group = k.site.group();
  bakeInterior(group, k.sources);
  const bearing = Math.PI / 2 + Math.atan2(3.7, 28.9);
  for (const child of group.children) (child as Mesh).geometry.rotateY(bearing);
  return group;
}
