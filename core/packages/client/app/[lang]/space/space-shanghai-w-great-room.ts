import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { banquet } from './space-shanghai-w-great-room-banquet';
import { carpets } from './space-shanghai-w-great-room-carpet';
import { ceiling } from './space-shanghai-w-great-room-ceiling';
import { circulation } from './space-shanghai-w-great-room-circulation';
import { envelope } from './space-shanghai-w-great-room-envelope';
import { foyer } from './space-shanghai-w-great-room-foyer';
import { eventsKit } from './space-shanghai-w-great-room-kit';
import { entranceMirror } from './space-shanghai-w-great-room-mirror';
import { footprint } from './space-shanghai-w-great-room-plan';
import { runway } from './space-shanghai-w-great-room-runway';

export function wShanghaiGreatRoom(lots: Lot, material: MaterialFactory, font: Font) {
  const k=eventsKit(lots,material,font);
  const h=footprint(k);
  envelope(k,h);
  circulation(k,h);
  carpets(k);
  entranceMirror(k);
  ceiling(k);
  runway(k);
  banquet(k);
  foyer(k);
  return k.complete();
}
