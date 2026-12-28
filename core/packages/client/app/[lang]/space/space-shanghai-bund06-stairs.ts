import type { Mesh } from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { MaterialFactory } from './space-shanghai-geometry';
import { between, block, length, type Lot } from './space-shanghai-block';
import { bakeGallery, centre, tools } from './space-shanghai-bund06-stairs-kit';
import { flights } from './space-shanghai-bund06-stairs-flight';
import { galleries } from './space-shanghai-bund06-stairs-gallery';
import { chandelier } from './space-shanghai-bund06-stairs-crystal';

/**
 * Interior connection between the existing colonnade and the south attic.
 * The black and brass stair with a crystal light is documented in 2021.
 * The curved flights, landings and sections are fitted to the old shell.
 * https://sghexport.shobserver.com/html/baijiahao/2021/01/05/329059.html
 * https://www.sohu.com/a/124665233_409256
 */
export function bund06Stairs(lots: Lot, material: MaterialFactory, font: Font) {
  const p = lots.get('way/178408827')?.points;
  if (!p || p.length !== 12 || length(p[10], [-1235, 1838.5]) > .002 ||
      length(p[9], [-1221.7, 1867.8]) > .002) throw new Error('Bund 6 stair axis changed');
  const [x, z] = between(p[10], p[9], .5);
  const yaw = -Math.atan2(p[9][1] - p[10][1], p[9][0] - p[10][0]);
  const site = block('Bund 6 staircase', [x + centre * Math.sin(yaw), z + centre * Math.cos(yaw)], lots, material);
  // The four landing heights already include the street datum.
  site.g.group.position.y = 0;
  const k = tools(site);
  flights(k);
  galleries(k, font);
  chandelier(k);
  const group = site.group();
  bakeGallery(group, k.sources);
  for (const mesh of group.children as Mesh[]) {
    mesh.geometry.rotateY(yaw);
    mesh.geometry.computeBoundingSphere();
  }
  return group;
}
