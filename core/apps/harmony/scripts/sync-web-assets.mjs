import { cp, mkdir, rm, stat, readdir, readFile, writeFile } from 'node:fs/promises';
import { deflateSync } from 'node:zlib';
import { dirname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const sourceDir = resolve(projectDir, 'dist');
const targetDir = resolve(projectDir, 'entry/src/main/resources/rawfile/app');
const expectedSuffix = ['entry', 'src', 'main', 'resources', 'rawfile', 'app'].join(sep);

if (!targetDir.endsWith(expectedSuffix)) {
  throw new Error(`Refusing to replace unexpected resource directory: ${targetDir}`);
}

await rm(targetDir, { recursive: true, force: true });
await mkdir(targetDir, { recursive: true });
await cp(sourceDir, targetDir, { recursive: true });

const worker = await stat(resolve(targetDir, 'cubing-chunks/search-worker-entry.js'));
if (!worker.isFile() || worker.size === 0) {
  throw new Error('Harmony rawfiles must include the shared cubing search worker');
}

// Index.ets injects embedded-layout.js into cuberoot.me frames and index.html shows startup-mark.svg.
for (const name of ['embedded-layout.js', 'startup-mark.svg']) {
  const emitted = await stat(resolve(targetDir, name)).catch(() => null);
  if (!emitted?.isFile() || emitted.size === 0) throw new Error(`Harmony rawfiles must include ${name}`);
}

// Keep URLs unchanged. The ArkWeb responder decodes only the marked rawfiles.
// Leave embedded-layout.js uncompressed so Index.ets can read it synchronously at startup.
for (const file of await readdir(targetDir, { recursive: true })) {
  if (file === 'embedded-layout.js' || !/\.(?:css|js|mjs|svg|json|wasm)$/.test(file)) continue;
  const path = resolve(targetDir, file);
  const bytes = await readFile(path);
  if (bytes.length < 1024 || bytes.length > 16 * 1024 * 1024) continue;
  const compressed = deflateSync(bytes, { level: 9 });
  if (compressed.length + 8 >= bytes.length) continue;
  const header = Buffer.alloc(8);
  header.write('CRZ1');
  header.writeUInt32LE(bytes.length, 4);
  await writeFile(path, Buffer.concat([header, compressed]));
}
