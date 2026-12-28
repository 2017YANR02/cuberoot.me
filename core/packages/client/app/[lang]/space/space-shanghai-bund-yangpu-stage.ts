import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { annex } from './space-shanghai-bund-yangpu-stage-annex';
import { apron } from './space-shanghai-bund-yangpu-stage-apron';
import { portalFrames, traversingBridge } from './space-shanghai-bund-yangpu-stage-frame';
import { shipyardKit } from './space-shanghai-bund-yangpu-stage-kit';
import { screens } from './space-shanghai-bund-yangpu-stage-planting';

/** Former Shanghai Shipyard, east of the generator house at 640 Yangshupu
 * Road. Permanent fabric only, in the open configuration between events. */
export function bundYangpuStage(lots: Lot, material: MaterialFactory, _font: Font) {
  const yard = shipyardKit(lots, material);
  apron(yard);
  portalFrames(yard);
  traversingBridge(yard);
  annex(yard);
  screens(yard);
  return yard.group();
}
