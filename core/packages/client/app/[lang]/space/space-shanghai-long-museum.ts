import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { museumKit } from './space-shanghai-long-museum-kit';
import { museumVaults } from './space-shanghai-long-museum-vaults';
import { museumEnclosure } from './space-shanghai-long-museum-facades';
import { museumCirculation } from './space-shanghai-long-museum-circulation';
import { museumExhibition } from './space-shanghai-long-museum-exhibition';
import { museumRooms } from './space-shanghai-long-museum-rooms';
import { museumTheatre } from './space-shanghai-long-museum-auditorium';
import { museumLighting } from './space-shanghai-long-museum-lighting';
import { museumHoppers } from './space-shanghai-long-museum-hopper';

// Atelier Deshaus, Shanghai, 2014. The galleries, freestanding shop wing
// and reused coal viaduct all belong to OSM relation/9653742.
// Plans and sections: https://www.archdaily.com/554661/long-museum-west-bund-atelier-deshaus
// Aerial: https://oss.gooood.cn/uploads/2019/04/11-gooood-idea-48.jpg
export function longMuseum(lots:Lot,material:MaterialFactory,font:Font) {
  const k=museumKit(lots,material,font);
  museumVaults(k);
  museumEnclosure(k);
  museumCirculation(k);
  museumHoppers(k);
  museumExhibition(k);
  museumRooms(k);
  museumTheatre(k);
  museumLighting(k);
  return k.group();
}
