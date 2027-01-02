import { execFileSync, spawn } from 'node:child_process';
import { appendFileSync, closeSync, existsSync, mkdirSync, openSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { reviewTimeLimitMs } from '../../lib/video-recon/multi/time-budget.ts';

const gib = 1024 ** 3;
const cap = 8 * gib;
const read = (exe: string, ...args: string[]) => execFileSync(exe, args, {encoding: 'utf8'});
function resources(pgid = 0) {
  const vm = read('vm_stat');
  const value = (pattern: RegExp) => Number(vm.match(pattern)![1]);
  const boot = Number(read('sysctl', '-n', 'kern.boottime').match(/sec = (\d+)/)![1]);
  const free = (value(/Pages free:\s+(\d+)/) + value(/Pages inactive:\s+(\d+)/)) * value(/page size of (\d+)/);
  const pressure = Number(read('sysctl', '-n', 'kern.memorystatus_vm_pressure_level').trim());
  let rss = 0;
  if (pgid) {
    // Chromium uses its own process group. Count its renderer and GPU processes
    // against the same cap, even when Playwright launches outside the job group.
    const processes = read('ps', '-axo', 'pid=,ppid=,pgid=,rss=').trim().split('\n')
      .map(row => row.trim().split(/\s+/).map(Number));
    const members = new Set([pgid]);
    let prior = 0;
    while (prior < members.size) {
      prior = members.size;
      for (const [pid, parent, group] of processes)
        if (group === pgid || members.has(parent)) members.add(pid);
    }
    for (const [pid, , , kb] of processes) if (members.has(pid)) rss += kb * 1024;
  }
  return { at: new Date().toISOString(), boot, swapouts: value(/Swapouts:\s+(\d+)/), pressure, free, rss, pgid };
}

type Sample = ReturnType<typeof resources>;
function unsafe(initial: Sample, now: Sample) {
  return now.boot !== initial.boot || now.swapouts !== initial.swapouts || now.pressure !== 1 ||
    now.free < 2 * gib + (now.pgid ? 0 : cap) || now.rss >= cap;
}

// A new manual submission starts before reading the video. All readers
// for that submission inherit the same sample, including fallback readers.
export function webReviewEnvironment(job: string) {
  const stopped = join(job, 'resource-stop.json');
  if (existsSync(stopped)) return;
  const start = resources();
  if (unsafe(start, start)) {
    mkdirSync(job, {recursive: true});
    writeFileSync(stopped, JSON.stringify({initial: start, now: start, phase: 'web-start'}), {flag: 'wx'});
    return;
  }
  return { ...process.env, CUBEROOT_WEB_REVIEW_START: JSON.stringify(start) };
}

type Task = { name: string; binary: string; args: string[]; expected: string; reviewOrder?: number };
/** Tasks in a run are sequential. Independent web reviews have private run directories. */
export async function runLocal(job: string, out: string, tasks: Task[]) {
  const web = tasks.length === 1 && tasks[0].reviewOrder !== undefined && process.env.CUBEROOT_WEB_REVIEW_START;
  // Keep the shared stop and the CLI's exclusive lock. A browser monitor
  // that exits abruptly can only leave a lock inside its own run.
  const scope = web ? out : job;
  const lock = join(scope, 'train.lock'), stopped = join(job, 'resource-stop.json');
  const env = {
    ...process.env, YOLO_CONFIG_DIR: join(scope, 'yolo-settings'), MPLCONFIGDIR: join(scope, 'mpl'),
    ...(web && { CUBEROOT_WEB_REVIEW_LOCK: lock }),
    YOLO_OFFLINE: 'true', YOLO_AUTOINSTALL: 'false', PYTHONDONTWRITEBYTECODE: '1', PYTHONUNBUFFERED: '1',
    PYTORCH_MPS_HIGH_WATERMARK_RATIO: '0.055', PYTORCH_MPS_LOW_WATERMARK_RATIO: '0.04',
    OMP_NUM_THREADS: '6', OPENBLAS_NUM_THREADS: '1',
  };
  if (process.platform !== 'darwin') throw new Error('This local monitor requires macOS');
  if (existsSync(stopped)) throw new Error('Review the resource stop before continuing');
  mkdirSync(join(job, 'runs'), {recursive: true});
  if (web) mkdirSync(out, { mode: 0o700 });
  writeFileSync(lock, String(process.pid), {flag: 'wx'});
  try {
    if (!web) mkdirSync(out);
    const start = resources();
    // Batch jobs and CLI resumes keep their persistent baseline. No request
    // can clear a prior resource stop or overwrite the batch history.
    const baseline = join(scope, 'baseline.json');
    if (!existsSync(baseline)) writeFileSync(baseline, web || JSON.stringify(start), {flag: 'wx'});
    const initial: Sample = JSON.parse(readFileSync(baseline, 'utf8'));
    const check = (pgid?: number) => {
      if (existsSync(stopped)) throw new Error('Review the resource stop before continuing');
      const now = resources(pgid);
      appendFileSync(join(out, 'resources.jsonl'), JSON.stringify(now) + '\n');
      if (unsafe(initial, now)) {
        writeFileSync(stopped, JSON.stringify({initial, now, out}), {flag: 'wx'});
        throw new Error('Resource stop: ' + JSON.stringify(now));
      }
    };
    writeFileSync(join(out, 'settings.json'), JSON.stringify({start, tasks, cap}, null, 2));
    for (const {name: source, binary, args, expected, reviewOrder} of tasks) {
      check();
      const limitMs = reviewOrder === undefined ? undefined : reviewTimeLimitMs(reviewOrder);
      const log = join(out, source + '.log');
      console.log('Starting', source, log);
      const fd = openSync(log, 'wx');
      const began = performance.now();
      const child = spawn(binary, args,
        { cwd: job, env, stdio: ['ignore', fd, fd], detached: true });
      closeSync(fd);
      let failure: unknown;
      // The reader may be waiting on a decoder or another search process.
      // Stop its isolated group, including any still-running descendants.
      const stop = () => {
        if (!child.pid || child.exitCode !== null || child.signalCode) return;
        try { process.kill(-child.pid, limitMs ? 'SIGKILL' : 'SIGTERM'); }
        catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ESRCH') failure ??= error; }
      };
      const deadline = limitMs === undefined ? undefined : setTimeout(() => {
        if (failure || child.exitCode !== null || child.signalCode) return;
        failure = new Error('Video review timed out: ' + log);
        stop();
        const timeout = { status: 'timeout', source, order: reviewOrder, limitMs,
          elapsedMs: Math.round(performance.now() - began), at: new Date().toISOString() };
        try {
          writeFileSync(join(out, source + '-timeout.json'), JSON.stringify(timeout), { mode: 0o600 });
          appendFileSync(log, JSON.stringify(timeout) + '\n');
        } catch (error) {
          // Let the normal shutdown path release the job lock even when storage is full.
          failure = new AggregateError([failure, error], 'Could not record the review timeout');
        }
      }, limitMs);
      process.once('SIGINT', stop);
      process.once('SIGTERM', stop);
      const timer = setInterval(() => {
        try { check(child.pid); }
        catch (e) { failure = e; clearInterval(timer); stop(); }
      }, 1500);
      try {
        const code = await new Promise<number | null>((done, fail) => {
          child.once('error', fail);
          child.once('close', done);
        });
        if (!existsSync(stopped)) check();
        if (failure) throw failure;
        if (existsSync(stopped)) throw new Error('Review the resource stop before continuing');
        if (code !== 0 || !existsSync(expected)) throw new Error('Check ' + log);
        console.log('Completed', source);
      } finally {
        clearTimeout(deadline);
        clearInterval(timer);
        process.off('SIGINT', stop);
        process.off('SIGTERM', stop);
      }
    }
    writeFileSync(join(out, 'completed.json'), JSON.stringify(resources()));
  } finally { unlinkSync(lock); }
}
