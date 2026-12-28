import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, type Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { roomKit } from './space-shanghai-ampire-explore-kit';
import { circles } from './space-shanghai-ampire-explore-circles';
import { readingRooms } from './space-shanghai-ampire-explore-library';
import { reception } from './space-shanghai-ampire-explore-reception';
import { exhibitions } from './space-shanghai-ampire-explore-exhibition';
import { galleries } from './space-shanghai-ampire-explore-galleries';
import { halls } from './space-shanghai-ampire-explore-hall';
import { stair } from './space-shanghai-ampire-explore-stair';

// The former 2014 Christie's fit-out in the restored building, 97
// Yuanmingyuan Road. The 2026 survey marks the central stair for retention.
// https://www.vudafierisaverino.it/projects/workplaces/christies
// https://www.shobserver.com/sgh/detail?id=1718411
export function ampireExplore(lots: Lot,material: MaterialFactory,font: Font) {
  // Use the exact façade datum of ampireBund. Its east wall is further
  // north than the uncorrected footprint recorded in the city map.
  const [,a,b]=lots.get('way/380339971')!.points;
  const angle=Math.atan2(b[1]-a[1],a[0]-b[0]);
  const z=1124.7+18.42*Math.sin(angle);
  const x=a[0]+(z-a[1])*(b[0]-a[0])/(b[1]-a[1]);
  const site=block('Ampire Galleries',[x,z],lots,material);
  site.g.group.position.y=-.44;
  const k=roomKit(site,font);
  stair(k);
  halls(k);
  galleries(k);
  circles(k);
  readingRooms(k);
  reception(k);
  exhibitions(k);
  return k.finishGroup(angle);
}
