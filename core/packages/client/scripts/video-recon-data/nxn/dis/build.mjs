// Pinned OpenCV 5.1.0 with the JS API in whitelist.json, Emscripten 4.0.20.
// Archive, digest and attribution live in licenses/OpenCV-DIS.txt.
// Consume only prebuilt bindings. Never start an upstream generator here.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const here = import.meta.dirname;
const dest = resolve(here, '../../../../public/vendor/video-recon/nxn');
const notice = 'licenses/OpenCV-DIS.txt';
export const disFiles = ['dis.mjs', 'dis.wasm'];
const hashes = {
  'whitelist.json': '587708be11bb6eeaad4aeb7b1c76fcc29ffe035a5d315ef79e64aa65118a414d',
  'dis.mjs': 'e509e43191858ddbc1bde776c89869f7b1f85dd9d79a0d3729321e1213181f83',
  'dis.wasm': '9b97980c973cd389feedbba96998014d3665f6c6fc0398a1edaff66a57ac48e7',
  [notice]: 'c8f40acbf045fe31b8cd03ced7e89939783ed595d8365d2fdd34f63900a02652',
};

function verify(file, expected) {
  const sha = createHash('sha256').update(readFileSync(file)).digest('hex');
  if (sha !== expected) throw Error('Unexpected SHA-256 for ' + file + ': ' + sha);
}
export function checkDis(dir = dest) {
  verify(resolve(here, 'whitelist.json'), hashes['whitelist.json']);
  for (const file of [...disFiles, notice]) verify(resolve(dir, file), hashes[file]);
}

if (process.argv[1] === import.meta.filename) checkDis();
