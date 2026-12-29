/**
 * Export the reviewed Huishan riverfront fittings as a loadable, independent
 * GLB. This script bundles the existing Shanghai runtime modules in isolation
 * and never opens or writes the canonical Blender scene.
 *
 * The output keeps Shanghai world coordinates in metres, Y-up. It includes
 * the existing bankAB03, bankAB05 and bankAB07 detail modules plus a small,
 * separable safety kit for the film close-up. The city water surface, roads,
 * collision graph and buildings remain owned by the full Shanghai scene.
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { createRequire } from 'node:module';
import { compileFunction } from 'node:vm';
import { buildSync } from '/Users/cuberoot/Developer/cuberoot.me/core/node_modules/esbuild/lib/main.js';

const root = '/Users/cuberoot/Developer/cuberoot.me';
const client = resolve(root, 'core/packages/client');
const require = createRequire(resolve(client, 'package.json'));

const bundle = buildSync({
  stdin: {
    resolveDir: client,
    contents: `
      export { bankAB03 } from './app/[lang]/space/space-shanghai-bank-ab03';
      export { bankAB05 } from './app/[lang]/space/space-shanghai-bank-ab05';
      export { bankAB07 } from './app/[lang]/space/space-shanghai-bank-ab07';
      export { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
      export { BoxGeometry, CylinderGeometry, Group, Mesh, MeshStandardMaterial,
        TorusGeometry, TubeGeometry, CatmullRomCurve3, Vector3 } from 'three';
    `,
  },
  bundle: true,
  write: false,
  format: 'cjs',
  platform: 'node',
  minifyWhitespace: true,
});

const authored = { exports: {} };
compileFunction(bundle.outputFiles[0].text, ['module', 'exports', 'require'], {
  filename: 'huishan-marina-module-bundle.cjs',
})(authored, authored.exports, require);
const lib = authored.exports;

if (!globalThis.FileReader) {
  globalThis.FileReader = class {
    readAsArrayBuffer(blob) {
      blob.arrayBuffer().then(result => {
        this.result = result;
        this.onloadend?.();
      }).catch(error => this.onerror?.(error));
    }
    readAsDataURL(blob) {
      blob.arrayBuffer().then(buffer => {
        this.result = `data:application/octet-stream;base64,${Buffer.from(buffer).toString('base64')}`;
        this.onloadend?.();
      }).catch(error => this.onerror?.(error));
    }
  };
}

function material(color, metalness = 0, roughness = .8, illumination = 0) {
  const value = new lib.MeshStandardMaterial({ color, metalness, roughness });
  value.userData.spaceIllumination = illumination;
  value.userData.spaceCoordinateSystem = 'Shanghai world coordinates, Y-up, metres';
  value.customProgramCacheKey = () => 'shanghai-illumination-uniform-v1';
  return value;
}

function box(group, materialValue, size, position, name) {
  const mesh = new lib.Mesh(new lib.BoxGeometry(...size), materialValue);
  mesh.position.set(...position);
  mesh.name = name;
  mesh.userData.spaceExport = true;
  group.add(mesh);
  return mesh;
}

function cylinder(group, materialValue, radius, depth, position, name, segments = 16) {
  const mesh = new lib.Mesh(new lib.CylinderGeometry(radius, radius, depth, segments), materialValue);
  mesh.position.set(...position);
  mesh.name = name;
  mesh.userData.spaceExport = true;
  group.add(mesh);
  return mesh;
}

function safetyKit() {
  const group = new lib.Group();
  group.name = 'Huishan independent safety equipment';
  group.userData.spaceId = 'shanghai/huishan-marina-safety-kit';
  group.userData.spaceRevision = 'huishan-marina-safety-20261227';
  group.userData.spaceEstimated = true;

  const orange = material(0xff6a23, .08, .39, .18);
  const reflective = material(0xf6eee0, .02, .34, .42);
  const red = material(0xc42e2b, .24, .44, .08);
  const white = material(0xf2f2ea, .08, .45, .04);
  const steel = material(0x65757b, .62, .35, .12);
  const glass = material(0x91cbd1, .25, .2, .12);
  const rope = material(0xd3b17c, .03, .78, .04);

  // Life rings sit on the river-facing rails. Locations line up with the
  // existing AB05 north finger and AB07 outer landing in world coordinates.
  const ringSites = [
    { x: 889.05, y: 1.58, z: 140.22, yaw: Math.PI / 2, label: 'AB05 north finger' },
    { x: 1043.05, y: 1.77, z: 248.37, yaw: Math.PI / 2, label: 'AB07 outer landing' },
    { x: 685.72, y: 1.50, z: 239.12, yaw: 0, label: 'AB03 west berth' },
  ];
  for (const site of ringSites) {
    const ring = new lib.Mesh(new lib.TorusGeometry(.39, .062, 12, 32), orange);
    ring.position.set(site.x, site.y, site.z);
    ring.rotation.set(0, site.yaw, 0);
    ring.name = `Life ring | ${site.label}`;
    ring.userData.spaceExport = true;
    ring.userData.spaceSafety = 'life-ring';
    group.add(ring);

    // Two short reflective bars mimic the segmented retro-reflective tape
    // found on marine rings without hiding the orange body.
    const tapeA = box(group, reflective, [.07, .13, .25], [site.x - .30, site.y, site.z], `Life ring tape A | ${site.label}`);
    const tapeB = box(group, reflective, [.07, .13, .25], [site.x + .30, site.y, site.z], `Life ring tape B | ${site.label}`);
    tapeA.rotation.y = site.yaw;
    tapeB.rotation.y = site.yaw;

    const tether = new lib.Mesh(new lib.TubeGeometry(
      new lib.CatmullRomCurve3([
        new lib.Vector3(site.x, site.y - .30, site.z),
        new lib.Vector3(site.x + .11, site.y - .46, site.z + .06),
        new lib.Vector3(site.x + .23, site.y - .42, site.z + .16),
      ]), 12, .018, 5, false), rope);
    tether.name = `Life ring tether | ${site.label}`;
    tether.userData.spaceExport = true;
    group.add(tether);
  }

  // Red shore-power / emergency cabinets are mounted above the AB05 landings.
  for (const [x, z, label] of [[899.2, 138.28, 'south approach'], [914.1, 150.92, 'north approach']]) {
    box(group, red, [.48, .84, .19], [x, 1.18, z], `Emergency cabinet | ${label}`);
    box(group, white, [.23, .28, .012], [x, 1.42, z - .101], `Emergency cabinet label | ${label}`);
    box(group, glass, [.18, .14, .014], [x, 1.42, z - .111], `Emergency cabinet window | ${label}`);
    cylinder(group, steel, .025, .28, [x - .12, 1.26, z - .112], `Emergency cabinet handle | ${label}`, 10)
      .rotation.x = Math.PI / 2;
  }

  // A pair of low bollard collars and striped caution plates make the
  // mooring edge legible in a close shot while remaining independent.
  for (const [x, z, label] of [[1041.1, 248.08, 'outer head west'], [1045.0, 248.08, 'outer head east']]) {
    cylinder(group, steel, .12, .38, [x, .93, z], `Mooring collar | ${label}`, 12);
    box(group, reflective, [.18, .045, .36], [x, 1.15, z - .02], `Mooring collar stripe | ${label}`);
  }
  return group;
}

const rootGroup = new lib.Group();
rootGroup.name = 'Huishan riverfront independent fittings';
rootGroup.userData.spaceId = 'shanghai/huishan-marina-module';
rootGroup.userData.spaceRevision = 'huishan-marina-module-20261227';
rootGroup.userData.spaceCoordinateSystem = 'Shanghai world coordinates, Y-up, metres';
rootGroup.userData.spaceEstimated = true;
rootGroup.userData.spaceSource = 'core/packages/client/app/[lang]/space/space-shanghai-bank-ab03.ts, space-shanghai-bank-ab05.ts, space-shanghai-bank-ab07.ts';

const emptyLots = new Map();
const fittings = [
  ['bankAB03', lib.bankAB03.build(emptyLots, material)],
  ['bankAB05', lib.bankAB05.build(emptyLots, material)],
  ['bankAB07', lib.bankAB07.build(emptyLots, material)],
];
for (const [key, group] of fittings) {
  group.name = `Huishan ${key} independent detail`;
  group.userData.spaceId = `shanghai/${key.toLowerCase()}-independent-detail`;
  group.userData.spaceRevision = 'huishan-marina-module-20261227';
  group.userData.spaceExport = true;
  rootGroup.add(group);
}
rootGroup.add(safetyKit());
rootGroup.updateMatrixWorld(true);

const exporter = new lib.GLTFExporter();
const glb = await new Promise((resolvePromise, reject) => {
  exporter.parse(rootGroup, result => resolvePromise(result), error => reject(error), {
    binary: true,
    onlyVisible: true,
    trs: false,
    includeCustomExtensions: true,
  });
});
if (!(glb instanceof ArrayBuffer)) throw new Error('GLTFExporter did not return binary GLB');

const output = resolve(root, '.tmp/cache/huishan-marina-module.glb');
mkdirSync(dirname(output), { recursive: true });
writeFileSync(output, Buffer.from(glb));

let meshes = 0;
let triangles = 0;
const groups = [];
rootGroup.traverse(object => {
  if (object.isGroup) groups.push(object.name);
  if (!object.isMesh) return;
  meshes++;
  triangles += object.geometry.index
    ? object.geometry.index.count / 3
    : object.geometry.attributes.position.count / 3;
});
const metadata = {
  version: 1,
  generatedAt: new Date().toISOString(),
  source: [
    'core/packages/client/app/[lang]/space/space-shanghai-bank-ab03.ts',
    'core/packages/client/app/[lang]/space/space-shanghai-bank-ab05.ts',
    'core/packages/client/app/[lang]/space/space-shanghai-bank-ab07.ts',
  ],
  revision: 'huishan-marina-module-20261227',
  coordinateSystem: 'Shanghai world coordinates, Y-up, metres',
  sites: ['bankAB03', 'bankAB05', 'bankAB07'],
  safetyKit: ['life rings', 'reflective tape', 'emergency cabinets', 'mooring collars'],
  waterAndCityOwnedBy: 'full Shanghai scene',
  meshes,
  triangles,
  groups,
  output,
  bytes: Buffer.byteLength(glb),
};
writeFileSync(output.replace(/\.glb$/, '.json'), JSON.stringify(metadata, null, 2) + '\n');
console.log(JSON.stringify(metadata, null, 2));
