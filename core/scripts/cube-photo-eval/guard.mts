/** macOS guard for the photo evaluation worker and its inherited Blender process group. */
import { execFileSync, spawn } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, readFileSync, statfsSync, unlinkSync, writeFileSync } from 'node:fs';
import { constants } from 'node:os';
import { dirname, isAbsolute, join, resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { memorySummary, parseVm } from '../mac-system-recorder.mts';

const GiB = 1024 ** 3;
const limits = { groupRss: 4 * GiB, start: 6.5 * GiB, margin: 2 * GiB, disk: 4 * GiB };
const now = () => new Date().toISOString();
type Baseline = { boot: string; swapouts: number };

function sample(root: string, group?: number) {
  const read = (file: string, ...args: string[]) => execFileSync(file, args, {
    encoding: 'utf8', timeout: 2500, env: { ...process.env, LC_ALL: 'C' },
  }).trim();
  const boot = read('/usr/sbin/sysctl', '-n', 'kern.boottime').match(/\bsec\s*=\s*(\d+)/)?.[1];
  const vm = parseVm(read('/usr/bin/vm_stat'));
  const memory = memorySummary(vm);
  const pressure = Number(read('/usr/sbin/sysctl', '-n', 'kern.memorystatus_vm_pressure_level'));
  const disk = statfsSync(root);
  const diskBytes = disk.bavail * disk.bsize;
  if (!boot || !memory || !Number.isSafeInteger(diskBytes) || ![1, 2, 4].includes(pressure)) {
    throw Error('Incomplete system metrics');
  }
  // Never request arguments or command names. RSS from ps is in KiB.
  let groupRssBytes = 0, groupMembers = 0, largestOtherRssBytes = 0, sawMonitor = false;
  for (const row of read('/bin/ps', '-axo', 'pid=,pgid=,rss=').split('\n')) {
    const [pid, pgid, rss] = row.trim().split(/\s+/).map(Number);
    if (![pid, pgid, rss].every(Number.isSafeInteger)) throw Error('Incomplete process metrics');
    if (pid === process.pid) sawMonitor = true;
    if (pgid === group) { groupRssBytes += rss * 1024; groupMembers++; }
    else largestOtherRssBytes = Math.max(largestOtherRssBytes, rss * 1024);
  }
  if (!sawMonitor) throw Error('Cannot inspect local processes');
  if (group && !groupMembers && signalGroup(group, 0)) throw Error('Cannot inspect active evaluation group');
  const monitorRssBytes = process.memoryUsage.rss();
  const reclaimableBytes = memory.reclaimableEstimateBytes;
  return { at: now(), boot, swapouts: vm.pages.Swapouts, pressure, diskBytes, reclaimableBytes,
    group, groupRssBytes, groupMembers, monitorRssBytes, largestOtherRssBytes,
    marginBytes: reclaimableBytes - groupRssBytes - monitorRssBytes };
}

function violation(s: ReturnType<typeof sample>, baseline: Baseline, startup: boolean) {
  if (s.boot !== baseline.boot) return 'boot-changed';
  if (s.swapouts !== baseline.swapouts) return 'swapouts-changed';
  if (s.pressure !== 1) return 'memory-pressure';
  if (s.groupRssBytes >= limits.groupRss) return 'group-rss';
  if (s.marginBytes < (startup ? limits.start : limits.margin)) return 'memory-margin';
  if (s.diskBytes < limits.disk) return 'disk-space';
}

function signalGroup(group: number, signal: NodeJS.Signals | 0) {
  try { process.kill(-group, signal); return true; }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ESRCH') return false;
    throw error;
  }
}

