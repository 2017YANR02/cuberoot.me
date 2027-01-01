import { spawn, type ChildProcess } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { superviseNext, structureSnapshot, watchStructure } from '../vendor/app-foundation/next-dev-1.0.0.mts';
import { resolveWorkspacePath } from './resolve-workspace-path.mjs';
import { DEFAULT_LOCAL_BLE_PORT, isBridgeAlreadyHealthy, startLocalBleBridge } from './local-ble-bridge.mts';

export { structureSnapshot, watchStructure };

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

export async function runNextDev(options: { client?: string; roots?: () => string[]; args?: string[] } = {}) {
  const core = resolve(import.meta.dirname, '..');
  const client = options.client ?? join(core, resolveWorkspacePath('@cuberoot/client', core));
  const cli = options.args ?? process.argv.slice(2);
  const args = cli.filter(arg => arg !== '--watch-builds');
  let stopping = false;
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
  // Reuse the source watchers. Coalesce saves during a build into one follow-up run.
  let build: ChildProcess | undefined, buildTimer: ReturnType<typeof setTimeout> | undefined;
  let dirty = false;
  function scheduleBuild(fail: (error: Error) => void) {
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
        if (dirty) scheduleBuild(fail);
      });
    }, 350);
  }
  try {
    process.exitCode = await superviseNext({
      client,
      args: args.length ? args : ['-H', '127.0.0.1', '-p', '3000'],
      roots: options.roots ?? (() => clientWorkspaces(core)),
      distDir: process.env.NEXT_DEV_DIST_DIR,
      // Keep Next in the local DB launcher's group for session shutdown.
      detached: process.env.CUBEROOT_LOCAL_DB !== '1',
      rebuild: cli.includes('--watch-builds') ? scheduleBuild : undefined,
    });
  } finally {
    stopping = true;
    clearTimeout(buildTimer);
    build?.kill();
    stopBleBridge?.();
  }
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  runNextDev().catch(error => { console.error(error); process.exitCode = 1; });
}
