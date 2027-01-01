/** Platform boundary of the tracking reader. One review, one set of private
 * observations. The WASM build binds this module to sparse-host.mjs. */
import { createHash } from 'node:crypto';
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';
import { deserialize } from 'node:v8';

export { default as assert } from 'node:assert/strict';
export { fs, path };
export const run = promisify(execFile);
export const signature = (bytes, encoding = 'base64') => Buffer.from(bytes).toString(encoding);
export const sha = (data) => createHash('sha256').update(data).digest('hex');
export const catalog = path.join(import.meta.dirname, 'catalog.txt');
export const read = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
export function write(file, data) {
  const tmp = file + '.part';
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2) + '\n');
  fs.renameSync(tmp, file);
}
export function opening(root, name, info) {
  const bytes = fs.readFileSync(path.join(root, name + '.head'));
  if (sha(bytes) !== info.head) throw new Error('Corrupt opening observations');
  return deserialize(bytes);
}
