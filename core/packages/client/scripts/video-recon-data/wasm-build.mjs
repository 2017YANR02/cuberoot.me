/** The native CLI and the Worker compile the same crate. WASI supplies the
 * ordinary argument, stream and file interfaces without a second search API. */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const crate = resolve(import.meta.dirname, 'reader');
const dest = resolve(import.meta.dirname, '../../public/vendor/video-recon/nxn');
const target = 'wasm32-wasip1';
const flags = '-C target-feature=+simd128 -C link-arg=-zstack-size=4194304';
export const grid = { feature: 'nxn', bin: 'nxn-reader', name: 'reader', stamp: 'source' };
export const sparse = [
  { feature: 'four', bin: 'four-tracker', name: 'sparse-tracker', stamp: 'sparse-source' },
  { feature: 'four', bin: 'four-reverse', name: 'sparse-reverse', stamp: 'sparse-reverse' },
];

function revision(reader) {
  const h = createHash('sha256').update(JSON.stringify({ target, flags, reader }));
  const common = resolve(crate, '../../../lib/video-recon/pose-fitter/kernel');
  for (const path of ['Cargo.toml', 'src/lib.rs']) h.update(path).update(readFileSync(resolve(common, path)));
  const files = readdirSync(resolve(crate, 'src'), { recursive: true })
    .map(file => file.replaceAll('\\', '/'))
    .filter(file => file.endsWith('.rs') && !file.startsWith(reader.feature === 'nxn' ? 'four/' : 'nxn/'))
    .map(file => 'src/' + file).sort();
  for (const file of ['Cargo.toml', 'Cargo.lock', ...files])
    h.update(file).update(readFileSync(resolve(crate, file)));
  return h.update(readFileSync(resolve(dest, reader.name + '.wasm'))).digest('hex');
}

export function checkReader(reader) {
  if (readFileSync(resolve(dest, reader.stamp + '.sha256'), 'utf8').trim() !== revision(reader))
    throw Error('Rebuild Rust video reader ' + reader.bin);
}

export function buildReaders(readers) {
  const output = resolve(import.meta.dirname, '../../../../../.tmp/cache/video-recon-reader/wasm');
  const features = [...new Set(readers.map(r => r.feature))].join(',');
  execFileSync('cargo', ['build', '--locked', '--release', '--target', target, '--target-dir', output,
    '--no-default-features', '--features', features, ...readers.flatMap(r => ['--bin', r.bin])], {
    cwd: crate, stdio: 'inherit', env: { ...process.env, RUSTFLAGS: flags },
  });
  mkdirSync(dest, { recursive: true });
  for (const reader of readers) {
    copyFileSync(resolve(output, target, 'release', reader.bin + '.wasm'), resolve(dest, reader.name + '.wasm'));
    writeFileSync(resolve(dest, reader.stamp + '.sha256'), revision(reader) + '\n');
  }
}
