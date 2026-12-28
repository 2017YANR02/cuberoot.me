import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { orbitKit } from './space-shanghai-west-orbit-kit';
import { orbitFacade } from './space-shanghai-west-orbit-facade';
import { flowerBeds, orbitSteps } from './space-shanghai-west-orbit-steps';
import { orbitRoof } from './space-shanghai-west-orbit-roof';
import { vortexHall } from './space-shanghai-west-orbit-vortex';
import { seaHall } from './space-shanghai-west-orbit-sea';
import { boardroom } from './space-shanghai-west-orbit-boardroom';
import { orbitLobby } from './space-shanghai-west-orbit-lobby';
import { privateRooms } from './space-shanghai-west-orbit-rooms';

// Heatherwick Studio, THLA and Wutopia Lab, West Bund Orbit in Xuhui.
// Only this group replaces the 12 m map fallback. Both parts share one
// origin and a continuous path through the building and its public stairs.
export function westOrbit(lots:Lot,material:MaterialFactory,font:Font){
  const k=orbitKit(lots,material);
  const beds=flowerBeds(k,material,font);
  orbitFacade(k);
  orbitSteps(k,beds);
  orbitRoof(k,beds);
  beds.collect();
  return k.complete();
}

export function westOrbitInside(lots:Lot,material:MaterialFactory,_font:Font){
  const k=orbitKit(lots,material,true);
  vortexHall(k);
  seaHall(k);
  boardroom(k);
  orbitLobby(k);
  privateRooms(k);
  return k.complete();
}
