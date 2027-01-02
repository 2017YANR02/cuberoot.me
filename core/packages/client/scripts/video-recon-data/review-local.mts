/** Run the same client deadline, worker and verification as the video tool.
 * No web server, page session, saved moves or earlier camera data is needed. */
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { chromium } from '@playwright/test';
import { build } from 'esbuild';
import type { Input, recognize } from './review-page.ts';
import { referenceSource, type MultiResult } from '../../lib/video-recon/multi/types.ts';
import { canRecognize } from './selection.mjs';
import { runLocal } from './training-monitor.mts';

const client = resolve(import.meta.dirname, '../..');
const job = resolve(client, '../../../.local-data/video-recon/four');
const assets = join(client, 'public/vendor/video-recon');
type Local = { id: string; file: string; selection: string; out: string; input: Input };
type Runner = typeof globalThis & { review: { recognize: typeof recognize } };
const json = (file: string) => JSON.parse(readFileSync(file, 'utf8'));
const save = (file: string, value: unknown) =>
  writeFileSync(file, JSON.stringify(value) + '\n', { flag: 'wx', mode: 0o600 });

function confirm({ selection, id, file, input }: Local) {
  assert([4, 5, 6, 7].includes(input.order), 'Expected a cube order from 4 to 7');
  assert(
    Object.keys(input).every((k) => ['order', 'start', 'end', 'scramble', 'seconds', 'crop', 'exclusions'].includes(k)),
    'Only recording settings may be passed to the worker',
  );
  assert(
    canRecognize(json(selection), { ...input, id, file, mode: 'given' }),
    'This recording, view and interval are not confirmed for reconstruction',
  );
  if (input.seconds != null) assert(Number.isFinite(input.seconds) && input.seconds > 0);
  for (const box of [input.crop, ...(input.exclusions ?? [])]) {
    if (box === undefined) continue;
    assert(
      Array.isArray(box) &&
        box.length === 4 &&
        box.every(Number.isSafeInteger) &&
        box[0] >= 0 &&
        box[1] >= 0 &&
        box[2] > 0 &&
        box[3] > 0,
      'Expected a rectangle in original pixels',
    );
  }
}

async function read(local: Local): Promise<MultiResult> {
  const bundle = await build({
    absWorkingDir: client,
    entryPoints: ['scripts/video-recon-data/review-page.ts'],
    bundle: true,
    platform: 'browser',
    format: 'iife',
    globalName: 'review',
    write: false,
  });
  const origin = 'http://localhost';
  const browser = await chromium.launch({ headless: true, args: ['--use-angle=metal'] });
  try {
    const page = await browser.newPage({ serviceWorkers: 'block', userAgent: 'CubeRoot/1.0 (video-recon-local)' });
    await page.context().route('**/*', (route) => {
      const { origin: host, pathname } = new URL(route.request().url());
      if (host !== origin || route.request().method() !== 'GET') return route.abort();
      if (pathname === '/')
        return route.fulfill({
          contentType: 'text/html',
          body: '<input type="file"><script src="/review.js"></script>',
        });
      if (pathname === '/review.js')
        return route.fulfill({ contentType: 'text/javascript', body: bundle.outputFiles[0].text });
      const file = resolve(client, 'public' + pathname);
      if (!file.startsWith(assets + '/') || !existsSync(file) || !realpathSync(file).startsWith(assets + '/'))
        return route.abort();
      return route.fulfill({
        path: file,
        contentType: file.endsWith('js')
          ? 'text/javascript'
          : file.endsWith('wasm')
            ? 'application/wasm'
            : 'application/octet-stream',
      });
    });
    page.on('console', (msg) => {
      if (msg.text().startsWith('review ')) console.log(msg.text());
    });
    await page.goto(origin);
    confirm(local);
    await page.locator('input').setInputFiles(local.file);
    return await page.evaluate((input) => (globalThis as Runner).review.recognize(input), local.input);
  } finally {
    await browser.close();
  }
}

export async function runReview(args: Local) {
  const local = { ...args, file: realpathSync(args.file), selection: resolve(args.selection), out: resolve(args.out) };
  confirm(local);
  assert(!existsSync(local.out), 'Use a fresh output directory');
  for (const path of ['workers/multi.js','workers/inference.js','nxn/kernel.wasm','nxn/sparse-review.mjs'])
    assert(existsSync(join(assets,path)), 'Build the video review workers first');
  const expected = join(local.out, 'result.json');
  const log = join(job, 'runs', randomUUID());
  await runLocal(job, log, [
    {
      name: 'recognize',
      reviewOrder: local.input.order,
      binary: process.execPath,
      args: ['--import', import.meta.resolve('tsx'), import.meta.filename, JSON.stringify(local)],
      expected,
    },
  ]);
  const result = json(expected) as MultiResult;
  console.log(result.status, result.issue ?? result.moves.length, expected);
  if (result.status !== 'matched') process.exitCode = 1;
  return result;
}

// Only the parent owns the lock, including the deadline for startup and decoding.
if (process.argv[1] === import.meta.filename) {
  const local: Local = JSON.parse(process.argv[2]);
  const lock = process.env.CUBEROOT_WEB_REVIEW_LOCK ?? join(job, 'train.lock');
  assert(readFileSync(lock, 'utf8') === String(process.ppid), 'Expected a protected review');
  confirm(local);
  mkdirSync(dirname(local.out), { recursive: true });
  mkdirSync(local.out, { mode: 0o700 });
  const result = await read(local);
  assert(
    !referenceSource(result) && !result.savedReview && !result.segment && result.scramble === local.input.scramble,
  );
  if (result.status === 'matched') assert(result.frames > 0 && result.moves.length > 0);
  save(join(local.out, 'result.json'), result);
}
