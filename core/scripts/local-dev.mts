// Shared foreground entry for localhost, existing FRP, and per-device SSH previews.
// Default: stop this checkout's previous session, clear its cache and start fresh.
import { spawn, spawnSync, execFileSync, type StdioOptions } from 'node:child_process';
import { existsSync } from 'node:fs';
import { createConnection } from 'node:net';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { ensureDevelopmentApps } from './ensure-deskpet-server.mjs';
import { prepareWebStartupDependencies } from './check-web-startup-dependencies.mjs';
import { resolveWorkspacePath } from './resolve-workspace-path.mjs';
import { startDevicePreview } from './device-preview-server.mjs';
import { restartManaged, registerSession as registerRestartSession, clearPreviousDev } from './dev-preview/restart.ts';
export { restartManaged, clearPreviousDev, stopLegacyRunner, discardPreBootRecord } from './dev-preview/restart.ts';

const core = resolve(import.meta.dirname, '..');
const localUrl = 'http://127.0.0.1:3000/zh';
const localApiOrigin = 'http://127.0.0.1:3001';
export async function registerSession(workspace: string, stop: () => void, previewUrl?: string) {
  const release = await registerRestartSession(workspace, stop);
  const closeDevices = startDevicePreview(workspace, previewUrl);
  return () => { closeDevices(); release(); };
}
function listening(port = 3000): Promise<boolean> {
  return new Promise(resolve => {
    const socket = createConnection({ host: '127.0.0.1', port });
    const finish = (value: boolean) => { socket.destroy(); resolve(value); };
    socket.once('connect', () => finish(true)); socket.once('error', () => finish(false));
    socket.setTimeout(2000, () => finish(true));
  });
}
export async function ensureDailyAssistant(
  start: (command: string, args: string[], cwd: string) => void,
  ended: () => boolean,
) {
  if (!existsSync(join(core, '../.local-data/assistant-daily/owner')) || ended()) return;
  const ready = async () => {
    const response = await fetch('http://127.0.0.1:3002/health', {signal:AbortSignal.timeout(1500)});
    const info = response.ok && await response.json();
    return info.backend === 'local-assistant' && info.daily === true;
  };
  if (!await listening(3002)) {
    start(process.execPath, ['--watch','--import','tsx','scripts/dev-assistant.ts','--daily'], join(core,'apps/api'));
    const deadline = Date.now()+15000;
    while (!ended() && Date.now()<deadline && !await listening(3002)) {
      await new Promise(resolve=>setTimeout(resolve,250));
    }
  }
  if (ended()) return;
  if (!await ready()) throw Error('Expected the owner-restricted daily assistant on port 3002');
}
export function openBrowser(url: string) {
  // The desktop pet is already waiting to navigate the original browser tab.
  if (process.env.CUBEROOT_SWITCH_TO_LOCAL === '1') return;
  const child = process.platform === 'darwin' ? spawn('open', [url], { stdio: 'ignore' })
    : spawn('rundll32.exe', ['url.dll,FileProtocolHandler', url], { stdio: 'ignore' });
  child.on('error', () => console.log(`Open ${url} in your browser.`));
}
export async function healthy(url: string, timeout = 8000) {
  const response = await fetch(url, { signal: AbortSignal.timeout(timeout) });
  return response.status === 200 && (await response.text()).includes('CubeRoot');
}
export function prepareLocalDev(workspace: string, stdio: StdioOptions = 'inherit') {
  const client = join(workspace, resolveWorkspacePath('@cuberoot/client', workspace));
  const next = join(client, 'node_modules/next/dist/bin/next');
  const turbo = join(workspace, 'node_modules/turbo/bin/turbo');
  prepareWebStartupDependencies(workspace, [next, turbo], stdio);
  // Reuse the existing asset generators; do not duplicate their implementation.
  for (const args of [
    ['--import', 'tsx', 'packages/client/scripts/build-cube-history.ts'],
    ['scripts/copy-maplibre-assets.mts'],
    ['scripts/build-cubing-worker.mjs', 'packages/client/public/cubing-chunks'],
  ]) execFileSync(process.execPath, args, { cwd: workspace, stdio, timeout: 120000 });
  // Turbo watch can block startup on macOS when FSEvents falls back to polling the whole checkout.
  const scoped = process.platform === 'darwin';
  const args = [turbo, scoped ? 'run' : 'watch', 'dev:serve', '--filter=@cuberoot/client', '--concurrency=2', '--ui=stream', '--env-mode=loose'];
  if (scoped) args.push('--', '--watch-builds');
  return { command: process.execPath, args, cwd: workspace };
}
export async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      url: { type: 'string' }, preview: { type: 'string' },
      reuse: { type: 'boolean' }, 'db-container': { type: 'string' },
      lan: { type: 'boolean' }, 'lan-address': { type: 'string' },
    },
  });
  if (positionals.length === 1 && positionals[0] === 'workspace') {
    const { startLocalWorkspace } = await import('./workspace-local.mts');
    return startLocalWorkspace();
  }
  const localDb = positionals[0] === 'local';
  if (positionals.length !== Number(localDb) || (localDb && values.reuse)
      || (!localDb && values.lan) || (values['lan-address'] && !values.lan)) {
    throw Error('Usage: cuberoot local [--lan [--lan-address IP]]');
  }
  const lanGateway = values.lan ? await import('../../scripts/local/lan-gateway.mts') : undefined;
  const lan = lanGateway?.prepareLanGateway(values['lan-address']);
  if (!process.env.CI) {
    const hooks = spawnSync(process.execPath, [join(core, 'scripts/recon-ground-truth-gate.mjs'), 'install'], { stdio: 'inherit' });
    if (hooks.status !== 0) console.warn('项目 Git hooks 未启用；本地服务将继续启动。');
  }
  ensureDevelopmentApps();
  const switching = !localDb && process.env.CUBEROOT_SWITCH_TO_LOCAL === '1';
  if (switching && await restartManaged(core, { keepActive: true }) === 'active') return;
  if (values.preview && !localDb) {
    const runner = spawn(process.execPath, [join(core, 'scripts/dev-preview/client.ts'), 'run', '--id', values.preview, '--open', '--daily-assistant', ...(values.reuse ? [] : ['--restart', '--reclaim-port'])], { stdio: 'inherit' });
    runner.on('error', error => { console.error(error.message); process.exitCode = 1; });
    runner.on('exit', code => { process.exitCode = code ?? 1; });
    for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP'] as const) process.on(signal, () => {
      if (process.platform !== 'win32' || signal !== 'SIGINT') runner.kill(signal);
    });
    return;
  }
  const url = localDb ? localUrl : values.url ?? localUrl;
  const parsed = new URL(url);
  if (!['http:', 'https:'].includes(parsed.protocol) || parsed.username || parsed.password) throw Error('Invalid preview URL');
  if (values.reuse && await listening()) {
    if (!await healthy(localUrl).catch(() => false)) throw Error('Port 3000 is in use or still starting. No process was stopped. Check the existing terminal.');
    if (url !== localUrl && !await healthy(url).catch(() => false)) throw Error(`Local CubeRoot is running, but the preview is unavailable: ${url}. Check the existing tunnel.`);
    console.log(`Reusing the running CubeRoot server: ${url}`); openBrowser(url); return;
  }
  if (!switching) await restartManaged(core);
  let ended = false;
  const children = new Set<ReturnType<typeof spawn>>();
  let release: (() => void) | undefined;
  let closeLan: (() => void) | undefined;
  function stop() {
    if (ended) return;
    ended = true;
    closeLan?.();
    for (const child of children) {
      if (!child.pid) continue;
      try {
        if (process.platform === 'win32') execFileSync('taskkill.exe', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
        else process.kill(-child.pid, 'SIGTERM');
      } catch { /* Only the process trees started here are targeted. */ }
    }
    if (!children.size) release?.();
  }
  function start(command: string, args: string[], cwd: string, env = process.env, required = false) {
    const child = spawn(command, args, { cwd, env, stdio: 'inherit', detached: process.platform !== 'win32' });
    children.add(child);
    child.once('error', error => { console.error(error.message); process.exitCode = 1; stop(); });
    child.once('exit', code => {
      if (!ended) {
        process.exitCode = required ? code || 1 : code ?? 0;
        if (required) console.error('Local CubeRoot API stopped.');
        stop();
      }
    });
    child.once('close', () => {
      children.delete(child);
      if (!children.size) release?.();
    });
  }
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP'] as const) process.on(signal, stop);
  release = localDb ? await registerRestartSession(core, stop) : await registerSession(core, stop, url);
  try {
    if (ended) { release(); return; }
    let videoEnv: NodeJS.ProcessEnv = {};
    if (localDb) {
      if (await listening(3001)) throw Error('Port 3001 is already in use. Stop the existing API before starting cuberoot local.');
      const { prepareDevDatabase, prepareDevVideo } = await import('../../scripts/local/prepare-dev-db.mts');
      await prepareDevDatabase(values['db-container'] ?? 'pg13');
      if (ended) return;
      videoEnv = await prepareDevVideo(lan?.address);
      if (ended) return;
      if (lan && lanGateway) {
        closeLan = await lanGateway.startLanGateway(lan, videoEnv.LIVEKIT_URL!);
        if (ended) { closeLan(); return; }
      }
    }
    const client = join(core, resolveWorkspacePath('@cuberoot/client', core));
    const restartOptions = { reclaimPort: !localDb && !values.reuse };
    await clearPreviousDev(core, client, restartOptions);
    if (ended) return;
    const command = prepareLocalDev(core);
    if (ended) return;
    if (await listening()) await clearPreviousDev(core, client, restartOptions);
    if (ended) return;
    const env = localDb ? {
      ...process.env,
      CUBEROOT_LOCAL_DB: '1',
      NEXT_PUBLIC_CUBEROOT_LOCAL_DB: '1',
      NEXT_PUBLIC_CUBEROOT_LAN_ORIGIN: lan?.origin ?? '',
      NEXT_PUBLIC_API_ORIGIN: localApiOrigin,
      NEXT_PUBLIC_SITE_ASSISTANT_API_ORIGIN: localApiOrigin,
    } : process.env;
    if (localDb) {
      if (await listening(3001)) throw Error('Port 3001 became occupied. Run cuberoot local again once it is free.');
      if (ended) return;
      start(process.execPath, [join(core, '../scripts/local/dev-api.ts')], core, { ...env, ...videoEnv }, true);
      const deadline = Date.now() + 45000;
      let connected = false;
      while (!ended && Date.now() < deadline) {
        connected = await fetch(`${localApiOrigin}/v1/health`, { signal: AbortSignal.timeout(1000) })
          .then(async response => response.ok && (await response.json()).db === 'connected')
          .catch(() => false);
        if (connected) break;
        await new Promise(resolve => setTimeout(resolve, 500));
      }
      if (ended) return;
      if (!connected) throw Error('Local API could not connect to PostgreSQL at 127.0.0.1:5433/cuberoot_db. Check the API and database startup logs.');
      await Promise.all(['/v1/teachers?v=7', '/v1/platform/courses', '/v1/platform/competitions', '/v1/competitions/weekly/meta', '/v1/video/config'].map(async path => {
        const response = await fetch(localApiOrigin + path, { signal: AbortSignal.timeout(5000) });
        if (!response.ok || (path === '/v1/video/config' && !(await response.json()).enabled)) {
          throw Error(`Local API is not ready for ${path} (HTTP ${response.status}). Check the local API logs.`);
        }
      }));
      if (ended) return;
      console.log('Local API connected to PostgreSQL at 127.0.0.1:5433/cuberoot_db');
    }
    if (!localDb) await ensureDailyAssistant((cmd, args, cwd) => start(cmd, args, cwd, env), () => ended);
    if (ended) return;
    start(command.command, command.args, command.cwd, env);
    console.log(`Starting ${url} — keep this terminal open; Ctrl+C stops this server.`);
    for (let i = 0; i < 90 && !ended; i++) {
      if (await healthy(localUrl).catch(() => false) && (url === localUrl || await healthy(url).catch(() => false))
        && (!lan || await lanGateway?.checkLanGateway(lan))) {
        if (ended) return;
        if (lan) {
          console.log(`LAN HTTPS: ${lan.origin}/zh`);
          console.log(`iPhone/iPad profile: ${lan.downloads}/cuberoot-local.mobileconfig`);
          console.log(`Root certificate: ${lan.downloads}/cuberoot-local.cer`);
        }
        openBrowser(url);
        return;
      }
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
    if (!ended) console.log(`Still waiting for the page. Check the startup output and open ${url} manually when ready.`);
  } catch (error) { stop(); throw error; }
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
