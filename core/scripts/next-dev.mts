// Next/Tailwind can retain failed import/exports resolution after a file appears.
// Structural changes restart only our child; ordinary edits stay with Fast Refresh.
import { spawn, execFileSync, type ChildProcess } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, realpathSync, watch, type FSWatcher } from 'node:fs';
import { rm } from 'node:fs/promises';
import { join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { resolveWorkspacePath } from './resolve-workspace-path.mjs';
import { DEFAULT_LOCAL_BLE_PORT, isBridgeAlreadyHealthy, startLocalBleBridge } from './local-ble-bridge.mts';

const sourceDirs = new Set(['src', 'app', 'pages', 'components', 'hooks', 'lib', 'i18n', 'data', 'types', 'public', 'wasm', 'styles', 'contexts', 'utils']);
const ignored = (name: string) => name.startsWith('.') || ['node_modules', 'dist', 'target', 'coverage'].includes(name);

export function clientWorkspaces(core: string): string[] {
  const roots = new Set<string>();
  function visit(name: string) {
    const root = join(core, resolveWorkspacePath(name, core));
    if (roots.has(root)) return;
    roots.add(root);
    const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
    for (const [dep, version] of Object.entries({ ...pkg.dependencies, ...pkg.devDependencies })) {
      if (typeof version === 'string' && version.startsWith('workspace:')) visit(dep);
    }
  }
  visit('@cuberoot/client');
  return [...roots];
}

export function structureSnapshot(roots: string[]): string {
  const entries: string[] = [];
  function walk(root: string, nested: boolean) {
    for (const item of readdirSync(root, { withFileTypes: true })) {
      if (ignored(item.name)) continue;
      const path = join(root, item.name);
      if (item.isDirectory()) {
        if (nested || sourceDirs.has(item.name)) {
          // Recursive watchers cover new subdirectories. Only a new source root needs reattachment.
          if (!nested) entries.push(path + '/');
          walk(path, true);
        }
      } else if (item.isFile()) {
        if (!nested && (item.name === 'next-env.d.ts' || !/\.(?:[cm]?[jt]sx?|css|scss|sass|less|json)$/.test(item.name))) continue;
        // Next tracks JS/TS module and route changes. Restarting here disconnects
        // active requests and drops the entire dev cache for every added helper.
        // Keep stylesheet, package export and workspace-level config recovery.
        if (nested && /\.[cm]?[jt]sx?$/.test(item.name)) continue;
        entries.push(path);
        if (!nested && item.name === 'package.json') entries.push(readFileSync(path, 'utf8'));
      }
    }
  }
  for (const root of roots) walk(root, false);
  return entries.sort().join('\n');
}

export function watchStructure(getRoots: () => string[], changed: () => void, failed: (error: Error) => void, delay = 700, rebuild?: () => void) {
  let watchers: FSWatcher[] = [], timer: ReturnType<typeof setTimeout> | undefined, closed = false;
  let roots = getRoots(), snapshot = structureSnapshot(roots);
  function schedule() {
    if (closed) return;
    clearTimeout(timer);
    timer = setTimeout(() => {
      try {
        // Read after the batch settles, so atomic saves do not look like removals.
        const nextRoots = getRoots(), next = structureSnapshot(nextRoots);
        if (next === snapshot) return;
        roots = nextRoots; snapshot = next; attach();
        // A save during watcher replacement can precede the first native event.
        // Reconcile once after reattaching. An unchanged snapshot stops the loop.
        schedule();
        changed();
      } catch (error) {
        // A package.json can be briefly incomplete during an editor save.
        if (error instanceof SyntaxError || (error as NodeJS.ErrnoException).code === 'ENOENT') schedule();
        else failed(error as Error);
      }
    }, delay);
  }
  function attach() {
    watchers.forEach(w => w.close()); watchers = [];
    for (const root of roots) {
      const builds = rebuild && JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).scripts?.['dev:build'];
      const add = (path: string, recursive: boolean) => {
        const watcher = watch(path, { recursive }, (event, name) => {
          if (name && String(name).split(/[\\/]/).some(ignored)) return;
          if (builds && !name?.endsWith('.tsbuildinfo')) rebuild();
          if (event === 'rename' || !name || String(name) === 'package.json') schedule();
        });
        watcher.on('error', failed); watchers.push(watcher);
      };
      add(root, false);
      for (const name of sourceDirs) if (existsSync(join(root, name))) add(join(root, name), true);
    }
  }
  attach();
  return () => { closed = true; clearTimeout(timer); watchers.forEach(w => w.close()); };
}

