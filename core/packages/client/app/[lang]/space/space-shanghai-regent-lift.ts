import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, type Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { bakeInterior } from './space-bund-regent-interiors-light';
import { hallKit } from './space-shanghai-regent-hall-kit';
import { bank } from './space-shanghai-regent-hall-bank';
import { liftShell } from './space-shanghai-regent-lift-shell';
import { landingFurniture } from './space-shanghai-regent-hall-seat';

// The exercise and changing rooms flank this recess in regentFitness.
// Its stone floor and structural ceiling span the entire shared circulation.
export function regentLift(lots: Lot, material: MaterialFactory, font: Font) {
  const site = block('Regent lobby lifts', [-1119.5, 850], lots, material);
  const k = hallKit(site, font);
  k.place(0, .18, 0, 0, () => {
    bank(k, 'G');
    liftShell(k);
    landingFurniture(k, 5);
    const { bar, m, legend, place } = k;
    place(.562, 1.427, -7.158, -Math.PI / 2, () => {
      bar(m.umber, 0, 0, 0, .528, .879, .034);
      bar(m.bronze, 0, 0, .018, .503, .855, .007);
      bar(m.piano, 0, 0, .023, .472, .822, .006);
      for (const [i, level] of ['15', '13', '5', '2', 'G'].entries()) {
        legend(level, -.119, .302 - i * .151, .028, level.length * .034, .053);
        bar(m.gold, .06, .298 - i * .151, .027, .183, .004, .002);
      }
    });
  });
  const group = site.group();
  bakeInterior(group, k.sources);
  return group;
}
