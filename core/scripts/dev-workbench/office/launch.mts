// Foreground, loopback-only launcher. The office shares neither the Next process
// nor its restart credentials. A private Unix socket keeps restart off the web.
import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { lstatSync, mkdirSync, unlinkSync } from 'node:fs';
import { createServer, request, type IncomingMessage } from 'node:http';
import { createConnection } from 'node:net';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { createInterface } from 'node:readline';
import { DatabaseSync } from 'node:sqlite';
import { setTimeout as pause } from 'node:timers/promises';
import { parseArgs } from 'node:util';
import { alive } from '../../dev-preview/restart.ts';

const host = '127.0.0.1';
const port = 4276;
const url = `http://${host}:${port}/`;
const core = resolve(import.meta.dirname, '../../..');
const runtime = join(homedir(), '.cuberoot', 'dev-runtime');
const socketPath = join(runtime, `ai-office-${port}.sock`);
const entry = encodeURIComponent(import.meta.filename);
const uid = process.getuid?.();
const conflict = `Cannot verify the service on port ${port}. No process was stopped.`;
const lsof = process.platform === 'darwin' ? '/usr/sbin/lsof' : 'lsof';
// Native hosts attach over the private socket. Keep their control mode out
// of any Codex subprocess.
const embedded = process.env.CUBEROOT_OFFICE_PARENT === 'embedded';
const desktop = embedded || process.env.CUBEROOT_OFFICE_PARENT === '1';
delete process.env.CUBEROOT_OFFICE_PARENT;

function previousPid() {
  const result = spawnSync(lsof, ['-nP', `-iTCP:${port}`, '-sTCP:LISTEN', '-Fpun'], { encoding: 'utf8' });
  if (result.status === 1 && !result.stderr && !result.stdout) return;
  const fields = result.stdout?.trim().split('\n') ?? [];
  const pid = Number(fields[0]?.slice(1));
  if (
    result.status ||
    result.error ||
    result.stderr ||
    fields.filter((s) => s.startsWith('p')).length !== 1 ||
    !Number.isSafeInteger(pid) ||
    pid <= 1 ||
    !fields.includes(`u${uid}`) ||
    !fields.includes(`n${host}:${port}`)
  ) {
    throw Error(conflict);
  }
  return pid;
}

function sameLauncher(pid: number) {
  const cwd = spawnSync(lsof, ['-a', '-p', String(pid), '-d', 'cwd', '-Fn'], { encoding: 'utf8' });
  const cmd = spawnSync('/bin/ps', ['-ww', '-p', String(pid), '-o', 'command='], { encoding: 'utf8' });
  return (
    cwd.status === 0 &&
    cwd.stdout.split('\n').includes('n' + core) &&
    cmd.status === 0 &&
    /(^|\/)node\s/.test(cmd.stdout) &&
    /[\s/]launch\.mts(?:\s+--(?:no-open|reuse))*$/.test(cmd.stdout.trim())
  );
}

async function removeStaleSocket() {
  // A crash may leave a socket file. Never unlink a listener, even on this account.
  const peer = createConnection(socketPath);
  try {
    await once(peer, 'connect', { signal: AbortSignal.timeout(1000) });
    throw Error(conflict);
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === 'ECONNREFUSED') unlinkSync(socketPath);
    else if (code !== 'ENOENT') throw Error(conflict);
  } finally {
    peer.destroy();
  }
}

async function handlePrevious(reuse: boolean) {
  const pid = previousPid();
  const socket = lstatSync(socketPath, { throwIfNoEntry: false });
  if (socket && (!socket.isSocket() || socket.uid !== uid)) throw Error(conflict);
  if (!pid) {
    if (socket) await removeStaleSocket();
    return false;
  }
  if (!socket || !sameLauncher(pid)) throw Error(conflict);
  // Only the verified listener can stop itself. It checks its own PID, canonical
  // entry point, working directory and busy state immediately before closing.
  const response = await new Promise<IncomingMessage>((done, reject) => {
    const req = request(
      {
        socketPath,
        method: reuse ? 'GET' : 'POST',
        path: '/' + pid,
        headers: { 'x-office-entry': entry, ...(desktop && { 'x-office-attach': '1' }) },
      },
      (res) => {
        clearTimeout(deadline);
        done(res);
      }
    );
    // Attached Dev windows keep their socket until the host exits. Only the
    // initial handshake has a timeout.
    const deadline = setTimeout(() => req.destroy(Error(conflict)), 4000);
    req.on('error', () => {
      clearTimeout(deadline);
      reject(Error(conflict));
    });
    req.end();
  });
  const status = response.statusCode;
  response.resume();
  if (desktop && status === 200) {
    // The native host holds stdin open even when another sidebar page is active.
    // A guest can only release its own connection, never stop another host.
    process.stdin.once('close', () => response.destroy());
    process.stdin.once('end', () => response.destroy());
    process.stdin.on('error', () => response.destroy());
    response.once('close', () => process.stdin.destroy());
    process.stdin.resume();
    return 'attached';
  }
  if (status === 409) throw Error('Office jobs are active. Use ai-office --reuse to open this session.');
  if (status !== 204) throw Error(conflict);
  if (reuse) return true;
  for (let attempt = 0; attempt < 100 && alive(pid); attempt++) await pause(100);
  if (alive(pid) || previousPid()) throw Error('The previous AI Office session has not released its port.');
  return false;
}

