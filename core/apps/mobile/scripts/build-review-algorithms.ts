import { setTimeout as delay } from 'node:timers/promises';
import { createHash } from 'node:crypto';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { build } from 'esbuild';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
const root = fileURLToPath(new URL('..', import.meta.url));

export async function buildReviewAlgorithms(outDir: string) {
  // The exact public AlgFiles stay on disk and are loaded by set on demand.
  const directory = resolve(outDir, 'WatchAlgorithms');
  await mkdir(directory, { recursive: true });
  const source = 'https://api.cuberoot.me/v1/alg/sets';
  const files: Record<string, any> = {};
  for (const set of ['f2l','oll','pll','zbll','ollcp','1lll','coll','ell','zbls','vls','wv','sv','cmll']) {
    const target = resolve(directory, set + '.json');
    let cached: string | undefined;
    if (process.env.WATCH_REFRESH_ALGORITHMS !== '1') try { cached = await readFile(target, 'utf8'); } catch {}
    const needsWrite = !cached;
    if (!cached) {
      const url = source + '/3x3/' + set;
      let response = await fetch(url);
      // The API may restart during deployment while native builds are running.
      for (const wait of [1000, 3000, 8000, 15000]) {
        if (![502, 503, 504].includes(response.status)) break;
        await response.body?.cancel();
        await delay(wait);
        response = await fetch(url);
      }
      if (!response.ok) throw new Error('Watch algorithm snapshot ' + set + ': ' + response.status);
      cached = await response.text();
    }
    const file = JSON.parse(cached);
    if (file.puzzle !== '3x3' || file.set !== set || !file.cases?.length) throw new Error('Invalid Watch algorithm set: ' + set);
    if (needsWrite) await writeFile(target, cached);
    files['3x3/' + set] = file;
  }
  const builder = resolve(outDir, 'watch-lookup-build.mjs');
  await build({ entryPoints: [resolve(root, 'scripts/watch-lookup-build.ts')], outfile: builder,
    bundle: true, platform: 'node', format: 'esm', target: 'es2022',
    banner: { js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);" } });
  const version = createHash('sha256').update(await readFile(builder)).update(JSON.stringify(files)).digest('hex');
  const algorithmFile = resolve(outDir, 'WatchAlgData.json');
  let previous: any;
  try { previous = JSON.parse(await readFile(algorithmFile, 'utf8')); } catch {}
  if (previous?.version !== version) {
    const { generate } = await import(pathToFileURL(builder).href);
    await writeFile(algorithmFile, JSON.stringify({ version, source, fetchedAt: new Date().toISOString(), lookup: await generate(files) }));
  }
  return { version, algorithmFile };
}
