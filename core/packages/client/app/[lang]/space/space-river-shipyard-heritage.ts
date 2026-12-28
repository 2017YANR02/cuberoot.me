import * as THREE from 'three';
import type { MaterialFactory } from './space-shanghai-geometry';
import { CityGeometry as Geometry } from './space-shanghai-geometry';
import type { Lot, Point } from './space-shanghai-block';

/**
 * Small, independently reviewable exterior supplement for MIFA 1862.
 *
 * The main Blender asset already carries the halls, vaults, chimneys and
 * riverside terraces. This module only adds the pieces visible in the user
 * supplied street photographs: the freestanding MIFA wayfinding panel, a
 * cultural-relic plaque, the low steel loading rail and river-edge bollards.
 * It deliberately leaves the building footprint and all interior geometry
 * untouched so the parent group can accept or omit it without a merge.
 */
export function shipyard1862HeritageDetail(lots: Lot, material: MaterialFactory) {
  const source = lots.get('way/166110060');
  if (!source) throw new Error('Shipyard 1862 way/166110060 is missing');

  const points = source.points.slice(0, -1);
  const anchor: Point = points.reduce(([x, z], [px, pz]) => [x + px, z + pz], [0, 0])
    .map(value => value / points.length) as Point;
  const xs = points.map(([x]) => x);
  const zs = points.map(([, z]) => z);
  const minX = Math.min(...xs) - anchor[0];
  const maxX = Math.max(...xs) - anchor[0];
  const front = Math.min(...zs) - anchor[1];
  const cx = (minX + maxX) / 2;

  const g = new Geometry();
  g.group.name = 'MIFA 1862 heritage wayfinding supplement';
  g.group.position.set(anchor[0], -.44, anchor[1]);

  const finish = (name: string, color: number, metal = 0, rough = .7, light = 0) => {
    const m = material(color, metal, rough, light);
    m.name = `MIFA 1862 ${name}`;
    return m;
  };
  const black = finish('wayfinding black', 0x141517, .08, .62);
  const brick = finish('wayfinding brick', 0xc46a46, .03, .78);
  const brickLight = finish('wayfinding pale brick', 0xe4b49a, .02, .75);
  const gold = finish('heritage brass lettering', 0xd5ad66, .58, .25, .28);
  const plaque = finish('cultural relic plaque', 0xf1ede6, .02, .64);
  const plaqueInk = finish('plaque ink', 0x2b2b2a, .02, .62);
  const steel = finish('loading rail steel', 0x4d5559, .62, .38);
  const iron = finish('edge iron', 0x292a2b, .6, .42);
  const warm = finish('sign grazing light', 0xffbb71, .02, .35, 2.4);

  // Freestanding black MIFA 1862 panel from the north-west entrance photo.
  // The panel is set just in front of the brick facade and uses real brick
  // blocks instead of a texture so it remains legible at low detail ranges.
  const signX = minX + 18.7;
  const signZ = front - .74;
  g.box([4.95, 2.86, .13], [signX, 1.52, signZ], black);
  g.box([4.95, .075, .13], [signX, .12, signZ - .02], iron);
  const blocks: Array<[number, number, number]> = [
    [-1.43, .75, 0xc46a46], [-.79, .75, 0xd87b4d], [-.15, .75, 0x6a9bc7],
    [.49, .75, 0x4f8bc0], [1.13, .75, 0xd06d47],
    [-1.11, .38, 0xd87b4d], [-.47, .38, 0xc46a46], [.17, .38, 0xe4b49a],
    [.81, .38, 0x5b82ac], [-.79, .02, 0x5b82ac], [-.15, .02, 0xc46a46],
    [.49, .02, 0xd87b4d]
  ];
  for (const [dx, y, color] of blocks) {
    const mat = color === 0xe4b49a ? brickLight : color === 0x5b82ac ? gold : brick;
    g.box([.47, .26, .045], [signX + dx, y, signZ - .093], mat);
  }
  // Restrained bar lettering, sufficient for the silhouette without adding a
  // font dependency to the city bundle. The parent can replace it with a font
  // plate later if a licensed typeface is selected.
  for (const [dx, width] of [[-1.42, .52], [-.76, .42], [-.21, .55], [.48, .42]]) {
    g.box([width, .055, .035], [signX + dx, 2.47, signZ - .095], plaque);
    g.box([.055, .36, .035], [signX + dx - width / 2, 2.28, signZ - .095], plaque);
  }
  g.box([2.0, .052, .035], [signX, .30, signZ - .095], plaque);
  g.box([1.32, .04, .035], [signX, .22, signZ - .095], gold);

  // The photographed gold sign and the white Pudong cultural-relic plaque sit
  // on the exposed brick pier immediately east of the main sign.
  const plaqueX = signX + 7.2;
  const plaqueZ = front - .11;
  g.box([1.42, 1.92, .065], [plaqueX, 2.13, plaqueZ], gold);
  g.box([1.12, 1.58, .025], [plaqueX, 2.13, plaqueZ - .046], plaqueInk);
  for (const y of [1.57, 2.13, 2.69]) g.box([.82, .035, .026], [plaqueX, y, plaqueZ - .067], gold);
  g.box([3.22, 1.32, .07], [plaqueX + 2.52, 2.03, plaqueZ + .012], plaque);
  g.box([2.56, .043, .028], [plaqueX + 2.52, 2.39, plaqueZ - .04], plaqueInk);
  g.box([2.18, .035, .028], [plaqueX + 2.52, 2.12, plaqueZ - .04], plaqueInk);
  g.box([1.78, .035, .028], [plaqueX + 2.52, 1.84, plaqueZ - .04], plaqueInk);
  g.box([1.22, .035, .028], [plaqueX + 2.52, 1.56, plaqueZ - .04], plaqueInk);

  // Low loading rail and repeated riveted posts keep the industrial reading
  // visible from the first-person river walk while remaining under 1k tris.
  const railZ = front - .24;
  g.beam([minX + 3, 4.18, railZ], [maxX - 3, 4.18, railZ], .12, steel, .18);
  g.beam([minX + 3, 3.85, railZ], [maxX - 3, 3.85, railZ], .075, iron, .12);
  for (let i = 0; i < 17; i++) {
    const x = minX + 5 + i * ((maxX - minX - 10) / 16);
    g.beam([x, 3.82, railZ], [x, 4.23, railZ], .062, steel, .085);
    g.add(new THREE.CylinderGeometry(.045, .045, .028, 8), gold, [x, 4.27, railZ - .01]);
  }

  // River-edge mooring bollards. They intentionally sit outside the main
  // facade so the old foundation remains visible in close-up shots.
  for (const x of [minX + 9, minX + 42, cx, maxX - 42, maxX - 9]) {
    const z = front - 1.46;
    g.add(new THREE.CylinderGeometry(.14, .19, .72, 10), iron, [x, .36, z]);
    g.add(new THREE.CylinderGeometry(.18, .22, .08, 10), steel, [x, .74, z]);
    g.add(new THREE.CylinderGeometry(.035, .035, .06, 8), warm, [x, .80, z - .01]);
  }

  // Small warm grazing points under the lettering and plaque. They are kept
  // as meshes so the same day/night material switch used by the city can mute
  // them without introducing point-light overhead.
  for (const x of [signX - 1.55, signX, signX + 1.55, plaqueX]) {
    g.box([.16, .055, .06], [x, .42, signZ - .13], warm);
  }

  const group = g.finish();
  for (const child of group.children as THREE.Mesh[]) child.castShadow = child.receiveShadow = true;
  group.userData.source = 'way/166110060';
  group.userData.review = 'street photos 2026-12-25, exterior only';
  return group;
}
