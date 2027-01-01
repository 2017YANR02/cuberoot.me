// Authenticated local control for restart, plus a conservative legacy Mac/Unix migration.
import { createServer } from 'node:http';
import { createHash, randomBytes } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync, existsSync, unlinkSync, realpathSync, rmSync, lstatSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { createConnection } from 'node:net';

const pause = (ms: number) => new Promise(r => setTimeout(r, ms));
const stateFile = (workspace: string) => join(homedir(), '.cuberoot/dev-runtime', createHash('sha256').update(realpathSync(workspace)).digest('hex').slice(0, 20) + '.json');
// PIDs are recycled after reboot. Check the record before contacting its control port or PID.
export function discardPreBootRecord(file: string) {
  if (process.platform !== 'darwin' || !existsSync(file)) return;
  let boot: string;
  try {
    boot = execFileSync('/usr/sbin/sysctl', ['-n', 'kern.boottime'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  } catch { return; }
  const seconds = boot.match(/^\{\s*sec\s*=\s*(\d+),/);
  if (!seconds) return;
  const stat = lstatSync(file, { throwIfNoEntry: false });
  if (stat?.isFile() && stat.uid === process.getuid?.() && Math.max(stat.ctimeMs, stat.mtimeMs) < Number(seconds[1]) * 1000) {
    try { unlinkSync(file); } catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error; }
  }
}
export function alive(pid: number) {
  try { process.kill(pid, 0); return true; } catch (error) { if ((error as NodeJS.ErrnoException).code === 'ESRCH') return false; throw error; }
}
export function managedSessionPid(workspace: string): number | undefined {
  const file = stateFile(workspace);
  if (!existsSync(file)) return;
  const { pid } = JSON.parse(readFileSync(file, 'utf8'));
  return Number.isSafeInteger(pid) && pid > 0 ? pid : undefined;
}
export async function restartManaged(workspace: string, { keepActive = false } = {}) {
  const file = stateFile(workspace);
  discardPreBootRecord(file);
  if (!existsSync(file)) return;
  const original = readFileSync(file, 'utf8');
  const record = JSON.parse(original) as { pid: number; port: number; token: string };
  if (!Number.isSafeInteger(record.pid) || record.pid < 1 || !Number.isInteger(record.port) || record.port < 1 || record.port > 65535 || !/^[a-f0-9]{64}$/.test(record.token)) throw Error('Invalid development session; inspect its state before restarting.');
  if (alive(record.pid)) {
    if (keepActive) return 'active';
    try {
      const response = await fetch(`http://127.0.0.1:${record.port}/stop`, { method: 'POST', headers: { Authorization: `Bearer ${record.token}` }, signal: AbortSignal.timeout(5000) });
      if (!response.ok) throw Error('Session did not acknowledge restart');
    } catch {
      // A terminal interrupt can finish between reading the record and POST.
      if (alive(record.pid)) throw Error(`Cannot verify the existing development session (${record.pid}). Stop its original terminal, then run cuberoot again.`);
    }
    for (let i = 0; i < 100 && alive(record.pid); i++) await pause(100);
    if (alive(record.pid)) throw Error('Previous development session has not exited. Cache was not cleared.');
  }
  if (existsSync(file) && readFileSync(file, 'utf8') === original) unlinkSync(file);
}
export async function registerSession(workspace: string, stop: () => void) {
  const file = stateFile(workspace), token = randomBytes(32).toString('hex');
  discardPreBootRecord(file);
  mkdirSync(join(homedir(), '.cuberoot/dev-runtime'), { recursive: true, mode: 0o700 });
  const server = createServer((request, response) => {
    if (request.method !== 'POST' || request.url !== '/stop' || request.headers.authorization !== `Bearer ${token}`) { response.writeHead(403).end(); return; }
    response.on('finish', stop); response.end('Stopping');
  });
  await new Promise<void>((done, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', done); });
  const record = JSON.stringify({ pid: process.pid, port: (server.address() as { port: number }).port, token });
  try { writeFileSync(file, record, { flag: 'wx', mode: 0o600 }); } catch (error) { server.close(); throw error; }
  const release = () => { server.close(); if (existsSync(file) && readFileSync(file, 'utf8') === record) unlinkSync(file); };
  process.once('exit', release); server.unref();
  return release;
}
type Process = { pid: number; parent: number; uid: number; started: string; command: string };
function processes(): Process[] {
  if (process.platform === 'win32') throw Error('This older service has no restart session. Stop its original terminal once, then run cuberoot again.');
  // macOS localizes lstart, including the number of fields in the date.
  const output = execFileSync('ps', ['-axww', '-o', 'uid=,pid=,ppid=,lstart=,command='], {
    encoding: 'utf8', env: { ...process.env, LC_ALL: 'C' },
  });
  return output.trim().split('\n').flatMap(line => {
    const m = line.trim().match(/^(\d+)\s+(\d+)\s+(\d+)\s+(\S+\s+\S+\s+\d+\s+\S+\s+\d+)\s+(.+)$/);
    return m ? [{ uid: Number(m[1]), pid: Number(m[2]), parent: Number(m[3]), started: m[4], command: m[5] }] : [];
  });
}
// On macOS, lsof otherwise probes mounted filesystems for every PID in the
// launch chain. Socket addresses and process working directories need no stat.
const lsofFlags = process.platform === 'darwin' ? ['-bw'] : [];
function cwd(pid: number) {
  try {
    if (process.platform === 'linux') return realpathSync(`/proc/${pid}/cwd`);
    return execFileSync('lsof', [...lsofFlags, '-a', '-p', String(pid), '-d', 'cwd', '-Fn'], { encoding: 'utf8' }).split('\n').find(s => s.startsWith('n'))?.slice(1);
  } catch { return undefined; }
}
function sameProcess(a: Process, b: Process) {
  return a.pid === b.pid && a.uid === b.uid && a.started === b.started && a.command === b.command;
}

async function stopTree(root: Process, rows: Process[], quick = false) {
  const selected = new Set([root.pid]);
  for (let changed = true; changed;) { changed = false; for (const row of rows) if (selected.has(row.parent) && !selected.has(row.pid)) { selected.add(row.pid); changed = true; } }
  if (selected.has(process.pid)) throw Error('Refusing to stop the current launcher.');
  const owned = rows.filter(row => selected.has(row.pid) && row.uid === process.getuid?.());
  console.log(`Stopping previous CubeRoot service (${root.pid})`);
  // Only signal processes whose identity still matches the observed tree.
  const signal = (kind: NodeJS.Signals) => {
    const current = processes();
    for (const row of owned) if (current.some(p => sameProcess(p, row))) {
      try { process.kill(row.pid, kind); } catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ESRCH') throw error; }
    }
  };
  signal('SIGTERM');
  for (let i = 0; i < (quick ? 20 : 30) && owned.some(p => alive(p.pid)); i++) await pause(quick ? 25 : 100);
  const force = owned.some(p => alive(p.pid));
  if (force) signal('SIGKILL');
  if (!quick || force) await pause(quick ? 25 : 200);
}
export async function stopLegacyRunner(pid: number, scripts: string[], id: string) {
  const rows = processes(), row = rows.find(p => p.pid === pid);
  if (!row || row.uid !== process.getuid?.() || !/(^|\/)node\s/.test(row.command) || !scripts.some(script => row.command.includes(`${script} run `)) || !new RegExp(`--id ${id}(?:\\s|$)`).test(row.command)) throw Error(`Runner PID ${pid} does not match this preview. No process was stopped.`);
  await stopTree(row, rows);
}

export async function stopOrphanedPreviewTunnel(args: string[]) {
  if (process.platform === 'win32') return;
  const rows = processes();
  const command = ['ssh', ...args].join(' ');
  for (const row of rows) {
    if (row.parent === 1 && row.uid === process.getuid?.() && row.command === command) await stopTree(row, rows);
  }
}

// Next binds 127.0.0.1. The device preview can forward to it while listening
// on the same port at its own IPv6 address. Include wildcard binds as conflicts.
function overlapsWebListener(endpoint: string) {
  return ['127.0.0.1:3000', '0.0.0.0:3000', '*:3000', '[::]:3000',
    '[::ffff:127.0.0.1]:3000', '[::ffff:7f00:1]:3000'].includes(endpoint);
}

function listeningPids(): number[] {
  if (process.platform === 'win32') {
    const lines = execFileSync('netstat.exe', ['-ano', '-p', 'tcp'], { encoding: 'utf8' }).split('\n');
    return lines.flatMap(line => { const fields = line.trim().split(/\s+/); return fields[0] === 'TCP' && overlapsWebListener(fields[1]) && fields[3] === 'LISTENING' ? [Number(fields[4])] : []; });
  }
  try {
    const fields = execFileSync('lsof', [...lsofFlags, '-nP', '-Fptn', '-iTCP:3000', '-sTCP:LISTEN'], { encoding: 'utf8' });
    const pids = new Set<number>();
    const ipv6Wildcards = new Set<number>();
    let family = '', pid = 0;
    for (const field of fields.split('\n')) {
      if (field.startsWith('p')) pid = Number(field.slice(1));
      if (field.startsWith('f')) family = '';
      if (field.startsWith('t')) family = field.slice(1);
      if (!field.startsWith('n') || !overlapsWebListener(field.slice(1))) continue;
      // An IPv6-only wildcard may coexist with an IPv4 listener.
      if (family === 'IPv6' && ['n*:3000', 'n[::]:3000'].includes(field)) ipv6Wildcards.add(pid);
      else pids.add(pid);
    }
    return [...(pids.size ? pids : ipv6Wildcards)];
  }
  catch (error) { if ((error as { status?: number }).status !== 1) throw error; return []; }
}

function webPortOccupied() {
  return new Promise<boolean>(done => {
    const socket = createConnection({ host: '127.0.0.1', port: 3000 });
    const finish = (value: boolean) => { socket.destroy(); done(value); };
    socket.once('connect', () => finish(true)); socket.once('error', () => finish(false)); socket.setTimeout(1000, () => finish(true));
  });
}

async function stopPortOwner(owner: Process) {
  const holdsPort = async () => await webPortOccupied() && listeningPids().includes(owner.pid)
    && processes().some(row => sameProcess(row, owner));
  for (const signal of ['SIGTERM', 'SIGKILL'] as const) {
    if (!await holdsPort()) return;
    console.log(`Sending ${signal} to port 3000 listener (PID ${owner.pid}).`);
    try { process.kill(owner.pid, signal); }
    catch (error) { if ((error as NodeJS.ErrnoException).code === 'ESRCH') return; throw error; }
    if (signal === 'SIGTERM') {
      for (let i = 0; i < 30 && alive(owner.pid); i++) {
        await pause(100);
        if (!await webPortOccupied()) return;
      }
    }
  }
}

const clientWatch = /^(?:(?:\S*\/)?node\s+)?(?:\S*\/)?turbo (?:watch|run) dev:serve\s+.*--filter(?:=|\s+)@cuberoot\/client(?:\s|$)/;
const defaultNextWatch = /^(?:\S*\/)?node\s+(?:\S*\/)?next-dev\.mts(?: --watch-builds)?$/;

async function stopPreviousDev(workspace: string, client: string, reclaimPort: boolean, listenerOnly = false) {
  const pids = listeningPids();
  if (process.platform === 'win32' && !pids.length) return;
  const rows = processes();
  const byPid = new Map(rows.map(row => [row.pid, row]));
  const roots = new Map<number, Process>();
  const user = process.getuid?.();
  const directories = new Map<number, string | undefined>();
  const directory = (pid: number) => {
    if (!directories.has(pid)) directories.set(pid, cwd(pid));
    return directories.get(pid);
  };
  const checkoutWatch = (row: Process) => row.uid === user && (
    (clientWatch.test(row.command) && [workspace, client].includes(directory(row.pid) ?? '')) ||
    (defaultNextWatch.test(row.command) && directory(row.pid) === client)
  );
  const findRoot = (row: Process) => {
    let root: Process | undefined;
    for (let cursor: Process | undefined = row; cursor && cursor.pid > 1 && cursor.uid === user; cursor = byPid.get(cursor.parent)) {
      if (checkoutWatch(cursor) || (/next.*\bdev\b|scripts\/local-dev\.(?:mts|ts)/.test(cursor.command)
        && [workspace, client].includes(directory(cursor.pid) ?? ''))) root = cursor;
    }
    return root;
  };
  const foreignOwners: Process[] = [];
  for (const pid of pids) {
    const listener = byPid.get(pid);
    if (!listener && !alive(pid)) continue;
    const isNext = listener && listener.uid === user && /next-server|next.*\bdev\b/.test(listener.command);
    const listenerDir = isNext ? directory(pid) : undefined;
    if (isNext && !listenerDir && !alive(pid)) continue;
    // Next can inherit the listening socket before it sets its process title.
    // A verified watcher in its ancestry also identifies this checkout's child.
    const root = listener && (findRoot(listener) ??
      (listenerOnly && listener.parent === 1 && listenerDir === client &&
       /^next-server \(v[\w.-]+\)\s*$/.test(listener.command) ? listener : undefined));
    const verifiedParent = root && root.pid !== pid && directory(pid) === client && (
      checkoutWatch(root) || /^(?:\S*\/)?node\s+\S*\/next\s+dev(?:\s|$)/.test(root.command)
    );
    if (!root || (listenerDir !== client && !verifiedParent)) {
      if (reclaimPort && listener && listener.uid === user && pid > 1 && pid !== process.pid) {
        foreignOwners.push(listener);
        continue;
      }
      return new Error(`Port 3000 belongs to an unrecognized service (${pid}); no cache was cleared.`);
    }
    roots.set(root.pid, root);
  }
  if (!listenerOnly) {
    // A watcher can be rebuilding while its Next child isn't listening yet.
    for (const row of rows) {
      if (!checkoutWatch(row)) continue;
      const root = findRoot(row) ?? row;
      roots.set(root.pid, root);
    }
  } else if (managedSessionPid(workspace)) {
    throw Error('A new development session started during shutdown.');
  }
  for (const root of roots.values()) await stopTree(root, rows, listenerOnly);
  for (const owner of foreignOwners) await stopPortOwner(owner);
}

// The managed runner can exit before its detached Turbo / Next descendants.
// Only follow this checkout's verified listener. Do not reclaim other ports,
// stop unrelated watchers, or remove the development cache on a stop request.
export async function stopLocalSite(workspace: string, client: string) {
  await restartManaged(workspace);
  if (process.platform !== 'win32' && await webPortOccupied()) {
    const conflict = await stopPreviousDev(realpathSync(workspace), realpathSync(client), false, true);
    if (conflict && await webPortOccupied()) throw conflict;
  }
  if (await webPortOccupied()) throw Error('Port 3000 is still in use. Check the local server log.');
}

export async function clearPreviousDev(workspace: string, client: string, { reclaimPort = false } = {}) {
  const workspaceDir = realpathSync(workspace), clientDir = realpathSync(client);
  for (let attempt = 0; ; attempt++) {
    const conflict = await stopPreviousDev(workspaceDir, clientDir, reclaimPort);
    // lsof, ps and cwd are separate snapshots. Re-read all three before
    // classifying an unknown owner as persistent, even if the PID changed.
    if (!conflict && !await webPortOccupied()) break;
    if (attempt === 10) throw conflict ?? Error('Port 3000 is still occupied. Cache was not cleared.');
    await pause(conflict ? 150 : 500);
  }
  // Honor the same custom directory as next.config; never delete outside the client workspace.
  const cache = resolve(client, process.env.NEXT_DEV_DIST_DIR || '.next');
  if (!cache.startsWith(resolve(client) + '/') && process.platform !== 'win32') throw Error('Development cache must be inside the client workspace.');
  if (process.platform === 'win32' && !cache.startsWith(resolve(client) + '\\')) throw Error('Development cache must be inside the client workspace.');
  rmSync(cache, { recursive: true, force: true });
  console.log('Cleared Next development cache; starting a fresh service.');
}
