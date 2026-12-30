// Include only the current stream generation, plus the authored rooms. Never
// link to a checkout, recursively copy old stream versions or embed the .blend.
import { lstat, readFile, readdir, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { require as loadTs } from 'tsx/cjs/api';
import { checkLineage, sha256, validateRecords } from '../../../../../design/space/scripts/shanghai-stream-assets.mjs';
import { prepareShanghaiChart } from '../space-atlas-chart.mjs';

const prefix = 'assets/space/';
const stream = prefix + 'shanghai-stream/';
const blender = prefix + 'blender-v1/';

// Resolve all published inputs before touching the output. Preserve the
// exact manifests we inspected, even if a new export lands during cloning.
export async function worldAssets(root) {
  const publicRoot = join(root, 'public');
  const game = join(root, 'app/[lang]/space');
  const files = new Map();
  const select = async (key, expected, digest) => {
    if (files.has(key)) return;
    const info = await lstat(join(publicRoot, key));
    if (!info.isFile() || !info.size || (expected !== undefined && expected !== info.size))
      throw Error('Invalid or changed asset ' + key);
    files.set(key, { bytes: info.size, digest });
  };
  const manifest = async (key) => {
    const data = await readFile(join(publicRoot, key));
    await select(key, data.length, sha256(data));
    return JSON.parse(data);
  };

  // Use the garage's model list. A directory walk would silently skip a
  // missing card or include unrelated workshop renders from an older build.
  const { carModels } = loadTs(join(game, 'road-fleet/kit.ts'), import.meta.url);
  for (const model of carModels) {
    const key = prefix + 'vehicles/' + model + '.webp';
    const image = await readFile(join(publicRoot, key)).catch(error => {
      if (error.code !== 'ENOENT') throw error;
      throw Error('Missing garage thumbnail for ' + model + '. Generate public/' + key + ' before packaging Cube Space.');
    });
    if (image.length < 20 || image.toString('ascii', 0, 4) !== 'RIFF' || image.toString('ascii', 8, 12) !== 'WEBP' ||
        image.readUInt32LE(4) + 8 !== image.length) throw Error('Invalid or incomplete WebP thumbnail: ' + key);
    await select(key, image.length, sha256(image));
  }

  const pack = await manifest(stream + 'index.json');
  const source = await manifest(blender + 'shanghai.json');
  if (pack.source !== source.sha256 || !pack.meshoptBase || !pack.budgets || !pack.lineage)
    throw Error('Incomplete city stream');
  const auditFile = join(root, '../../../design/space/references/shanghai-resource-manifest-20261227.json');
  const audit = checkLineage(pack, await readFile(auditFile));
  if (audit.authoritativeVisualSource.glb.sidecarSha256 !== files.get(blender + 'shanghai.json').digest)
    throw Error('Shanghai export changed since the stream was prepared');
  // Includes both base encodings, optional incremental layers and shared textures.
  for (const [name, record] of validateRecords(pack)) {
    await select(stream + name, record.bytes, record.sha256);
  }
  // The same survey drives city collisions and the offline vector chart.
  await select(prefix + 'shanghai-v1/huangpu.json', audit.collision.bytes, audit.collision.sha256);
  // checkLineage binds the manifest to the stream, not to files on disk.
  for (const name of ['atlas/regions.ts', 'atlas/map-regions.ts', 'space-shanghai-cameras.json']) {
    const record = audit.atlas.inputs.find(row => row.path === 'core/packages/client/app/[lang]/space/' + name);
    if (!record || sha256(await readFile(join(game, name))) !== record.sha256)
      throw Error('Atlas input changed since the stream was prepared: ' + name);
  }
  // Register before visit() so snapshot.py verifies the actual cloned bytes.
  for (const name of ['SOURCE.json', 'skyline-261218.json.gz']) {
    const key = prefix + 'shanghai-v1/' + name;
    const record = audit.sourceAssessment.inputs.find(row => row.path === 'core/packages/client/public/' + key);
    if (!record || !/^[a-f0-9]{64}$/.test(record.sha256) || !Number.isSafeInteger(record.bytes))
      throw Error('Missing or invalid map input in the Shanghai manifest: ' + name);
    await select(key, record.bytes, record.sha256);
  }
  for (const clip of audit.audio.clips) {
    if (!/^[a-z0-9-]+$/.test(clip.id) || !/^[a-f0-9]{64}$/.test(clip.sha256) || !Number.isSafeInteger(clip.bytes))
      throw Error('Invalid Shanghai sound record ' + clip.id);
    await select(prefix + 'sounds/' + clip.id + '.mp3', clip.bytes, clip.sha256);
  }

  // Never walk the shared texture cache. It also contains earlier exports
  // and the uncut city's source images, which the stream replaces.
  const { ROOMS, ENVIRONMENTS } = loadTs(join(game, 'space-state.ts'), import.meta.url);
  const rooms = Object.keys(ROOMS).flatMap(room => Object.keys(ENVIRONMENTS).map(env => room + '-' + env));
  for (const asset of [...rooms, 'liandao']) {
    const model = await manifest(blender + asset + '.json');
    if (model.asset !== asset || model.schemaVersion !== 2 || !/^[a-f0-9]{64}$/.test(model.sha256) ||
        !Number.isSafeInteger(model.bytes) || !Array.isArray(model.textures))
      throw Error('Invalid Blender manifest ' + asset);
    await select(blender + asset + '.glb', model.bytes, model.sha256);
    for (const texture of model.textures) {
      const match = /^textures\/([a-f0-9]{24})\.(?:png|jpg|webp)$/.exec(texture);
      if (!match) throw Error('Invalid texture in ' + asset);
      await select(blender + texture, undefined, match[1]);
    }
  }
  const { silhouetteFile } = loadTs(join(game, 'space-shanghai-silhouettes.ts'), import.meta.url);
  if (!/^districts-[0-9-]+\.json\.gz$/.test(silhouetteFile)) throw Error('Missing active district layer');
  await select(prefix + 'shanghai-v1/' + silhouetteFile);
  async function visit(folder) {
    for (const entry of await readdir(join(publicRoot, folder), { withFileTypes: true })) {
      if (entry.name.startsWith('.')) continue;
      // Rebuild the chart from this snapshot. Ignore both chart cache formats.
      if (folder === prefix + 'atlas' && ['shanghai', 'shanghai.geojson'].includes(entry.name)) continue;
      if (folder === prefix + 'shanghai-v1' && entry.name.startsWith('districts-')) continue;
      const key = folder + '/' + entry.name;
      if (folder === prefix + 'sounds' && key.endsWith('.mp3') && !files.has(key))
        throw Error('Sound missing from Shanghai resource manifest: ' + key);
      if (entry.isDirectory()) await visit(key);
      else if (entry.isFile()) await select(key);
      else throw Error('Unsupported asset ' + key);
    }
  }
  for (const dir of ['atlas', 'shanghai-v1', 'sounds', 'v1', 'v2', 'v3']) await visit(prefix + dir);
  // A directory walk alone silently skips a missing local map image.
  // Offline mode disables remote tiles. Require its full overview pyramid.
  for (const name of ['east-asia', 'haizhou-bay', 'liandao-preview', 'liandao-coast', 'liandao-20261201']) {
    await select(prefix + 'atlas/' + name + '.webp');
  }
  for (let z = 0; z <= 2; z++)
    for (let y = 0; y < 2 ** z; y++)
      for (let x = 0; x < 2 ** z; x++)
        await select(prefix + 'atlas/blue-marble/' + [z, y, x].join('-') + '.jpg');
  await visit('vendor/space-basis');
  await visit('icons');
  const { version } = JSON.parse(await readFile(join(root, 'node_modules/maplibre-gl/package.json'), 'utf8'));
  await select('maplibre/' + version + '/maplibre-gl-worker.mjs');
  await select('maplibre/' + version + '/maplibre-gl-shared.mjs');
  await visit('maplibre/' + version);
  await select('countries-110m.geojson');
  await select('cn_disputed_patches.geojson');
  return { files, source: pack.source };
}

export async function packageWorld(root, out) {
  const { files, source } = await worldAssets(root);
  const publicRoot = join(root, 'public');
  execFileSync('python3', [fileURLToPath(new URL('./snapshot.py', import.meta.url)), publicRoot, out], {
    input: JSON.stringify(Object.fromEntries(files)),
  });
  let count = files.size;
  let bytes = 0;
  for (const file of files.values()) bytes += file.bytes;
  const chart = await prepareShanghaiChart(join(out, prefix));
  for (const size of Object.values(chart)) {
    bytes += size;
    count++;
  }
  bytes += (await stat(join(out, prefix, 'atlas/shanghai/index.json'))).size;
  count++;
  console.log('Offline world:', count, 'files,', bytes, 'bytes, source', source.slice(0, 12));
}
