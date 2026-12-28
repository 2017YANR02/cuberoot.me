import * as THREE from 'three';
import { CityGeometry, type MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';

/**
 * Low-rise context around Nanpu Bridge.
 *
 * The bridge itself is owned by `space-shanghai-bridges.ts`.  This file is an
 * additive surroundings pass, with its own root and revision, so it can be
 * loaded or culled without changing the bridge mesh or the `bridges_west`
 * workstream.  The two bridgeheads use the same local frame as
 * `SHANGHAI_BRIDGES.nanpu` and are intentionally kept below the deck.
 */
export const NANPU_SURROUNDINGS_REVISION = 'nanpu-surroundings-20261227';

export const NANPU_SURROUNDINGS = {
  origin: [173.7, 0, 5106.4] as Vec3,
  angle: 1.166,
  deck: 48.4,
  bridgeSpan: 423,
  bridgeEnd: 423,
  near: 80,
  far: 1200,
  estimated: true,
  source: 'SHANGHAI_BRIDGES.nanpu in space-shanghai-bridges.ts',
} as const;

function world(lx: number, y: number, lz: number): Vec3 {
  const c = Math.cos(NANPU_SURROUNDINGS.angle), s = Math.sin(NANPU_SURROUNDINGS.angle);
  return [NANPU_SURROUNDINGS.origin[0] + c * lx - s * lz, y,
    NANPU_SURROUNDINGS.origin[2] + s * lx + c * lz];
}

function yawQuaternion() {
  return new THREE.Quaternion().setFromAxisAngle(
    new THREE.Vector3(0, 1, 0), NANPU_SURROUNDINGS.angle);
}

function orientedBox(g: CityGeometry, size: Vec3, local: Vec3, material: THREE.Material,
  pitch = 0) {
  const q = yawQuaternion();
  if (pitch) q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), pitch));
  g.add(new THREE.BoxGeometry(...size), material, world(local[0], local[1], local[2]), q);
}

function facadeWindows(g: CityGeometry, localX: number, localZ: number, width: number,
  height: number, material: THREE.Material, light: THREE.Material) {
  const count = Math.max(2, Math.floor(width / 2.6));
  for (let i = 0; i < count; i++) {
    const x = localX - width / 2 + (i + .5) * width / count;
    for (const y of [2.25, 4.9, 7.55, 10.2, 12.85].filter(v => v < height - .45)) {
      const lit = (i * 13 + Math.round(localZ) * 7 + Math.round(y * 10)) % 9 < 3;
      orientedBox(g, [.92, 1.1, .035], [x, y, localZ - .516], lit ? light : material);
    }
  }
}

function lowRise(g: CityGeometry, x: number, z: number, width: number, depth: number,
  height: number, wall: THREE.Material, roof: THREE.Material, glass: THREE.Material,
  light: THREE.Material, seed: number) {
  orientedBox(g, [width, height, depth], [x, height / 2, z], wall);
  orientedBox(g, [width + .18, .34, depth + .18], [x, height + .17, z], roof);
  // The front is the side facing the bridge approach.  Thin glazing and a
  // recessed shop band break up the OSM-like solid blocks at eye level.
  facadeWindows(g, x, z - depth / 2 - .018, width, height, glass, light);
  orientedBox(g, [width * .62, .12, .12], [x + (seed % 2 ? -.12 : .12), 1.48, z - depth / 2 - .09], light);
  for (const side of [-1, 1]) {
    orientedBox(g, [.12, Math.min(height * .72, 9), depth * .82],
      [x + side * (width / 2 + .065), Math.min(height * .42, 4.6), z], roof);
  }
}

