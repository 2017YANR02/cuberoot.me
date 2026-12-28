import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { workshop } from './space-shanghai-west-museum-kit';
import { gallerySkins } from './space-shanghai-west-museum-wings';
import { atrium } from './space-shanghai-west-museum-atrium';
import { promenade } from './space-shanghai-west-museum-promenade';
import { rooms } from './space-shanghai-west-museum-rooms';

export { westMuseumOpenings } from './space-shanghai-west-museum-plan';

// West Bund Museum, 2600 Longteng Avenue. Replaces only way/745277168.
// David Chipperfield Architects, West Bund Museum (1053, 2019): plans,
// elevations and sections. Centre Pompidou international press book, p.16:
// roof plant, glazing, exterior advertising rails and tree pits. Heights,
// furnishings, installations and backstage rooms are schematic.
export function westMuseum(lots: Lot, material: MaterialFactory, font: Font) {
  const site = workshop(lots,material,font);
  gallerySkins(site);
  atrium(site);
  promenade(site);
  rooms(site);
  return site.group();
}
