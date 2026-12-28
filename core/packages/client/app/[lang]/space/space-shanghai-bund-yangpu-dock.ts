import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { makeYard } from './space-shanghai-bund-yangpu-dock-kit';
import { dockYards } from './space-shanghai-bund-yangpu-dock-yards';
import { station } from './space-shanghai-bund-yangpu-dock-station';
import { shelter } from './space-shanghai-bund-yangpu-dock-canopy';
import { archaeology } from './space-shanghai-bund-yangpu-dock-dig';

export { bundYangpuDockOpenings } from './space-shanghai-bund-yangpu-dock-kit';

// The existing laboratory in Dock 1, before the planned museum.
// Dock 2 is the larger eastern basin, separate from the Huangpu water.
export function bundYangpuDock(lots: Lot, material: MaterialFactory, _font: Font) {
  const yard=makeYard(lots,material);
  dockYards(yard);
  station(yard);
  shelter(yard);
  archaeology(yard);
  return yard.build();
}
