/** Offline development regression, run from core/.
 * node --import tsx packages/client/scripts/video-recon-data/fto-tracker-evaluate.mts
 *   --job recon-multievent/<date>/fto-pose --name NAME --browser chromium|webkit
 *   [--general] [--stress | --shake]
 * Only the media and optionally a user scramble enter the browser. Reference
 * actions stay in Node. Reversals are diagnostics, never real solve metrics.
 * Stress mode decimates decoded frames and scales timestamps. It does not
 * recreate the motion blur or occlusions of a faster real solve.
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { chromium, webkit } from '@playwright/test';
import { build } from 'esbuild';
import { translateFtoFaceConvention } from '@cuberoot/puzzle-render-core/engine/fto/ftoEifMoves';
import { ftoActions, ftoGrips, relativeAction } from '../../lib/video-recon/multi/fto-actions';
import { fto } from '../../lib/video-recon/multi/fto-observation';
import { playTurns } from '../../lib/video-recon/multi/geometry';
import type { MultiResult } from '../../lib/video-recon/multi/types';
import { dataRoot } from './color-data.mts';
import { requireMonitor } from './locator-views.mts';
import { runDirectory } from './sets.mts';
import { runLocal } from './training-monitor.mts';

const { values } = parseArgs({ options: {
  job: { type: 'string' }, name: { type: 'string' }, browser: { type: 'string', default: 'chromium' },
  general: { type: 'boolean' }, stress: { type: 'boolean' }, shake: { type: 'boolean' }, child: { type: 'boolean' },
} });
if (values.shake && values.stress) throw new Error('Run timing and camera perturbations separately');
if (!values.job || !values.name || !['chromium', 'webkit'].includes(values.browser)) {
  throw new Error('Use --job DIR --name NAME --browser chromium|webkit');
}
const job = resolve(dataRoot, values.job);
if (!job.startsWith(dataRoot + '/')) throw new Error('Keep development data in .local-data');
const output = runDirectory(join(job, 'runs'), values.name), report = join(output, 'score.json');
const client = resolve(import.meta.dirname, '../..');
const engine = resolve(client, 'lib/video-recon/multi');
const sha = (file: string) => createHash('sha256').update(readFileSync(file)).digest('hex');

type Reference = { id: string; event: string; file: string; sha256: string; scramble?: string; moves: string[] };
function* inputs() {
  for (const [directory, file, scope] of [
    ['development', 'manifest.json', 'tutorial'],
    ['development-fto', 'manifest.json', 'forward-scramble'],
    ['development-fto', 'reverse-only.json', 'reversed-diagnostic'],
  ] as const) {
    const folder = join(job, '../public', directory);
    const rows: Reference[] = JSON.parse(readFileSync(join(folder, file), 'utf8'));
    for (const row of rows.filter(r => r.event === 'fto')) {
      if (!/^clips\/[\w-]+\.mp4$/.test(row.file)) throw new Error('Invalid development clip');
      const media = join(folder, row.file);
      if (sha(media) !== row.sha256) throw new Error('Development video checksum changed');
      const duration = Number(execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries',
        'stream=duration', '-of', 'csv=p=0', media], { encoding: 'utf8' }));
      if (!(duration > 0 && duration < 80)) throw new Error('Expected a short clip');
      const reference = fto.parse(translateFtoFaceConvention(row.moves.join(' '), 'simulator'));
      const clip = { id: row.id, scope, sha256: row.sha256, media, duration, reference };
      yield { ...clip, scramble: '', mode: 'no setup' };
      if (row.scramble) yield { ...clip, mode: 'known', scramble: translateFtoFaceConvention(row.scramble, 'simulator') };
    }
  }
}

function verify(result: MultiResult | undefined, reference: string[], duration: number) {
  const turns = result?.moves ?? [];
  const moves = turns.map(m => m.token);
  const direct = moves.length === reference.length && moves.every((s, i) => s === reference[i]);
  const actions = moves.map(token => ftoActions.findIndex(a => a.token === token));
  const rotation = actions.length !== reference.length ? -1 : relativeAction.findIndex(row =>
    actions.every((m, i) => m >= 0 && ftoActions[row[m]].token === reference[i]));
  const times = turns.length > 0 && turns.every((m, i) => m.start >= 0 && m.start < m.end &&
    m.end <= duration && (!i || m.start >= turns[i - 1].end));
  const replay = result?.scramble ? playTurns(fto, fto.parse([result.scramble, result.initialGrip, ...moves]
    .filter(Boolean).join(' '))).every((x, k) => x === fto.solved[k]) : undefined;
  return { direct, equivalent: rotation >= 0, rotation: ftoGrips[rotation]?.token, times, replay };
}

type BrowserReader = {
  run(file: File, seconds: number, scramble: string, speed: number, shake: number): Promise<MultiResult | undefined>;
};
async function evaluate() {
  const entry = (values.general ? 'import { createAnalyzer } from "./analysis"; import { loadKernel } from "./native/kernel";' :
    'import { createFtoTracker } from "./fto-tracker";') +
    'import { reviewFrames } from "./decode";' +
    'import { shakeFtoFrame } from "../../../scripts/video-recon-data/fto-motion-stress.mts";' +
    'export async function run(file, seconds, scramble, speed, shake) {' +
    'const duration = seconds / speed; let i = 0;' +
    (values.general ? 'const tracker = createAnalyzer("fto", scramble, () => {}, duration, await loadKernel());' :
      'const tracker = createFtoTracker(duration);') +
    'for await (const frame of reviewFrames({ file, event: "fto", start: 0, end: seconds, scramble })) {' +
    'if (!(i++ % speed)) tracker.add(speed === 1 ? shakeFtoFrame(frame, shake) : { ...frame, time: frame.time / speed }); }' +
    'return tracker.finish(scramble); }';
  const bundle = await build({
    stdin: { contents: entry, loader: 'ts', resolveDir: engine }, tsconfig: join(client, 'tsconfig.json'),
    write: false, bundle: true, minify: true, format: 'iife', globalName: 'reader',
  });
  const browser = await (values.browser === 'webkit' ? webkit : chromium).launch({ headless: true });
  const cases = [];
  try {
    const page = await browser.newPage();
    await page.route('**/*', r => r.fulfill({ contentType: 'text/html', body: '<input type="file">' }));
    if (values.general) await page.route('**/vendor/video-recon/nxn/kernel.wasm', r =>
      r.fulfill({ contentType: 'application/wasm', path: join(client, 'public/vendor/video-recon/nxn/kernel.wasm') }));
    await page.goto('https://localhost/');
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    for (const { media, duration: seconds, scramble, reference, ...clip } of inputs()) {
      await page.setInputFiles('input', { name: 'video.mp4', mimeType: 'video/mp4', buffer: readFileSync(media) });
      for (const level of values.stress ? [1, 2, 3, 4] : values.shake ? [1, 2] : [1]) {
        const speed = values.stress ? level : 1, shake = values.shake ? level : 0;
        const result = await page.evaluate(({ seconds, scramble, speed, shake }) => {
          const { reader } = globalThis as unknown as { reader: BrowserReader };
          return reader.run(document.querySelector('input')!.files![0], seconds, scramble, speed, shake);
        }, { seconds, scramble, speed, shake });
        const duration = seconds / speed;
        const check = verify(result, reference, duration);
        const summary = {
          ...clip, ...check, duration, speed, shake, status: result?.status, issue: result?.issue,
          ms: Math.round(result?.elapsedMs ?? 0), read: result?.moves.length ?? 0, expected: reference.length,
          coverage: result?.coverage, agreement: result?.diagnostics?.matchFraction,
        };
        console.log(JSON.stringify(summary));
        cases.push({ ...summary, reference, scramble, result });
      }
    }
  } finally { await browser.close(); }
  writeFileSync(report, JSON.stringify({
    browser: values.browser, version: browser.version(), general: !!values.general, development: true,
    locator: sha(join(engine, 'locator-weights.generated.json')),
    pose: sha(join(engine, 'fto-pose-weights.generated.json')),
    code: createHash('sha256').update(bundle.outputFiles[0].contents).digest('hex'), cases,
  }, null, 2));
}

if (values.child) {
  requireMonitor(job);
  await evaluate();
} else await runLocal(job, output, [{
  name: 'score', binary: process.execPath, args: ['--import', import.meta.resolve('tsx'),
    import.meta.filename, ...process.argv.slice(2), '--child'], expected: report,
}]);
