import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { restaurantKit } from './space-shanghai-bund-chartered-hakkasan-kit';
import { shellLining } from './space-shanghai-bund-chartered-hakkasan-room';
import { reception } from './space-shanghai-bund-chartered-hakkasan-arrival';
import { dine } from './space-shanghai-bund-chartered-hakkasan-tables';
import { bars } from './space-shanghai-bund-chartered-hakkasan-bars';
import { cage } from './space-shanghai-bund-chartered-hakkasan-cage';

// Hakkasan Shanghai on floor 5, within the real Bund 18 attic openings.
// Public dining rooms fitted to the existing façade, with the entrance
// sofa and shortened Ling Ling bar from the 2020 refit. Positions estimated.
// https://hakkasan.com/shanghai/private-events/
// https://www.stellarworkschina.com/bespoke/projects/hakkasan
// https://www.sophieservesup.com/articles/hakkasan-20-is-as-modern-yet-authentic-as-ever/
export function charteredHakkasan(lots:Lot,material:MaterialFactory,font:Font) {
  const k=restaurantKit(lots,material);
  shellLining(k);
  reception(k,font);
  cage(k);
  dine(k);
  bars(k);
  return k.ready();
}
