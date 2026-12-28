import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Lot } from './space-shanghai-block';
import { merchantsCourtyard } from './space-bund-merchants-courtyard';
import { merchantsGallery } from './space-bund-merchants-gallery';
import { merchantsModel, pair } from './space-bund-merchants-model';
import { merchantsPortal } from './space-bund-merchants-portal';
import { merchantsRoof } from './space-bund-merchants-roof';
import { merchantsWindows } from './space-bund-merchants-windows';

// No. 9, Zhongshan East 1st Road. The gallery and twin pediments follow
// the 2022 reopening and 2025 street photographs. The rear service bays
// and parapet heights are estimated within the mapped footprint.
export function merchantsBund(lots: Lot, material: MaterialFactory, font: Font) {
  const model = merchantsModel(lots, material, font);
  merchantsWindows(model);
  merchantsPortal(model);
  merchantsGallery(model);
  merchantsRoof(model);
  merchantsCourtyard(model);
  const group = model.group();
  const { street, width } = model;
  // The reopening photograph shows a separate pool under each brick
  // pier and a cooler wash on the paired pediments. Use the city's six
  // shared spots. The sheltered loggia is lit independently on its walls.
  group.userData.facadeLighting = {
    width, height: 13.956, centre: street(0, 6.974),
    lamps: pair.flatMap(s => [
      ...[5.856, 10.277].map(x => ({
        position: street(x * s, 4.986, .469), target: street(x * s, 7.226, .219),
        color: [1, .659, .389], intensity: 24.2, distance: 10.872, angle: .236, penumbra: .811,
      })),
      {
        position: street(8.054 * s, 9.898, 3.617), target: street(8.054 * s, 14.48, .194),
        color: [1, .832, .688], intensity: 80, distance: 17.4, angle: .539, penumbra: .651,
      },
    ]),
  };
  return group;
}
