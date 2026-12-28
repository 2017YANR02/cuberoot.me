import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, type Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { bakeInterior } from './space-bund-regent-interiors-light';
import { suite } from './space-shanghai-pearl-lodge-suite-plan';
import { interior } from './space-shanghai-pearl-lodge-suite-craft';
import { lounge } from './space-shanghai-pearl-lodge-suite-lounge';
import { partitions } from './space-shanghai-pearl-lodge-suite-partitions';
import { shower } from './space-shanghai-pearl-lodge-suite-shower';
import { sleeping } from './space-shanghai-pearl-lodge-suite-sleep';
import { vanity } from './space-shanghai-pearl-lodge-suite-vanity';

export function pearlLodgeSuite(lots: Lot, material: MaterialFactory, _font: Font) {
  const site = block('Pearl lodge suite', suite.origin, lots, material);
  const k = interior(site);
  const bakeLevel = 39.15;
  site.g.group.position.y += suite.floor - bakeLevel;
  k.place(0, bakeLevel, 0, suite.heading, () => {
    partitions(k);
    sleeping(k);
    lounge(k);
    vanity(k);
    shower(k);
  });
  const group = site.group();
  bakeInterior(group, k.sources);
  return group;
}
