// The browser uses the transcoder bundled with its exact Three.js release.
// Keep executable URLs under our control, independent of the city manifest.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { REVISION } from 'three';

const require = createRequire(import.meta.url);
const source = dirname(require.resolve('three/addons/libs/basis/basis_transcoder.js'));
const [output, ...rest] = process.argv.slice(2);
if (rest.length || !/^\d+$/.test(REVISION)) throw Error('Expected a Three.js release and optional output directory');
const dir = join(output ? resolve(output) : resolve(import.meta.dirname, '../public/vendor/space-basis'), 'r' + REVISION);
mkdirSync(dir, { recursive: true });
const files = {
  'basis_transcoder.js': join(source, 'basis_transcoder.js'),
  'basis_transcoder.wasm': join(source, 'basis_transcoder.wasm'),
  'README.md': join(source, 'README.md'),
  'LICENSE.txt': join(import.meta.dirname, 'space-basis.LICENSE'),
  'THREE-LICENSE.txt': resolve(dirname(require.resolve('three')), '../LICENSE'),
};
for (const [name, path] of Object.entries(files)) {
  const content = readFileSync(path);
  if (!content.length) throw Error('Missing Basis asset ' + name);
  const target = join(dir, name);
  if (existsSync(target) && readFileSync(target).equals(content)) continue;
  writeFileSync(target, content);
}
console.log('[space-basis]', dir);
