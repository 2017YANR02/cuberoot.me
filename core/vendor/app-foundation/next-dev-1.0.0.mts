// SPDX-License-Identifier: GPL-3.0-only
// App Foundation. Derived from CubeRoot core/scripts/next-dev.mts (3819842cf7).
// Edit tools/next-dev/next-dev.mts and sync both hosts with scripts/sync-next-dev.mts.
// Next/Tailwind can retain failed import/exports resolution after a file appears.
// Structural changes restart only our child; ordinary edits stay with Fast Refresh.
import { spawn, execFileSync, type ChildProcess } from "node:child_process";
import { existsSync, readFileSync, readdirSync, realpathSync, watch, type FSWatcher } from "node:fs";
import { rm } from "node:fs/promises";
import { join, resolve, sep } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { createRequire } from "node:module";

const relinkTimeoutMs = 30_000;
const sourceDirs = new Set(["src", "app", "pages", "components", "hooks", "lib", "i18n", "data", "types", "public", "wasm", "styles", "contexts", "utils"]);
const ignored = (name: string) => name.startsWith(".") || ["node_modules", "dist", "target", "coverage"].includes(name);

export function structureSnapshot(roots: string[]): string {
  const entries: string[] = [];
  function walk(root: string, nested: boolean) {
    for (const item of readdirSync(root, { withFileTypes: true })) {
      if (ignored(item.name)) continue;
      const path = join(root, item.name);
      if (item.isDirectory()) {
        if (nested || sourceDirs.has(item.name)) {
          // Recursive watchers cover new subdirectories. Only a new source root needs reattachment.
          if (!nested) entries.push(path + "/");
          walk(path, true);
        }
      } else if (item.isFile()) {
        if (!nested && (item.name === "next-env.d.ts" || !/\.(?:[cm]?[jt]sx?|css|scss|sass|less|json)$/.test(item.name))) continue;
        // Next tracks JS/TS module and route changes. Restarting here disconnects
        // active requests and drops the entire dev cache for every added helper.
        // Keep stylesheet, package export and workspace-level config recovery.
        if (nested && /\.[cm]?[jt]sx?$/.test(item.name)) continue;
        entries.push(path);
        if (!nested && item.name === "package.json") {
          const manifest = readFileSync(path, "utf8");
          JSON.parse(manifest);
          entries.push(manifest);
        }
      }
    }
  }
  for (const root of roots) walk(root, false);
  return entries.sort().join("\n");
}

export function watchStructure(getRoots: () => string[], changed: () => void, failed: (error: Error) => void, delay = 700, rebuild?: () => void) {
  let watchers: FSWatcher[] = [], timer: ReturnType<typeof setTimeout> | undefined, closed = false;
  let roots = getRoots(), snapshot = structureSnapshot(roots);
  let retryUntil = 0;
  function schedule() {
    if (closed) return;
    clearTimeout(timer);
    timer = setTimeout(() => {
      try {
        // Read after the batch settles, so atomic saves do not look like removals.
        const nextRoots = getRoots(), next = structureSnapshot(nextRoots);
        if (next === snapshot) { retryUntil = 0; return; }
        roots = nextRoots; attach(); snapshot = next; retryUntil = 0;
        // A save during watcher replacement can precede the first native event.
        // Reconcile once after reattaching. An unchanged snapshot stops the loop.
        schedule();
        changed();
      } catch (error) {
        // A package.json can be briefly incomplete during an editor save.
        if (error instanceof SyntaxError || (error as NodeJS.ErrnoException).code === "ENOENT") {
          retryUntil ||= performance.now() + relinkTimeoutMs;
          if (performance.now() < retryUntil) { schedule(); return; }
          retryUntil = 0;
          console.warn("[dev] Source metadata unavailable. Save again to retry.", error);
        } else failed(error as Error);
      }
    }, delay);
  }
  function attach() {
    const previous = watchers;
    watchers = [];
    try {
      for (const root of roots) {
        const builds = rebuild && JSON.parse(readFileSync(join(root, "package.json"), "utf8")).scripts?.["dev:build"];
        const add = (path: string, recursive: boolean) => {
          const watcher = watch(path, { recursive }, (event, name) => {
            if (name && String(name).split(/[\\/]/).some(ignored)) return;
            if (builds && !name?.endsWith(".tsbuildinfo")) rebuild();
            if (event === "rename" || !name || String(name) === "package.json") schedule();
          });
          watcher.on("error", failed); watchers.push(watcher);
        };
        add(root, false);
        for (const name of sourceDirs) if (existsSync(join(root, name))) add(join(root, name), true);
      }
    } catch (error) {
      watchers.forEach(w => w.close());
      watchers = previous;
      throw error;
    }
    previous.forEach(w => w.close());
  }
  attach();
  return () => { closed = true; clearTimeout(timer); watchers.forEach(w => w.close()); };
}

