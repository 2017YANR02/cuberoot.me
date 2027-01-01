import { liveReading } from './live.mjs';
import { spawn } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

/** The caller supplies a private, new directory. Never look up a recording by ID. */
export async function analyzeLocalNxN({ core, movie, out, request, signal, options, report }) {
  const { order, scramble, start, end, seconds, crop, exclusions } = request;
  assert([4, 5, 6, 7].includes(order) && scramble && !existsSync(out));
  const input = out + '-input.json';
  writeFileSync(input, JSON.stringify({ order, scramble, start, end, seconds, crop, exclusions }), { flag: 'wx', mode: 0o600 });
  const file = name => path.join(out, name + '.json');
  signal.throwIfAborted();
  const child = spawn(process.execPath, [
    '--import', 'tsx', path.join(core, 'packages/client/scripts/video-recon-data/nxn/run.mts'),
    movie, out, input, options.python,
  ], { cwd: core, stdio: 'inherit', env: options.env });
  const abort = () => child.kill('SIGTERM');
  signal.addEventListener('abort', abort, { once: true });
  const current = liveReading(out);
  const timer = setInterval(() => {
    if (signal.aborted || !existsSync(file('progress'))) return;
    const { phase, fraction, frames, scan } = JSON.parse(readFileSync(file('progress'), 'utf8'));
    let preview = current(scan);
    const tracking = options.env?.CUBEROOT_TRACKING_PREVIEW;
    if (!preview && tracking && phase === 'tracking' && existsSync(tracking + '.json')) {
      try { preview = JSON.parse(readFileSync(tracking + '.json', 'utf8')); }
      catch { /* The run may have just been cancelled. */ }
    }
    report({ phase, fraction, frames, localNxN: true, preview });
  }, options.env?.CUBEROOT_TRACKING_PREVIEW ? 150 : 300);
  try {
    const status = await new Promise((resolve, reject) => {
      child.once('error', reject);
      child.once('close', resolve);
    });
    signal.throwIfAborted();
    if (status !== 0) throw Error('Local video analysis stopped');
    const result = JSON.parse(readFileSync(file('result'), 'utf8'));
    if (result.status !== 'matched') return undefined;
    assert.equal(result.event, String(order).repeat(3));
    assert.equal(result.scramble, scramble);
    assert(!result.referenceSource && !result.referenceOnly && !result.savedReview && !result.segment);
    assert(result.frames === result.frameTimes.length && result.moves.length > 0);
    return result;
  } finally {
    clearInterval(timer);
    signal.removeEventListener('abort', abort);
  }
}

