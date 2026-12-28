import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { duKit } from './space-shanghai-raffles-two-kit';
import { diningPlan } from './space-shanghai-raffles-two-room';
import { diningTables } from './space-shanghai-raffles-two-table';
import { teaLounge } from './space-shanghai-raffles-two-tea';
import { reception } from './space-shanghai-raffles-two-entrance';

// The restaurant identifies this as level 56 of the west tower.
// https://www.selectionbydu.com/zh/restaurants
// https://foodnwine.ifeng.com/c/8fHQsg2mpD6
// https://www.apexmanual.com/news/goumet-news/22622.html
export function bundRafflesTwo(lots: Lot, material: MaterialFactory, font: Font) {
  const k=duKit(lots,material,font);
  diningPlan(k);
  diningTables(k);
  reception(k);
  teaLounge(k);
  return k.finishGroup();
}
