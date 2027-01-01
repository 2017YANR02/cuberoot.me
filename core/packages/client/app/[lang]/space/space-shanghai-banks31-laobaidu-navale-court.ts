import { grounds } from './space-shanghai-banks31-laobaidu-navale-court-plan';
import { garden } from './space-shanghai-banks31-laobaidu-navale-garden';
import { belt, lid } from './space-shanghai-banks31-laobaidu-navale-kit';
import { navale } from './space-shanghai-banks31-laobaidu-navale-plan';
import { plaza } from './space-shanghai-banks31-laobaidu-navale-plaza';
import { portal } from './space-shanghai-banks31-laobaidu-navale-portal';
import { block, panel, type Face, type Plan } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

function kit(site: ReturnType<typeof block>) {
  const { g, finish } = site;
  const materials = {
    white: new Members(g, finish('Porcelain aluminium', 0xdfdfdb, .347, .413, .053)),
    curb: new Members(g, finish('Silver granite', 0xa3a1a0, .062, .683, .034)),
    iron: new Members(g, finish('Entrance metalwork', 0x403d3b, .287, .47, .018)),
    glass: new Members(g, finish('Guardhouse windows', 0x374450, .247, .171, .017)),
    lamp: new Members(g, finish('Gate lights', 0xffdea0, .134, .414, 1.432)),
    legend: new Members(g, finish('Creek lettering', 0xdcd9cf, .341, .374, .524)),
    asphalt: new Members(g, exteriorFinish(finish('Basalt bands', 0x666368, .067, .724, .018), 'promenade')),
    walk: new Members(g, exteriorFinish(finish('Paved forecourt', 0xb1aeab, .051, .712, .027), 'court')),
    turf: new Members(g, bedding(finish('South banks', 0x657544, .025, .913, .027))),
    hedge: new Members(g, bedding(finish('Trimmed borders', 0x43532f, .019, .938, .017))),
  };
  function box(m: Members, f: Face, u: number, y: number, d: number, w: number, h: number, depth: number) {
    panel(g, f, [w, h, depth], [u, y + h / 2, d], m.material);
  }
  function slab(m: Members, plan: Plan, y: number, high: number) {
    belt(m, plan, y, high);
    lid(m, plan, high);
  }
  function done() {
    Object.values(materials).forEach(m => m.flush());
    return site.group();
  }
  return { ...materials, site, box, slab, done };
}
export type CourtKit = ReturnType<typeof kit>;

// The E18 site's original service drive stays open along its full length.
// https://img1.xinmin.cn/xmwb/2024-02-02/70202_p54.jpg
// https://www.gooood.cn/k-wah-riverside-e18-residence-by-atelier-ping-jiang-eid-arch-tianhua-architecture-design-ltd-aedas.htm
export const navaleCourt: ShanghaiSite = {
  key: grounds.key, ways: [], requires: [navale.way],
  build(lots, material) {
    const site = block('Navale garden', navale.anchor, lots, material);
    const k = kit(site);
    plaza(k);
    portal(k);
    garden(k);
    return k.done();
  },
};
