// The personal launcher owns the statistics pipeline. The workbench only starts it and reads its logs.
import { execFile, spawn } from 'node:child_process';
import { constants } from 'node:fs';
import { access, mkdir, open, readdir } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';
import { createStatsStatus } from '../../../scripts/stats/terminal-status.ts';
import { explainFailure } from '../../../scripts/stats/terminal-failure.ts';

const execute = promisify(execFile);
const launcher = join(homedir(), '.local/bin/跑打乱统计.command');
const logs = join(homedir(), '.local/state/cuberoot/scramble-stats');
let child, starting = false;

async function installed() {
  if (process.platform !== 'darwin') return false;
  try { await access(launcher, constants.X_OK); return true; }
  catch (error) { if (['ENOENT', 'EACCES'].includes(error.code)) return false; throw error; }
}

async function running() {
  if (child || starting) return true;
  try {
    const pipeline = 'scripts/stats/update-(local|published)\\.ts([[:space:]]|$)';
    const wrapper = 'cuberoot-workbench-stats-run .*/跑打乱统计[.]command$';
    await execute('/usr/bin/pgrep', ['-U', String(process.getuid()), '-f', pipeline + '|' + wrapper]);
    return true;
  } catch (error) { if (error.code === 1) return false; throw error; }
}

async function excerpt(name) {
  const file = await open(join(logs, name), 'r');
  try {
    const { size, birthtimeMs } = await file.stat();
    const offset = Math.max(0, size - 16384);
    const buffer = Buffer.alloc(Math.min(size, 16384));
    const { bytesRead } = await file.read(buffer, 0, buffer.length, offset);
    let tail = buffer.toString('utf8', 0, bytesRead);
    if (offset) tail = tail.slice(tail.indexOf('\n') + 1);
    const prefix = Buffer.alloc(Math.min(size, 2048));
    await file.read(prefix, 0, prefix.length, 0);
    return { name, birthtimeMs, tail, prefix: prefix.toString() };
  } finally { await file.close(); }
}

async function latest() {
  let names;
  try { names = await readdir(logs); }
  catch (error) { if (error.code === 'ENOENT') return {}; throw error; }
  const latestName = pattern => names.filter(name => pattern.test(name)).sort().at(-1);
  const rawName = latestName(/^\d{8}-\d{6}\.log$/);
  const appName = latestName(/^workbench-\d{13}\.log$/);
  const [raw, app] = await Promise.all([rawName, appName].map(name => name && excerpt(name)));
  // The launcher prints its full log path before starting the pipeline.
  if (app && (!raw || app.prefix.includes(join(logs, raw.name)) || app.birthtimeMs > raw.birthtimeMs)) {
    return { output: app, full: raw && app.prefix.includes(join(logs, raw.name)) ? raw : app };
  }
  return { output: raw, full: raw };
}

export async function statsStatus() {
  if (!await installed()) return { available: false };
  const [active, { output, full }] = await Promise.all([running(), latest()]);
  const tail = full?.tail ?? '';
  const exit = /^\[统计退出码\] (\d+)$/m.exec(tail)?.[1]
    ?? /^\[workbench-exit\] (\d+)$/m.exec(output?.tail ?? '')?.[1];
  const lines = tail.trimEnd().split(/\r?\n/);
  const status = createStatsStatus();
  lines.forEach(status.update);
  let state = 'idle';
  if (active) state = 'running';
  else if (exit !== undefined && exit !== '0') state = 'failed';
  else if (status.completed) state = 'complete';
  else if (/^\[ELIFECYCLE\] Command failed|^Error:|^\[统计失败\]|^\[统计保护停止\]/m.test(tail)) state = 'failed';
  else if (output) state = 'ended';
  const progress = state === 'complete' ? status.completed : state === 'idle' ? '' : status.current;
  const error = lines.findLast(line => line.startsWith('[统计失败] '))?.slice('[统计失败] '.length)
    ?? explainFailure(tail);
  return { available: true, state, progress, log: full?.name, lines: state === 'failed' ? error ?? '请查看完整日志' : '' };
}

export async function startStats(core) {
  if (!await installed()) throw Error('Statistics launcher unavailable');
  if (await running() || child || starting) return;
  starting = true;
  try {
    await mkdir(logs, { recursive: true, mode: 0o700 });
    const fd = await open(join(logs, 'workbench-' + Date.now() + '.log'), 'wx', 0o600);
    try {
      // stdin is closed so the launcher's "press Return" prompt also works headlessly.
      const job = spawn('/bin/zsh', ['-c', '"$1"; code=$?; printf "\\n[workbench-exit] %s\\n" "$code"; exit "$code"', 'cuberoot-workbench-stats-run', launcher], {
        cwd: core, detached: true, stdio: ['ignore', fd.fd, fd.fd],
        env: { ...process.env, CUBEROOT_REPO: resolve(core, '..'), PATH: join(homedir(), '.cargo/bin') + ':' + process.env.PATH },
      });
      child = job;
      job.once('close', () => { if (child === job) child = undefined; });
      await new Promise((yes, no) => { job.once('spawn', yes); job.once('error', no); });
      job.unref();
    } finally { await fd.close(); }
  } finally { starting = false; }
}

export async function openStatsLog() {
  const { full } = await latest();
  if (full && await installed()) await execute('/usr/bin/open', ['-t', join(logs, full.name)]);
}