function tree(g: CityGeometry, x: number, z: number, scale: number,
  trunk: THREE.Material, crown: THREE.Material, accent: THREE.Material) {
  const base = world(x, 0, z);
  const stem = new THREE.CylinderGeometry(.13 * scale, .19 * scale, 2.1 * scale, 6);
  stem.translate(0, 1.05 * scale, 0);
  g.add(stem, trunk, base, yawQuaternion());
  const canopy = new THREE.IcosahedronGeometry(1.25 * scale, 1);
  canopy.translate(0, 3.2 * scale, 0);
  g.add(canopy, crown, world(x, 0, z), yawQuaternion());
  const highlight = new THREE.SphereGeometry(.34 * scale, 8, 6);
  highlight.translate(.52 * scale, 3.38 * scale, -.24 * scale);
  g.add(highlight, accent, world(x, 0, z), yawQuaternion());
}

function lamp(g: CityGeometry, x: number, z: number, poleHeight: number,
  steel: THREE.Material, glow: THREE.Material) {
  const base = world(x, 0, z);
  const top = world(x, poleHeight, z);
  g.beam(base, top, .11, steel, .11, true);
  orientedBox(g, [.38, .12, .18], [x, poleHeight, z], glow);
  orientedBox(g, [.07, .18, .07], [x, poleHeight - .16, z], glow);
}

function bridgeheadRoads(g: CityGeometry, side: -1 | 1, asphalt: THREE.Material,
  paint: THREE.Material, curb: THREE.Material, rail: THREE.Material) {
  const start = side * NANPU_SURROUNDINGS.bridgeEnd;
  // Four short, sloped sections carry the deck down to the existing street
  // plane.  The top edge stops 18 m short of the bridge body to avoid coplanar
  // faces with the bridge generator.
  const sections = [
    [start + side * 18, start + side * 73, 47.9, 37.8],
    [start + side * 73, start + side * 142, 37.8, 24.1],
    [start + side * 142, start + side * 222, 24.1, 10.5],
    [start + side * 222, start + side * 324, 10.5, 1.2],
  ] as const;
  for (const [z0, z1, y0, y1] of sections) {
    const length = Math.abs(z1 - z0), mid = (z0 + z1) / 2;
    const pitch = Math.atan2(y1 - y0, z1 - z0);
    orientedBox(g, [23.4, .34, length], [0, (y0 + y1) / 2, mid], asphalt, pitch);
    for (const lane of [-7.8, 0, 7.8]) {
      orientedBox(g, [.09, .026, length - 7], [lane, (y0 + y1) / 2 + .2, mid], paint, pitch);
    }
    for (const edge of [-1, 1]) {
      orientedBox(g, [.42, 1.05, length], [edge * 12.25, (y0 + y1) / 2 - .4, mid], curb, pitch);
      orientedBox(g, [.08, .08, length], [edge * 13.0, (y0 + y1) / 2 + .35, mid], rail, pitch);
    }
  }
  // Low retaining walls and a pair of under-ramp piers give the approach a
  // believable load path without duplicating the bridge's main supports.
  for (const edge of [-1, 1]) {
    for (const [z, y, h] of [[side * 520, 22, 10], [side * 598, 10, 6], [side * 666, 3.2, 2.8]] as const) {
      orientedBox(g, [1.0, h, 42], [edge * 13.35, y, z], curb);
    }
  }
  for (const z of [side * 500, side * 565]) {
    orientedBox(g, [2.4, 13.5, 2.4], [-8.7, 6.75, z], curb);
    orientedBox(g, [2.4, 13.5, 2.4], [8.7, 6.75, z], curb);
  }
}

