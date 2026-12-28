import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { jinshanKit } from './space-shanghai-huangpu-street-kit';
import { shell } from './space-shanghai-huangpu-street-shell';
import { streetWindows } from './space-shanghai-huangpu-street-windows';
import { shops } from './space-shanghai-huangpu-street-shops';
import { frontageWalk } from './space-shanghai-huangpu-street-walk';
import { entrance } from './space-shanghai-huangpu-street-entry';
import { staircase } from './space-shanghai-huangpu-street-stair';
import { court } from './space-shanghai-huangpu-street-court';

// Jinshan Building, protected site 5F031. The original way/292818817 has a
// generic 12 m fallback. Retain its courtyard plan, fit six levels to the
// restored elevations and leave the adjoining Astor House parcels untouched.
export function huangpuStreet(lots: Lot, material: MaterialFactory, font: Font) {
  const k=jinshanKit(lots,material,font);
  shell(k);
  for (const edge of k.facades) {
    shops(k,edge);
    streetWindows(k,edge);
  }
  frontageWalk(k);
  entrance(k);
  staircase(k);
  court(k);
  return k.group();
}
