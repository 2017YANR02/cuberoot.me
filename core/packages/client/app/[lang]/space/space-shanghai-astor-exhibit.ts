import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Mesh } from 'three';
import { block, type Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { angle } from './space-shanghai-astor-exhibit-plan';
import { readingKit } from './space-shanghai-astor-exhibit-kit';
import { vestibule } from './space-shanghai-astor-exhibit-vestibule';
import { roomJoinery } from './space-shanghai-astor-exhibit-room';
import { readingStacks } from './space-shanghai-astor-exhibit-books';
import { archiveBar } from './space-shanghai-astor-exhibit-bar';
import { readingSeats } from './space-shanghai-astor-exhibit-seats';

// Shanghai Morning occupies the original restaurant west of the museum.
// Enter from the corner of Daming and Huangpu roads. There is no public
// crossing from this room into the existing Peacock Hall entrance lobby.
export function astorExhibit(lots: Lot, material: MaterialFactory, font: Font) {
  const site = block('Astor House reading room', [-1240,812], lots, material);
  const k = readingKit(site.finish,font,site.g);
  vestibule(k);
  roomJoinery(k);
  readingStacks(k);
  archiveBar(k);
  readingSeats(k);
  const group = site.group();
  group.add(...k.done());
  for (const child of group.children as Mesh[]) {
    child.geometry.rotateY(-angle);
    child.geometry.computeBoundingSphere();
  }
  return group;
}
