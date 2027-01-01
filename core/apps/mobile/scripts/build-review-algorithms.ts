import { automationFetch } from '@cuberoot/shared/site-automation';
import { renderCubeSVG } from '@cuberoot/visualcube';
import { setTimeout as delay } from 'node:timers/promises';
import { createHash } from 'node:crypto';
import { readFile, writeFile, mkdir, stat } from 'node:fs/promises';
import { build } from 'esbuild';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
const root = fileURLToPath(new URL('..', import.meta.url));

// Bake VisualCube's actual sticker polygons once. Unique fill markers preserve
// URFDLB indices even when depth sorting changes the order of the SVG faces.
export async function buildReplayProjection(directory: string) {
  const stickerColors = Array.from({ length: 54 }, (_, i) => `sticker${i}`);
  const svg = renderCubeSVG({ view: 'iso', cubeSize: 3, stickerColors });
  const [x, y, width, height] = /viewBox="([^"]+)"/.exec(svg)?.[1].split(/\s+/).map(Number) ?? [];
  const stickers = new Map<number, number[][]>();
  for (const [, raw, id] of svg.matchAll(/<polygon points="([^"]+)" fill="sticker(\d+)"/g)) {
    const points = raw.split(/\s+/).map(pair => {
      const [u, v] = pair.split(',').map(Number);
      return [(u - x) / width, (v - y) / height];
    });
    if (points.length !== 4 || !points.flat().every(Number.isFinite)) throw new Error('Invalid VisualCube sticker');
    stickers.set(Number(id), points);
  }
  const faces = Array.from({ length: 27 }, (_, i) => stickers.get(i));
  if (stickers.size !== 27 || faces.some(face => !face)) throw new Error('Expected the U, R and F stickers from VisualCube');
  await writeFile(resolve(directory, 'replay-iso.json'), JSON.stringify(faces));
}

export async function buildReviewAlgorithms(outDir: string) {
  // The exact public AlgFiles stay on disk and are loaded by set on demand.
  const directory = resolve(outDir, 'WatchAlgorithms');
  await mkdir(directory, { recursive: true });
  await buildReplayProjection(directory);
  const source = 'https://api.cuberoot.me/v1/alg/sets';
  const files: Record<string, any> = {};
  for (const set of ['f2l','oll','pll','zbll','ollcp','1lll','coll','ell','zbls','vls','wv','sv','cmll']) {
    const target = resolve(directory, set + '.json');
    let cached: string | undefined;
    if (process.env.WATCH_REFRESH_ALGORITHMS !== '1') try { cached = await readFile(target, 'utf8'); } catch {}
    const needsWrite = !cached;
    if (!cached) {
      const url = source + '/3x3/' + set;
      // Use the site's public reader identity for both native builds, including retries.
      const readSet = () => automationFetch('review-algorithms', url);
      let response = await readSet();
      // The API may restart during deployment while native builds are running.
      for (const wait of [1000, 3000, 8000, 15000]) {
        if (![502, 503, 504].includes(response.status)) break;
        await response.body?.cancel();
        await delay(wait);
        response = await readSet();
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
  // Keep the larger indexes out of the startup payload. Each is read with its set.
  const matcher = resolve(outDir, 'watch-case-index.mjs');
  await build({ stdin: { contents: `
    export { canonicalize3x3AlgFile } from '@cuberoot/shared/alg';
    export { buildLibraryCaseIndex } from '@cuberoot/shared/timer/reconstruct/library-correction';
  `, resolveDir: root }, outfile: matcher, bundle: true, platform: 'browser', format: 'esm', target: 'es2022',
    banner: { js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);" } });
  const indexVersion = createHash('sha256').update(version).update(await readFile(matcher)).digest('hex');
  const stamp = resolve(outDir, 'watch-case-index.version');
  const sets = Object.values(files).filter(file => file.set !== 'f2l');
  const target = (file: any) => resolve(directory, file.set + '.index.json');
  if (await readFile(stamp, 'utf8').catch(() => '') !== indexVersion ||
      !(await Promise.all(sets.map(file => stat(target(file)).catch(() => null)))).every(info => info?.size)) {
    await writeFile(stamp, '');
    const { canonicalize3x3AlgFile, buildLibraryCaseIndex } = await import(pathToFileURL(matcher).href);
    for (const file of sets) {
      const index = await buildLibraryCaseIndex(canonicalize3x3AlgFile(file));
      if (!Object.keys(index).length) throw new Error('Empty Watch case index: ' + file.set);
      await writeFile(target(file), JSON.stringify(index));
    }
    await writeFile(stamp, indexVersion);
  }
  // Some sets (F2L) have no case index but must still be available offline.
  return { version: indexVersion, algorithmFile, algorithmKeys: Object.keys(files) };
}
