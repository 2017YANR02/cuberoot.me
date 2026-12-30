// In-process adapter for one opt-in Chromium development window. We never
// expose an HTTP route, accept a path from the page, or read the movie library.
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { tokens } from './turns.mjs';

const root = path.resolve(import.meta.dirname, '../../../../../..');
const scratch = path.join(root, '.tmp/scratch');
const local = 'http://127.0.0.1:3000';
export const siteUrl = local + '/zh/frame-count?mode=detector&event=444';

function supported(frame, page) {
  const url = new URL(frame.url());
  return (
    frame === page.mainFrame() && url.origin === local && /^\/(zh|en)\/frame-count\/?$/.test(url.pathname)
  );
}
function failure(issue) {
  return {
    event: '444',
    puzzle: '444',
    status: 'failed',
    issue,
    frames: 0,
    frameTimes: [],
    coverage: 0,
    elapsedMs: 0,
    scramble: '',
    moves: [],
  };
}
async function transfer(page, request, movie, signal) {
  const { id, size } = request;
  const file = fs.openSync(movie, 'wx', 0o600);
  const hash = createHash('sha256');
  try {
    for (let offset = 0; offset < size; ) {
      signal.throwIfAborted();
      const count = Math.min(size - offset, 1536 * 1024);
      const encoded = await page.evaluate(
        ([id, offset, count]) => window.fourReviewSlice(id, offset, count),
        [id, offset, count],
      );
      const bytes = Buffer.from(encoded, 'base64');
      assert.equal(bytes.length, count);
      if (!offset) {
        const kind = bytes.toString('ascii', 4, 8);
        assert(
          ['ftyp', 'moov', 'mdat', 'wide'].includes(kind) || bytes.readUInt32BE() === 0x1a45dfa3,
          'Expected MP4, MOV or WebM',
        );
      }
      hash.update(bytes);
      fs.writeFileSync(file, bytes);
      offset += count;
    }
  } finally {
    fs.closeSync(file);
  }
  return hash.digest('hex');
}
function processClip(movie, out, request, options, signal) {
  return new Promise((resolve, reject) => {
    signal.throwIfAborted();
    const argv = [
      '--import',
      'tsx',
      path.join(import.meta.dirname, 'run.mts'),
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
    if (request.scramble) argv.push('--scramble', request.scramble);
    const child = spawn(process.execPath, argv, { cwd: path.join(root, 'core'), stdio: 'inherit' });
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

// Hold one verified observation set only in this local window. Search output,
// inferred moves, the original recording and inspection images never survive
// a request. Re-upload and hash the source before attempting any reuse.
function observationCache() {
  const allowed = [
    'source.json', 'selection.json', 'boxes.json',
    'context.json', 'context.head', 'context.bin',
    'follow.json', 'follow.head', 'follow.bin',
  ];
  let held;
  function clear() {
    if (!held) return;
    const { dir, timer } = held;
    held = undefined;
    clearTimeout(timer);
    fs.rmSync(dir, { recursive: true, force: true });
  }
  function fingerprint(out) {
    const digest = createHash('sha256');
    const buffer = Buffer.allocUnsafe(1024 * 1024);
    for (const name of allowed) {
      const file = path.join(out, name);
      const stat = fs.lstatSync(file);
      assert(stat.isFile() && stat.size > 0);
      digest.update(name + '=' + stat.size + '\n');
      const fd = fs.openSync(file, 'r');
      try {
        for (;;) {
          const n = fs.readSync(fd, buffer);
          if (!n) break;
          digest.update(buffer.subarray(0, n));
        }
      } finally {
        fs.closeSync(fd);
      }
    }
    return digest.digest('hex');
  }
  function take(out, key) {
    if (!held) return;
    try {
      if (
        held.key === key &&
        fs.readdirSync(held.out).length === allowed.length &&
        fingerprint(held.out) === held.digest
      ) fs.renameSync(held.out, out);
    } catch {
      // A missing or invalid entry is a cache miss. Always read fresh pixels.
    } finally {
      clear();
    }
  }
  function keep(dir, out, key) {
    if (process.env.CUBEROOT_FOUR_REUSE === '0') return false;
    try {
      fs.unlinkSync(path.join(dir, 'source.mp4'));
      for (const name of fs.readdirSync(out)) {
        if (!allowed.includes(name)) fs.rmSync(path.join(out, name), { recursive: true, force: true });
      }
      const digest = fingerprint(out);
      held = { dir, out, key, digest, timer: setTimeout(clear, 5 * 60_000).unref() };
      return true;
    } catch {
      return false;
    }
  }
  return { take, keep, clear };
}

export async function attachLocalFour(page, options = {}) {
  // Only trusted localhost assets are needed. Block other requests as well as
  // writes to the site. The local UI can save a log, never submit a solve.
  await page.route('**/*', (route) => {
    const r = route.request();
    if (new URL(r.url()).origin !== local || !['GET', 'HEAD'].includes(r.method())) return route.abort();
    return route.continue();
  });
  await page.addInitScript({ path: path.join(import.meta.dirname, 'site-window.js') });
  let current;
  const cache = observationCache();
  const stop = () => {
    current?.control.abort();
    cache.clear();
  };
  page.on('close', stop);
  page.on('crash', stop);
  page.on('framenavigated', (frame) => {
    if (frame === page.mainFrame()) stop();
  });
  await page.exposeBinding('fourReviewNative', async ({ frame }, request) => {
    if (!supported(frame, page)) return failure('engine');
    const { id, size, start, end, scramble, cancel } = request;
    if (cancel) {
      if (current?.id === id) stop();
      return;
    }
    if (current || typeof id !== 'string' || !/^[a-f0-9-]{36}$/.test(id)) return failure('engine');
    if (
      !Number.isInteger(size) ||
      size < 12 ||
      size > 1024 ** 3 ||
      !Number.isFinite(start) ||
      start < 0 ||
      !Number.isFinite(end) ||
      end - start < 3 ||
      end - start > 72
    )
      return failure('limit');
    if (typeof scramble !== 'string' || scramble.length > 4096) return failure('invalid-scramble');
    try {
      tokens(scramble);
    } catch {
      return failure('invalid-scramble');
    }
    const control = new AbortController();
    const { signal } = control;
    current = { id, control };
    let timer, dir;
    try {
      fs.mkdirSync(scratch, { recursive: true });
      dir = fs.mkdtempSync(path.join(scratch, 'four-window-'));
      const movie = path.join(dir, 'source.mp4'),
        out = path.join(dir, 'observations');
      const mode = scramble.trim() ? 'given' : 'unknown';
      const view = path.join(out, mode + '-both');
      const report = (row) =>
        page.evaluate(([id, row]) => window.fourReviewProgress(id, row), [id, row]).catch(stop);
      const available = fs.statfsSync(dir);
      if (available.bavail * available.bsize < size + 3 * 1024 ** 3) return failure('limit');
      await report({ phase: 'decoding', fraction: 0, frames: 0 });
      const source = await transfer(page, request, movie, signal);
      const key = JSON.stringify([source, start, end]);
      cache.take(out, key);
      timer = setInterval(() => {
        if (!signal.aborted) void report(status(out, view, mode));
      }, 700);
      const code = await processClip(movie, out, request, options, signal);
      clearInterval(timer);
      signal.throwIfAborted();
      const read = (name) => JSON.parse(fs.readFileSync(path.join(view, name), 'utf8'));
      const raw = read('result.json'),
        replay = read('playback.json');
      assert.equal(raw.metadata.source, source);
      assert.equal(raw.metadata.start, start);
      assert.equal(raw.metadata.end, end);
      assert.equal(raw.scramble, scramble.trim());
      assert.equal(replay.status === 'failed', code === 1);
      await report({ phase: 'verifying', fraction: 1, frames: replay.frames });
      signal.throwIfAborted();
      if (replay.status !== 'failed' && cache.keep(dir, out, key)) dir = undefined;
      return replay;
    } catch (error) {
      if (!signal.aborted) console.error('Local 4x4 review failed', error);
      return failure('engine');
    } finally {
      clearInterval(timer);
      current = undefined;
      if (dir) fs.rmSync(dir, { recursive: true, force: true });
    }
  });
}
