// Both local browser transports call the same monitored CLI. No path,
// reference moves or extra command-line switches can come from the page.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

function processClip(core, movie, out, request, options, signal) {
  return new Promise((resolve, reject) => {
    signal.throwIfAborted();
    const argv = [
      '--import',
      'tsx',
      path.join(core, 'packages/client/scripts/video-recon-data/four/run.mts'),
      '--video',
      movie,
      '--out',
      out,
      '--start',
      String(request.start),
      '--end',
      String(request.end),
      '--threads',
      String(options.threads ?? 3),
      '--python',
      options.python ?? 'python3',
    ];
    if (request.scramble) argv.push('--scramble=' + request.scramble);
    const child = spawn(process.execPath, argv, { cwd: core, stdio: 'inherit', env: options.env });
    const abort = () => {
      if (child.exitCode === null) child.kill('SIGTERM');
    };
    signal.addEventListener('abort', abort, { once: true });
    child.once('error', reject);
    child.once('close', (code) => {
      signal.removeEventListener('abort', abort);
      if (signal.aborted || (code !== 0 && code !== 1)) reject(Error('Local review stopped'));
      else resolve(code);
    });
  });
}
function status(out, dir, mode) {
  const exists = (name) => fs.existsSync(path.join(out, name));
  if (!exists('selection.json')) return { phase: 'decoding', fraction: 0.03, frames: 0 };
  const frames = JSON.parse(fs.readFileSync(path.join(out, 'selection.json'), 'utf8')).frames;
  if (!exists('boxes.json'))
    return { phase: 'tracking', fraction: exists('positions.json') ? 0.36 : 0.12, frames };
  if (!exists('follow.json')) return { phase: 'tracking', fraction: 0.53, frames };
  const count = fs.existsSync(dir) ? fs.readdirSync(dir).filter((file) => file.endsWith('.dat')).length : 0;
  const total = mode === 'given' ? 8 : 19;
  return { phase: 'searching', fraction: 0.65 + 0.3 * Math.min(1, count / total), frames };
}

export async function analyzeLocalFour({ core, movie, out, source, request, options, signal, report }) {
  const { start, end, scramble } = request;
  const mode = scramble.trim() ? 'given' : 'unknown';
  const view = path.join(out, mode + '-both');
  const timer = setInterval(() => {
    if (!signal.aborted) report(status(out, view, mode));
  }, options.env?.CUBEROOT_TRACKING_PREVIEW ? 150 : 700);
  try {
    const code = await processClip(core, movie, out, request, options, signal);
    signal.throwIfAborted();
    const read = (name) => JSON.parse(fs.readFileSync(path.join(view, name), 'utf8'));
    const raw = read('result.json'), replay = read('playback.json');
    assert.equal(raw.metadata.source, source);
    assert.equal(raw.metadata.start, start);
    assert.equal(raw.metadata.end, end);
    assert.equal(raw.scramble, scramble.trim());
    assert.equal(raw.mode, mode);
    assert(!raw.reference && !replay.referenceSource && !replay.referenceOnly);
    assert.equal(replay.status === 'failed', code === 1);
    await report({ phase: 'verifying', fraction: 1, frames: replay.frames });
    signal.throwIfAborted();
    return replay;
  } finally {
    clearInterval(timer);
  }
}
