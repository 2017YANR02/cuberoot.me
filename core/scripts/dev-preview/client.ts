import { mkdirSync, readFileSync, writeFileSync, existsSync, chmodSync, copyFileSync, openSync, closeSync, unlinkSync, appendFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { resolve, join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFileSync, spawn, type ChildProcess } from 'node:child_process';
import { parseArgs } from 'node:util';
import { createConnection } from 'node:net';
import { PREVIEW_HEADERS, publicKey, slug } from './model.ts';
import { launchAgentXml, taskXml } from './autostart.ts';
import { retryable, TunnelRetryPolicy } from './retry.ts';
import { stopOrphanedPreviewTunnel } from './restart.ts';

interface Profile { version: number; id: string; host: string; sshPort: number; sshUser: string; localPort: number; remotePort: number; url: string; hostKey: string; publicKey: string; repo: string }
const { values: v, positionals } = parseArgs({ allowPositionals: true, options: {
  open: { type: 'boolean' }, restart: { type: 'boolean' }, 'reclaim-port': { type: 'boolean' }, 'daily-assistant': { type: 'boolean' }, id: { type: 'string' }, profile: { type: 'string' }, repo: { type: 'string' }, state: { type: 'string' },
} });
const command = positionals[0] ?? 'help';
const id = v.id ? slug(v.id, 59) : '';
const dir = resolve(v.state ?? join(homedir(), '.cuberoot', 'dev-preview', id));
const keyPath = join(dir, 'id_ed25519'), profilePath = join(dir, 'profile.json'), knownHosts = join(dir, 'known_hosts');
const logPath = join(dir, 'service.log');
const log = (s: string) => { const line = `${new Date().toISOString()} ${s}\n`; process.stdout.write(line); appendFileSync(logPath, line); };

function profile(): Profile {
  const p: Profile = JSON.parse(readFileSync(profilePath, 'utf8')); validateProfile(p); return p;
}
function validateProfile(p: Profile) {
  if (p.version !== 1 || p.id !== id || p.host !== '47.97.30.181' || p.sshPort !== 22
    || !/^crdev-[a-f0-9]{12}$/.test(p.sshUser) || p.localPort !== 3000
    || !Number.isInteger(p.remotePort) || p.remotePort < 7105 || p.remotePort > 7199
    || p.url !== `https://dev-${id}.cuberoot.me/zh`) throw Error('Invalid connection profile');
  publicKey(p.hostKey); publicKey(p.publicKey);
  if (p.publicKey !== publicKey(readFileSync(keyPath + '.pub', 'utf8'))) throw Error('Profile does not match this device key');
}
function secure(path: string, directory = false) {
  if (process.platform !== 'win32') { chmodSync(path, directory ? 0o700 : 0o600); return; }
  const user = execFileSync('whoami.exe', [], { encoding: 'utf8' }).trim();
  // Replace inherited ACLs; do not grant other users permission to read private keys.
  execFileSync('icacls.exe', [path, '/inheritance:r', '/grant:r', `${user}:${directory ? '(OI)(CI)F' : 'F'}`], { stdio: 'pipe' });
}
const sshArgs = (p: Profile) => ['-F', process.platform === 'win32' ? 'NUL' : '/dev/null', '-NT', '-i', keyPath,
  '-p', String(p.sshPort), '-o', 'BatchMode=yes', '-o', 'IdentitiesOnly=yes', '-o', 'StrictHostKeyChecking=yes',
  '-o', `UserKnownHostsFile=${knownHosts}`, '-o', 'ExitOnForwardFailure=yes', '-o', 'ConnectTimeout=10',
  '-o', 'ServerAliveInterval=20', '-o', 'ServerAliveCountMax=3', '-R', `127.0.0.1:${p.remotePort}:127.0.0.1:${p.localPort}`, `${p.sshUser}@${p.host}`];
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
async function listening(port: number) {
  return new Promise<boolean>(resolve => {
    const socket = createConnection({ host: '127.0.0.1', port });
    socket.setTimeout(2000); socket.once('connect', () => { socket.destroy(); resolve(true); });
    socket.once('error', () => resolve(false)); socket.once('timeout', () => { socket.destroy(); resolve(false); });
  });
}
async function localCheck(p: Profile, startedFrontend = false) {
  const url = `http://127.0.0.1:${p.localPort}/zh`;
  // Cold development compilation can take several minutes on a memory-constrained workstation.
  const response = await fetch(url, { headers: PREVIEW_HEADERS, signal: AbortSignal.timeout(startedFrontend ? 300_000 : 45_000) });
  if (response.status === 200 && (await response.text()).includes('CubeRoot')) return;

  const detail = `The service at ${url} is not serving a healthy CubeRoot page (HTTP status ${response.status}).`;
  const hint = startedFrontend ? 'Check the Next.js startup output or service.log.' : 'The existing service was left running.';
  throw Error(`${detail} ${hint}`);
}
function child(command: string, args: string[], cwd?: string, captureErrors = false) {
  const fd = openSync(logPath, 'a', 0o600);
  const p = spawn(command, args, { cwd, stdio: v.open ? ['inherit', 'inherit', captureErrors ? 'pipe' : 'inherit'] : ['ignore', fd, captureErrors ? 'pipe' : fd], windowsHide: true, detached: process.platform !== 'win32' });
  closeSync(fd); return p;
}
function stopChild(p?: ChildProcess) {
  if (!p?.pid || p.exitCode !== null) return;
  try {
    if (process.platform === 'win32') execFileSync('taskkill.exe', ['/PID', String(p.pid), '/T', '/F'], { stdio: 'ignore' });
    else process.kill(-p.pid, 'SIGTERM');
  } catch { /* Already exited. Only children created by this runner are targeted. */ }
}
async function run() {
  const p = profile(), lock = join(dir, 'runner.pid');
  // Installed runners also use the checkout's common frontend startup implementation.
  const { prepareLocalDev, ensureDailyAssistant, healthy, openBrowser, restartManaged, registerSession, clearPreviousDev, stopLegacyRunner, discardPreBootRecord } = await import(pathToFileURL(join(p.repo, 'core/scripts/local-dev.mts')).href) as typeof import('../local-dev.mts');
  if (v.restart) await restartManaged(join(p.repo, 'core'));
  discardPreBootRecord(lock);
  if (existsSync(lock)) {
    const pid = Number(readFileSync(lock, 'utf8'));
    if (!Number.isInteger(pid) || pid < 1) throw Error('Invalid runner lock; inspect it');
    let alive = false; try { process.kill(pid, 0); alive = true; } catch { /* stale */ }
    if (alive && v.restart) {
      await stopLegacyRunner(pid, [join(p.repo, 'core/scripts/dev-preview/client.ts'), join(dir, 'client.ts')], id);
    } else if (alive) {
      if (!v.open) throw Error(`Preview runner is already active (${pid}); use cuberoot to open it.`);
      await localCheck(p);
      if (!await healthy(p.url).catch(() => false)) throw Error(`Local CubeRoot is running, but the preview is unavailable: ${p.url}. Check the existing runner (${pid}); no process was stopped.`);
      // Read-only reuse: never claim/remove this lock or signal its PID, even if reused.
      console.log(`Reusing the running CubeRoot server: ${p.url}`);
      openBrowser(p.url); return;
    }
    if (existsSync(lock) && readFileSync(lock, 'utf8') === String(pid)) unlinkSync(lock);
  }
  writeFileSync(lock, String(process.pid), { flag: 'wx', mode: 0o600 });
  let assistant: ChildProcess | undefined;
  let dev: ChildProcess | undefined, tunnel: ChildProcess | undefined, stopped = false, tunnelPaused = false;
  let release: (() => void) | undefined;
  const cleanup = () => { stopped = true; stopChild(tunnel); stopChild(assistant); stopChild(dev); release?.(); if (existsSync(lock) && readFileSync(lock, 'utf8') === String(process.pid)) unlinkSync(lock); };
  // Detached children do not receive the terminal's hangup automatically.
  for (const signal of ['SIGTERM', 'SIGINT', 'SIGHUP'] as const) process.once(signal, () => { cleanup(); process.exit(0); });
  try {
    release = await registerSession(join(p.repo, 'core'), () => { cleanup(); process.exit(0); }, p.url);
    const clearForRestart = () => clearPreviousDev(join(p.repo, 'core'), join(p.repo, 'core/packages/client'), { reclaimPort: !!v['reclaim-port'] });
    if (v.restart) {
      await clearForRestart();
      await stopOrphanedPreviewTunnel(sshArgs(p));
    }
    if (v.restart || !(await listening(p.localPort))) {
      const command = prepareLocalDev(join(p.repo, 'core'), v.open ? 'inherit' : 'pipe');
      if (await listening(p.localPort)) {
        if (v.restart) await clearForRestart();
        else throw Error('Port 3000 became occupied during startup. Inspect the existing service before retrying.');
      }
      dev = child(command.command, command.args, command.cwd);
      dev.on('error', e => log(`Frontend failed: ${e.message}`));
      log(`Starting ${p.url} — keep this terminal open; Ctrl+C stops this server.`);
      for (let i = 0; i < 90 && !(await listening(p.localPort)); i++) {
        if (dev.exitCode !== null) throw Error('Frontend exited; inspect service.log');
        await delay(1000);
      }
      dev.once('exit', () => { if (!stopped) { log('Managed frontend exited; stopping tunnel'); cleanup(); process.exit(1); } });
    }
    if (v['daily-assistant']) {
      await ensureDailyAssistant((cmd, args, cwd) => {
        assistant = child(cmd, args, cwd);
        assistant.on('error', e => log(`Local assistant failed: ${e.message}`));
      }, () => stopped);
      if (stopped) return;
    }
    await localCheck(p, dev !== undefined); log(`Local service ready. Connecting ${p.url}`);
    if (v.open) void (async () => {
      while (!stopped && !tunnelPaused) {
        try {
          if(await healthy(p.url, 5000)) {
            if(stopped || tunnelPaused)return;
            openBrowser(p.url); return;
          }
        } catch { /* Wait for the tunnel and Next compilation. */ }
        await delay(5000);
      }
      if(!stopped && !tunnelPaused)log(`Preview is not ready yet: ${p.url}`);
    })();
    const reconnect = new TunnelRetryPolicy();
    while (!stopped) {
      let sshError='';
      const started = performance.now();
      tunnel = child('ssh', sshArgs(p), undefined, true);
      tunnel.stderr?.on('data', chunk => { sshError=(sshError+String(chunk)).slice(-8192); log(String(chunk).trim()); });
      const code = await new Promise<number | null>(resolve => {
        tunnel!.once('error', e => { sshError=e.message;log(`SSH error: ${e.message}`); resolve(1); });
        tunnel!.once('exit', resolve);
      });
      if (stopped) break;
      const wait = reconnect.next(code, sshError, performance.now() - started);
      if (wait === null) {
        tunnelPaused = true;
        log(`SSH needs attention; tunnel retries paused: ${sshError || `exit ${code}`}`);
        log(`Local frontend is still running: http://127.0.0.1:${p.localPort}/zh. Fix the tunnel problem, then run cuberoot again. Ctrl+C stops this session.`);
        // Preserve the frontend and session ownership even for permanent SSH errors.
        // Signals and authenticated restart still clean up this runner's children.
        while (!stopped) await delay(60_000);
      } else {
        log(`SSH exited (${code}); local frontend stays running; retrying in ${wait / 1000} seconds`);
        await delay(wait);
      }
    }
  } finally { cleanup(); }
}
function install() {
  const p = profile();
  for (const f of ['client.ts', 'model.ts', 'autostart.ts', 'retry.ts']) {
    const source = join(dirname(fileURLToPath(import.meta.url)), f), dest = join(dir, f);
    if (resolve(source) !== resolve(dest)) copyFileSync(source, dest);
  }
  writeFileSync(join(dir, 'package.json'), '{"type":"module"}\n');
  const args = [join(dir, 'client.ts'), 'run', '--id', id, '--state', dir];
  if (process.platform === 'darwin') {
    const label = `me.cuberoot.dev.${id}`, dest = join(homedir(), 'Library', 'LaunchAgents', `${label}.plist`);
    const data = launchAgentXml(label, process.execPath, args, process.env.PATH ?? '/usr/bin:/bin', dir);
    mkdirSync(dirname(dest), { recursive: true });
    if (existsSync(dest) && readFileSync(dest, 'utf8') !== data) throw Error('Existing LaunchAgent differs; stop it and review before replacing');
    writeFileSync(dest, data); execFileSync('plutil', ['-lint', dest]);
    const target = `gui/${process.getuid!()}`;
    let loaded = false; try { execFileSync('launchctl', ['print', `${target}/${label}`], { stdio: 'pipe' }); loaded = true; } catch { /* not installed */ }
    if (!loaded) execFileSync('launchctl', ['bootstrap', target, dest]);
    console.log(`Installed ${label}. Logs: ${dir}`);
  } else if (process.platform === 'win32') {
    const task = `CubeRootDev-${id}`, user = execFileSync('whoami.exe', [], { encoding: 'utf8' }).trim();
    const file = join(dir, 'task.xml');
    // XML avoids cmd/PowerShell quoting and stores no password. Task runs only as this logged-in user.
    const data = taskXml(process.execPath, args, user, p.repo);
    writeFileSync(file, '\ufeff' + data, 'utf16le');
    execFileSync('schtasks.exe', ['/Create', '/TN', task, '/XML', file, '/F'], { stdio: 'inherit' });
    execFileSync('schtasks.exe', ['/Run', '/TN', task], { stdio: 'inherit' });
    console.log(`Installed ${task}. Logs: ${dir}`);
  } else throw Error('Autostart supports macOS and Windows; use run elsewhere');
}
async function main() {
  if (command === 'help') { console.log('Node 24+ required. client.ts init --id OWNER-DEVICE | configure --id ID --profile CONNECTION.json --repo REPO | run --id ID [--restart] | install --id ID | check --id ID'); return; }
  if (!id || id.length > 59 || Number(process.versions.node.split('.')[0]) < 24) throw Error('Node 24+ and --id OWNER-DEVICE required');
  mkdirSync(dir, { recursive: true, mode: 0o700 }); secure(dir, true);
  if (command === 'init') {
    if (!existsSync(keyPath)) execFileSync('ssh-keygen', ['-q', '-t', 'ed25519', '-N', '', '-f', keyPath, '-C', `cuberoot-dev-${id}`]);
    secure(keyPath);
    const request = { version: 1, id, publicKey: publicKey(readFileSync(keyPath + '.pub', 'utf8')) };
    const path = join(dir, 'request.json'); writeFileSync(path, JSON.stringify(request, null, 2) + '\n', { mode: 0o600 });
    console.log(`Send only this public request to the administrator: ${path}`); return;
  }
  if (command === 'configure') {
    if (!v.profile || !v.repo) throw Error('--profile and --repo required');
    const p: Profile = { ...JSON.parse(readFileSync(resolve(v.profile), 'utf8')), repo: resolve(v.repo) };
    validateProfile(p);
    const pkg = JSON.parse(readFileSync(join(p.repo, 'core', 'packages', 'client', 'package.json'), 'utf8'));
    if (pkg.name !== '@cuberoot/client') throw Error('Wrong repository');
    writeFileSync(knownHosts, `${p.host} ${publicKey(p.hostKey)}\n`, { mode: 0o600 });
    writeFileSync(profilePath, JSON.stringify(p, null, 2) + '\n', { mode: 0o600 });
    secure(profilePath); secure(knownHosts); console.log(`Configured ${p.url}. Next: run or install`); return;
  }
  if (command === 'run') { await run(); return; }
  if (command === 'install') { install(); return; }
  if (command === 'check') {
    const p = profile(); await localCheck(p);
    const response = await fetch(p.url, { headers: PREVIEW_HEADERS, signal: AbortSignal.timeout(45_000) });
    if (response.status !== 200 || !(await response.text()).includes('CubeRoot')) throw Error('Public preview failed');
    console.log(`Local and HTTPS preview passed: ${p.url}`); return;
  }
  throw Error(`Unknown command: ${command}`);
}
main().catch(error => { console.error(error.message); process.exitCode = retryable(error) ? 75 : 1; });
