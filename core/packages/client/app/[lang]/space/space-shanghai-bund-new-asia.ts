import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { crown } from './space-shanghai-bund-new-asia-crown';
import { facade } from './space-shanghai-bund-new-asia-facade';
import { newAsiaKit } from './space-shanghai-bund-new-asia-kit';
import { lounge } from './space-shanghai-bund-new-asia-lounge';
import { room } from './space-shanghai-bund-new-asia-room';
import { street } from './space-shanghai-bund-new-asia-street';

// 422 Tiantong Road, Hongkou. The 2023 and 2025 district photographs
// show the restored corner lantern, two different rounded ends and the
// nine-storey main wing. Heights, interior dimensions and service roofs
// are photographic estimates. The guest floor is a separate walk start.
export function bundNewAsia(lots: Lot, material: MaterialFactory, font: Font) {
  const kit = newAsiaKit(lots,material,font);
  facade(kit);
  crown(kit);
  street(kit);
  lounge(kit);
  room(kit);
  return kit.build();
}
