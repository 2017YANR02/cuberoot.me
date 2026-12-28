import type { Font } from 'three/addons/loaders/FontLoader.js';
import { bakeInterior } from './space-bund-regent-interiors-light';
import { studio } from './space-bund-regent-interiors-kit';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { block, type Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { bathroom } from './space-shanghai-jinmao-suite-bath';
import { bedroom } from './space-shanghai-jinmao-suite-bed';
import { arrival } from './space-shanghai-jinmao-suite-entry';
import { lounge } from './space-shanghai-jinmao-suite-lounge';
import { suitePlan } from './space-shanghai-jinmao-suite-plan';
import { envelope } from './space-shanghai-jinmao-suite-shell';

/**
 * Grand Hyatt Shanghai, 68 m² Grand Suite View King. The room type,
 * headwall and furniture follow Hyatt's rooms gallery and SHAGH-P190.
 * 79F, exact layout and vestibule are fitted to the existing Jin Mao model.
 * https://www.hyatt.com/grand-hyatt/zh-CN/shagh-grand-hyatt-shanghai/rooms
 */
export function jinmaoSuite(lots: Lot, material: MaterialFactory, _font: Font) {
  const p = suitePlan();
  const [x,y,z] = p.origin;
  const ox = -5.2, oy = 39.15, oz = 7.8;
  const site = block('Jin Mao Grand Suite', [x-ox,z-oz],lots,material);
  // Keep all vertices in the same guest-room lighting band. The exported
  // group carries only the translation to the gallery's finished floor.
  site.g.group.position.y = y - oy;
  const k = studio(site);
  const { m } = k;
  m.walnut = regentFinish(site.finish('Rosewood',0x7c3e28,.03,.402,.43),'walnut');
  m.wenge = regentFinish(site.finish('Lacquered bead',0x502a21,.08,.296,.33),'walnut');
  m.maple = regentFinish(site.finish('Burr veneer',0xa4613d,.027,.381,.393),'walnut');
  m.ochre = regentFinish(site.finish('Amber silk',0xf0ab3d,.012,.49,.423),'velvet');
  m.gold = regentFinish(site.finish('Gilded brushwork',0xe4b56e,.39,.262,.554),'metal');
  m.silver = regentFinish(site.finish('Chrome',0xdbe0df,.411,.163,.425),'metal');
  m.pearl = regentFinish(site.finish('Basketweave carpet',0xcbb397,0,.961,.344),'cloth');
  m.ruby = regentFinish(site.finish('Polished pearwood',0x823f26,.024,.382,.391),'solid');
  m.mirror = regentFinish(site.finish('Satin silver bath insets',0xcecfcb,.186,.275,.444),'metal');
  m.grey = regentFinish(site.finish('Pebble upholstery',0xd6bfab,0,.84,.345),'cloth');
  m.linen = regentFinish(site.finish('Wheat leather',0xc88b56,.018,.51,.368),'linen');
  m.olive = regentFinish(site.finish('Granny Smith',0x9bad37,0,.354,.33),'solid');
  m.spa = regentFinish(site.finish('Vanity silvering',0xb4b9b9,.88,.138,.112),'spa');
  k.place(ox,oy,oz,p.angle,()=>{
    envelope(k,p);
    bedroom(k);
    lounge(k);
    bathroom(k);
    arrival(k,p);
  });
  // Local bounce at the soffit, headboard, desk, apron and washstand.
  // The wall washer and lamp meshes themselves are sampled by the studio.
  for(const [u,h,v,power] of [
    [.84,1.388,.312,.292],[2.132,1.536,.244,.395],[4.234,1.739,.236,.421],[6.074,1.636,.332,.296],
    [.395,2.184,2.702,.235],[1.698,2.041,2.821,.195],[2.713,1.429,4.461,.196],
    [6.578,2.218,2.338,.377],[6.578,2.218,3.219,.374],[5.651,2.031,2.616,.333],
    [6.682,1.831,1.129,.407],[6.682,1.831,4.423,.413],[5.962,1.788,3.36,.222],
    [5.931,1.898,2.041,.222],[1.547,2.146,2.411,.317],[1.337,1.992,3.32,.256],
    [6.491,1.436,1.421,.117],[6.428,1.513,4.261,.147],[5.981,2.182,5.317,.151],
    [6.494,1.788,6.383,.279],[6.489,1.713,7.163,.31],[5.786,2.136,8.77,.285],
    [5.291,1.443,8.34,.231],[6.59,1.542,8.418,.246],[5.287,1.69,7.436,.17],
    [3.902,1.742,8.498,.174],[4.144,1.695,5.756,.131],[1.374,2.199,6.218,.168],
    [1.317,2.05,8.337,.32],[.837,1.397,6.478,.148],[.78,1.434,8.388,.128],[2.391,2.173,10.954,.17],[2.114,1.889,12.539,.171],
    [2.48,2.168,14.211,.151],
  ]) k.sources.push({x:ox+p.c*u-p.s*v,y:oy+h,z:oz+p.s*u+p.c*v,power});
  const group = site.group();
  bakeInterior(group,k.sources);
  return group;
}
