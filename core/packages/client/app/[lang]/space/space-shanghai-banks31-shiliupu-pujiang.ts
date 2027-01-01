import { front, sides } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { southFace } from './space-shanghai-banks31-shiliupu-pujiang-facades';
import { podium, pujiang, type ApartmentLot } from './space-shanghai-banks31-shiliupu-pujiang-kit';
import { endWall, northFace } from './space-shanghai-banks31-shiliupu-pujiang-services';
import { base, colonnade } from './space-shanghai-banks31-shiliupu-pujiang-stone';

// Four OSM shells, five vertical cores. Local corner zero is southwest.
function residence(row: ApartmentLot): ShanghaiSite {
  return {
    key: row.key, ways: [row.way],
    build(lots, material, font) {
      const k = pujiang(row, lots, material, font);
      const plan = k.outline(row.way);
      k.foundation(plan, podium + .037, k.limestone);
      k.slab(plan, podium, k.parapet - podium + .158, k.pier);
      k.slab(plan, k.parapet + .121, .108, k.roof);
      sides(plan, (a, b, i, w) => {
        const f = front(a, b);
        base(k, f, w, i);
        if (i === 3) {
          southFace(k, f, w);
          if (row.storeys === 16) colonnade(k, f, w);
        } else if (i === 1) northFace(k, f, w);
        else endWall(k, f, w, i === 0);
      });
      return k.complete();
    },
  };
}

export const shiliupuPujiangSites: ShanghaiSite[] = [
  residence({ key: 'shiliupuPujiangSouth', way: 447024806, pin: [-397.15, 3252.45], units: 2, storeys: 32, shops: [0, 3] }),
  residence({ key: 'shiliupuPujiangEast', way: 447024804, pin: [-342.35, 3231.3], units: 1, storeys: 32, shops: [3] }),
  residence({ key: 'shiliupuPujiangNorth', way: 447024816, pin: [-388.65, 3186], units: 1, storeys: 32, shops: [] }),
  residence({ key: 'shiliupuPujiangWest', way: 447024810, pin: [-415.4, 3197.15], units: 1, storeys: 16, shops: [] }),
];
