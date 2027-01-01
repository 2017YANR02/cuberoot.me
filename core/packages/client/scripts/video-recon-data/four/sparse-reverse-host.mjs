import { cropPixels } from '../../../lib/video-recon/engine/source-crop.ts';
import { fs, sha, signature } from './sparse-host.mjs';
export { assert, fs, path, run, sha as hash } from './sparse-host.mjs';

export const parent = '/job';
export const searchPath = '/';
export const cropFor = (_four, crop, w, h) => cropPixels(crop, w, h);
export async function compileReverse() {
  const name = parent + '/sparse-reverse.wasm';
  if (!fs.existsSync(name)) {
    const response = await fetch(new URL('sparse-reverse.wasm', import.meta.url));
    if (!response.ok) throw Error('Missing four-layer reverse WASM');
    fs.writeFileSync(name, new Uint8Array(await response.arrayBuffer()));
  }
  return name;
}

export async function digest(file) {
  const data = fs.readFileSync(file);
  if (!data.pages) return sha(data);
  const bytes = await new Blob(data.pages).arrayBuffer();
  return signature(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), 'hex');
}

// The two production callers only use the bounded direct reverse mode.
// The standalone offline pickup experiment needs separate calibration files.
export function pickupPath() { throw Error('Unexpected pickup calibration in a direct reverse pass'); }
