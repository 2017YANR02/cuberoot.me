import { mkdir, copyFile, readFile, cp, rm, rename, mkdtemp } from 'node:fs/promises';
import { resolve, join, dirname } from 'node:path';
import { execFileSync } from 'node:child_process';
import { buildReviewAlgorithms } from './build-review-algorithms.ts';

const output = resolve(process.argv[2]);
const build = resolve(dirname(output), '../../reviewBuild');
await mkdir(output, { recursive: true });
await mkdir(build, { recursive: true });
await copyFile(resolve('ios/App/WatchJS/Sources/WatchJS/vendor/LICENSE'), join(output, 'QuickJS-LICENSE.txt'));
execFileSync(process.execPath, ['scripts/build-review-runtime.mjs', join(output, 'Review.js')], { stdio: 'inherit' });
const { algorithmFile } = await buildReviewAlgorithms(build);
await copyFile(algorithmFile, join(output, 'lookup.json'));
await cp(join(build, 'WatchAlgorithms'), join(output, 'algorithms'), { recursive: true });
const models = resolve('../../packages/client/public/vendor/video-recon/models');
const manifest = JSON.parse(await readFile(join(models, 'detector.json'), 'utf8'));
const converter = join(resolve(process.argv[3]), 'converter', process.platform === 'win32' ? 'pnnx.exe' : 'pnnx');
for (const [name, descriptor] of [
  ['bbox', manifest.bbox],
  ['pose', manifest.variants.find((variant: {size: number}) => variant.size === manifest.defaultSize)],
] as const) {
  const intermediate = await mkdtemp(join(build, name + '-'));
  try {
    await copyFile(join(models, descriptor.file), join(intermediate, name + '.onnx'));
    execFileSync(converter, [name + '.onnx', 'inputshape=[1,3,' + descriptor.size + ',' + descriptor.size + ']', 'fp16=0'],
      {cwd: intermediate, stdio: 'inherit'});
    for (const ext of ['param', 'bin']) await rename(join(intermediate, name + '.ncnn.' + ext), join(output, name + '.' + ext));
  } finally { await rm(intermediate, {recursive: true, force: true}); }
}