export async function monitored(root: string, command: string, args: string[], cwd: string): Promise<void> {
  if (process.platform !== 'darwin') throw Error('Photo evaluation monitoring requires macOS');
  if (!isAbsolute(root) || cwd !== resolve(import.meta.dirname, '../..') || command !== process.execPath
    || args.length !== 4 || args[0] !== '--import' || args[1] !== 'tsx'
    || args[2] !== resolve(import.meta.dirname, 'worker.mts')) throw Error('Unsupported photo evaluation command');
  let options: unknown;
  try { options = JSON.parse(args[3]); } catch { throw Error('Invalid photo evaluation options'); }
  if (!options || typeof options !== 'object' || !('action' in options)
    || (options.action !== 'render' && options.action !== 'score')
    || !('dir' in options) || typeof options.dir !== 'string' || dirname(resolve(options.dir)) !== root) {
    throw Error('Expected a photo dataset inside this evaluation session');
  }

  mkdirSync(root, { recursive: true, mode: 0o700 });
  const lock = join(root, 'guard.lock'), log = join(root, 'guard.jsonl');
  const basePath = join(root, 'guard-baseline.json'), stopPath = join(root, 'guard-stop.json');
  const create = (path: string, value: object) =>
    writeFileSync(path, JSON.stringify(value) + '\n', { flag: 'wx', mode: 0o600, flush: true });
  const record = (event: string, data: object) =>
    appendFileSync(log, JSON.stringify({ at: now(), event, ...data }) + '\n', { mode: 0o600, flush: true });

  create(lock, { at: now(), monitor: process.pid });
  let group: number | undefined, peakRssBytes = 0, canUnlock = true;
  let stopped: string | undefined, interrupted: NodeJS.Signals | undefined;
  let forceTimer: NodeJS.Timeout | undefined, poll: NodeJS.Timeout | undefined;
  const force = () => { if (group) signalGroup(group, 'SIGKILL'); };
  function terminate(signal: NodeJS.Signals) {
    if (group && signalGroup(group, signal)) forceTimer ??= setTimeout(force, 1500);
  }
  function interrupt(signal: NodeJS.Signals) {
    interrupted ??= signal;
    terminate(signal);
  }
  function stop(reason: string, metrics?: ReturnType<typeof sample>) {
    if (stopped) return;
    stopped = reason;
    terminate('SIGTERM');
    // If evidence cannot be persisted, retain the exclusive lock to prevent a silent restart.
    try { create(stopPath, { at: now(), reason, metrics, peakRssBytes }); }
    catch { canUnlock = false; }
  }
  process.on('SIGINT', interrupt).on('SIGTERM', interrupt).on('SIGHUP', interrupt).on('exit', force);
  try {
    if (existsSync(stopPath)) throw Error('Previous photo evaluation protection stop recorded');
    const first = sample(root);
    if (!existsSync(basePath)) {
      if (existsSync(log)) throw Error('Photo evaluation baseline missing from existing run');
      create(basePath, { at: first.at, boot: first.boot, swapouts: first.swapouts, limits });
    }
    const baseline: Baseline = JSON.parse(readFileSync(basePath, 'utf8'));
    const inspect = (event: 'start' | 'sample' | 'end') => {
      try {
        const s = event === 'start' ? first : sample(root, group);
        peakRssBytes = Math.max(peakRssBytes, s.groupRssBytes);
        const problem = violation(s, baseline, event === 'start');
        if (problem) stop(problem, s);
        record(event, { ...s, peakRssBytes, stopped });
      } catch (error) {
        stop('monitor-unavailable');
        const detail = (error as Error).message.slice(0, 200);
        console.error('Failed to sample resource usage:', detail);
        record('monitor-error', { detail });
      }
    };
    inspect('start');
    if (stopped) throw Error(`Photo evaluation blocked by ${stopped}`);
    const child = spawn(command, args, { cwd, detached: true, stdio: 'inherit' });
    group = child.pid;
    const result = await new Promise<{ code: number | null; signal: NodeJS.Signals | null }>((done, reject) => {
      child.once('error', () => reject(Error('Cannot start photo evaluation worker')));
      child.once('close', (code, signal) => done({ code, signal }));
      child.once('spawn', () => inspect('sample'));
      poll = setInterval(() => inspect('sample'), 1000);
    });
    clearInterval(poll);
    inspect('end');
    record('exit', { group, ...result, peakRssBytes, stopped, interrupted });
    console.error(`Photo evaluation group peak RSS (sampled) ${(peakRssBytes / 1024 ** 2).toFixed(1)} MiB`);
    if (stopped) throw Error(`Photo evaluation stopped by ${stopped}`);
    const signal = interrupted ?? result.signal;
    if (signal || result.code !== 0) {
      process.exitCode = signal ? 128 + constants.signals[signal] : result.code ?? 1;
      throw Error(`Photo evaluation worker exited with ${signal ?? result.code}`);
    }
  } finally {
    clearInterval(poll);
    // A failed worker can leave a renderer running even after the group leader exits.
    if (group && signalGroup(group, 'SIGTERM')) {
      await delay(500);
      force();
    }
    clearTimeout(forceTimer);
    process.off('SIGINT', interrupt).off('SIGTERM', interrupt).off('SIGHUP', interrupt).off('exit', force);
    if (canUnlock) unlinkSync(lock);
  }
}
