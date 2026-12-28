import type * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { axisZ, datum, stageKit } from './space-shanghai-magnolia-gallery-kit';
import { transferHall } from './space-shanghai-magnolia-gallery-hall';
import { stageLifts } from './space-shanghai-magnolia-gallery-lifts';
import { foldedSeats } from './space-shanghai-magnolia-gallery-seats';
import { cardStand } from './space-shanghai-magnolia-gallery-card';

export function whiteMagnoliaGallery(lots: Lot, material: MaterialFactory, font: Font) {
  const stage = stageKit(lots, material, font);
  transferHall(stage);
  foldedSeats(stage);
  stageLifts(stage);
  cardStand(stage);
  const group = stage.group();
  for (const mesh of group.children as THREE.Mesh[]) {
    mesh.geometry.translate(0, datum, axisZ).rotateY(-stage.angle);
  }
  return group;
}
