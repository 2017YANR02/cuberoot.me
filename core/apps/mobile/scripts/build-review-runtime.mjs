import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';
const path = relative => fileURLToPath(new URL(relative, import.meta.url));
await build({
  entryPoints: [path('../src/review-runtime.ts')], outfile: process.argv[2], globalName: 'Review',
  // The optional clean-scramble generator is unused by video notation.
  // Keep its dedicated worker out of this standalone JavaScriptCore bundle.
  external: ['cubing/search', 'cubing/scramble'], bundle: true, format: 'iife', platform: 'browser', target: 'es2022', minify: true,
  tsconfig: path('../../../packages/client/tsconfig.json'), legalComments: 'inline',
});
