import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { berths, portKit } from './space-shanghai-bund-shiliupu-port-kit';
import { buildBerth } from './space-shanghai-bund-shiliupu-port-berths';
import { portHalls } from './space-shanghai-bund-shiliupu-port-halls';
import { mooredVessel, vesselAt } from './space-shanghai-bund-shiliupu-port-vessels';

export function bundShiliupuPort(lots: Lot, material: MaterialFactory, font: Font) {
  const port=portKit(lots,material,font);
  portHalls(port);
  for (const berth of berths()) {
    const boat=vesselAt(berth);
    buildBerth(port,berth,!!boat);
    if (boat) mooredVessel(port,berth,boat);
  }
  const group=port.group();
  group.userData.reconstruction='Two OSM pavilion footprints and the 5, 7 and 5 berths at Shiliupu. Approximate ramps and tide. Ticketing and waiting spaces are condensed at the promenade level. Static cruise fleet and interiors represent types, not real-time departures.';
  return group;
}
