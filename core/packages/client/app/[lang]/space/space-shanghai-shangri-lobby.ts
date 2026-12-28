import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { MaterialFactory } from './space-shanghai-geometry';
import { block, type Lot } from './space-shanghai-block';
import { hotelDatum } from './space-shanghai-river-wing';
import { riverHeading, riverLobbyPlan } from './space-shanghai-shangri-lobby-plan';
import { lobbyKit } from './space-shanghai-shangri-lobby-kit';
import { architecture } from './space-shanghai-shangri-lobby-architecture';
import { art } from './space-shanghai-shangri-lobby-art';
import { lights } from './space-shanghai-shangri-lobby-lights';
import { salon } from './space-shanghai-shangri-lobby-salon';
import { piano } from './space-shanghai-shangri-lobby-piano';
import { service } from './space-shanghai-shangri-lobby-service';

// River Wing, Level 1. The double-height room follows the six middle
// facets of the original drum. Fixed details and furniture are estimates.
// https://www.shangri-la.com/shanghai/pudongshangrila/dining/bars-lounges/lobby-lounge/
// https://shanghairambler.com/pudong-shangri-la-shanghai-best-river-rooms-review/
export function shangriLobby(lots: Lot, material: MaterialFactory, font: Font) {
  const site = block('Shangri-La River Wing lobby',hotelDatum,lots,material);
  const plan = riverLobbyPlan(site.outline(964446762));
  const k = lobbyKit(site);
  k.place(0,0,0,riverHeading,()=>{
    architecture(k,plan);
    lights(k,plan);
    art(k,plan);
    salon(k);
    piano(k);
    service(k,font);
  });
  return k.finish();
}
