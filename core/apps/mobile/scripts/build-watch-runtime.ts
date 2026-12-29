import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';
import { resolve, dirname } from 'node:path';
import { buildReviewAlgorithms } from './build-review-algorithms.ts';
import { buildWatchBundle, buildWatchScramble } from './build-watch-scramble.ts';
const root = fileURLToPath(new URL('..', import.meta.url));
const outfile = process.argv[2];
if (!outfile) throw new Error('A derived output path is required');
await buildWatchScramble(resolve(dirname(outfile), 'WatchScramble.js'));
await buildWatchBundle({ entryPoints: [resolve(root, 'src/watch-cube-runtime.ts')], outfile,
  bundle: true, format: 'iife', platform: 'neutral', target: 'es2020', minify: true,
  conditions: ['import'], mainFields: ['module', 'main'], legalComments: 'inline' });
await buildWatchBundle({ entryPoints: [resolve(root, 'src/watch-scene-runtime.ts')],
  outfile: resolve(dirname(outfile), 'WatchScene.js'), bundle: true, format: 'iife',
  platform: 'neutral', target: 'es2020', minify: true, conditions: ['import'],
  mainFields: ['module', 'main'], legalComments: 'inline' });

// QuickJS supports native private fields; downlevel WeakMaps retain large
// cubing.js analysis graphs and exceeded the bounded renderer memory budget.
// Use dependency-provided browser resolution for the HTML parser's optional
// Node I/O. The bundle still runs in QuickJS without a DOM or browser globals.
await buildWatchBundle({ entryPoints: [resolve(root, 'src/watch-replay-runtime.ts')],
  outfile: resolve(dirname(outfile), 'WatchReplay.js'), bundle: true, format: 'iife',
  platform: 'browser', target: 'es2022', minify: true, conditions: ['import'],
  mainFields: ['browser', 'module', 'main'], legalComments: 'inline' });

const { version, algorithmFile, algorithmKeys } = await buildReviewAlgorithms(dirname(outfile));

// Persist analysis across presentation-only rebuilds. The fingerprint covers the
// complete analysis dependency graph, cache schema, native budget and offline data.
const analysisBundle=await build({stdin:{contents:`
export { runReconstructionAnalysis } from '@cuberoot/timer-ui/reconstruct/analysis-runner';
export { createReconstructionAnalyzer } from '@cuberoot/timer-ui/reconstruct/analysis-core';
export { prepareReconstruction } from '@cuberoot/shared/timer/reconstruct/recon-text';
export { detectSolveMethod } from '@cuberoot/shared/timer/reconstruct/method-walk';
export * from '@cuberoot/timer-ui/reconstruct/history-model';
`,resolveDir:root,sourcefile:'watch-analysis-fingerprint.ts'},write:false,bundle:true,format:'esm',platform:'browser',target:'es2022',minify:true,conditions:['import'],mainFields:['browser','module','main']});
const analysisVersion=createHash('sha256').update(analysisBundle.outputFiles[0].text)
  .update(await readFile(resolve(root,'src/watch-replay-runtime.ts'))).update(version)
  .update(JSON.stringify(algorithmKeys)).digest('hex');
const installedData=JSON.parse(await readFile(algorithmFile,'utf8'));
if (installedData.analysisVersion !== analysisVersion) {
  await writeFile(algorithmFile, JSON.stringify({ ...installedData, analysisVersion, algorithmKeys }));
}
