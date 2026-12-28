import type {Font} from 'three/addons/loaders/FontLoader.js';
import type {Lot} from './space-shanghai-block';
import type {MaterialFactory} from './space-shanghai-geometry';
import {terminal} from './space-shanghai-qichang-ferry-kit';
import {waitingHall} from './space-shanghai-qichang-ferry-hall';
import {landing} from './space-shanghai-qichang-ferry-landing';
import {station} from './space-shanghai-qichang-ferry-station';
import {pujiangMirror} from './space-shanghai-qichang-ferry-mirror';

/** Dongfang Road terminal. The adjoining bridge has its own geometry. */
export function qichangFerry(lots:Lot,material:MaterialFactory,font:Font){
  const k=terminal(lots,material,font);
  station(k);
  pujiangMirror(k);
  waitingHall(k);
  landing(k);
  return k.group();
}
