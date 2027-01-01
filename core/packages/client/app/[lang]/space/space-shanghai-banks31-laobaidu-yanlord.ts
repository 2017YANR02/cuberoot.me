import { yanlordBase } from './space-shanghai-banks31-laobaidu-yanlord-base';
import { yanlordGate } from './space-shanghai-banks31-laobaidu-yanlord-gate';
import { local, yanlordKit, deck, type Tower } from './space-shanghai-banks31-laobaidu-yanlord-kit';
import { yanlord } from './space-shanghai-banks31-laobaidu-yanlord-plan';
import { yanlordSquare } from './space-shanghai-banks31-laobaidu-yanlord-square';
import { tower } from './space-shanghai-banks31-laobaidu-yanlord-tower';
import { block, length, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

const { way, west, east, anchor, nw, ne } = yanlord;
const northwest: Tower = { name: 'NW', axis: [-9.287, 36.377], yaw: 0, first: deck,
  levels: 21, pitch: 2.741, pink: 5, hall: -1, side: -1, bays: [0, 4, 8, 12, 16], vents: [2, 10], balcony: [17] };
const northeast: Tower = { name: 'NE', axis: [36.426, 31.957], yaw: 0, first: deck,
  levels: 25, pitch: 2.812, pink: 3, hall: -1, side: 4, bays: [0], vents: [1, 5, 8], balcony: [3, 9] };
const southwest: Tower = { name: 'SW', axis: [-32.981, 107.405], yaw: .1, first: 3.924,
  levels: 20, pitch: 2.797, pink: 5, hall: 0, side: -1, bays: [1, 6, 8, 18, 22, 25, 29, 31],
  vents: [3, 10, 15, 20, 26], balcony: [11, 19] };
const southeast: Tower = { name: 'SE', axis: [11.031, 113.347], yaw: .095, first: 3.985,
  levels: 21, pitch: 2.847, pink: 5, hall: 15, side: -1, bays: [0, 4, 6, 9, 17, 19, 23, 28],
  vents: [3, 7, 16, 20, 26], balcony: [5, 22] };

function upper(t: Tower, ring: Plan): ShanghaiSite {
  return {
    key: 'laobaiduYanlord' + t.name, ways: [], requires: [way],
    build(lots, material) {
      const k = yanlordKit(block('Yanlord Plaza ' + t.name, anchor, lots, material));
      tower(k, ring, t);
      return k.done();
    },
  };
}

function southern(t: Tower, id: number, n: number, x: number, z: number): ShanghaiSite {
  return {
    key: 'laobaiduYanlord' + t.name, ways: [id],
    build(lots, material) {
      const k = yanlordKit(block('Yanlord Plaza ' + t.name, anchor, lots, material));
      const ring = k.site.outline(id).map(local);
      if (ring.length !== n || length(ring[0], [x, z]) > .06) throw Error('Recheck the Yanlord south wings');
      tower(k, ring, t);
      return k.done();
    },
  };
}

export const yanlordSites: ShanghaiSite[] = [
  yanlordBase,
  upper(northwest, nw), upper(northeast, ne),
  southern(southwest, west, 33, -46.427, 97.905),
  southern(southeast, east, 32, 17.727, 125.41),
  yanlordGate, yanlordSquare,
];
