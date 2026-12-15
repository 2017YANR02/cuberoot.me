import { existsSync, writeFileSync } from 'node:fs';
import { mkdir, readdir, readFile, rm, stat, unlink, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { constants, setPriority } from 'node:os';
import { setTimeout as delay } from 'node:timers/promises';
import { home, preflight, prepare } from './engine.mts';
import { baseline, guard, sample, type Baseline } from './resources.mts';
import { queue, type Job } from './queue.mts';
import { render, NoResults } from './render.mts';

const pauseFile = join(home, 'PAUSE'), stopFile = join(home, 'STOP'), lock = join(home, 'worker.lock');
const jobs = join(home, 'jobs');
let quitting = false;
const paused = () => quitting || existsSync(pauseFile);
const stopped = () => existsSync(stopFile);

function trip(reason: string) {
  quitting = true;
  if (!stopped()) writeFileSync(stopFile, JSON.stringify({ reason, time: new Date() }), { mode: 0o600 });
}

async function processJob(api: ReturnType<typeof queue>, job: Job, base: Baseline, fixture: boolean) {
  const dir = join(jobs, job.job);
  const control = new AbortController();
  const { signal } = control;
  const started = performance.now();
  let pgid: number | undefined, busy = 0, progress = 1, heartbeat: Promise<unknown> | undefined;
  let nextBeat = started + 4000, peakMiB = 0, peakCpu = 0, minGiB = Infinity, swap = base.swap;
  let reused = false, frames = 0, reusedFrames = 0;
  let state: 'complete' | 'release' | 'failed' | 'lost' = 'failed';
  const cancel = (reason: string) => {
    if (signal.aborted) return;
    state = reason === 'lease' ? 'lost' : reason === 'timeout' ? 'failed' : 'release';
    control.abort(new Error(reason));
  };
  function check() {
    if (signal.aborted) return;
    if (paused() || stopped()) return cancel('paused');
    if (performance.now() - started > 1200_000) return cancel('timeout');
    try {
      const load = sample(dir, pgid);
      peakMiB = Math.max(load.jobMiB, peakMiB);
      peakCpu = Math.max(load.jobCpu, peakCpu);
      minGiB = Math.min(load.availableGiB, minGiB);
      swap = load.swap;
      const decision = guard(load, base, true, busy);
      busy = decision.busyCount;
      if (decision.action === 'stop') trip(decision.reason);
      if (decision.action !== 'continue') return cancel(decision.reason);
    } catch {
      cancel('telemetry');
      trip('telemetry');
      return;
    }
    if (performance.now() >= nextBeat && !heartbeat) {
      nextBeat = performance.now() + 10_000;
      heartbeat = api.send(job, { action: 'heartbeat', progress }, signal)
        .catch(() => cancel('lease')).finally(() => { heartbeat = undefined; });
    }
  }
  const setProgress = (n: number) => { progress = Math.max(progress, Math.min(n, 99)); };
  let monitor: NodeJS.Timeout | undefined;
  try {
    await mkdir(dir, { recursive: true, mode: 0o700 });
    check();
    monitor = setInterval(check, 900);
    const { fingerprint, file } = await render(job, dir, fixture, signal, id => { pgid = id; }, setProgress);
    check();
    signal.throwIfAborted();
    reused = job.cached === fingerprint;
    if (!reused) {
      const meta = JSON.parse(await readFile(join(dirname(file), 'metrics.json'), 'utf8'));
      if (meta.id !== job.wcaId || meta.profile !== '1080p60' || meta.encoder !== 'vt' || !meta.frames) {
        throw new Error('Wrong film profile');
      }
      frames = meta.frames;
      reusedFrames = meta.reusedFrames;
    }
    await api.publish(job, file, fingerprint, signal, setProgress);
    state = 'complete';
  } catch (error) {
    clearInterval(monitor);
    const action = signal.aborted ? signal.reason.message : 'render';
    if (signal.aborted) console.warn('Stopped:', action);
    else console.warn('Renderer unavailable:', error instanceof NoResults ? 'no results' : (error as Error).name);
    if (action !== 'lease') {
      await api.send(job, { action: state === 'failed' ? 'failed' : 'release',
        reason: error instanceof NoResults ? 'no_results' : 'unavailable' }).catch(() => {});
    }
  } finally {
    clearInterval(monitor);
    await heartbeat;
    const report = { state, reason: signal.aborted ? signal.reason.message : undefined, seconds: Math.ceil((performance.now() - started) / 1000),
      peakMiB: Math.ceil(peakMiB), peakCpu: Math.ceil(peakCpu), minGiB: Math.floor(minGiB),
      boot: base.boot, swapStart: base.swap, swapEnd: swap, reused, frames, reusedFrames };
    console.log(JSON.stringify(report));
    const label = state === 'complete' ? (reused ? 'reuse' : 'render') : state;
    await writeFile(join(home, 'last-' + label + '.json'), JSON.stringify(report), { mode: 0o600 });
    // Keep verified segments for this exact job and source fingerprint on a soft pause.
    if (!stopped() && (state === 'complete' || state === 'failed')) await rm(dir, { recursive: true, force: true });
  }
  return state;
}

async function waitFor(ms: number) {
  const until = performance.now() + ms;
  while (!quitting && performance.now() < until) await delay(Math.min(900, until - performance.now()));
}

async function run(fixture: boolean, once: boolean) {
  const api = queue(process.env.TRAIL_FILM_API ?? '', process.env.TRAIL_FILM_WORKER_KEY ?? '', fixture);
  delete process.env.TRAIL_FILM_WORKER_KEY;
  setPriority(0, constants.priority.PRIORITY_BELOW_NORMAL);
  await preflight();
  if (stopped()) throw new Error('Resource protection latched');
  await writeFile(lock, String(process.pid), { flag: 'wx', mode: 0o600 });
  for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(sig, () => { quitting = true; });
  try {
    await mkdir(jobs, { recursive: true, mode: 0o700 });
    const base = await baseline(home, sample(home));
    let sweep = 0;
    do {
      if (paused()) {
        if (once) return console.log('paused');
        await waitFor(1000);
        continue;
      }
      // Two quiet samples before claiming. The queue is not polled during a cooldown.
      let busy = false;
      for (let i = 0; i < 2; i++) {
        if (i) await delay(950);
        const decision = guard(sample(home), base, false, 0);
        if (decision.action === 'stop') {
          trip(decision.reason);
          throw new Error('Resource protection: ' + decision.reason);
        }
        if (decision.action === 'yield') { busy = true; break; }
      }
      if (quitting || stopped()) break;
      if (paused()) continue;
      if (busy) {
        if (once) return console.log('busy');
        await waitFor(60_000);
        continue;
      }
      if (Date.now() >= sweep) {
        for (const name of await readdir(jobs)) {
          if (!/^[0-9a-f-]{36}$/.test(name)) continue;
          const folder = join(jobs, name);
          if (Date.now() - (await stat(folder)).mtimeMs > 86400_000) await rm(folder, { recursive: true });
        }
        sweep = Date.now() + 3600_000;
      }
      let job: Job | null;
      try { job = await api.claim(); }
      catch (e) {
        if (once) throw e;
        await waitFor(60_000);
        continue;
      }
      if (!job) {
        if (once) return console.log('idle');
        await waitFor(20_000);
        continue;
      }
      const outcome = await processJob(api, job, base, fixture);
      if (once) {
        if (outcome !== 'complete') process.exitCode = 2;
        break;
      }
      await waitFor(outcome === 'complete' ? 20_000 : 120_000);
    } while (!quitting && !stopped());
  } finally { await unlink(lock); }
}

async function main() {
  process.umask(0o077);
  const command = process.argv.slice(2).join(' ');
  switch (command) {
    case 'prepare': return prepare();
    case 'pause':
      await mkdir(home, { recursive: true, mode: 0o700 });
      return writeFile(pauseFile, '');
    case 'resume':
      if (stopped()) throw new Error('Inspect STOP and baseline before resuming');
      return rm(pauseFile, { force: true });
    case 'status':
      return console.log(JSON.stringify({ paused: paused(), stopped: stopped(),
        lockPid: existsSync(lock) ? Number(await readFile(lock, 'utf8')) : null, load: sample(import.meta.dirname) }));
    case '--once --fixture': return run(true, true);
    case '--once': return run(false, true);
    case 'run': return run(false, false);
    default: throw new Error('Expected prepare, status, pause, resume, --once [--fixture] or run');
  }
}
main().catch(e => { console.error(e.message); process.exitCode = 1; });
