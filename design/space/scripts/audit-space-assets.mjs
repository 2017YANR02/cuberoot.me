#!/usr/bin/env node
// Read-only inventory for the published Space assets.
// It does not decode geometry or rewrite a manifest. The GLB reader only
// fetches the JSON chunk, so a multi-gigabyte city export remains cheap to
// inspect before a conversion or release.
import assert from 'node:assert/strict';
import {closeSync, existsSync, fstatSync, openSync, readdirSync, readFileSync, readSync, statSync} from 'node:fs';
import {basename, dirname, extname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const assets = resolve(root, 'core/packages/client/public/assets/space');
const blender = join(assets, 'blender-v1');
const stream = join(assets, 'shanghai-stream');
const v2 = join(assets, 'v2');
const digest = /^[0-9a-f]{64}$/;

function readExactly(fd, target, position) {
  let offset = 0;
  while (offset < target.length) {
    const count = readSync(fd, target, offset, target.length - offset, position + offset);
    if (!count) throw new Error(`Unexpected end of file at ${position + offset}`);
    offset += count;
  }
}

function readGltfJson(file) {
  const fd = openSync(file, 'r');
  try {
    const header = Buffer.alloc(20);
    readExactly(fd, header, 0);
    assert.equal(header.toString('ascii', 0, 4), 'glTF', `${file} is not a GLB`);
    assert.equal(header.readUInt32LE(4), 2, `${file} is not glTF 2`);
    assert.equal(header.toString('ascii', 16, 20), 'JSON', `${file} has an invalid JSON chunk type`);
    const jsonBytes = header.readUInt32LE(12);
    assert(jsonBytes > 0 && jsonBytes <= fstatSync(fd).size - 20, `${file} has an invalid JSON chunk`);
    const chunk = Buffer.alloc(jsonBytes);
    readExactly(fd, chunk, 20);
    return JSON.parse(chunk.toString('utf8').replace(/[\u0000 ]+$/, ''));
  } finally {
    closeSync(fd);
  }
}

function increment(map, key, amount = 1) {
  map[key] = (map[key] ?? 0) + amount;
}

function formatCounts(map) {
  return Object.fromEntries(Object.entries(map).sort(([a], [b]) => a.localeCompare(b)));
}

function inspectGltf(json) {
  const extensions = [...(json.extensionsUsed ?? [])];
  const required = [...(json.extensionsRequired ?? [])];
  const meshoptViews = (json.bufferViews ?? []).filter(view => view.extensions?.EXT_meshopt_compression).length;
  const basisImages = (json.images ?? []).filter(image => image.extensions?.KHR_texture_basisu).length;
  const lodNodes = (json.nodes ?? []).filter(node => node.extensions?.MSFT_lod).length;
  const uriFormats = {};
  for (const image of json.images ?? []) {
    if (typeof image.uri !== 'string') continue;
    increment(uriFormats, extname(image.uri).toLowerCase() || '(embedded)');
  }
  return {
    extensions,
    required,
    meshes: json.meshes?.length ?? 0,
    nodes: json.nodes?.length ?? 0,
    bufferViews: json.bufferViews?.length ?? 0,
    images: json.images?.length ?? 0,
    meshoptViews,
    basisImages,
    lodNodes,
    uriFormats: formatCounts(uriFormats),
  };
}

function inspectManifest(file, check) {
  const manifest = JSON.parse(readFileSync(file, 'utf8'));
  assert.equal(typeof manifest.asset, 'string', `${file} asset missing`);
  assert.equal(manifest.schemaVersion, 2, `${file} schema version`);
  assert(digest.test(manifest.sha256), `${file} checksum missing`);
  const glb = join(dirname(file), `${basename(file, '.json')}.glb`);
  const result = {
    asset: manifest.asset,
    manifest: file.slice(root.length + 1),
    glb: glb.slice(root.length + 1),
    bytes: manifest.bytes,
    actualBytes: existsSync(glb) ? statSync(glb).size : null,
    textures: manifest.textures?.length ?? 0,
    textureFormats: {},
    missingTextures: [],
    gltf: null,
  };
  for (const texture of manifest.textures ?? []) {
    assert(typeof texture === 'string' && texture.startsWith('textures/'), `${file} texture path`);
    increment(result.textureFormats, extname(texture).toLowerCase() || '(unknown)');
    const path = join(dirname(file), texture);
    if (!existsSync(path)) result.missingTextures.push(texture);
  }
  result.textureFormats = formatCounts(result.textureFormats);
  if (check) {
    assert.equal(result.actualBytes, result.bytes, `${file} GLB size mismatch`);
    assert.equal(result.missingTextures.length, 0, `${file} texture missing`);
  }
  if (existsSync(glb)) result.gltf = inspectGltf(readGltfJson(glb));
  else if (check) throw new Error(`${file} GLB missing`);
  return result;
}

function inspectStream(check) {
  const file = join(stream, 'index.json');
  if (!existsSync(file)) return null;
  const pack = JSON.parse(readFileSync(file, 'utf8'));
  assert.equal(pack.version, 1, `${file} version`);
  assert(digest.test(pack.source), `${file} source checksum missing`);
  const layers = pack.increment ? [pack,pack.increment] : [pack];
  const records = layers.flatMap(layer => [layer.base, ...(layer.meshoptBase ? [layer.meshoptBase] : []),
    ...(layer.tiles ?? []), ...(layer.textures ?? [])]);
  const missing = [];
  for (const record of records) {
    if (!record || !digest.test(record.sha256) || !Number.isSafeInteger(record.bytes) || record.bytes <= 0) {
      throw new Error(`${file} contains an invalid record`);
    }
    const path = join(stream, `${record.sha256}.${record.format}`);
    if (!existsSync(path)) missing.push(path.slice(root.length + 1));
  }
  if (check) assert.equal(missing.length, 0, `${file} references missing objects`);
  return {
    manifest: file.slice(root.length + 1),
    tiles: layers.reduce((n,l)=>n+(l.tiles?.length ?? 0),0),
    incrementBytes: pack.increment?.base.bytes ?? null,
    incrementMeshoptBytes: pack.increment?.meshoptBase?.bytes ?? null,
    baseBytes: pack.base?.bytes ?? null,
    baseDecoded: pack.base?.decoded ?? null,
    meshoptBytes: pack.meshoptBase?.bytes ?? null,
    meshoptDecoded: pack.meshoptBase?.decoded ?? null,
    meshoptRatio: pack.meshoptBase ? pack.meshoptBase.bytes / pack.base.bytes : null,
    textures: (pack.textures ?? []).length,
    missingObjects: missing,
  };
}

function inspectV2() {
  if (!existsSync(v2)) return [];
  const result = [];
  for (const directory of readdirSync(v2, {withFileTypes: true})) {
    if (!directory.isDirectory()) continue;
    const file = join(v2, directory.name, 'model.gltf');
    if (!existsSync(file)) continue;
    const gltf = JSON.parse(readFileSync(file, 'utf8'));
    result.push({asset: directory.name, gltf: inspectGltf(gltf)});
  }
  return result.sort((a, b) => a.asset.localeCompare(b.asset));
}

function audit({check = false} = {}) {
  const manifests = readdirSync(blender)
    .filter(file => file.endsWith('.json'))
    .sort()
    .map(file => inspectManifest(join(blender, file), check));
  return {root, blender: manifests, stream: inspectStream(check), v2: inspectV2()};
}

function printReport(report) {
  const all = [...report.blender.map(item => item.gltf).filter(Boolean), ...report.v2.map(item => item.gltf)];
  const meshopt = all.reduce((sum, item) => sum + item.meshoptViews, 0);
  const basis = all.reduce((sum, item) => sum + item.basisImages, 0);
  const lod = all.reduce((sum, item) => sum + item.lodNodes, 0);
  const textureFormats = {};
  for (const item of report.blender) for (const [format, count] of Object.entries(item.textureFormats)) increment(textureFormats, format, count);
  console.log('Space asset performance audit');
  console.log(`Blender manifests ${report.blender.length}`);
  console.log(`Blender texture files ${Object.entries(formatCounts(textureFormats)).map(([format, count]) => `${format}=${count}`).join(', ') || 'none'}`);
  console.log(`glTF meshopt views ${meshopt}`);
  console.log(`glTF Basis images ${basis}`);
  console.log(`glTF MSFT_lod nodes ${lod}`);
  if (report.stream) {
    const stream = report.stream;
    const ratio = stream.meshoptRatio == null ? 'none' : `${(stream.meshoptRatio * 100).toFixed(1)}%`;
    console.log(`Shanghai stream tiles ${stream.tiles}`);
    console.log(`Shanghai stream base ${stream.baseBytes} B, meshopt ${stream.meshoptBytes ?? 'none'} B (${ratio})`);
    console.log(`Shanghai stream textures ${stream.textures}`);
  }
  const missing = [...report.blender.flatMap(item => item.missingTextures), ...(report.stream?.missingObjects ?? [])];
  console.log(`Missing referenced files ${missing.length}`);
  if (missing.length) for (const file of missing.slice(0, 20)) console.log(`  ${file}`);
}

const check = process.argv.includes('--check');
const json = process.argv.includes('--json');
const report = audit({check});
if (json) console.log(JSON.stringify(report, null, 2));
else printReport(report);
