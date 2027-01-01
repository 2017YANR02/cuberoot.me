import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { buildReaders, checkReader, sparse } from '../wasm-build.mjs';
import { build } from 'esbuild';

const here = import.meta.dirname;
const dest = resolve(here, '../../../public/vendor/video-recon/nxn');
export const sparseFiles = ['sparse-review.mjs', 'sparse-side.mjs', 'sparse-grid.mjs', ...sparse.map(r => r.name + '.wasm'),
  'sparse-stickers.onnx', 'sparse-sources.json', 'sparse-pixels.wasm'];

// Like locator-simd, this camera adapter has no allocator or host imports.
// Regenerate with --pixels-only. Normal worker builds verify the source,
// compiler options and binary together without requiring a Rust toolchain.
const pixels = resolve(dest, 'sparse-pixels.wasm');
const stamp = resolve(dest, 'sparse-pixels.sha256');
const pixelSource = readFileSync(resolve(here, 'sparse-pixels.rs'));
const flags = ['--edition=2021', '--crate-type=cdylib', '--crate-name=sparse_pixels', '--target=wasm32-unknown-unknown',
  '-Copt-level=3', '-Cpanic=abort', '-Ctarget-feature=+simd128', '-Ccodegen-units=1',
  '-Clink-arg=-zstack-size=32768', '-Clink-arg=--export=__heap_base', '-Cstrip=symbols'];
function pixelVersion() {
  return createHash('sha256').update(JSON.stringify(flags)).update(pixelSource).update(readFileSync(pixels)).digest('hex');
}
function buildPixels() {
  execFileSync('rustc', [...flags, '-o', pixels, '-'], { input: pixelSource });
  writeFileSync(stamp, pixelVersion() + '\n');
}

export async function buildSparse() {
  sparse.forEach(checkReader);
  if (readFileSync(stamp, 'utf8').trim() !== pixelVersion()) throw Error('Rebuild four-layer camera pixels');
  // The extra crop readers and their model are only requested after the
  // ordinary two views have failed to produce a verified solution.
  const scripts = ['sparse_recapture', 'filter_context', 'focus_context', 'refine_opening', 'steady', 'sticker_mask', 'tint'];
  writeFileSync(resolve(dest, 'sparse-sources.json'), JSON.stringify(Object.fromEntries(scripts.map(name =>
    [name + '.py', readFileSync(resolve(here, name + '.py'), 'utf8')]))));
  copyFileSync(resolve(here, 'stickers.onnx'), resolve(dest, 'sparse-stickers.onnx'));
  await build({
    absWorkingDir: here, platform: 'browser', target: 'es2022', bundle: true,
    entryPoints: ['sparse-review.mjs', 'sparse-side.mjs', 'sparse-grid.mjs'], minify: true,
    format: 'esm', outdir: dest, outExtension: { '.js': '.mjs' },
    define: { __dirname: '""' }, loader: { '.txt': 'text' }, legalComments: 'eof',
    plugins: [{
      name: 'four-layer-browser-io',
      setup(builder) {
        builder.onResolve({ filter: /^\.\.?\/reader-host\.mjs$/ }, () => ({ path: resolve(here, 'sparse-host.mjs') }));
        builder.onResolve({ filter: /^\.\/capture-host\.mjs$/ }, () => ({ path: resolve(here, 'sparse-capture.mjs') }));
        builder.onResolve({ filter: /^\.\/host\.mjs$/ }, ({ resolveDir }) =>
          resolveDir === resolve(here, 'reverse') ? { path: resolve(here, 'sparse-reverse-host.mjs') } : undefined);
      },
    }],
  });
}

if (process.argv[1] === import.meta.filename) {
  if (process.argv.includes('--pixels-only')) buildPixels();
  else {
    if (!process.argv.includes('--js-only')) {
      const reverse = process.argv.includes('--reverse-only');
      buildReaders(reverse ? sparse.slice(1) : sparse);
      if (!reverse) buildPixels();
    }
    if (!process.argv.includes('--wasm-only')) await buildSparse();
  }
}
