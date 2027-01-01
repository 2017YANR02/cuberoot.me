// Source-only rebuild: source emsdk_env.sh (4.0.20), then
// node build.mjs --build <scratch-directory>. No network access on --check.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { chmodSync, copyFileSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, utimesSync, writeFileSync } from 'node:fs';
import { delimiter, dirname, resolve } from 'node:path';

const here = import.meta.dirname;
const dest = resolve(here, '../../../../public/vendor/video-recon/nxn');
const ff = 'ffmpeg-9.0.2';
const url = 'https://ffmpeg.org/releases/' + ff + '.tar.xz';
const upstream = '8c3850283eb25fa026482078a04051e0be17347b09ef81a0849bec15a96e002e';
const sources = 'licenses/FFmpeg-source.zip';
const hashes = {
  'scale.c': 'ad036565cf7f1bbaa79e11f79d74da7a71a659c2a5e65675730913335a61f451',
  'scale.mjs': '1325be0f1d7e1c30b5c6819ed9faa22c6c89fe081760fe42c5ee907a97547fc7',
  'scale.wasm': '92069c5daf8c101a6a1f886c61771cfc7cea77172d34207ad2d4c539008d8c8c',
};
export const scaleFiles = ['scale.mjs', 'scale.wasm'];

function verify(file, expected) {
  const sha = createHash('sha256').update(readFileSync(file)).digest('hex');
  if (sha !== expected) throw Error('Unexpected SHA-256 for ' + file + ': ' + sha);
}
export function checkScale(dir = dest) {
  verify(resolve(here, 'scale.c'), hashes['scale.c']);
  for (const file of scaleFiles) verify(resolve(dir, file), hashes[file]);
}

const libs = ['libswscale/libswscale.a', 'libavutil/libavutil.a'];
const flags = [
  '--enable-cross-compile', '--target-os=none', '--arch=wasm32', '--cc=emcc', '--cxx=em++',
  '--ld=emcc', '--ar=emar', '--ranlib=emranlib', '--nm=llvm-nm', '--disable-asm', '--disable-inline-asm',
  '--disable-autodetect', '--disable-runtime-cpudetect', '--disable-devices', '--disable-network',
  '--disable-programs', '--disable-doc', '--disable-debug', '--disable-gpl', '--disable-version3',
  '--disable-nonfree', '--disable-pthreads', '--disable-w32threads', '--disable-os2threads',
  '--disable-avcodec', '--disable-avdevice', '--disable-avfilter', '--disable-avformat',
  '--disable-swresample', '--disable-everything', '--enable-swscale', '--enable-avutil',
  '--extra-cflags=-msimd128 -Os', '--extra-ldflags=-msimd128 -Os',
];
const link = [
  'scale.c', '-I' + ff, ...libs.map(file => ff + '/' + file),
  '-msimd128', '-O3', '-sSTACK_SIZE=262144', '-sALLOW_MEMORY_GROWTH=1', '-sFILESYSTEM=0',
  '-sENVIRONMENT=web,worker', '-sMODULARIZE=1', '-sEXPORT_ES6=1', '-sEXPORTED_RUNTIME_METHODS=HEAPU8',
  '-o', 'scale.mjs',
];

// Distribute all compiled sources and headers, generated configuration and
// exact rebuild commands. The archive is downloadable separately, never
// requested by the worker. FFmpeg's own dependency lists avoid manual pruning.
function packageSources(work) {
  const tree = resolve(work, ff);
  const inputs = new Set(['COPYING.LGPLv2.1', 'LICENSE.md', 'CREDITS', 'RELEASE', 'configure']);
  for (const lib of ['libavutil', 'libswscale']) {
    for (const file of readdirSync(resolve(tree, lib)).filter(f => f.endsWith('.d'))) {
      const deps = readFileSync(resolve(tree, lib, file), 'utf8').split(':')[1];
      for (const path of deps.split(/[\\\s]+/)) if (path) inputs.add(path);
    }
  }
  const make = execFileSync('make', ['-Bn', 'V=1', ...libs], { cwd: tree, encoding: 'utf8' });
  const commands = make.split('\n').filter(cmd => /^(emcc |emar |emranlib |echo lib.*\.objs$)/.test(cmd));
  const files = new Map([...inputs].map(file => [ff + '/' + file, resolve(tree, file)]));
  for (const file of ['scale.c', 'build.mjs']) files.set(file, resolve(here, file));
  const folder = mkdtempSync(resolve(work, 'sources-'));
  for (const [name, file] of files) {
    const to = resolve(folder, name);
    mkdirSync(dirname(to), { recursive: true });
    copyFileSync(file, to);
  }
  writeFileSync(resolve(folder, 'build.sh'), [
    '#!/bin/sh', 'set -eu', 'cd ' + ff, ...commands, 'cd ..', 'emcc ' + link.join(' '), '',
  ].join('\n'));
  const names = [...files.keys(), 'build.sh'].sort();
  for (const file of names) {
    chmodSync(resolve(folder, file), 0o644);
    utimesSync(resolve(folder, file), 1577836800, 1577836800);
  }
  const output = resolve(work, sources);
  mkdirSync(dirname(output), { recursive: true });
  execFileSync('zip', ['-qX9', output, ...names], { cwd: folder, env: { ...process.env, TZ: 'UTC' } });
}

function build(base) {
  if (!base || !process.env.EMSDK) throw Error('Expected emsdk_env.sh and --build <scratch-directory>');
  const work = mkdtempSync(resolve(base, 'scale-'));
  console.log('Building in ' + work);
  const env = { ...process.env, TMPDIR: work,
    PATH: resolve(process.env.EMSDK, 'upstream/bin') + delimiter + process.env.PATH };
  if (!execFileSync('emcc', ['--version'], { env, encoding: 'utf8' }).includes(' 4.0.20 ')) {
    throw Error('Expected Emscripten 4.0.20');
  }
  const archive = resolve(work, ff + '.tar.xz');
  if (process.env.FFMPEG_ARCHIVE) copyFileSync(process.env.FFMPEG_ARCHIVE, archive);
  else execFileSync('curl', ['-fsSL', '--retry', '3', '-o', archive, url], { env });
  verify(archive, upstream);
  execFileSync('tar', ['-xf', archive], { cwd: work, env });
  const options = { cwd: resolve(work, ff), env, stdio: 'inherit' };
  execFileSync('./configure', flags, options);
  execFileSync('make', ['-j2', ...libs], options);
  copyFileSync(resolve(here, 'scale.c'), resolve(work, 'scale.c'));
  execFileSync('emcc', link, { ...options, cwd: work });
  checkScale(work);
  packageSources(work);
  mkdirSync(resolve(dest, 'licenses'), { recursive: true });
  for (const file of [...scaleFiles, sources]) copyFileSync(resolve(work, file), resolve(dest, file));
}

if (process.argv[1] === import.meta.filename) {
  if (process.argv[2] === '--build') build(process.argv[3]);
  else checkScale();
}
