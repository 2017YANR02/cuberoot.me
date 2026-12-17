import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { join } from 'node:path';
import { engine, python, searchPath } from './engine.mts';
import type { Job } from './queue.mts';

export class NoResults extends Error {}

export async function render(job: Job, dir: string, fixture: boolean, signal: AbortSignal,
  onGroup: (id?: number) => void, progress: (n: number) => void) {
  signal.throwIfAborted();
  const input = fixture ? ['--snapshot', `examples/${job.wcaId}.json`] : [job.wcaId];
  const child = spawn('/usr/sbin/taskpolicy', ['-b', '/usr/bin/nice', '-n', '15', python, '-uB', 'producer.py', ...input], {
    cwd: engine, stdio: ['ignore', 'pipe', 'pipe'], detached: true,
    env: {
      HOME: dir, TMPDIR: dir, PATH: searchPath, REPO: engine, WRK: dir, TRAIL_DATA: join(dir, 'data'),
      TRAIL_OUTPUT: join(dir, 'out'), TRAIL_CACHED: job.cached ?? '', TRAIL_SUBJECT: job.wcaId,
      VECLIB_MAXIMUM_THREADS: '1', OPENBLAS_NUM_THREADS: '1', NUMEXPR_NUM_THREADS: '1', OMP_NUM_THREADS: '1',
      PYTHONHASHSEED: '0', PYTHONUTF8: '1', PYTHONNOUSERSITE: '1',
    },
  });
  const pgid = child.pid;
  onGroup(pgid);
  // detached creates one private process group. No global kill or name-based process selection.
  const stop = (sig: NodeJS.Signals) => {
    if (!pgid || pgid <= 1) return;
    try { process.kill(-pgid, sig); }
    catch (e) { if ((e as NodeJS.ErrnoException).code !== 'ESRCH') throw e; }
  };
  let force: NodeJS.Timeout | undefined;
  function cancel() {
    stop('SIGTERM');
    force = setTimeout(() => stop('SIGKILL'), 2000);
  }
  signal.addEventListener('abort', cancel, { once: true });
  let fingerprint = '', errors = '';
  const lines = createInterface({ input: child.stdout });
  lines.on('line', line => {
    const input = /^INPUT ([0-9a-f]{64})$/.exec(line);
    if (input) { fingerprint = input[1]; progress(4); }
    const frame = /^PROGRESS (\d+) (\d+)$/.exec(line);
    if (frame && Number(frame[2]) > 0) progress(5 + Math.floor(80 * Number(frame[1]) / Number(frame[2])));
    if (line === '合成配乐和声音') progress(87);
  });
  child.stderr.setEncoding('utf8').on('data', part => { errors = (errors + part).slice(-2048); });
  try {
    const code = await new Promise<number | null>((resolve, reject) => {
      child.once('error', reject);
      child.once('close', resolve);
    });
    signal.throwIfAborted();
    if (code || code === null || !fingerprint) {
      if (/还没有正式参赛记录|没有参赛记录/.test(errors)) throw new NoResults();
      // Avoid logging a name, WCA ID or dependency output on the node.
      throw new Error('Renderer exited ' + code + (errors.match(/(?:Import|ModuleNotFound|FileNotFound|Runtime|Value|OS)Error/)?.[0] ?? ''));
    }
    progress(91);
    return { fingerprint, file: join(dir, 'out', fingerprint, job.wcaId + '-1080p60.mp4') };
  } finally {
    signal.removeEventListener('abort', cancel);
    clearTimeout(force);
    if (signal.aborted) stop('SIGKILL');
    lines.close();
    onGroup();
  }
}
