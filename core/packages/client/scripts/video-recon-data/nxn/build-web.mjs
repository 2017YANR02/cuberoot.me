/** Install the pinned camera runtime and build the shared Rust grid reader. */
import { buildReaders, checkReader, grid } from '../wasm-build.mjs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const here = import.meta.dirname;
const dest = resolve(here, '../../../public/vendor/video-recon/nxn');
const dist = 'https://cdn.jsdelivr.net/pyodide/v0.29.3/full/';
const versions = {
  'pyodide-lock.json': '3256ffc76388de0e37f4b34d42ab484268d1afc675179ff97b2a5bb14f84ccac',
  'pyodide.asm.js': '1263f02b5b26099b96112378156f242dd98b39a8201ba7765e5fe3d455c5ce91',
  'pyodide.asm.wasm': 'e2f4ee75b325e35eb31bfb8c613d4dd5098f5502c156a97847686875b5025480',
  'pyodide.mjs': '23213d27e9dacbda6f25f955fb38dabfc40ada082c04ee253047ea5dddcaa3b5',
  'python_stdlib.zip': '4298b6ee445cb724c3973437da47789752b9e6ff4e26619026b283ec801fc46b',
  'numpy-2.2.5-cp313-cp313-pyodide_2025_0_wasm32.whl': '6eaab6a7bb658d71ebe702911a3deab715323642462eb41b65565ca6a7cc23f1',
  'opencv_python-4.11.0.86-cp313-cp313-pyodide_2025_0_wasm32.whl': 'a8b116def8c74b3ccf389b856b3ccb5cec5a2efc295ec17a15ea9cda1f88aa1e',
};
const hash = data => createHash('sha256').update(data).digest('hex');
// The wheels already ship their own notices. Keep the supplemental licenses
// out of pythonFiles, which is also the list of assets cached by the browser.
const licenses = [
  'pyodide/pyodide/0.29.3/LICENSE',
  'python/cpython/v3.13.2/LICENSE',
  'python/cpython/v3.13.2/Doc/license.rst',
  'python/cpython/v3.13.2/Modules/expat/COPYING',
  'python/cpython/v3.13.2/Modules/_hacl/Hacl_Hash_SHA2.c',
  'libffi/libffi/f08493d249d2067c8b3207ba46693dd858f95db3/LICENSE',
  'madler/zlib/v1.3.1/LICENSE',
  'numpy/numpy/v2.2.5/numpy/linalg/lapack_lite/LICENSE.txt',
  'numpy/numpy/v2.2.5/numpy/_core/include/numpy/libdivide/LICENSE.txt',
  'numpy/numpy/v2.2.5/numpy/_core/src/multiarray/dragon4.c',
  'emscripten-core/emscripten/4.0.9/LICENSE',
  'emscripten-core/emscripten/4.0.9/system/lib/libc/musl/COPYRIGHT',
];

function download(url) {
  return execFileSync('curl', ['-fsSL', '--retry', '3', url], { maxBuffer: 32 * 1024 ** 2 });
}

function collectLicenses() {
  return licenses.map(source => {
    const url = 'https://raw.githubusercontent.com/' + source;
    let text = download(url).toString('utf8');
    // Only the opening notices of the C files and CPython's additional
    // acknowledgements are needed. The PSF license is included above.
    if (source.endsWith('.c')) text = text.split('#include')[0];
    if (source.endsWith('.rst')) text = text.split('.. _OtherLicenses:')[1];
    return url + '\n\n' + text.trim().replace(/[ \t]+$/gm, '') + '\n';
  }).join('\n');
}

const checkRuntime = process.argv.includes('--check-runtime');
function ensureAsset(file, sha, load, fromDir) {
  const path = resolve(dest, file);
  const cached = checkRuntime || (!fromDir && existsSync(path));
  const bytes = cached ? readFileSync(path) : fromDir ? readFileSync(resolve(fromDir, file)) : load();
  if (hash(bytes) !== sha) throw Error('Invalid runtime asset ' + file);
  if (!cached) {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, bytes);
  }
}

const credits = 'licenses/LICENSES.txt';
const licensesSha = '5d94fea0639a33e1e35cf84cb9cd339a5fad40491139c1f786bd3e924d97e75f';
export const pythonFiles = Object.keys(versions);
export function checkRuntimeFiles() {
  for (const [file, sha] of Object.entries({ ...versions, [credits]: licensesSha })) {
    if (hash(readFileSync(resolve(dest, file))) !== sha) throw Error('Invalid runtime asset ' + file);
  }
}
export const readerFiles = [grid.name + '.wasm'];
export function checkGridReader() { checkReader(grid); }

if (process.argv[1] === import.meta.filename) {
  for (const [file, sha] of Object.entries(versions)) {
    ensureAsset(file, sha, () => download(dist + file), process.env.PYODIDE_DIST);
  }
  ensureAsset(credits, licensesSha, collectLicenses);
  if (process.argv.includes('--runtime-only') || checkRuntime) process.exit(0);
  buildReaders([grid]);
}
