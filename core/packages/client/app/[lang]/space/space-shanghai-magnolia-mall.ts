import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { wetPools } from './space-shanghai-w-hotel-plan';
import { galleries } from './space-shanghai-magnolia-mall-atrium';
import { forecourt } from './space-shanghai-magnolia-mall-court';
import { facades, outlines } from './space-shanghai-magnolia-mall-facades';
import { workshop } from './space-shanghai-magnolia-mall-kit';
import { L1, local, roof } from './space-shanghai-magnolia-mall-plan';
import { roofscape, westArcade } from './space-shanghai-magnolia-mall-roofs';

export { magnoliaMallOpenings } from './space-shanghai-magnolia-mall-plan';

// The podium is split at the office tower. The neighbouring W authoring
// group owns both pools, their timber deck and the storey under the garden.
// Sources: SOM's Sinar Mas Centre drawings and photographs, HMA's 2019
// refurbishment, and Studio MH's 2025 overhead photograph of The Stage.
// OSM captures both retail wings but assigns a fallback 12 m to each.
export function magnoliaMall(lots: Lot, material: MaterialFactory, font: Font) {
  const site = workshop(lots, material);
  const { g, m } = site;
  const plan = outlines(site);
  const westRoof = westArcade(site, plan, font);
  g.extrude({ points: plan.west }, -.417, L1 + .417, m.floor);
  g.extrude({ points: westRoof, holes: wetPools.map(ring => ring.map(local)) }, roof - .94, .94, m.stone);
  galleries(site, plan.east, font);
  forecourt(site, plan);
  facades(site, plan, font);
  roofscape(site, font);
  return site.group();
}
