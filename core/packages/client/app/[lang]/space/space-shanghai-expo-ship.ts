import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Lot } from './space-shanghai-block';
import { shipKit } from './space-shanghai-expo-ship-kit';
import { shipFrame, shipRibs, shipRoof } from './space-shanghai-expo-ship-frame';
import { shipHall, shipNames } from './space-shanghai-expo-ship-hall';
import { shipGallery } from './space-shanghai-expo-ship-gallery';
import { shipLounge } from './space-shanghai-expo-ship-lounge';

// Former Jiangnan welding shop, China Shipbuilding Pavilion. The public
// works and lookout predate the Industrial Museum B conversion. No fair
// booths, exhibition props or new museum renderings are part of the model.
export function expoShip(lots: Lot, material: MaterialFactory, font: Font) {
  const kit = shipKit(lots, material, font);
  shipFrame(kit);
  shipRoof(kit);
  shipRibs(kit);
  shipHall(kit);
  shipNames(kit);
  shipGallery(kit);
  shipLounge(kit);
  return kit.group();
}
