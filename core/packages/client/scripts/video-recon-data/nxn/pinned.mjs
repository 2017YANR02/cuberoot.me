import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// Native image libraries are distributed with their notices. Do not start
// Emscripten or binding generators during a local or browser build.
export function checkPinned(source, dest, hashes) {
  for (const [name, expected] of Object.entries(hashes)) {
    const file = resolve(/\.(?:c|json)$/.test(name) ? source : dest, name);
    const actual = createHash('sha256').update(readFileSync(file)).digest('hex');
    if (actual !== expected) throw Error('Unexpected SHA-256 for ' + file + ': ' + actual);
  }
}
