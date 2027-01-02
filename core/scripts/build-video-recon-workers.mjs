import { checkScale, scaleFiles } from '../packages/client/scripts/video-recon-data/nxn/pixels/build.mjs';
import { checkDis, disFiles } from '../packages/client/scripts/video-recon-data/nxn/dis/build.mjs';
import { checkJpeg, jpegFiles } from '../packages/client/scripts/video-recon-data/nxn/jpeg/build.mjs';
import { buildSparse, sparseFiles } from '../packages/client/scripts/video-recon-data/four/build-sparse.mjs';
import { readerFiles, checkGridReader } from '../packages/client/scripts/video-recon-data/nxn/build-web.mjs';
import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { copyFile, cp, mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const client = fileURLToPath(new URL('../packages/client/', import.meta.url));
const source = path.join(client, 'lib/video-recon');
const assets = path.join(client, 'public/vendor/video-recon');
const output = path.join(assets, 'workers');
const ort = path.join(client, 'node_modules/onnxruntime-web/dist');
const runtimeAsset = name => name.endsWith('.mjs') ? name.replace('.mjs', '.512m.mjs') : name;
const ortFiles = ['ort-wasm-simd-threaded', 'ort-wasm-simd-threaded.asyncify']
  .flatMap(name => [`${name}.mjs`, `${name}.wasm`]);
const workers = ['inference', 'capture', 'pose', 'move-search', 'move-search-side', 'multi'];

const nxn = path.join(assets, 'nxn');
// New readers must be usable from both Cargo targets. Keep the pinned
// upstream pose fitter outside these project-owned source directories.
for (const dir of [path.join(client, 'scripts/video-recon-data'), source]) {
  const files = (await readdir(dir, { recursive: true }))
    .map(file => file.split(path.sep).join('/'));
  const interpreter = files.find(file => /\.(?:py|pyw|pyx|whl|pyz|ipynb)$/i.test(file));
  if (interpreter) throw Error('Video reconstruction must be Python-free: ' + interpreter);
  const legacy = files
    .filter(file => dir !== source || (!file.startsWith('pose-fitter/vendor/opencv/') &&
      file !== 'pose-fitter/tools/opencv-pnp.cpp'))
    .find(file => /\.(?:cpp|cc|cxx|hpp|hh|hxx)$/i.test(file));
  if (legacy) throw Error('Use the shared Rust video reader for ' + legacy);
}
checkGridReader();
checkScale();
checkJpeg();
checkDis();

await buildSparse();
const { metafile } = await build({
  absWorkingDir: client,
  bundle: true,
  splitting: true,
  minify: true,
  metafile: true,
  entryPoints: {
    ...Object.fromEntries(workers.map(name => [name, path.join(source, 'engine', `${name}.worker.ts`)])),
    'nxn-flow': path.join(source, 'multi/native/flow.worker.ts'),
    'nxn-side': path.join(source, 'multi/native/side.worker.ts'),
  },
  format: 'esm',
  platform: 'browser',
  target: 'es2022',
  conditions: ['onnxruntime-web-use-extern-wasm', 'module', 'browser'],
  legalComments: 'eof',
  outdir: output,
});

// MediaPipe loads its WASM glue via importScripts. Keep this optional classic
// worker and its assets out of the cube detector's startup download.
await build({
  absWorkingDir: client, bundle: true, minify: true, platform: 'browser', format: 'iife',
  target: 'es2022', entryPoints: [path.join(source, 'engine/hand-skeleton.worker.ts')],
  outfile: path.join(output, 'hand-skeleton.js'), legalComments: 'eof',
});
await cp(path.join(client, 'node_modules/@mediapipe/tasks-vision/wasm'),
  path.join(assets, 'runtime/hands'), { recursive: true });

const files = {
  scheduler: ['pose-fitter/runtime/buffered-pipeline.mjs'],
  policy: ['pose-fitter/runtime/reconstruction-policy.mjs'],
  searchDriver: ['pose-fitter/runtime/incremental-search.mjs', 'pose-fitter/runtime/parallel-search.mjs', 'pose-fitter/runtime/search-memory.mjs'],
  frameAdapter: ['engine/pose-fitter.ts'],
  colors: ['engine/cube-colors.ts'],
};
const entries = await Promise.all(Object.entries(files).map(async ([key, inputs]) => {
  const contents = await Promise.all(inputs.map(input => readFile(path.join(source, input), 'utf8')));
  return [key, createHash('sha256').update(contents.join('\n')).digest('hex')];
}));
await writeFile(path.join(output, 'fingerprints.json'), JSON.stringify(Object.fromEntries(entries)));

await mkdir(path.join(assets, 'runtime'), { recursive: true });
await Promise.all(ortFiles.map(async file => {
  const target = path.join(assets, 'runtime', runtimeAsset(file));
  if (!file.endsWith('.mjs')) {
    await copyFile(path.join(ort, file), target);
    return;
  }
  // Both pinned ORT loaders reserve a 4 GiB shared address range even with
  // one thread. WebKit processes can refuse that reservation before inference.
  // Both runtimes serve the same two fixed 256/640 detectors.
  const loader = await readFile(path.join(ort, file), 'utf8');
  const allocation = 'new WebAssembly.Memory({initial:256,maximum:65536,shared:!0})';
  if (!loader.includes(allocation)) throw new Error(`Update the memory budget for ${file}.`);
  await writeFile(target, loader.replace(allocation, 'new WebAssembly.Memory({initial:256,maximum:8192,shared:!0})'));
}));

const pose = JSON.parse(await readFile(path.join(assets, 'pose/pipeline.json'), 'utf8'));
for (const name of [pose.opencvModule, pose.opencvWasm]) {
  const digest = createHash('sha256').update(await readFile(path.join(assets, 'pose', name))).digest('hex');
  if (!name.includes('.' + digest.slice(0, 16) + '.')) throw Error('Incorrect OpenCV asset hash: ' + name);
}
const runtimeFiles = [
  'models/detector.json', 'pose/pipeline.json',
  ...[...sparseFiles, ...scaleFiles, ...jpegFiles, ...disFiles, ...readerFiles].map(file => 'nxn/' + file),
  ...[pose.rust, pose.opencvModule, pose.opencvWasm, pose.geometry].map(file => `pose/${file}`),
  ...ortFiles.map(file => `runtime/${runtimeAsset(file)}`),
  ...Object.keys(metafile.outputs).map(file => `workers/${path.basename(file)}`),
  'workers/fingerprints.json',
];
// Cover lazy camera imports and separate bundles as well as static imports.
const prohibited = /(?:pyodide|python_stdlib|opencv_python|\.whl$|\.py[cw]?$|(?:^|\/)(?:sparse-)?sources\.json$)/i;
for (const file of [...Object.keys(metafile.inputs), ...runtimeFiles, ...await readdir(nxn)]) {
  if (prohibited.test(file)) throw Error('Unexpected interpreter dependency in video reconstruction: ' + file);
}
for (const relative of runtimeFiles.filter(file => /^(workers|nxn)\/.*\.m?js$/.test(file))) {
  const code = await readFile(path.join(assets, relative), 'utf8');
  if (/pyodide|loadPackage\(['"](?:numpy|opencv-python)|\.pyimport\(|\.runPython(?:Async)?\(|(?:sparse-)?sources\.json/i.test(code)) {
    throw Error('Unexpected interpreter loader in ' + relative);
  }
}
await writeFile(path.join(output, 'assets.json'), JSON.stringify(runtimeFiles));
