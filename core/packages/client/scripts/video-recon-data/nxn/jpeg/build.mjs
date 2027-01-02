// libjpeg-turbo 3.1.2, Emscripten 4.0.20. See the corresponding notice in nxn/licenses.
import { resolve } from 'node:path';
import { checkPinned } from '../pinned.mjs';

const here = import.meta.dirname;
const dest = resolve(here, '../../../../public/vendor/video-recon/nxn');
export const jpegFiles = ['jpeg.mjs', 'jpeg.wasm'];
const hashes = {
  'jpeg.c': 'a687f2af8fad8eaa3ad82b056c0a1ee78ccb42913612262420d8f0144361e56d',
  'jpeg.mjs': '3784c2b6851ee95ec26a57718813a0a1a8f28a083408499bd32701668b65dd84',
  'jpeg.wasm': 'ab91966d5cc069e7e3ca6b5c7f5286528c20483e017134349371f533a4520cd4',
  'licenses/libjpeg-turbo.txt': '10b59348d9ed334fcdbeae2b0022c2aa25e0734ea1f2b7cee1a8555be16bda25',
};

export function checkJpeg(dir = dest) {
  checkPinned(here, dir, hashes);
}

if (process.argv[1] === import.meta.filename) {
  if (process.argv[2] && process.argv[2] !== '--check') throw Error('Only --check is supported for prebuilt modules');
  checkJpeg();
}
