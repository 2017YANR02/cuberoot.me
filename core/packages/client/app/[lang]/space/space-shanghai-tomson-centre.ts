import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { tomsonAtrium } from './space-shanghai-tomson-centre-atrium';
import { tomsonCourt } from './space-shanghai-tomson-centre-garden';
import { tomsonCentreKit } from './space-shanghai-tomson-centre-kit';
import { tomsonLifts } from './space-shanghai-tomson-centre-lifts';
import { tomsonOffice } from './space-shanghai-tomson-centre-office';
import { tomsonPodium } from './space-shanghai-tomson-centre-podium';
import { tomsonPortal } from './space-shanghai-tomson-centre-portal';
import { tomsonStairs } from './space-shanghai-tomson-centre-stairs';
import { tomsonTowers } from './space-shanghai-tomson-centre-towers';

// Tomson Business Centre, Zhangyang Road, Pudong. The single map footprint
// encompasses three office towers, a shared podium and the central hall.
// Floor pitches, roof plant and tenant layouts are photographic estimates.
export function pudongTomson(lots: Lot, material: MaterialFactory, font: Font) {
  const site = tomsonCentreKit(lots, material, font);
  tomsonPodium(site);
  tomsonTowers(site);
  tomsonPortal(site);
  tomsonCourt(site);
  tomsonStairs(site);
  tomsonAtrium(site);
  tomsonLifts(site);
  tomsonOffice(site);
  return site.group();
}
