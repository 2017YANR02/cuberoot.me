import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { newsHallKit } from './space-shanghai-bund-news-hall-kit';
import { entrance, marblePaving, riverWindow } from './space-shanghai-bund-news-hall-entrance';
import { ceilingBeams, goldDome } from './space-shanghai-bund-news-hall-dome';
import { marbleHall } from './space-shanghai-bund-news-hall-walls';
import { longevityRelief } from './space-shanghai-bund-news-hall-shou';
import { joinery } from './space-shanghai-bund-news-hall-joinery';

// Bund 17. The August 2025 Xinhua report records the gilded mosaic dome
// and one hundred longevity seals. The district archive identifies the
// stone palette and cast plasterwork. The plan, size and fittings below
// are estimates constrained by newsBuilding's two portals and mezzanine.
export function bundNewsHall(lots:Lot, material:MaterialFactory, font:Font) {
  const k=newsHallKit(lots,material);
  marblePaving(k);
  marbleHall(k);
  entrance(k);
  riverWindow(k);
  ceilingBeams(k);
  goldDome(k);
  longevityRelief(k);
  joinery(k,font);
  return k.finishRoom();
}
