import { hotelLobby } from './space-shanghai-qiantan-shangrila-lobby';
import { guestInterior } from './space-shanghai-qiantan-shangrila-room';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Lot } from './space-shanghai-block';
import { shangriLaSite } from './space-shanghai-qiantan-shangrila-kit';
import { tower } from './space-shanghai-qiantan-shangrila-tower';
import { podium } from './space-shanghai-qiantan-shangrila-podium';
import { skyGarden } from './space-shanghai-qiantan-shangrila-garden';

export function qiantanShangriLa(lots: Lot, material: MaterialFactory, font: Font) {
  const site=shangriLaSite(lots,material,font,'facade');
  podium(site);
  tower(site);
  skyGarden(site);
  return site.batch();
}

export function qiantanShangriLaRoom(lots: Lot, material: MaterialFactory, font: Font) {
  const site=shangriLaSite(lots,material,font,'room');
  guestInterior(site);
  return site.batch();
}

export function qiantanShangriLaLobby(lots: Lot, material: MaterialFactory, font: Font) {
  const site=shangriLaSite(lots,material,font,'lobby');
  hotelLobby(site);
  return site.batch();
}
