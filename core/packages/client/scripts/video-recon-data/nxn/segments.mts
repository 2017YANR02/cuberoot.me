import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';
import { segment } from './segment-solve.mts';

// The browser module reaches ESM-only cubing/alg through the timer's F2L
// library. Load the same implementation once as ESM without a CJS require.
async function stageModule(): Promise<typeof import('../../../lib/video-recon/multi/four-stages.ts')> {
  const entry = fileURLToPath(new URL('../../../lib/video-recon/multi/four-stages.ts', import.meta.url));
  const result = await build({
    entryPoints: [entry], bundle: true, platform: 'node', format: 'esm', write: false, minify: true,
  });
  return import('data:text/javascript;base64,' + Buffer.from(result.outputFiles[0].contents).toString('base64'));
}
let formatter: ReturnType<typeof stageModule> | undefined;

export async function segmentSolve(order: number, scramble: string, moves: string[]) {
  return segment(order, scramble, moves, () => formatter ??= stageModule());
}
