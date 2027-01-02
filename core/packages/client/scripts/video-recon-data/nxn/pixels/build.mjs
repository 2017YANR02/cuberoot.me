// FFmpeg 9.0.2, Emscripten 4.0.20. See the corresponding notice in nxn/licenses.
import { resolve } from 'node:path';
import { checkPinned } from '../pinned.mjs';

const here = import.meta.dirname;
const dest = resolve(here, '../../../../public/vendor/video-recon/nxn');
export const scaleFiles = ['scale.mjs', 'scale.wasm'];
const hashes = {
  'scale.c': 'ad036565cf7f1bbaa79e11f79d74da7a71a659c2a5e65675730913335a61f451',
  'scale.mjs': '1325be0f1d7e1c30b5c6819ed9faa22c6c89fe081760fe42c5ee907a97547fc7',
  'scale.wasm': '92069c5daf8c101a6a1f886c61771cfc7cea77172d34207ad2d4c539008d8c8c',
  'licenses/FFmpeg-source.zip': '2e8af99611c8ba972689c3b2fffb617be904aa5a994207f480220476225eff32',
};

export function checkScale(dir = dest) {
  checkPinned(here, dir, hashes);
}

if (process.argv[1] === import.meta.filename) {
  if (process.argv[2] && process.argv[2] !== '--check') throw Error('Only --check is supported for prebuilt modules');
  checkScale();
}
