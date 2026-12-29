/** Deterministic, offline regeneration of the optional CNN accelerator.
 * From core/, using rustc 1.98.1 with wasm32-unknown-unknown installed:
 * node --import tsx packages/client/scripts/video-recon-data/locator-simd-build.mts [--write]
 * This is a maintainer check only. Building the website never requires Rust.
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';

const { values } = parseArgs({ options: { write: { type: 'boolean' } } });
const toolchain = 'rustc 1.98.1 (48a229cea 2026-09-01)';
if (execFileSync('rustc', ['--version'], { encoding: 'utf8' }).trim() !== toolchain) {
  throw new Error('Regenerate with ' + toolchain + ' and the wasm32-unknown-unknown target');
}
const source = join(import.meta.dirname, 'locator-simd.rs');
const output = resolve(import.meta.dirname, '../../lib/video-recon/multi/locator-simd.generated.json');
const scratch = resolve(import.meta.dirname, '../../../../../.tmp/scratch');
mkdirSync(scratch, { recursive: true });
const work = mkdtempSync(join(scratch, 'locator-simd-'));
try {
  // Supply source on stdin, strip custom sections, and fix the crate name.
  // No source path, local machine identifier or timestamp enters the bundle.
  const input = readFileSync(source);
  const binary = join(work, 'conv.wasm');
  execFileSync('rustc', [
    '--edition=2021', '--crate-type=cdylib', '--crate-name=locator_simd', '--target=wasm32-unknown-unknown',
    '-Copt-level=3', '-Cpanic=abort', '-Ctarget-feature=+simd128', '-Ccodegen-units=1',
    '-Clink-arg=-zstack-size=16384', '-Clink-arg=--max-memory=16777216',
    '-Clink-arg=--export=__heap_base', '-Cstrip=symbols', '-o', binary, '-',
  ], { input });
  const bytes = readFileSync(binary);
  const kernel = new WebAssembly.Module(bytes);
  if (WebAssembly.Module.imports(kernel).length ||
      WebAssembly.Module.exports(kernel).map(v => v.name).sort().join(',') !== '__heap_base,conv,memory') {
    throw new Error('Unexpected locator kernel interface');
  }
  const packed = JSON.stringify({
    sourceSha256: createHash('sha256').update(input).digest('hex'), wasm: bytes.toString('base64'),
  }) + '\n';
  if (values.write) writeFileSync(output, packed);
  else if (readFileSync(output, 'utf8') !== packed) throw new Error('Locator kernel drift. Check rustc and regenerate with --write.');
  console.log('Verified locator convolution, ' + bytes.length + ' bytes');
} finally {
  rmSync(work, { recursive: true, force: true });
}
