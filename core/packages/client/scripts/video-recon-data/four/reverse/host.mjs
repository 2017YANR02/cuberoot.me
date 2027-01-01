import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';
import { pathToFileURL } from 'node:url';
import { buildNative } from '../../build-native.mjs';

export const run = promisify(execFile);
export { assert, fs, path };
export const parent = path.resolve(import.meta.dirname, '..');
export const hash = bytes => createHash('sha256').update(bytes).digest('hex');
export const digest = async filename => {
  const h = createHash('sha256');
  for await (const chunk of fs.createReadStream(filename)) h.update(chunk);
  return h.digest('hex');
};
export async function compileReverse({ destination }) {
  assert(destination);
  return buildNative('four-reverse', destination);
}

export const searchPath = process.env.PATH;
export async function cropFor(four, crop, W, H) {
  const cropModule = path.resolve(four, '../../../lib/video-recon/engine/source-crop.ts');
  const { cropPixels } = await import(pathToFileURL(cropModule).href);
  return cropPixels(crop, W, H);
}
export const pickupPath = async options => (await import('./pickup.mjs')).fitPickup(options);
