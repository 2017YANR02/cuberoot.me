import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { landingKit } from './space-shanghai-bund-landing-kit';
import { workingApron } from './space-shanghai-bund-landing-deck';
import { entrances } from './space-shanghai-bund-landing-access';
import { portFixtures } from './space-shanghai-bund-landing-port';
import { seats } from './space-shanghai-bund-landing-seats';
import { riverRail } from './space-shanghai-bund-landing-rail';

export function bundLanding(lots:Lot,material:MaterialFactory,font:Font) {
  const site=landingKit(lots,material,font);
  workingApron(site);
  entrances(site);
  riverRail(site);
  portFixtures(site);
  seats(site);
  return site.group();
}
