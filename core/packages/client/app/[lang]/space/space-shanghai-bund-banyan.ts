import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { banyanSite } from './space-shanghai-bund-banyan-kit';
import { structure } from './space-shanghai-bund-banyan-envelope';
import { forecourt } from './space-shanghai-bund-banyan-court';
import { lobby } from './space-shanghai-bund-banyan-lobby';
import { riverRooms } from './space-shanghai-bund-banyan-rooms';
import { terrace } from './space-shanghai-bund-banyan-tales';

export function bundBanyan(lots: Lot,material: MaterialFactory,font: Font) {
  const k=banyanSite(lots,material,font);
  const { garden,rear }=structure(k);
  forecourt(k);
  lobby(k,garden);
  riverRooms(k);
  terrace(k,rear);
  return k.finishHotel();
}
