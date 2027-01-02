import { liveReading } from './nxn/live.mjs';
/** Local background jobs publish only measurements. The detector page still
 * loads the normal, content-addressed replay after the exporter verifies it. */
import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, realpathSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const previews = resolve(import.meta.dirname, '../../../../../.local-data/video-recon/previews');
const read = path => JSON.parse(readFileSync(path, 'utf8'));
const idPattern = /^[a-f0-9]{24}$/;

function directory(id) {
  assert(idPattern.test(id));
  const dir = join(previews, id);
  assert.equal(realpathSync(dir), dir);
  return dir;
}

function publish(id, data) {
  const dir = directory(id);
  const temp = join(dir, '.progress-' + randomBytes(8).toString('hex'));
  writeFileSync(temp, JSON.stringify({ ...data, updatedAt: Date.now(), localNxN: true }), { flag: 'wx', mode: 0o600 });
  renameSync(temp, join(dir, 'progress.json'));
}

function identity({ title, event, attempt }) {
  assert(typeof title === 'string' && title.length > 0 && title.length <= 160 && !/[/\\\r\n]/.test(title));
  assert(['444', '555', '666', '777'].includes(event) && Number.isInteger(attempt) && attempt > 0);
  return { title, event, attempt };
}

/** Start alongside a guarded read, before there is any solution to export.
 * The observer never receives a scramble or a reference reconstruction. */
export function beginLocalReview({ run, work, ...meta }) {
  const info = identity(meta);
  const id = randomBytes(12).toString('hex');
  mkdirSync(previews, { recursive: true, mode: 0o700 });
  assert.equal(realpathSync(previews), previews);
  mkdirSync(join(previews, id), { mode: 0o700 });
  const query = new URLSearchParams({ mode: 'detector', event: info.event, localReview: id,
    attempt: String(info.attempt), input: 'given' });
  const url = 'http://localhost:3000/zh/frame-count?' + query;
  const started = performance.now();
  const status = { ...info, state: 'running', phase: 'decoding', fraction: 0, frames: 0, elapsedMs: 0 };
  publish(id, status);
  writeFileSync(join(run, 'review-job.json'), JSON.stringify({ id, url }), { flag: 'wx', mode: 0o600 });
  const current = liveReading(work);
  const update = () => {
    const progress = join(work, 'progress.json');
    if (existsSync(progress)) {
      const { phase, fraction, frames, scan } = read(progress);
      status.preview = existsSync(join(work, 'result.json')) ? undefined : current(scan);
      status.phase = phase;
      status.fraction = Math.min(.99, Math.max(status.fraction, fraction));
      status.frames = frames;
      // Older capture logs contain 320 × 320 BGR crops before the next stage marker.
      if (phase === 'tracking' && !frames) {
        const pixels = statSync(join(work, 'cache/pixels.part'), { throwIfNoEntry: false });
        if (pixels) status.frames = Math.floor(pixels.size / (320 * 320 * 3));
      }
    }
    status.elapsedMs = Math.round(performance.now() - started);
    publish(id, status);
  };
  const timer = setInterval(() => {
    try { update(); } catch (error) { console.warn('Local review progress unavailable', error); }
  }, 300);
  timer.unref();
  return { url, stop(state) {
    clearInterval(timer);
    delete status.preview;
    if (state === 'verifying') Object.assign(status, { phase: 'verifying', fraction: .99 });
    else if (state === 'timeout' || state === 'failed') status.state = state;
    else throw new Error('Invalid review stage');
    status.elapsedMs = Math.round(performance.now() - started);
    publish(id, status);
  } };
}

/** Called by the exporter after the whole-solve check and movie registration.
 * Link the job to the exact output. Never replace review.json or source.mp4. */
export function finishLocalReview({ run, bundle, checked, openingCells }) {
  const steps = read(join(run, 'steps.json'));
  const bytes = readFileSync(join(directory(bundle), 'review.json'));
  assert.equal(createHash('sha256').update(bytes).digest('hex').slice(0, 24), bundle);
  const { title, solves } = JSON.parse(bytes);
  assert.equal(solves.length, 1);
  const { n: attempt, mode, result } = solves[0];
  assert.equal(mode, 'given');
  assert(checked.ok && checked.outcomes.length === 1 && checked.outcomes[0].state === 'passed');
  assert(steps.state === 'matched' && result.status === 'matched' && result.scramble);
  // The independent four-layer reader has no localNxN tag. Require a
  // verified four-layer run instead of leaving its preview at 99%.
  if (!result.localNxN) {
    assert(result.event === '444' && steps.order === 4);
    assert(['four', 'four-alternative', 'four-stabilized'].includes(steps.method));
    assert(steps.trials.some(trial => trial.name === 'four'));
  }
  assert(!result.referenceOnly && !result.referenceSource && !result.segment && !result.savedReview && !result.additionalSegments?.length);
  assert(steps.steps === checked.outcomes[0].steps && steps.frames === result.frames && steps.seconds === checked.outcomes[0].elapsed);
  const replay = readFileSync(join(run, 'replay.json'));
  assert.equal(createHash('sha256').update(replay).digest('hex'), steps.sha256);
  const original = JSON.parse(replay);
  for (const key of ['event', 'localNxN', 'scramble', 'moves', 'frameTimes', 'solution']) assert.deepEqual(result[key], original[key]);
  assert.equal(result.initialGrip ?? '', original.initialGrip ?? '');
  const info = identity({ title: title.zh, event: result.event, attempt });
  const state = { ...info, state: 'ready', phase: 'verifying', fraction: 1, frames: result.frames,
    elapsedMs: Math.round(steps.seconds * 1000), bundle };
  if (openingCells === Number(info.event[0]) ** 2) state.openingCells = openingCells;
  publish(bundle, state);
  const job = join(run, 'review-job.json');
  if (existsSync(job)) {
    const { id } = read(job);
    const active = read(join(directory(id), 'progress.json'));
    assert.deepEqual(identity(active), info);
    assert(active.state === 'running' || active.bundle === bundle);
    publish(id, state);
  }
}


/** Display a comparison in the original local tab. Never update a replay. */
export function publishLocalDifference(run, difference) {
  const { id } = read(join(run, 'review-job.json'));
  const progress = read(join(directory(id), 'progress.json'));
  assert(progress.state === 'failed' && read(join(run, 'steps.json')).state === 'failed');
  const selection = read(join(run, '../selection.json'));
  assert(selection.title === progress.title && selection.attempt === progress.attempt);
  assert(difference.preview.length >= 2 && difference.preview.length <= 3);
  publish(id, { ...progress, difference });
}
