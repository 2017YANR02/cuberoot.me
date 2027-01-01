/** Run from core/ with Node and tsx. See README.md. */
import { parseArgs } from 'node:util';
import path from 'node:path';
import fs from 'node:fs';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { runLocal } from '../training-monitor.mts';
import { readSolve } from './reader.mjs';
import { write } from './observe.mjs';
import { playback } from './playback.mjs';

const repo = path.resolve(import.meta.dirname, '../../../../../..');
const job = path.join(repo, '.local-data/video-recon/four');
const { values: args } = parseArgs({
  options: {
    video: { type: 'string' },
    out: { type: 'string' },
    start: { type: 'string' },
    end: { type: 'string' },
    scramble: { type: 'string' },
    python: { type: 'string' },
    threads: { type: 'string' },
    view: { type: 'string' },
    reference: { type: 'string' },
    help: { type: 'boolean' },
  },
});
if (!args.video || !args.out || args.help) {
  console.log(
    'node --import tsx packages/client/scripts/video-recon-data/four/run.mts --video file.mp4 --out directory [--start seconds] [--end seconds] [--scramble "R U"] [--python python3] [--threads 3] [--view both|context|follow] [--reference reference.json]',
  );
  if (!args.help) process.exitCode = 2;
} else {
  const root = path.resolve(args.out),
    video = fs.realpathSync(args.video);
  const viewMode = args.view ?? 'both';
  if (!['both', 'follow', 'context'].includes(viewMode)) throw new Error('Expected both, context or follow');
  const mode = args.scramble?.trim() ? 'given' : 'unknown';
  const expected = path.join(root, mode + '-' + viewMode, 'result.json');
  const python = args.python ?? process.env.VIDEO_RECON_PYTHON ?? 'python3';
  const threads = Number(args.threads ?? 3);
  if (!Number.isInteger(threads) || threads < 1 || threads > 4) throw new Error('Expected 1 to 4 threads');
  const monitored =
    process.platform === 'darwin' &&
    process.env.FOUR_REVIEW_MONITOR === String(process.ppid) &&
    fs.readFileSync(process.env.CUBEROOT_WEB_REVIEW_LOCK ?? path.join(job, 'train.lock'), 'utf8') === String(process.ppid);
  if (process.platform === 'darwin' && !monitored) {
    const here = process.cwd();
    const argv = [
      fileURLToPath(import.meta.url),
      '--video',
      video,
      '--out',
      root,
      '--view',
      viewMode,
      '--python',
      python.includes('/') ? path.resolve(here, python) : python,
    ];
    for (const k of ['start', 'end', 'scramble', 'threads'] as const)
      if (args[k] !== undefined) argv.push('--' + k, args[k]);
    if (args.reference !== undefined) argv.push('--reference', path.resolve(args.reference));
    // Resolve the loader here, before the guard changes the task's working directory.
    const loader = import.meta.resolve('tsx');
    process.env.FOUR_REVIEW_MONITOR = String(process.pid);
    const run = path.join(job, 'runs', randomUUID());
    await runLocal(job, run, [
      {
        name: 'read',
        reviewOrder: 4,
        binary: process.execPath,
        args: ['--import', loader, ...argv],
        expected,
      },
    ]);
    const summary = JSON.parse(fs.readFileSync(expected, 'utf8'));
    console.log(summary.status, summary.count ?? summary.reason, expected);
    if (!['candidate', 'matched'].includes(summary.status)) process.exitCode = 1;
  } else {
    const { result, output } = await readSolve({
      video,
      root,
      start: args.start === undefined ? 0 : Number(args.start),
      end: args.end === undefined ? undefined : Number(args.end),
      scramble: args.scramble ?? '',
      python,
      threads,
      reference: args.reference ? JSON.parse(fs.readFileSync(path.resolve(args.reference), 'utf8')) : undefined,
      viewMode,
      onProgress: ({ phase, ms }: { phase: string; ms: number }) => console.log(ms, phase),
    });
    write(path.join(path.dirname(output), 'playback.json'), playback(output));
    console.log(result.status, result.count ?? result.reason, output);
    if (!['candidate', 'matched'].includes(result.status) && !monitored) process.exitCode = 1;
  }
}
