import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { belfry } from './space-bund-union-belfry';
import { each, ground, workshop } from './space-bund-union-craft';
import { concertHall } from './space-bund-union-hall';
import { apartment } from './space-bund-union-house';
import { churchBody } from './space-bund-union-masonry';

export function unionChurch(lots: Lot, material: MaterialFactory, font: Font) {
  const a = workshop(lots, material);
  churchBody(a);
  belfry(a, font);
  concertHall(a);
  apartment(a, font);
  // South sidewalk stops at the existing curb of South Suzhou Road.
  const { g, m, lathe } = a;
  g.extrude({ points: [[-14, -21.139], [24.9, -20.098], [31.662, -19.531],
    [31.662, -5.317], [12.763, -4.419], [12.344, 11.781], [-13.882, 11.781]] }, .014, .076, m.paving);
  for (const i of each(17)) {
    const x = -12.452 + i * 2.681, z = -20.58 + (x + 13) * .026;
    if (Math.abs(x + 6.94) < 2 || Math.abs(x - 7.78) < 2 || Math.abs(x - 22.1) < 2) continue;
    lathe(ground, x, z, .087, .666, .116, m.base, .097, 8);
    lathe(ground, x, z, .654, .694, .105, m.stone, .098, 8);
  }
  return a.finishSite();
}
