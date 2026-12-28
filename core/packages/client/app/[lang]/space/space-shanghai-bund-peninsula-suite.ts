import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, type Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { level } from './space-bund-peninsula-front';
import { bakeInterior } from './space-bund-regent-interiors-light';
import { fittings } from './space-shanghai-bund-peninsula-suite-kit';
import { ninth, suitePlan, suiteWay } from './space-shanghai-bund-peninsula-suite-openings';
import { windows } from './space-shanghai-bund-peninsula-suite-windows';
import { salon } from './space-shanghai-bund-peninsula-suite-salon';
import { bathroom } from './space-shanghai-bund-peninsula-suite-bath';
import { bedroomFurniture } from './space-shanghai-bund-peninsula-suite-bed';
import { serviceRooms } from './space-shanghai-bund-peninsula-suite-service';
import { liftLanding, shell } from './space-shanghai-bund-peninsula-suite-shell';

// The Majestic Suite on 9/F. Use the original flag tower, double-height
// openings and ninth-floor balcony. No second exterior or replacement lot.
// https://www.peninsula.com/en/shanghai/luxury-hotel-room-suite-types/the-majestic-suite
export function bundPeninsulaSuite(lots: Lot, material: MaterialFactory, _font: Font) {
  const site = block('The Peninsula Shanghai Majestic Suite', [-1360, 1120], lots, material);
  const { c, yaw, footprint, walls } = suitePlan(site.outline(suiteWay));
  // Put the floor in the shared room shader's lower lighting band, with the
  // daylight gradient towards the south windows. Bake the yaw into the mesh.
  const x = 30, y = .18, z = 9;
  site.g.group.position.set(-1360 + c[0] - x, level(ninth) - .44 - y, 1120 + c[1] - z);
  const k = fittings(site);
  k.place(x, y, z, yaw, () => {
    windows(k, walls);
    shell(k, footprint);
    liftLanding(k);
    salon(k);
    bathroom(k);
    bedroomFurniture(k);
    serviceRooms(k);
  });
  const group = site.group();
  bakeInterior(group, k.sources);
  return group;
}
