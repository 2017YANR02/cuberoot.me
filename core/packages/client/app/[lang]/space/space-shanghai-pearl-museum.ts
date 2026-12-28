import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { museumKit } from './space-shanghai-pearl-museum-kit';
import { portico } from './space-shanghai-pearl-museum-arch';
import { transport } from './space-shanghai-pearl-museum-transport';
import { envelope } from './space-shanghai-pearl-museum-envelope';
import { models } from './space-shanghai-pearl-museum-models';
import { street } from './space-shanghai-pearl-museum-street';
import { port } from './space-shanghai-pearl-museum-port';
import { oldTown } from './space-shanghai-pearl-museum-old-town';
import { visitorHall } from './space-shanghai-pearl-museum-hall';

// The museum and shops on the real 158 m plinth extend well
// beyond the present city model. Fit the publicly described two-level
// visitor route to its existing curtain, radial stair and three lift cores.
export function pearlMuseum(lots: Lot, material: MaterialFactory, font: Font) {
  const k = museumKit(lots,material,font);
  visitorHall(k);
  portico(k);
  transport(k);
  envelope(k);
  oldTown(k);
  port(k);
  street(k);
  models(k);
  return k.build();
}
