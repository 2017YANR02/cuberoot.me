import { watchSolverTables } from './watch-solver-tables.ts';
import { build, type BuildOptions } from 'esbuild';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

// Xcode signs and embeds the Watch app in the iPhone app. Leave unchanged
// outputs in place so an iPhone-only edit does not invalidate Watch resources.
export async function buildWatchBundle(options: BuildOptions) {
  const { outputFiles } = await build({ ...options, write: false });
  for (const file of outputFiles) {
    const previous = await readFile(file.path).catch((error: NodeJS.ErrnoException) => {
      if (error.code !== 'ENOENT') throw error;
    });
    if (!previous?.equals(file.contents)) await writeFile(file.path, file.contents);
  }
}

export async function buildWatchScramble(outfile: string) {
  await buildWatchBundle({ entryPoints: [fileURLToPath(new URL('../src/watch-scramble-runtime.ts', import.meta.url))],
    outfile, bundle: true, platform: 'neutral', format: 'iife', target: 'es2022', minify: true,
    plugins: [{
      name: 'watch-solver-tables',
      setup(plugin) {
        plugin.onLoad({ filter: /[/\\]watch-tnoodle\.cjs$/ }, async ({ path }) => ({
          contents: watchSolverTables(await readFile(path, 'utf8')), loader: 'js',
        }));
      },
    }],
    legalComments: 'inline', conditions: ['import'], mainFields: ['module', 'main'] });
}
