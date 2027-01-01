import { outline, top, type Wing } from './space-shanghai-banks31-laobaidu-navale-contours';
import { crown } from './space-shanghai-banks31-laobaidu-navale-crown';
import { lobby } from './space-shanghai-banks31-laobaidu-navale-entry';
import { facade } from './space-shanghai-banks31-laobaidu-navale-facades';
import { belt, lid, navaleKit } from './space-shanghai-banks31-laobaidu-navale-kit';
import { entranceWall, navale } from './space-shanghai-banks31-laobaidu-navale-plan';
import { balcony } from './space-shanghai-banks31-laobaidu-navale-terraces';
import { block, length } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// The southwest corner of the common base ties both wings to the same
// parcel. The terraces separate above the eighth floor.
// https://www.gooood.cn/k-wah-riverside-e18-residence-by-atelier-ping-jiang-eid-arch-tianhua-architecture-design-ltd-aedas.htm
function building(wing: Wing, key: string): ShanghaiSite {
  const base = wing === 'court';
  const first = base ? 1 : 9, last = base ? 8 : wing === 'south' ? 16 : 13;
  return {
    key, ways: base ? [navale.way] : [], ...(base ? {} : { requires: [navale.way] }),
    build(lots, material) {
      const site = block('Navale ' + wing, navale.anchor, lots, material);
      const edge = site.outline(navale.way);
      if (edge.length !== 12 || length(edge[1], [0, 0]) > .05 || length(edge[2], [41.2, 3.7]) > .05)
        throw Error('Recheck both wings of the K. Wah Riverside E18 Residence');
      const k = navaleKit(site);
      if (base) {
        belt(k.granite, entranceWall, -.38, top(0));
        lid(k.lining, entranceWall, top(0));
        lobby(k);
      }
      for (let j = first; j <= last; j++) {
        const plan = outline(wing, j);
        facade(k, plan, j);
        balcony(k, wing, j, plan);
      }
      if (!base) crown(k, wing === 'south');
      return k.done();
    },
  };
}

export const navaleSites: ShanghaiSite[] = [
  building('court', navale.key),
  building('south', navale.southKey),
  building('north', navale.northKey),
];
