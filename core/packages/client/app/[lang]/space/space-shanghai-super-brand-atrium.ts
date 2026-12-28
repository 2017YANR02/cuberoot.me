import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { arcade } from './space-shanghai-super-brand-retail';
import { travel } from './space-shanghai-super-brand-escalators';
import { galleryPlates } from './space-shanghai-super-brand-galleries';
import { atriumKit } from './space-shanghai-super-brand-kit';
import { family } from './space-shanghai-super-brand-family';
import { spanishSteps } from './space-shanghai-super-brand-steps';
import { travelBakery } from './space-shanghai-super-brand-bakery';
import { cinema } from './space-shanghai-super-brand-cinema';
import { courtDetails } from './space-shanghai-super-brand-kiosk';

export function superBrandAtrium(lots:Lot,material:MaterialFactory,font:Font) {
  const k=atriumKit(lots,material,font);
  galleryPlates(k);
  travel(k);
  arcade(k);
  family(k);
  spanishSteps(k);
  travelBakery(k);
  cinema(k);
  courtDetails(k);
  return k.finishSite();
}
