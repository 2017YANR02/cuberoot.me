import * as THREE from 'three';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import { block, lettering } from './space-shanghai-block';

/**
 * A small, optional interior layer for the Mirae Asset Tower entrance.
 * The main tower already has a complete exterior and porte-cochere.  This
 * layer stays in its own module so the scene can load it only for first-person
 * and close lobby views.
 */
export function miraeLobbyDetail(lots: Lot, material: MaterialFactory, font: Font) {
  const datum: [number, number] = [-327.6922, 1796.62];
  const { g, finish, group } = block('Mirae Asset Tower lobby detail', datum, lots, material);
  const floor = finish('lobby terrazzo floor', 0x9a9c96, .08, .38, .02);
  const dark = finish('lobby stone wall', 0x26363a, .12, .57, .01);
  const brass = finish('lobby brass trim', 0x9c7240, .68, .28, .12);
  const glass = finish('lobby low iron glass', 0x4f8b91, .38, .2, .06);
  const wood = finish('lobby walnut', 0x5b3d2c, .08, .58, .01);
  const light = finish('lobby warm light', 0xffc981, .1, .24, 1.2);
  const green = finish('lobby planting', 0x3f6a45, .01, .82, .02);

  // The lobby occupies a compact rectangular bay inside the existing curved
  // entrance.  All parts are low-poly and remain below one draw call per role.
  g.box([20.8, .12, 13.6], [0, .08, -1.9], floor);
  g.box([20.8, .18, .24], [0, 6.18, -1.9], dark);
  g.box([.22, 5.9, 13.6], [-10.28, 3.05, -1.9], dark);
  g.box([.22, 5.9, 13.6], [10.28, 3.05, -1.9], dark);

  // Reception island and two visitor desks.
  g.box([5.6, 1.08, 1.34], [0, .68, -5.82], wood);
  g.box([5.1, .14, 1.18], [0, 1.25, -5.82], brass);
  g.box([4.7, .08, .92], [0, 1.34, -5.82], light);
  for (const x of [-5.9, 5.9]) {
    g.box([3.2, .82, 1.1], [x, .53, -4.4], wood);
    g.box([2.85, .07, .94], [x, .96, -4.4], brass);
  }

  // Backlit vertical fins make the entrance legible from the promenade.
  for (let i = -5; i <= 5; i++) {
    g.box([.13, 4.4, .18], [i * 1.45, 3.0, 4.65], brass);
    g.box([.72, 3.85, .06], [i * 1.45, 3.0, 4.82], glass);
    if (i % 2 === 0) g.box([.48, .07, .04], [i * 1.45, 4.75, 4.9], light);
  }

  // Elevator bank and directory wall.
  g.box([8.1, 4.7, .35], [0, 2.46, 5.95], dark);
  for (const x of [-2.7, -.9, .9, 2.7]) {
    g.box([1.24, 3.55, .05], [x, 2.34, 6.15], glass);
    g.box([1.02, .09, .06], [x, 4.1, 6.2], brass);
  }
  lettering(g, (u, y, d = 0) => [u, y, 6.24 + d], font, 'MIRAE ASSET', [0, 5.1, 0], 5.6, .56, light, .06);

  // Seating and planting divide the lobby without blocking the walk path.
  for (const x of [-7.2, 7.2]) {
    g.box([3.4, .42, 1.05], [x, .43, 1.42], wood);
    g.box([3.16, .76, .08], [x, .79, 1.42], glass);
    g.box([1.15, .32, 1.15], [x + (x < 0 ? 1.12 : -1.12), .16, 3.78], green);
    g.add(new THREE.CylinderGeometry(.07, .09, 1.15, 8), wood, [x + (x < 0 ? 1.12 : -1.12), .74, 3.78]);
  }
  for (const x of [-8.9, 8.9]) {
    g.add(new THREE.CylinderGeometry(.58, .62, .16, 18), brass, [x, .16, -1.1]);
    g.add(new THREE.CylinderGeometry(.43, .2, 1.75, 12), green, [x, 1.0, -1.1]);
  }

  const result = group();
  result.userData.spaceInterior = true;
  result.userData.spaceIndoorZone = 'mirae-lobby';
  return result;
}
