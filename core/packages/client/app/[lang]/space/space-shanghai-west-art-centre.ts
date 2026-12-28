import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { hallKit } from './space-shanghai-west-art-centre-kit';
import { workshop } from './space-shanghai-west-art-centre-workshop';
import { gables } from './space-shanghai-west-art-centre-gables';
import { route } from './space-shanghai-west-art-centre-route';
import { fitout } from './space-shanghai-west-art-centre-fitout';

// Hall A, 2555 Longteng Avenue. The former press shop is distinct from the
// later Hall B pavilion and the McDonnell Douglas hangar further north.
export function westBundArtHall(lots:Lot,material:MaterialFactory,font:Font) {
  const p=hallKit(lots,material,font);
  workshop(p);
  gables(p);
  route(p);
  fitout(p);
  return p.finish();
}
