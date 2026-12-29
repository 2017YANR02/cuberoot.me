// Optional offline step. Use a local basisu CLI (e.g. @gpu-tex-enc/basis
// 1.16.4, Apache-2.0) via BASISU or PATH. No public files are written here.
// node design/space/scripts/shanghai-basis.mts [--stream DIR] [--output DIR]
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { createReadStream, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve, sep } from 'node:path';
import { parseArgs } from 'node:util';
import { createGunzip } from 'node:zlib';
import type { ShanghaiBasis } from '../../../core/packages/client/app/[lang]/space/space-shanghai-textures.ts';

const { values } = parseArgs({ options: { stream: {type:'string'}, output: {type:'string'} } });
const root = resolve(import.meta.dirname, '../../..');
const local = join(root, '.local-data/space');
const stream = resolve(values.stream ?? join(local, 'shanghai-stream'));
const output = resolve(values.output ?? join(local, 'phase1-20261228/basis'));
assert(output.startsWith(local + sep) && output !== stream, 'Choose a separate .local-data/space staging directory');
const sharp = createRequire(join(root, 'core/package.json'))('sharp');
const basisu = process.env.BASISU || 'basisu';
const run = (...args: string[]) => execFileSync(basisu, args, { encoding: 'utf8', timeout: 60000 });
const sha = (data: Buffer) => createHash('sha256').update(data).digest('hex');
const index = join(stream, 'index.json');
const manifest = readFileSync(index);
const pack = JSON.parse(manifest.toString());
const digest = /^[a-f0-9]{64}$/;
assert(pack.version === 1 && digest.test(pack.source) && digest.test(pack.base.sha256) && pack.base.format === 'glb.gz');
assert(Array.isArray(pack.textures));

// Only read the base's JSON chunk. Avoid inflating hundreds of MB of
// geometry or inferring image roles from filename order or material names.
async function colorMaps() {
  const file = createReadStream(join(stream, pack.base.sha256 + '.glb.gz'));
  const gzip = createGunzip();
  file.on('error', error => gzip.destroy(error)).pipe(gzip);
  let json: Buffer | undefined;
  let offset = 0;
  try {
    for await (const chunk of gzip) {
      if (!json) {
        assert(chunk.toString('ascii', 0, 4) === 'glTF' && chunk.readUInt32LE(4) === 2 &&
          chunk.readUInt32LE(8) === pack.base.decoded && chunk.readUInt32LE(16) === 0x4e4f534a);
        const length = chunk.readUInt32LE(12);
        assert(length > 0 && length <= 128 * 1024 * 1024);
        json = Buffer.allocUnsafe(length + 20);
      }
      offset += chunk.copy(json, offset);
      if (offset === json.length) break;
    }
  } finally {
    file.destroy();
    gzip.destroy();
  }
  assert(json && offset === json.length, 'Truncated Shanghai base');
  const doc = JSON.parse(json.toString('utf8', 20));
  const color = new Set<string>(), other = new Set<string>();
  for (const material of doc.materials) {
    for (const [key, value] of Object.entries({...material, ...material.pbrMetallicRoughness})) {
      if (!key.endsWith('Texture')) continue;
      const texture = doc.textures[(value as {index:number}).index];
      const uri = doc.images[texture.source].uri;
      const opaque = !material.alphaMode || material.alphaMode === 'OPAQUE';
      (key === 'baseColorTexture' && opaque ? color : other).add(uri);
    }
  }
  for (const uri of other) color.delete(uri);
  return color;
}

function save(filename: string, data: Buffer) {
  const target = join(output, filename);
  if (existsSync(target) && readFileSync(target).equals(data)) return;
  const temp = join(output, '.' + randomUUID());
  writeFileSync(temp, data, { flag: 'wx' });
  renameSync(temp, target);
}

const encoder = run('-version').split('\n')[0];
const colors = await colorMaps();
const basis: ShanghaiBasis = { version: 1, source: pack.source, variants: [] };
mkdirSync(output, { recursive: true });
assert.equal(realpathSync(output), output);
const scratch = join(root, '.tmp/scratch');
mkdirSync(scratch, { recursive: true });
const staging = mkdtempSync(join(scratch, 'shanghai-basis-'));
const png = join(staging, 'color.png'), ktx = join(staging, 'color.ktx2');
let originals = 0, compressed = 0;
const report = [];
try {
  for (const { format, sha256: webp, bytes } of pack.textures) {
    if (format !== 'webp' || !digest.test(webp) || !colors.has(webp + '.webp')) continue;
    const source = readFileSync(join(stream, webp + '.webp'));
    assert(source.length === bytes && sha(source) === webp, 'Stale WebP ' + webp);
    const input = sharp(source);
    const { width, height, hasAlpha } = await input.metadata();
    // Leave alpha-tested vegetation, data maps and non-block-aligned images unchanged.
    if (hasAlpha || width % 4 || height % 4) continue;
    await input.png().toFile(png);
    const log = run('-file', png, '-ktx2', '-q', '255', '-comp_level', '1', '-max_threads', '2',
      '-mipmap', '-mip_srgb', '-stats', '-output_file', ktx);
    const data = readFileSync(ktx);
    const luma = Number(/\.basis 709 Luma:[^\n]*PSNR:\s*([\d.]+)/.exec(log)?.[1]);
    const rgb = Number(/\.basis RGB Avg:[^\n]*PSNR:\s*([\d.]+)/.exec(log)?.[1]);
    // Keep the original for high-error or larger candidates.
    const keep = data.length < bytes && rgb >= 30 && luma >= 34;
    report.push({ webp, bytes, ktx2: data.length, rgbPSNR: rgb, lumaPSNR: luma, keep });
    if (!keep) continue;
    run('-validate', '-file', ktx);
    const descriptor = data.readUInt32LE(48);
    assert(data.readUInt32LE(20) === width && data.readUInt32LE(24) === height &&
      data.readUInt32LE(40) === 1 + Math.floor(Math.log2(Math.max(width, height))));
    assert(data[descriptor + 12] === 163 && data[descriptor + 14] === 2, 'Expected ETC1S with sRGB transfer');
    const sha256 = sha(data);
    save(sha256 + '.ktx2', data);
    basis.variants.push({ webp, sha256, format: 'ktx2', bytes: data.length, width, height, colorSpace: 'srgb' });
    originals += bytes;
    compressed += data.length;
  }
  assert(basis.variants.length, 'No eligible KTX2 variants for this export');
  assert(readFileSync(index).equals(manifest), 'Shanghai stream changed during conversion');
  const json = (value: unknown) => Buffer.from(JSON.stringify(value, null, 2) + '\n');
  save('quality.json', json({ source: pack.source, encoder, codec: 'ETC1S', quality: 255, originals, compressed, report }));
  save('basis.json', json(basis));
  console.log(basis.variants.length, 'Shanghai KTX2 variants, WebP', originals, 'bytes, KTX2', compressed, 'bytes');
} finally {
  rmSync(staging, { recursive: true, force: true });
}
