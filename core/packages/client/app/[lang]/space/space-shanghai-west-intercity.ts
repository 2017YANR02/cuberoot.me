import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { eighth, floor, intercity } from './space-shanghai-west-intercity-kit';
import { facade } from './space-shanghai-west-intercity-facade';
import { forecourt } from './space-shanghai-west-intercity-forecourt';
import { lobby } from './space-shanghai-west-intercity-lobby';
import { cornerSuite } from './space-shanghai-west-intercity-suite';
import { terrace } from './space-shanghai-west-intercity-deck';
import { meeting } from './space-shanghai-west-intercity-meeting';

export function westBundIntercity(lots:Lot, material:MaterialFactory, font:Font) {
  const k=intercity(lots,material,font,'Longtai Road');
  facade(k);
  return k.end(forecourt(k,material));
}

export function westBundIntercityLobby(lots:Lot, material:MaterialFactory, font:Font) {
  const k=intercity(lots,material,font,'Lobby');
  lobby(k);
  return k.end();
}

export function westBundIntercitySuite(lots:Lot, material:MaterialFactory, font:Font) {
  const k=intercity(lots,material,font,'Corner Suite',eighth);
  cornerSuite(k);
  return k.end();
}

export function westBundIntercityDeck(lots:Lot, material:MaterialFactory, font:Font) {
  const k=intercity(lots,material,font,'Meeting terrace',floor[1]);
  const garden=terrace(k,material);
  meeting(k);
  return k.end(garden);
}
