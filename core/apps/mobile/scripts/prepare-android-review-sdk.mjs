// The host converter and Android runtime come from the same upstream release.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

const version = '20261020';
const host = process.platform === 'darwin' ? 'macos'
  : process.platform === 'linux' && process.arch === 'arm64' ? 'linux-aarch64'
  : process.platform === 'linux' ? 'linux' : process.platform === 'win32' ? 'windows' : '';
const converters = {
  macos: '03ed124a4d9351c3bcadbd7bdef1f59851746bfcf80bd87b01aa766abb2766f7',
  linux: '6cfff631178e02e62542e72bf14e0045dfce62095bbc1f633176e9c0778ab8a6',
  'linux-aarch64': '15621b585d80bb0c49c7c52ca9b95e04221034332f532448a3e8a4ec94e84502',
  windows: 'e4f91348a399a0060a6e7dd323d40427e1cbdcab67469cf1904b5d09b23606c5',
};
if (!converters[host]) throw new Error('No Android review converter for this host');
const [directory, cmake] = process.argv.slice(2);
const root = resolve(directory);
await mkdir(root, {recursive: true});
async function install(repo, name, hash, destination) {
  if (existsSync(join(root, destination))) return;
  const staging = await mkdtemp(join(root, '.install-'));
  try {
    const url = 'https://github.com/' + repo + '/releases/download/' + version + '/' + name + '.zip';
    const response = await fetch(url);
    if (!response.ok) throw new Error('Failed to download ' + name + ' (' + response.status + ')');
    const archive = Buffer.from(await response.arrayBuffer());
    if (createHash('sha256').update(archive).digest('hex') !== hash) throw new Error('Invalid checksum for ' + name);
    await writeFile(join(staging, 'archive.zip'), archive);
    execFileSync(existsSync(cmake) ? cmake : 'cmake', ['-E','tar','xf','archive.zip'], {cwd: staging});
    await rename(join(staging, name), join(root, destination));
  } finally { await rm(staging, {recursive:true, force:true}); }
}
await install('Tencent/ncnn', 'ncnn-' + version + '-android-vulkan-shared',
  '1b01048590564bae1c3d2d2a2b37ff101d50ad86c2cd2dc862bce7087905444d', 'ncnn-shared');
await install('pnnx/pnnx', 'pnnx-' + version + '-' + host, converters[host], 'converter');

// Use the same pinned source as build-review-cv.sh. The Android AAR runs a
// KleidiCV SVE probe at load time even on ARM64 guests without usable SVE.
const cv = 'opencv-5.0.0';
if (!existsSync(join(root, cv, 'CMakeLists.txt'))) {
  const staging = await mkdtemp(join(root, '.opencv-'));
  try {
    const file = join(staging, 'opencv.tgz');
    execFileSync('curl', ['-fLsS', '--retry', '3', 'https://codeload.github.com/opencv/opencv/tar.gz/refs/tags/5.0.0', '-o', file]);
    const hash = createHash('sha256').update(await readFile(file)).digest('hex');
    if (hash !== 'b0528f5a1d379d59d4701cb28c36e22214cc51cf64594e5b56f2d3e6c0233095') throw new Error('Invalid checksum for ' + cv);
    execFileSync(existsSync(cmake) ? cmake : 'cmake', ['-E','tar','xf',file], {cwd: staging});
    await rename(join(staging, cv), join(root, cv));
  } finally { await rm(staging, {recursive:true, force:true}); }
}
