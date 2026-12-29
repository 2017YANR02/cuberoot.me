/**
 * Export the independent Lupu Bridge refinement without opening or saving the
 * formal Shanghai Blender scene.
 *
 * The source module uses the same Shanghai world coordinates as the city
 * bridge registry. By default the result is an additive detail layer and
 * leaves the formal road deck to the city scene. Pass `--include-deck` for a
 * self-contained standalone preview. The bridge road graph remains owned by
 * the full city scene and is not duplicated here.
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { createRequire } from 'node:module';
import { compileFunction } from 'node:vm';
import { buildSync } from '/Users/cuberoot/Developer/cuberoot.me/core/node_modules/esbuild/lib/main.js';

const root = '/Users/cuberoot/Developer/cuberoot.me';
const client = resolve(root, 'core/packages/client');
const require = createRequire(resolve(client, 'package.json'));
const includeDeck = process.argv.includes('--include-deck');
const outputArg = process.argv.find(value => value.startsWith('--output='));
const output = resolve(root, outputArg ? outputArg.slice('--output='.length) : '.tmp/cache/lupu-bridge-detail.glb');

// Bundle the TypeScript module in isolation so this export never imports the
// city scene or writes to any formal asset.
const bundle = buildSync({
  stdin: {
    resolveDir: client,
    contents: `
      export { createLupuBridgeDetail, lupuDetailMeta, lupuDetailRevision } from './app/[lang]/space/space-shanghai-lupu-detail';
      export { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
      export { Group, MeshStandardMaterial } from 'three';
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
  filename: 'lupu-detail-bundle.cjs',
})(authored, authored.exports, require);
const lib = authored.exports;

// GLTFExporter uses FileReader for the final binary assembly. Keep the
// polyfill local to this one-shot authoring script.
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
  value.customProgramCacheKey = () => 'shanghai-illumination-uniform-v1';
  return value;
}

const rootGroup = new lib.Group();
rootGroup.name = 'Lupu Bridge independent detail';
rootGroup.userData.spaceId = 'shanghai/lupu-bridge-detail';
rootGroup.userData.spaceRevision = lib.lupuDetailRevision;
rootGroup.userData.spaceCoordinateSystem = 'Shanghai world coordinates, Y-up, metres';
rootGroup.userData.spaceEstimated = true;
const detail = lib.createLupuBridgeDetail(material, { includeDeck });
rootGroup.add(detail);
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

mkdirSync(dirname(output), { recursive: true });
writeFileSync(output, Buffer.from(glb));

let meshes = 0;
let triangles = 0;
rootGroup.traverse(object => {
  if (!object.isMesh) return;
  meshes++;
  triangles += object.geometry.index
    ? object.geometry.index.count / 3
    : object.geometry.attributes.position.count / 3;
});
const metadata = {
  version: 1,
  generatedAt: new Date().toISOString(),
  source: 'core/packages/client/app/[lang]/space/space-shanghai-lupu-detail.ts',
  revision: lib.lupuDetailRevision,
  coordinateSystem: 'Shanghai world coordinates, Y-up, metres',
  centre: lib.lupuDetailMeta.centre,
  angle: lib.lupuDetailMeta.angle,
  deck: lib.lupuDetailMeta.deck,
  mainSpan: lib.lupuDetailMeta.mainSpan,
  overallLength: lib.lupuDetailMeta.overallLength,
  archRise: lib.lupuDetailMeta.archRise,
  includeDeck,
  meshes,
  triangles,
  output,
  bytes: Buffer.byteLength(glb),
};
writeFileSync(output.replace(/\.glb$/, '.json'), JSON.stringify(metadata, null, 2) + '\n');
console.log(JSON.stringify(metadata, null, 2));
