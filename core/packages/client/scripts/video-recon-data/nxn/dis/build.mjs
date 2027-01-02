// OpenCV 5.1.0, Emscripten 4.0.20. See the corresponding notice in nxn/licenses.
import { resolve } from 'node:path';
import { checkPinned } from '../pinned.mjs';

const here = import.meta.dirname;
const dest = resolve(here, '../../../../public/vendor/video-recon/nxn');
export const disFiles = ['dis.mjs', 'dis.wasm'];
const hashes = {
  'whitelist.json': '587708be11bb6eeaad4aeb7b1c76fcc29ffe035a5d315ef79e64aa65118a414d',
  'dis.mjs': 'e509e43191858ddbc1bde776c89869f7b1f85dd9d79a0d3729321e1213181f83',
  'dis.wasm': '9b97980c973cd389feedbba96998014d3665f6c6fc0398a1edaff66a57ac48e7',
  'licenses/OpenCV-DIS.txt': 'c8f40acbf045fe31b8cd03ced7e89939783ed595d8365d2fdd34f63900a02652',
};

export function checkDis(dir = dest) {
  checkPinned(here, dir, hashes);
}

if (process.argv[1] === import.meta.filename) {
  if (process.argv[2] && process.argv[2] !== '--check') throw Error('Only --check is supported for prebuilt modules');
  checkDis();
}
