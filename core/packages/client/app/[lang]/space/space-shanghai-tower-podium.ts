import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { podiumKit } from './space-shanghai-tower-podium-kit';
import { conferencePodium } from './space-shanghai-tower-conference';
import { sunkenPlaza } from './space-shanghai-tower-well';
import { terraceRoof } from './space-shanghai-tower-terrace';
import { podiumEntries } from './space-shanghai-tower-entries';

export function towerPodium(lots:Lot,material:MaterialFactory,font:Font){
  const k=podiumKit(lots,material);
  conferencePodium(k);
  sunkenPlaza(k);
  terraceRoof(k);
  podiumEntries(k,font);
  return k.group();
}