async function ready() {
  const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(8000) });
  await response.body?.cancel();
  if (response.status !== 200 || !response.headers.get('content-type')?.startsWith('text/html')) {
    throw Error(`AI Office did not serve its home page (HTTP ${response.status}).`);
  }
}

async function start() {
  const { createOfficeServer } = await import('./server.ts');
  const office = await createOfficeServer();
  const { server } = office;
  let closed = false;
  let ownerGone = false;
  let guests = 0;
  function stopWhenIdle() {
    if (closed || !ownerGone || guests) return;
    if (office.busy()) setTimeout(stopWhenIdle, 2000).unref();
    else stop();
  }
  function stop() {
    if (closed) return;
    closed = true;
    if (desktop) process.stdin.destroy();
    control.close();
    control.closeAllConnections();
    server.close();
    server.closeAllConnections();
    office.close();
  }
  const control = createServer((req, res) => {
    if (
      req.url !== '/' + process.pid ||
      req.headers['x-office-entry'] !== entry ||
      process.cwd() !== core ||
      !server.listening ||
      closed
    ) {
      res.writeHead(403).end();
    } else if (req.method === 'GET' && req.headers['x-office-attach'] === '1') {
      guests++;
      res.on('close', () => {
        guests--;
        stopWhenIdle();
      });
      res.writeHead(200, { 'Content-Type': 'text/plain' });
      res.flushHeaders();
    } else if (req.method === 'GET') {
      res.writeHead(204).end();
    } else if (req.method !== 'POST') {
      res.writeHead(405).end();
    } else if (office.busy()) {
      res.writeHead(409).end();
    } else {
      res.writeHead(204).end();
      stop();
    }
  });
  for (const signal of ['SIGINT', 'SIGHUP', 'SIGTERM'] as const) process.on(signal, stop);
  try {
    await once(control.listen(socketPath), 'listening');
    if (closed) return;
    await once(server.listen(port, host), 'listening');
    await ready();
  } catch (error) {
    if (closed) return;
    stop();
    throw error;
  }
  if (desktop && !closed) {
    const input = createInterface({ input: process.stdin });
    let needsConfirmation = false;
    input.on('line', (line) => {
      if (closed) return;
      if (line === 'quit' && guests) {
        // The standalone app can quit without interrupting a Dev panel.
        process.stdout.end();
        process.stdin.destroy();
      } else if (line === 'quit') {
        needsConfirmation = office.busy();
        if (needsConfirmation) console.log('BUSY');
        else stop();
      } else if (line === 'confirm' && needsConfirmation) stop();
    });
    input.on('error', () => input.close());
    process.stdin.once('close', () => input.close());
    input.once('close', () => {
      ownerGone = true;
      stopWhenIdle();
    });
  }
  return !closed;
}

async function main() {
  const { values } = parseArgs({ options: { 'no-open': { type: 'boolean' }, reuse: { type: 'boolean' } } });
  if (desktop) {
    if (!values.reuse || !values['no-open'] || process.stdin.isTTY) throw Error('Expected desktop launcher pipes.');
    process.stdout.on('error', () => process.stdin.destroy());
  }
  process.chdir(core);
  mkdirSync(runtime, { recursive: true, mode: 0o700 });
  const dir = lstatSync(runtime);
  if (!dir.isDirectory() || dir.uid !== uid || dir.mode & 0o077)
    throw Error('A private development runtime directory is required.');
  // Serialize through the readiness check. No rows or credentials are stored.
  const lock = new DatabaseSync(join(runtime, `ai-office-${port}.lock`), { timeout: 15000 });
  try {
    lock.exec('BEGIN EXCLUSIVE');
    const previous = await handlePrevious(!!values.reuse);
    if (previous) {
      try {
        await ready();
      } catch (error) {
        if (desktop) process.stdin.destroy();
        throw error;
      }
      console.log(desktop ? (embedded && previous === 'attached' ? 'ATTACHED' : 'REUSED') : `Reusing AI Office at ${url}`);
    } else {
      if (!(await start())) return;
      console.log(desktop ? 'STARTED' : `AI Office at ${url} (PID ${process.pid}). Press Ctrl+C to stop.`);
    }
  } finally {
    lock.close();
  }
  if (!values['no-open']) {
    const opener = spawn(process.platform === 'darwin' ? '/usr/bin/open' : 'xdg-open', [url], { stdio: 'ignore' });
    opener.on('error', () => console.warn(`Open ${url} in your browser.`));
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