export async function runNextDev(options: { client?: string; roots?: () => string[]; args?: string[] } = {}) {
  const core = resolve(import.meta.dirname, '..');
  const client = options.client ?? join(core, resolveWorkspacePath('@cuberoot/client', core));
  const require = createRequire(join(client, 'package.json'));
  // pnpm can retarget this symlink during a patch update. Let each new child
  // resolve it instead of keeping the launcher's cached store path.
  const nextLink = join(client, 'node_modules/next');
  const nextBin = existsSync(nextLink) ? join(nextLink, 'dist/bin/next') : require.resolve('next/dist/bin/next');
  let nextTarget = realpathSync.native(nextBin);
  const dist = resolve(client, process.env.NEXT_DEV_DIST_DIR || '.next');
  if (!dist.startsWith(client + sep)) throw Error('Development cache must be inside the client workspace');
  let child: ChildProcess | undefined, stopping = false, restarting = false;
  type RestartReason = 'structure' | 'nightly';
  let pending: RestartReason | undefined;
  const cli = options.args ?? process.argv.slice(2);
  const args = cli.filter(arg => arg !== '--watch-builds');
  // Keep Next in the task's process group for the local DB launcher shutdown.
  const detached = process.platform !== 'win32' && process.env.CUBEROOT_LOCAL_DB !== '1';
  function launch() {
    nextTarget = realpathSync.native(nextBin);
    child = spawn(process.execPath, [nextBin, 'dev', ...(args.length ? args : ['-H', '127.0.0.1', '-p', '3000'])], {
      cwd: client, stdio: 'inherit', detached,
    });
    child.once('error', fail);
    child.once('exit', code => {
      if (!restarting && !stopping) { stopping = true; close(); process.exitCode = code ?? 1; }
    });
  }
  async function stopChild() {
    const current = child;
    if (!current?.pid || current.exitCode !== null || current.signalCode !== null) return;
    const exited = new Promise<void>(done => current.once('exit', () => done()));
    function signal(force: boolean) {
      try {
        if (process.platform === 'win32') execFileSync('taskkill.exe', ['/PID', String(current!.pid), '/T', ...(force ? ['/F'] : [])], { stdio: 'ignore' });
        else if (detached) process.kill(-current!.pid!, force ? 'SIGKILL' : 'SIGTERM');
        else current!.kill(force ? 'SIGKILL' : 'SIGTERM');
      } catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ESRCH' && process.platform !== 'win32') throw error; }
    }
    signal(false);
    const timeout = setTimeout(() => signal(true), 8000);
    await exited; clearTimeout(timeout);
  }
  async function restart(reason: RestartReason) {
    // An in-flight structural restart already releases the Next process.
    if (reason === 'nightly' && restarting) return;
    pending = reason;
    if (restarting || stopping) return;
    restarting = true;
    try {
      while (pending && !stopping) {
        const invalidate = pending === 'structure';
        pending = undefined;
        if (!invalidate) console.log('[dev-nightly] Restarting Next to release memory.');
        else console.log('[dev-structure] Source files or package metadata changed; refreshing Next resolution.');
        await stopChild();
        if (stopping) break;
        // The child is gone before invalidation. Preserve production output.
        if (invalidate) await rm(join(dist, 'dev'), { recursive: true, force: true });
        if (!stopping) launch();
      }
    } catch (error) { fail(error as Error); }
    finally { restarting = false; }
  }
  let stopBleBridge: (() => void) | undefined;
  if ((process.platform === 'darwin' || process.platform === 'win32') && !process.env.CI && process.env.CUBEROOT_DISABLE_LOCAL_BLE !== '1') {
    const blePort = Number(process.env.CUBEROOT_LOCAL_BLE_PORT || DEFAULT_LOCAL_BLE_PORT);
    void (async () => {
      try {
        if (await isBridgeAlreadyHealthy(blePort)) return;
        const bridge = await startLocalBleBridge(blePort);
        if (stopping) { bridge.stop(); return; }
        stopBleBridge = bridge.stop;
        console.log(`[local-ble] Bluetooth bridge ready on http://127.0.0.1:${bridge.port}`);
      } catch (error) {
        console.warn(`[local-ble] Bridge unavailable: ${error instanceof Error ? error.message : String(error)}`);
      }
    })();
  }
  function fail(error: Error) { console.error(error); process.exitCode = 1; void shutdown(); }
  async function shutdown() {
    if (stopping) return;
    stopping = true;
    stopBleBridge?.();
    stopBleBridge = undefined;
    close();
    await stopChild();
  }
  // Reuse the source watchers. Coalesce saves during a build into one follow-up run.
  let build: ChildProcess | undefined, buildTimer: ReturnType<typeof setTimeout> | undefined;
  let dirty = false;
  function scheduleBuild() {
    dirty = true;
    clearTimeout(buildTimer);
    if (build || stopping) return;
    buildTimer = setTimeout(() => {
      dirty = false;
      build = spawn(process.execPath, [
        join(core, 'node_modules/turbo/bin/turbo'), 'run', 'dev:build', '--filter=@cuberoot/client...', '--concurrency=2',
      ], { cwd: core, stdio: 'inherit' });
      build.once('error', fail);
      build.once('close', code => {
        build = undefined;
        if (stopping) return;
        if (code !== 0) console.warn('[dev:build] Dependency build failed. Save again to retry.');
        if (dirty) scheduleBuild();
      });
    }, 350);
  }
  const stopWatching = watchStructure(options.roots ?? (() => clientWorkspaces(core)),
    () => void restart('structure'), fail, 700, cli.includes('--watch-builds') ? scheduleBuild : undefined);
  // Source watchers deliberately ignore node_modules. Wait for the new Next
  // entry to exist before discarding chunks tied to the previous install.
  const packageCheck = setInterval(() => {
    if (stopping || restarting) return;
    try {
      if (realpathSync.native(nextBin) !== nextTarget) void restart('structure');
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') fail(error as Error);
    }
  }, 2000);
  packageCheck.unref();
  // Beijing is UTC+8. Skip missed runs after sleep, regardless of the host timezone.
  let lastNightly = '';
  const nightly = setInterval(() => {
    const beijing = new Date(Date.now() + 8 * 60 * 60 * 1000);
    if (beijing.getUTCHours() !== 4 || beijing.getUTCMinutes() !== 0) return;
    const day = beijing.toISOString().slice(0, 10);
    if (lastNightly === day) return;
    lastNightly = day;
    void restart('nightly');
  }, 30_000);
  nightly.unref();
  function close() {
    clearInterval(packageCheck);
    clearInterval(nightly);
    stopWatching();
    clearTimeout(buildTimer);
    build?.kill();
  }
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP'] as const) process.once(signal, () => void shutdown());
  launch();
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  runNextDev().catch(error => { console.error(error); process.exitCode = 1; });
}
