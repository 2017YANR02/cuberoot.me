import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { cdbKit } from './space-shanghai-cdb-tower-kit';
import { cdbShell } from './space-shanghai-cdb-tower-shell';
import { cdbPodium } from './space-shanghai-cdb-tower-podium';
import { cdbGarden } from './space-shanghai-cdb-tower-fittings';
import { cdbLobby } from './space-shanghai-cdb-tower-lobby';
import { cdbOffice } from './space-shanghai-cdb-tower-office';

// No. 500 Pudong South Road, formerly New Construction Mansion.
// One shared draw list keeps the office apertures aligned with the curtain wall.
export function cdbTower(lots: Lot, material: MaterialFactory, font: Font) {
  const k = cdbKit(lots, material);
  cdbShell(k);
  cdbPodium(k,font);
  cdbGarden(k);
  cdbLobby(k,font);
  cdbOffice(k);
  return k.complete();
}
