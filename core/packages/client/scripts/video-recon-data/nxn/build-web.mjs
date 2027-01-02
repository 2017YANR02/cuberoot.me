// Build the grid reader and the shared, dependency-free worker kernel.
import { buildReaders, checkReader, grid } from '../wasm-build.mjs';
import { checkDis } from './dis/build.mjs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const kernel = resolve(import.meta.dirname, '../../../lib/video-recon/pose-fitter/kernel');
const dest = resolve(import.meta.dirname, '../../../public/vendor/video-recon/nxn');
const wasm = resolve(dest, 'kernel.wasm');
const stamp = resolve(dest, 'kernel.sha256');
const revision = () => ['Cargo.toml', 'Cargo.lock', 'src/lib.rs', 'src/camera.rs', 'src/beam.rs', wasm]
  .reduce((hash, path) => hash.update(readFileSync(resolve(kernel, path))), createHash('sha256')).digest('hex');

export const readerFiles = [grid.name + '.wasm', 'kernel.wasm'];
export function checkGridReader() {
  checkReader(grid);
  if (revision() !== readFileSync(stamp, 'utf8').trim()) throw Error('Rebuild video-recon kernel');
}
if (process.argv[1] === import.meta.filename) {
  checkDis();
  if (process.argv.includes('--check-runtime')) checkGridReader();
  else {
    const out = resolve(import.meta.dirname, '../../../../../../.tmp/cache/video-recon-reader/wasm');
    const target = 'wasm32-unknown-unknown';
    execFileSync('cargo', ['build', '--locked', '--offline', '--features', 'camera', '--release',
      '--target', target, '--target-dir', out], { cwd: kernel, stdio: 'inherit' });
    copyFileSync(resolve(out, target, 'release/recon_kernel.wasm'), wasm);
    writeFileSync(stamp, revision() + '\n');
    buildReaders([grid]);
  }
}
