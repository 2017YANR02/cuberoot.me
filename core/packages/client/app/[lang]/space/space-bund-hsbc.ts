import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, type Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { bundFlag } from './space-bund-flag';
import { atticWindows, mastAxes, mastFoot } from './space-bund-hsbc-attic';
import { entranceCourt } from './space-bund-hsbc-court';
import { riverGates } from './space-bund-hsbc-doors';
import { hsbcKit } from './space-bund-hsbc-kit';
import { turn } from './space-bund-hsbc-layout';
import { bronzeLions } from './space-bund-hsbc-lions';
import { riverPortico } from './space-bund-hsbc-portico';
import { wingWindows } from './space-bund-hsbc-wings';

// Additive detail site for relation/2380996. The anchor is the midpoint
// of its river frontage. Keep the original building, dome, stone order,
// illuminated sign and facade light rig in their own scene node.
export function hsbcDetails(lots: Lot, material: MaterialFactory, font: Font) {
  const site=block('Bund 12',[-1277.3,1716.3],lots,material);
  site.g.group.position.y=0;
  const k=hsbcKit(site,font);
  riverGates(k);
  entranceCourt(k);
  riverPortico(k);
  wingWindows(k);
  bronzeLions(k);
  atticWindows(k);
  const localMaterials=new Set(Object.values(k.m));
  for (const x of mastAxes) bundFlag(site.g,site.finish,mastFoot(x,turn),7.491);
  const group=site.group();
  for (const mesh of group.children) {
    if (mesh instanceof THREE.Mesh && localMaterials.has(mesh.material)) mesh.geometry.rotateY(turn);
  }
  return group;
}