function bridgeheadScene(g: CityGeometry, side: -1 | 1, wall: THREE.Material,
  roof: THREE.Material, glass: THREE.Material, light: THREE.Material,
  asphalt: THREE.Material, paint: THREE.Material, curb: THREE.Material,
  steel: THREE.Material, rail: THREE.Material, green: THREE.Material,
  greenAccent: THREE.Material, trunk: THREE.Material) {
  const z = side * 590;
  // Puxi carries a tighter row of service shops. Pudong has broader blocks and
  // a planted forecourt beside the existing bicycle-store frontage.
  if (side > 0) {
    lowRise(g, -52, z + 16, 42, 31, 12.4, wall, roof, glass, light, 1);
    lowRise(g, 48, z + 34, 52, 36, 16.8, wall, roof, glass, light, 2);
    lowRise(g, -44, z - 47, 32, 27, 9.8, wall, roof, glass, light, 3);
  } else {
    lowRise(g, 51, z - 4, 54, 40, 19.2, wall, roof, glass, light, 4);
    lowRise(g, -49, z + 47, 38, 32, 13.2, wall, roof, glass, light, 5);
    lowRise(g, 7, z - 50, 31, 24, 8.6, wall, roof, glass, light, 6);
  }
  // Sidewalks and a small paved forecourt stay outside the highway envelope.
  for (const edge of [-1, 1]) {
    orientedBox(g, [4.2, .16, 248], [edge * 17.4, .16, side * 575], curb);
    for (let i = 0; i < 9; i++) {
      const pz = side * (472 + i * 27);
      tree(g, edge * (19.7 + (i % 2) * 1.8), pz, .75 + (i % 3) * .08, trunk, green, greenAccent);
      lamp(g, edge * 15.25, pz + side * 6, 5.8 + (i % 2) * .4, steel, light);
    }
  }
  // A planted median at the foot of each ramp softens the road-to-building
  // transition and remains below the approach clear height.
  orientedBox(g, [2.25, .18, 78], [0, .14, side * 637], curb);
  for (let i = 0; i < 10; i++) tree(g, (i % 2 ? -.48 : .48), side * (603 + i * 7.1), .42, trunk, green, greenAccent);
  bridgeheadRoads(g, side, asphalt, paint, curb, rail);
}

export function createNanpuSurroundings(material: MaterialFactory) {
  const root = new THREE.Group();
  root.name = `Nanpu Bridge surroundings | ${NANPU_SURROUNDINGS_REVISION}`;
  root.userData.spaceId = NANPU_SURROUNDINGS_REVISION;
  root.userData.spaceExport = true;
  root.userData.spaceBridge = 'nanpu';
  root.userData.spaceLod = { near: NANPU_SURROUNDINGS.near, far: NANPU_SURROUNDINGS.far, fade: 180 };
  root.userData.spaceNanpuSurroundings = {
    revision: NANPU_SURROUNDINGS_REVISION,
    zones: ['Puxi bridgehead', 'Pudong bridgehead'],
    ramps: 8,
    lowRiseBlocks: 6,
    trees: 56,
    lamps: 36,
    estimated: NANPU_SURROUNDINGS.estimated,
  };

  const g = new CityGeometry();
  const wall = material(0xb3afa4, .04, .78);
  const wallAlt = material(0x8d948f, .12, .68);
  const roof = material(0x343d40, .24, .58);
  const glass = material(0x6f9198, .2, .22);
  const light = material(0xf2c984, .08, .38, 1.35);
  const asphalt = material(0x30363a, .01, .95);
  const paint = material(0xd5cba9, .02, .8);
  const curb = material(0x97978e, .03, .72);
  const steel = material(0x66716f, .45, .5);
  const rail = material(0xb6beb9, .48, .35);
  const green = material(0x536c45, .02, .94);
  const greenAccent = material(0x81965a, .01, .88);
  const trunk = material(0x58473a, .04, .9);
  bridgeheadScene(g, 1, wall, roof, glass, light, asphalt, paint, curb, steel, rail, green, greenAccent, trunk);
  bridgeheadScene(g, -1, wallAlt, roof, glass, light, asphalt, paint, curb, steel, rail, green, greenAccent, trunk);

  const mesh = g.finish();
  mesh.name = 'Nanpu bridgehead roads low-rise planting and lights';
  root.add(mesh);
  return root;
}

export const NANPU_SURROUNDINGS_CAMERA_PRESETS = {
  puxiBridgehead: { position: world(-66, 8.4, 554), target: world(0, 19, 450), fov: 48 },
  pudongBridgehead: { position: world(56, 7.4, -552), target: world(0, 17, -446), fov: 48 },
  underApproach: { position: world(18, 5.2, -548), target: world(0, 12, -492), fov: 56 },
} as const;
