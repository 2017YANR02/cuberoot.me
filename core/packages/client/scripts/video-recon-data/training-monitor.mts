import { execFileSync, spawn } from 'node:child_process';
import { appendFileSync, closeSync, existsSync, mkdirSync, openSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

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
  if (pgid) for (const row of read('ps', '-axo', 'pgid=,rss=').trim().split('\n')) {
    const [group, kb] = row.trim().split(/\s+/).map(Number);
    if (group === pgid) rss += kb * 1024;
  }
  return { at: new Date().toISOString(), boot, swapouts: value(/Swapouts:\s+(\d+)/), pressure, free, rss, pgid };
}

type Task = { name: string; binary: string; args: string[]; expected: string };
/** A monitor for these small, sequential macOS experiments. It cannot prevent kernel swap. */
export async function runLocal(job: string, out: string, tasks: Task[]) {
  const env = {
    ...process.env, YOLO_CONFIG_DIR: join(job, 'yolo-settings'), MPLCONFIGDIR: join(job, 'mpl'),
    YOLO_OFFLINE: 'true', YOLO_AUTOINSTALL: 'false', PYTHONDONTWRITEBYTECODE: '1', PYTHONUNBUFFERED: '1',
    PYTORCH_MPS_HIGH_WATERMARK_RATIO: '0.055', PYTORCH_MPS_LOW_WATERMARK_RATIO: '0.04',
    OMP_NUM_THREADS: '6', OPENBLAS_NUM_THREADS: '1',
  };
  if (process.platform !== 'darwin') throw new Error('This local monitor requires macOS');
  const lock = join(job, 'train.lock'), stopped = join(job, 'resource-stop.json');
  if (existsSync(stopped)) throw new Error('Review the resource stop before continuing');
  mkdirSync(join(job, 'runs'), {recursive: true});
  writeFileSync(lock, String(process.pid), {flag: 'wx'});
  try {
    mkdirSync(out);
    const start = resources();
    const baseline = join(job, 'baseline.json');
    if (!existsSync(baseline)) writeFileSync(baseline, JSON.stringify(start), {flag: 'wx'});
    const initial = JSON.parse(readFileSync(baseline, 'utf8'));
    const check = (pgid?: number) => {
      const now = resources(pgid);
      appendFileSync(join(out, 'resources.jsonl'), JSON.stringify(now) + '\n');
      if (now.boot !== initial.boot || now.swapouts !== initial.swapouts || now.pressure !== 1 ||
          now.free < 2 * gib + (pgid ? 0 : cap) || now.rss >= cap) {
        writeFileSync(stopped, JSON.stringify({initial, now, out}), {flag: 'wx'});
        throw new Error('Resource stop: ' + JSON.stringify(now));
      }
    };
    writeFileSync(join(out, 'settings.json'), JSON.stringify({start, tasks, cap}, null, 2));
    for (const {name: source, binary, args, expected} of tasks) {
      check();
      const log = join(out, source + '.log');
      console.log('Starting', source, log);
      const fd = openSync(log, 'wx');
      const child = spawn(binary, args,
        { cwd: job, env, stdio: ['ignore', fd, fd], detached: true });
      closeSync(fd);
      let failure: unknown;
      const stop = () => { if (child.pid && child.exitCode === null && !child.signalCode) process.kill(-child.pid, 'SIGTERM'); };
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
        if (failure) throw failure;
        if (code !== 0 || !existsSync(expected)) throw new Error('Check ' + log);
        check();
        console.log('Completed', source);
      } finally {
        clearInterval(timer);
        process.off('SIGINT', stop);
        process.off('SIGTERM', stop);
      }
    }
    writeFileSync(join(out, 'completed.json'), JSON.stringify(resources()));
  } finally { unlinkSync(lock); }
}
