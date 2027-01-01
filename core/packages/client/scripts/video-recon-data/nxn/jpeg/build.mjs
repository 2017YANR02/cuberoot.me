// Activate Emscripten 4.0.20, then node build.mjs --build <scratch-directory>.
// The regular worker build verifies the checked-in artifacts without a compiler.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { chmodSync, copyFileSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const here = import.meta.dirname;
const dest = resolve(here, '../../../../public/vendor/video-recon/nxn');
const version = '3.1.2';
const url = 'https://codeload.github.com/libjpeg-turbo/libjpeg-turbo/tar.gz/refs/tags/' + version;
const upstream = '560f6338b547544c4f9721b18d8b87685d433ec78b3c644c70d77adad22c55e6';
const notice = 'licenses/libjpeg-turbo.txt';
const hashes = {
  'jpeg.c': 'a687f2af8fad8eaa3ad82b056c0a1ee78ccb42913612262420d8f0144361e56d',
  'jpeg.mjs': '3784c2b6851ee95ec26a57718813a0a1a8f28a083408499bd32701668b65dd84',
  'jpeg.wasm': 'ab91966d5cc069e7e3ca6b5c7f5286528c20483e017134349371f533a4520cd4',
  [notice]: '10b59348d9ed334fcdbeae2b0022c2aa25e0734ea1f2b7cee1a8555be16bda25',
};
export const jpegFiles = ['jpeg.mjs', 'jpeg.wasm'];

function verify(file, expected) {
  const sha = createHash('sha256').update(readFileSync(file)).digest('hex');
  if (sha !== expected) throw Error('Unexpected SHA-256 for ' + file + ': ' + sha);
}
export function checkJpeg(dir = dest) {
  verify(resolve(here, 'jpeg.c'), hashes['jpeg.c']);
  for (const file of [...jpegFiles, notice]) verify(resolve(dir, file), hashes[file]);
}

function license(dir) {
  return [
    'CubeRoot video reconstruction | libjpeg-turbo ' + version,
    'This software is based in part on the work of the Independent JPEG Group.',
    'CubeRoot uses the unmodified libjpeg API for the two-pass detection cache.',
    'Original sources and SHA-256', url, upstream, '',
    'For Emscripten and musl notices see the shared LICENSES.txt.',
    'https://cuberoot.me/vendor/video-recon/nxn/licenses/LICENSES.txt', '',
    ...['LICENSE.md', 'README.ijg'].map(name =>
      readFileSync(resolve(dir, name), 'utf8').trim().replace(/[ \t]+$/gm, '') + '\n'),
  ].join('\n');
}

function build(base) {
  if (!base || !process.env.EMSDK) throw Error('Expected emsdk_env.sh and --build <scratch-directory>');
  const cwd = mkdtempSync(resolve(base, 'jpeg-'));
  const env = { ...process.env, TMPDIR: cwd };
  const run = (name, args) => execFileSync(name, args, { cwd, env, stdio: 'inherit' });
  console.log('Building in ' + cwd);
  if (!execFileSync('emcc', ['--version'], { env, encoding: 'utf8' }).includes(' 4.0.20 ')) {
    throw Error('Expected Emscripten 4.0.20');
  }
  const archive = resolve(cwd, 'turbo.tar.gz');
  if (env.JPEG_ARCHIVE) copyFileSync(env.JPEG_ARCHIVE, archive);
  else run('curl', ['-fsSL', '--retry', '3', '-o', archive, url]);
  verify(archive, upstream);
  run('tar', ['-xzf', archive]);
  const tree = 'libjpeg-turbo-' + version;
  run('emcmake', [
    'cmake', '-S', tree, '-B', 'build', '-G', 'Unix Makefiles',
    '-DENABLE_SHARED=OFF', '-DENABLE_STATIC=ON', '-DWITH_JPEG7=ON', '-DWITH_TURBOJPEG=OFF',
    '-DWITH_TOOLS=OFF', '-DWITH_JAVA=OFF', '-DWITH_SIMD=OFF', '-DWITH_TESTS=OFF',
    // libjpeg embeds its build date in the binary.
    '-DBUILD=20261231', '-DCMAKE_BUILD_TYPE=Release', '-DCMAKE_C_FLAGS=-msimd128',
  ]);
  run('cmake', ['--build', 'build', '--target', 'jpeg-static', '-j2']);
  copyFileSync(resolve(here, 'jpeg.c'), resolve(cwd, 'jpeg.c'));
  run('emcc', [
    'jpeg.c', '-I' + tree + '/src', '-Ibuild', 'build/libjpeg.a', '-msimd128', '-O3',
    '-sSTACK_SIZE=262144', '-sALLOW_MEMORY_GROWTH=1', '-sFILESYSTEM=0',
    '-sENVIRONMENT=web,worker', '-sMODULARIZE=1', '-sEXPORT_ES6=1',
    '-sEXPORTED_RUNTIME_METHODS=HEAPU8', '-o', 'jpeg.mjs',
  ]);
  mkdirSync(resolve(cwd, 'licenses'), { recursive: true });
  writeFileSync(resolve(cwd, notice), license(resolve(cwd, tree)));
  checkJpeg(cwd);
  mkdirSync(resolve(dest, 'licenses'), { recursive: true });
  for (const file of [...jpegFiles, notice]) {
    copyFileSync(resolve(cwd, file), resolve(dest, file));
    chmodSync(resolve(dest, file), 0o644);
  }
}

if (process.argv[1] === import.meta.filename) {
  if (process.argv[2] === '--build') build(process.argv[3]);
  else checkJpeg();
}
