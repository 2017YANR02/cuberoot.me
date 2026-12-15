import { execFileSync } from 'node:child_process';
import { statfsSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

export type Baseline = { boot: number; swap: number };
export type Load = Baseline & {
  pressure: number; availableGiB: number; diskGiB: number;
  otherCpu: number; gpu: number; jobMiB: number; jobCpu: number;
};

function value(text: string, regex: RegExp): number {
  const match = text.match(regex);
  if (!match) throw new Error('Incomplete machine telemetry');
  return Number(match[1]);
}
function read(file: string, ...args: string[]) {
  return execFileSync(file, args, { encoding: 'utf8', timeout: 1500, maxBuffer: 2 ** 20,
    env: { LC_ALL: 'C', PATH: '/usr/bin:/bin:/usr/sbin:/sbin' } });
}

// Read local counters only. No system configuration, global priority change or process-name matching.
export function sample(folder: string, group?: number): Load {
  const [boot, pressure, cores] = read('/usr/sbin/sysctl', '-n', 'kern.boottime',
    'kern.memorystatus_vm_pressure_level', 'hw.logicalcpu').trim().split('\n');
  const vm = read('/usr/bin/vm_stat');
  const gpu = read('/usr/sbin/ioreg', '-r', '-c', 'AGXAccelerator', '-l');
  const pages = (name: string) => value(vm, new RegExp('^' + name + ':\\s*(\\d+)', 'm'));
  const pageSize = value(vm, /page size of (\d+)/);
  const disk = statfsSync(folder);
  const processes = read('/bin/ps', '-A', '-o', 'pgid=,rss=,%cpu=,pid=');
  let jobMiB = 0, jobCpu = 0, others = 0;
  for (const line of processes.trim().split('\n')) {
    const [pgid, kib, cpu, pid] = line.trim().split(/\s+/).map(Number);
    if (pgid === group || pid === process.pid) {
      jobMiB += kib / 1024;
      jobCpu += cpu;
    } else others += cpu;
  }
  const result = {
    boot: value(boot, /sec = (\d+)/), swap: pages('Swapouts'), pressure: Number(pressure),
    availableGiB: (pages('Pages free') + pages('Pages inactive')) * pageSize / 2 ** 30,
    diskGiB: disk.bavail * disk.bsize / 2 ** 30, otherCpu: others / Number(cores),
    gpu: value(gpu, /"Device Utilization %"\s*=\s*(\d+)/), jobMiB, jobCpu,
  };
  if (!Object.values(result).every(Number.isFinite) || !jobMiB) throw new Error('Invalid machine telemetry');
  return result;
}

export function assess(now: Load, base: Baseline, running: boolean) {
  if (now.boot !== base.boot || now.swap !== base.swap) return 'baseline';
  if (now.pressure !== 1 || now.availableGiB < 8 || now.jobMiB >= 3072) return 'memory';
  if (now.diskGiB < (running ? 10 : 16)) return 'disk';
  if (!running && (now.availableGiB < 16 || now.otherCpu >= 40 || now.gpu >= 50)) return 'busy';
  if (running && (now.otherCpu >= 60 || now.gpu >= 78 || now.jobCpu >= 220)) return 'busy';
  return 'ok';
}

// A manual resume may clear PAUSE only. Losing the baseline or a protection trip requires inspection.
export async function baseline(folder: string, now: Load): Promise<Baseline> {
  const file = join(folder, 'baseline.json');
  try {
    await writeFile(file, JSON.stringify({ boot: now.boot, swap: now.swap }), { flag: 'wx', mode: 0o600 });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
  }
  return JSON.parse(await readFile(file, 'utf8'));
}

export function guard(now: Load, base: Baseline, running: boolean, busyCount: number) {
  const state = assess(now, base, running);
  if (state === 'ok') return { action: 'continue', busyCount: 0 } as const;
  if (state === 'busy' && running && busyCount < 2) {
    return { action: 'continue', busyCount: busyCount + 1 } as const;
  }
  if (state === 'busy' || state === 'disk') return { action: 'yield', busyCount: 0, reason: state } as const;
  return { action: 'stop', busyCount: 0, reason: state } as const;
}
