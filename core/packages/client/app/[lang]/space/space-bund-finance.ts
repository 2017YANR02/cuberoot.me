import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, type Lot, type Point } from './space-shanghai-block';
import type { CityGeometry, MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';
import { bundPlazaY } from './space-bund-promenade-grade';
import { sculptBull } from './space-bund-finance-bull';
import { bullAngle, bullLengthScale, bullLamps, financeFinish } from './space-bund-finance-finish';
import { financeTitle } from './space-bund-finance-title';
import { financePavilion } from './space-bund-finance-pavilion';
import labels from './space-shanghai-inscriptions.json';

// OSM node/4453411051, projected by scripts/build-shanghai-space.mjs.
const anchor: Point = [-1218.083, 1771.95];
const raisedJoint = .009;

function plaque(g: CityGeometry, font: Font, plate: THREE.Material, support: THREE.Material, ink: THREE.Material) {
  const tilt = new THREE.Quaternion().setFromEuler(new THREE.Euler(-.96, .166, 0, 'YXZ'));
  const position = (x: number, y: number, z: number): Vec3 =>
    new THREE.Vector3(x, y, z).applyQuaternion(tilt).add(new THREE.Vector3(-.252, .173, .593)).toArray();
  g.add(new THREE.BoxGeometry(.68, .416, .016), plate, position(0, 0, 0), tilt);
  g.add(new THREE.BoxGeometry(.656, .388, .012), support, position(0, 0, -.013), tilt);
  for (const side of [-1, 1]) {
    const x = side * .162, a = position(x, .135, -.016), b = position(x, -.125, -.016);
    const foot = ([x,,z]: Vec3): Vec3 => [x, .011, z];
    for (const p of [a, b]) g.beam(foot(p), p, .019, support);
    g.beam(foot(a), foot(b), .019, support);
    for (const edge of [-1, 1]) {
      g.add(new THREE.SphereGeometry(.006, 8, 4), support, position(side * .321, edge * .191, .008));
    }
  }
  // The small plaque is angled below the belly. Retain the work and
  // artist names at reading distance.
  const line = (text: string, y: number, width: number, height: number) => {
    const geo = financeTitle(font, text, width, height);
    g.add(geo, ink, position(0, y, .0092), tilt);
  };
  line(labels.bundBull, .102, .41, .09);
  line(labels.bundBullEn, -.016, .542, .055);
  line(labels.bundBullArtist, -.123, .495, .039);
}

function inGradeLighting(g: CityGeometry, light: THREE.Material, trim: THREE.Material, well: THREE.Material) {
  for (const [x, z] of bullLamps) {
    const at: Vec3 = [x, .003, z];
    g.add(new THREE.CylinderGeometry(.106, .109, .008, 22), well, at);
    g.add(new THREE.CylinderGeometry(.096, .097, .004, 22), trim, [x, .008, z]);
    g.add(new THREE.CylinderGeometry(.075, .078, .004, 22), light, [x, .011, z]);
    for (let i = 0; i < 4; ++i) {
      const t = Math.PI * .5 * (i + .5);
      g.add(new THREE.CylinderGeometry(.0037, .0037, .003, 6), well,
        [x + .086 * Math.cos(t), .01, z + .086 * Math.sin(t)]);
    }
  }
}

export function bundFinance(lots: Lot, material: MaterialFactory, font: Font) {
  const { g, group, finish } = block('Bund Financial Square', anchor, lots, material);
  g.group.position.y = bundPlazaY + raisedJoint;
  const cast = (name: string, color: number, metal: number, rough: number, glow: number) =>
    financeFinish(finish(name, color, metal, rough, glow), 'cast');
  const body = cast('cast copper', 0x744d3e, .75, .406, .039);
  const gold = cast('polished bronze', 0xa78456, .73, .376, .046);
  const shoe = cast('brushed hooves', 0x614538, .64, .322, .027);
  const dark = finish('chased recess', 0x251914, .43, .51, .033);
  const rim = cast('bronze rim', 0x795b41, .63, .386, .044);
  const trim = finish('stainless bezel', 0x87857b, .67, .38, .038);
  const plate = finish('inclined plaque', 0xc49b5b, .46, .46, .12);
  const lens = finish('in-ground lights', 0xeee4c9, .35, .19, 3.25);
  sculptBull(g, { body, gold, dark, rim, shoe });
  plaque(g, font, plate, trim, dark);
  inGradeLighting(g, lens, trim, dark);

  // Match the joints of the promenade at x = -1190 + n*.6 and
  // z = 1540 + n*1.2. The smaller staggered setts only surround the bronze.
  const stone = financeFinish(finish('granite setts', 0xadaea9, .05, .78, .032), 'pavers');
  const pad = new THREE.BoxGeometry(8.4, .017, 7.2).translate(-1218.2 - anchor[0], -.0085, 1771.6 - anchor[1]);
  const p = pad.getAttribute('position'), uv = pad.getAttribute('uv');
  for (let i = 0; i < p.count; ++i) {
    uv.setXY(i, (p.getX(i) + anchor[0] + 1218.2) / .6, (p.getZ(i) + anchor[1] - 1771.6) / .3);
  }
  g.add(pad, stone);

  // Keep the exported anchor unrotated. The body points nearly east
  // while the nose turns to the animal's right, towards the south.
  const result = group();
  for (const mesh of result.children as THREE.Mesh[]) {
    if (mesh.material !== stone) mesh.geometry.scale(bullLengthScale, 1, 1).rotateY(-bullAngle);
  }
  const shelter = financePavilion(lots, material, font);
  const offset = shelter.position.clone().sub(result.position);
  for (const mesh of [...shelter.children] as THREE.Mesh[]) {
    mesh.geometry.translate(offset.x, offset.y, offset.z);
    result.add(mesh);
  }
  return result;
}