export interface NextDevOptions {
  client: string;
  args: string[];
  roots?: () => string[];
  distDir?: string;
  detached?: boolean;
  autoRestart?: boolean;
  rebuild?: (fail: (error: Error) => void) => void;
  onLaunch?: (signal: AbortSignal) => void;
}

// The caller owns the surrounding session. Only the Next child is replaced.
export async function superviseNext(options: NextDevOptions): Promise<number> {
  const client = resolve(options.client);
  const { args, autoRestart = true } = options;
  const detached = process.platform !== "win32" && (options.detached ?? true);
  const { promise, resolve: finish, reject } = Promise.withResolvers<number>();
  const signals = ["SIGINT", "SIGTERM", "SIGHUP"] as const;
  let lifetime: AbortController | undefined;
  const require = createRequire(join(client, "package.json"));
  // Resolve the pnpm link afresh for each child, including patch updates.
  const nextLink = join(client, "node_modules/next");
  const nextEntry = existsSync(nextLink) ? join(nextLink, "dist/bin/next") : require.resolve("next/dist/bin/next");
  let nextTarget = realpathSync.native(nextEntry);
  const dist = resolve(client, options.distDir || ".next");
  if (!dist.startsWith(client + sep)) throw Error("Development cache must be inside the client workspace");
  let child: ChildProcess | undefined, stopping = false, restarting = false;
  type RestartReason = "structure" | "nightly";
  let pending: RestartReason | undefined;
  function currentTarget() {
    try { return realpathSync.native(nextEntry); }
    catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
      return undefined;
    }
  }
  async function waitForNext(deadline: number) {
    let target = currentTarget();
    if (!target) console.warn("[dev] Waiting for Next to be linked before restarting:", nextEntry);
    while (!target && !stopping) {
      const remaining = deadline - performance.now();
      if (remaining <= 0) {
        const message = `[dev] Timed out waiting for Next after ${relinkTimeoutMs / 1000}s. Check the dependency install and restart the server.`;
        if (child?.exitCode === null && child.signalCode === null) {
          console.warn(message, "Keeping the current server running.");
          return undefined;
        }
        throw new Error(message);
      }
      await delay(Math.min(500, remaining));
      target = currentTarget();
    }
    return target;
  }

  function launch(nextBin: string) {
    nextTarget = nextBin;
    const current = spawn(process.execPath, [nextBin, "dev", ...args], {
      cwd: client, stdio: "inherit", detached,
    });
    child = current;
    const controller = new AbortController();
    lifetime = controller;
    current.once("error", fail);
    current.once("exit", code => {
      controller.abort();
      // An external stop while waiting for pnpm must not resurrect the server.
      if (current === child && !stopping) void shutdown(code ?? 1);
    });
    options.onLaunch?.(controller.signal);
  }
  async function stopChild() {
    const current = child;
    if (!current?.pid || current.exitCode !== null || current.signalCode !== null) return;
    child = undefined;
    lifetime?.abort();
    const exited = new Promise<void>(done => current.once("exit", () => done()));
    function signal(force: boolean) {
      try {
        if (process.platform === "win32") execFileSync("taskkill.exe", ["/PID", String(current!.pid), "/T", ...(force ? ["/F"] : [])], { stdio: "ignore" });
        else if (detached) process.kill(-current!.pid!, force ? "SIGKILL" : "SIGTERM");
        else current!.kill(force ? "SIGKILL" : "SIGTERM");
      } catch (error) { if ((error as NodeJS.ErrnoException).code !== "ESRCH" && process.platform !== "win32") throw error; }
    }
    signal(false);
    const timeout = setTimeout(() => signal(true), 8000);
    await exited; clearTimeout(timeout);
  }
  async function restart(reason: RestartReason) {
    // An in-flight structural restart already releases the Next process.
    if (reason === "nightly" && restarting) return;
    pending = reason;
    if (restarting || stopping) return;
    restarting = true;
    try {
      while (pending && !stopping) {
        // A manifest save can precede pnpm relinking Next. Keep serving and
        // coalesce changes until the replacement entry is available.
        // Both checks share one deadline, even if more saves arrive.
        const deadline = performance.now() + relinkTimeoutMs;
        if (!(await waitForNext(deadline)) || stopping) {
          pending = undefined;
          break;
        }
        const invalidate = pending === "structure";
        pending = undefined;
        if (!invalidate) console.log("[dev-nightly] Restarting Next to release memory.");
        else console.log("[dev-structure] Source files or package metadata changed; refreshing Next resolution.");
        await stopChild();
        if (stopping) break;
        // The child is gone before invalidation. Preserve production output.
        if (invalidate) await rm(join(dist, "dev"), { recursive: true, force: true });
        // The link may have changed again during shutdown or cache removal.
        const target = await waitForNext(deadline);
        if (target && !stopping) launch(target);
      }
    } catch (error) { fail(error as Error); }
    finally { restarting = false; }
  }

  const { rebuild } = options;
  const stopWatching = autoRestart ? watchStructure(options.roots ?? (() => [client]),
    () => void restart("structure"), fail, 700,
    rebuild ? () => rebuild(fail) : undefined) : undefined;
  // Source watchers deliberately ignore node_modules. Wait for the new Next
  // entry to exist before discarding chunks tied to the previous install.
  const packageCheck = autoRestart ? setInterval(() => {
    if (stopping || restarting) return;
    try {
      const target = currentTarget();
      if (target && target !== nextTarget) void restart("structure");
    } catch (error) { fail(error as Error); }
  }, 2000) : undefined;
  packageCheck?.unref();
  // Beijing is UTC+8. Skip missed runs after sleep, regardless of the host timezone.
  let lastNightly = "";
  const nightly = autoRestart ? setInterval(() => {
    const beijing = new Date(Date.now() + 8 * 60 * 60 * 1000);
    if (beijing.getUTCHours() !== 4 || beijing.getUTCMinutes() !== 0) return;
    const day = beijing.toISOString().slice(0, 10);
    if (lastNightly === day) return;
    lastNightly = day;
    void restart("nightly");
  }, 30_000) : undefined;
  nightly?.unref();

  function fail(error: Error) { void shutdown(1, error); }
  function stop() { void shutdown(0); }
  async function shutdown(code: number, error?: Error) {
    if (stopping) return;
    stopping = true;
    clearInterval(packageCheck);
    clearInterval(nightly);
    stopWatching?.();
    lifetime?.abort();
    try {
      await stopChild();
      if (error) reject(error);
      else finish(code);
    } catch (cause) {
      reject(cause);
    } finally {
      for (const signal of signals) process.off(signal, stop);
    }
  }
  for (const signal of signals) process.on(signal, stop);
  try { launch(nextTarget); } catch (error) { fail(error as Error); }
  return promise;
}
