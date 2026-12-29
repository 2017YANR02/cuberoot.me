/**
 * cube48opt optimal-solve daemon manager.
 *
 * Spawns a long-lived Node child (./solve-daemon.mjs) that holds ONE cubeopt
 * manifest-verified opt5/h5, opt6/h6, or opt8/h8 artifact bundle in its wasm heap and solves 3x3 scrambles
 * to god's-number optimal over line-based stdio. Same shape as cube555/daemon.ts.
 *
 * Concurrency: the child awaits requests strictly FIFO one-at-a-time, including
 * asynchronous Rust workers sharing a single pruning table.
 * We additionally cap how many requests may queue (MAX_QUEUE) and time each one
 * out (kill + respawn the child if a single solve hangs past the deadline).
 *
 * Env:
 *   CUBEOPT_SOLVE_ENABLED=1   enable (default OFF — the selected CubeOpt
 *                             table must be on disk first; otherwise 503)
 *   CUBEOPT_ARTIFACT_DIR      required API-owned store root. current.json
 *                             selects one verified immutable bundle.
 *   CUBEOPT_THREADS           forwarded to the child (default 2)
 *   CUBEOPT_BOOT_TIMEOUT_MS   spawn-to-READY deadline (default 300000)
 *   CUBEOPT_IDLE_MS           idle unload delay (default 600000; 0 disables)
 */
import { spawn, type ChildProcess } from 'node:child_process';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { basename, dirname, resolve } from 'node:path';
import { existsSync, writeFileSync, readFileSync } from 'node:fs';
import { registerTenant, claimMemory } from '../mem-arbiter.js';
import { createBootDeadline } from './boot-deadline.js';
import { cubeoptInputWriter } from './daemon-input.js';
import { assertCubeoptReadyLine, cubeoptChildEnv, resolveCubeoptArtifactConfig, resolveCubeoptIdleMs, resolveCubeoptThreads } from './config.js';
import { diagnosticLog } from '../observability/request.js';
import { createSolverDiagnostics, traceSolverJob } from './diagnostics.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

const ARTIFACT_CONFIG = resolveCubeoptArtifactConfig(process.env);
const ENABLED = ARTIFACT_CONFIG.enabled;
const DAEMON_SCRIPT = basename(__dirname) === 'cubeopt'
  ? resolve(__dirname, 'solve-daemon.mjs')
  : resolve(__dirname, 'cubeopt', 'solve-daemon.mjs');
const ARTIFACT_DIR = ARTIFACT_CONFIG.artifactStore;
const CONFIG_ERROR = !ENABLED
  ? null
  : ARTIFACT_CONFIG.configError
    ?? (!existsSync(DAEMON_SCRIPT)
      ? `built daemon is missing at ${DAEMON_SCRIPT}; deploy dist/cubeopt/solve-daemon.mjs with server.bundle.js`
      : null);

if (CONFIG_ERROR) console.error(`[cubeopt] configuration error: ${CONFIG_ERROR}`);
if (ARTIFACT_CONFIG.warning) console.warn(`[cubeopt] ${ARTIFACT_CONFIG.warning}`);

function positiveIntegerEnv(name: string, fallback: number): number {
  const raw = process.env[name]?.trim();
  if (!raw) return fallback;
  const parsed = Number(raw);
  if (Number.isSafeInteger(parsed) && parsed > 0) return parsed;
  console.warn(`[cubeopt] ignoring invalid ${name}; using ${fallback}`);
  return fallback;
}

// A single optimal solve on a 2-vCPU box can take tens of seconds and, for the
// hardest scrambles, a couple of minutes. Past this we treat the child as hung
// and recycle it. This timer starts when the solve ACTUALLY begins (becomes
// active), not when it's enqueued — so time spent waiting behind another solve
// never counts against it, and never triggers a daemon kill.
const SOLVE_TIMEOUT_MS = positiveIntegerEnv('CUBEOPT_TIMEOUT_MS', 180_000);
// Loading and hashing the up-to-8GB artifact is a separate lifecycle phase. A
// hash-valid but unusable wrapper must not leave API requests awaiting READY
// forever; this deadline recycles the child before any solve is queued.
const BOOT_TIMEOUT_MS = positiveIntegerEnv('CUBEOPT_BOOT_TIMEOUT_MS', 300_000);
const THREADS = resolveCubeoptThreads(process.env.CUBEOPT_THREADS);
// How long a request may WAIT in the queue (behind other solves) before we give
// up on it — rejected cleanly with a "busy" error, WITHOUT killing the daemon.
const QUEUE_WAIT_MS = Number(process.env.CUBEOPT_QUEUE_WAIT_MS) || 120_000;
// Max in-flight requests (active + queued) before we shed load immediately.
const MAX_QUEUE = Number(process.env.CUBEOPT_MAX_QUEUE) || 6;

// ── Memory safety (the selected table may be up to ~8GB resident) ─────────────
// Three layers, weakest→strongest:
//   1. idle-unload — drop the table after IDLE_MS of no solves (steady-state win).
//   2. memory watchdog — poll /proc/meminfo; if MemAvailable falls below the
//      floor for 2 reads, drop the table BEFORE the kernel has to OOM anything.
//   3. oom_score_adj=1000 on the child — if a spike beats the poll, the kernel
//      kills THIS process first, never core-api/postgres (set at spawn below).
// Zero keeps the table resident while leaving the low-memory watchdog enabled.
const IDLE_MS = resolveCubeoptIdleMs(process.env.CUBEOPT_IDLE_MS);
const MEM_FLOOR_MB = Number(process.env.CUBEOPT_MEM_FLOOR_MB) || 200;
const MEM_POLL_MS = Number(process.env.CUBEOPT_MEM_POLL_MS) || 1000;
// After a low-memory drop, refuse to reload for this long so we don't thrash
// (drop → reload a multi-GB table → drop) while the pressure is still there.
const COOLDOWN_MS = Number(process.env.CUBEOPT_COOLDOWN_MS) || 15_000;

export interface SolveResult {
  htm: number;
  solution: string;
}

/** Progress callback: 'queued' (ahead = jobs in front) → 'active' (solve started). */
export type SolveState = { phase: 'queued'; ahead: number } | { phase: 'active' };

interface Job {
  id: string;
  trace: ReturnType<typeof traceSolverJob>;
  scramble: string;
  resolve: (r: SolveResult) => void;
  reject: (e: Error) => void;
  onState?: (s: SolveState) => void;
  queueTimer: NodeJS.Timeout | null; // queue-wait timeout (rejects, no daemon kill)
  solveTimer: NodeJS.Timeout | null; // active-solve timeout (kills the daemon)
}

let child: ChildProcess | null = null;
let writeInput: ((line: string) => void) | null = null;
let ready = false;
let bootPromise: Promise<void> | null = null;
let nextId = 1;
// Strict serialization: at most ONE job is sent to the daemon at a time (active);
// the rest wait in `queue`. The daemon's solve_scramble is blocking, so feeding
// it one-at-a-time lets each solve's timeout start when it truly begins.
const queue: Job[] = [];
let active: Job | null = null;
const diagnostics = createSolverDiagnostics(() => ({ solverPid: child?.pid ?? null, ready,
  queueDepth: queue.length, activeJobId: active?.id ?? null }));
export const captureSolverDiagnostics = diagnostics.snapshot;
if (ENABLED) diagnostics.start();

let lastActivity = 0;       // updated on each solve; drives idle-unload
let cooldownUntil = 0;      // refuse reload until this time after a low-mem drop
let lowMemReads = 0;        // consecutive sub-floor MemAvailable reads (debounce)
let monitorsStarted = false;
let lastLoadMs = 0;         // wall time of the most recent table load (spawn→READY)

/** True while a solve is running or waiting — gates idle-unload. */
function inFlight(): boolean {
  return active !== null || queue.length > 0;
}

/** Reject the active job + everything queued (daemon died / restarted). */
function rejectAll(reason: string): void {
  if (active) {
    if (active.solveTimer) clearTimeout(active.solveTimer);
    active.reject(new Error(reason));
    active = null;
  }
  for (const job of queue) {
    if (job.queueTimer) clearTimeout(job.queueTimer);
    job.reject(new Error(reason));
  }
  queue.length = 0;
}

/** Send the next queued job to the daemon, if idle + ready. */
function pump(): void {
  if (active || !ready || !child?.stdin || !writeInput) return;
  const job = queue.shift();
  if (!job) return;
  if (job.queueTimer) { clearTimeout(job.queueTimer); job.queueTimer = null; }
  active = job;
  job.trace.started();
  try { job.onState?.({ phase: 'active' }); } catch { /* callback must not break the pump */ }
  job.solveTimer = setTimeout(() => {
    // The active solve genuinely hung past the budget — the only way to reclaim
    // a blocking wasm call is to kill the process (exit handler rejects it).
    console.error(`[cubeopt] active solve exceeded ${SOLVE_TIMEOUT_MS}ms — recycling daemon`);
    job.trace.finish('solve_timeout');
    recycleChild('solve_timeout');
  }, SOLVE_TIMEOUT_MS);
  writeInput(`${job.id}\t${job.scramble}\n`);
}

function spawnDaemon(): Promise<void> {
  return new Promise((resolveBoot, rejectBoot) => {
    // The boot promise must settle exactly once. In particular, if the child
    // dies DURING the (multi-second) table load — the watchdog dropping it under
    // memory pressure, an OOM, a bad table — the 'exit' handler below must
    // reject this promise, or the awaiting solve hangs forever.
    const spawnStartedAt = Date.now();
    let proc: ChildProcess | null = null;
    const bootDeadline = createBootDeadline(BOOT_TIMEOUT_MS, () => {
      diagnosticLog('cubeopt_daemon_load_failed', { reason: 'boot_timeout', durationMs: Date.now() - spawnStartedAt }, true);
      void diagnostics.snapshot('boot_timeout');
      rejectBoot(new Error(`solver did not become ready within ${BOOT_TIMEOUT_MS}ms`));
      if (proc && child === proc) {
        ready = false;
        try { proc.kill('SIGKILL'); } catch { /* exit/error handler owns cleanup */ }
      }
    });
    const finishOk = () => {
      bootDeadline.finish(() => {
        lastLoadMs = Date.now() - spawnStartedAt;
        diagnosticLog('cubeopt_daemon_ready', { solverPid: proc?.pid, loadMs: lastLoadMs });
        resolveBoot();
      });
    };
    const finishErr = (error: Error) => {
      bootDeadline.finish(() => rejectBoot(error));
    };
    console.log(`[cubeopt] spawn: node ${DAEMON_SCRIPT}`);
    try {
      proc = spawn(process.execPath, [DAEMON_SCRIPT], {
        env: cubeoptChildEnv(process.env, ARTIFACT_DIR!),
        stdio: ['pipe', 'pipe', 'pipe'],
      });
    } catch (err) {
      finishErr(err as Error);
      return;
    }
    const spawned = proc;
    child = spawned;
    writeInput = cubeoptInputWriter(spawned.stdin!, error => {
      if (child !== spawned) return;
      ready = false;
      finishErr(error);
      rejectAll('solver input pipe closed');
      recycleChild('input_pipe_closed');
    });
    diagnosticLog('cubeopt_daemon_spawned', { solverPid: spawned.pid });

    // Layer 3: make THIS process the OOM killer's first victim, so a memory
    // spike that beats the watchdog poll sacrifices the (respawnable) table
    // process instead of core-api / postgres. Linux-only, best effort.
    if (process.platform === 'linux' && spawned.pid) {
      try { writeFileSync(`/proc/${spawned.pid}/oom_score_adj`, '1000'); } catch { /* /proc unavailable */ }
    }

    spawned.stderr?.on('data', (chunk: Buffer) => {
      for (const line of chunk.toString().split('\n')) {
        const t = line.trim();
        if (t) console.error(`[cubeopt] ${t}`);
      }
    });

    const rl = createInterface({ input: spawned.stdout! });
    rl.on('line', (line) => {
      if (!ready) {
        if (line.startsWith('READY')) {
          try {
            assertCubeoptReadyLine(line, THREADS);
          } catch (error) {
            finishErr(error as Error);
            spawned.kill('SIGKILL');
            return;
          }
          ready = true;
          console.log(`[cubeopt] daemon ready (${line.replace('\t', ' threads=')})`);
          finishOk();
        }
        return;
      }
      // "<id>\t<htm>\t<solution>"  |  "<id>\tERROR\t<message>" — only the active job.
      const tab1 = line.indexOf('\t');
      if (tab1 < 0) return;
      const id = line.slice(0, tab1);
      if (!active || active.id !== id) return; // stale line from a recycled solve
      const job = active;
      active = null;
      if (job.solveTimer) clearTimeout(job.solveTimer);

      const rest = line.slice(tab1 + 1);
      const tab2 = rest.indexOf('\t');
      const field = tab2 < 0 ? rest : rest.slice(0, tab2);
      const tail = tab2 < 0 ? '' : rest.slice(tab2 + 1);
      if (field === 'ERROR') {
        job.trace.finish('solver_error');
        job.reject(new Error(`solver: ${tail}`));
        ready = false;
        recycleChild('solver_error');
      } else {
        const htm = Number(field);
        if (!Number.isInteger(htm) || htm < 0 || htm > 20 || (htm > 0 && !tail)) job.reject(new Error('solver: malformed result'));
        else job.resolve({ htm, solution: tail });
      }
      pump(); // start the next queued solve
    });

    spawned.on('exit', (code, signal) => {
      diagnosticLog('cubeopt_daemon_exited', { solverPid: spawned.pid, code, signal,
        activeJobId: active?.id ?? null, queueDepth: queue.length }, true);
      void diagnostics.snapshot('daemon_exit');
      console.error(`[cubeopt] daemon exited code=${code} signal=${signal}`);
      ready = false;
      child = null;
      writeInput = null;
      bootPromise = null;
      rejectAll(`solver restarted (code=${code}, signal=${signal})`);
      // If it died before READY, unblock the awaiting ensureDaemon().
      finishErr(new Error(`solver exited before ready (code=${code}, signal=${signal})`));
    });

    spawned.on('error', (err) => {
      diagnosticLog('cubeopt_daemon_load_failed', { reason: 'spawn_error' }, true);
      console.error('[cubeopt] spawn error:', err);
      ready = false;
      child = null;
      writeInput = null;
      bootPromise = null;
      finishErr(err);
    });
  });
}

export function ensureDaemon(): Promise<void> {
  if (!ENABLED) return Promise.reject(new Error('cloud optimal solve is disabled'));
  if (CONFIG_ERROR) return Promise.reject(new Error(CONFIG_ERROR));
  if (ready) return Promise.resolve();
  if (Date.now() < cooldownUntil) {
    return Promise.reject(new Error('Rate limit: solver cooling down after memory pressure, try again shortly'));
  }
  if (bootPromise) return bootPromise;
  startMonitors();
  // Free the other heavy solver (cube555 JVM) before loading our multi-GB table.
  // 3x3 optimal takes priority: evict cube555 even if it's mid-scramble (cheap,
  // retryable, and has a client fallback).
  claimMemory('cubeopt', { evictBusy: true });
  bootPromise = spawnDaemon();
  return bootPromise;
}

// ── Memory monitors (idle-unload + watchdog) ─────────────────────────────────
function readMemAvailableMB(): number {
  if (process.platform !== 'linux') return -1;
  try {
    const m = readFileSync('/proc/meminfo', 'utf8').match(/^MemAvailable:\s+(\d+)\s+kB/m);
    return m ? Math.floor(Number(m[1]) / 1024) : -1;
  } catch { return -1; }
}

function startMonitors(): void {
  if (monitorsStarted) return;
  monitorsStarted = true;

  // Best-effort: don't leave the (multi-GB) child orphaned if this process
  // exits cleanly. Synchronous 'exit' only — no signal handlers, to avoid
  // interfering with the app's own shutdown.
  process.once('exit', () => { if (child) { try { child.kill('SIGKILL'); } catch { /* gone */ } } });

  // Layer 1: idle-unload — drop the resident table once nobody has solved for a
  // while, returning the table's memory when it is not in use. Zero opts out.
  if (IDLE_MS > 0) {
    setInterval(() => {
      if (!child || !ready || inFlight()) return;
      if (Date.now() - lastActivity > IDLE_MS) {
        console.log('[cubeopt] idle — dropping table to free memory');
        recycleChild('idle');
      }
    }, 30_000).unref();
  }

  // Layer 2: memory watchdog — if MemAvailable dips below the floor for two
  // consecutive reads while the table is loaded, drop it pre-emptively (and
  // cool down) before the kernel is forced to OOM-kill something.
  //
  // Only while `ready`: loading a multi-GB table transiently pushes MemAvailable
  // down (the file fills page cache while the wasm heap grows), which would make
  // the watchdog kill its OWN load. During load we instead rely on Layer 3
  // (oom_score_adj) — if it genuinely can't fit, the kernel sacrifices this
  // process; if it's just a transient, let the load finish.
  setInterval(() => {
    if (!child || !ready) { lowMemReads = 0; return; }
    const avail = readMemAvailableMB();
    if (avail < 0) return; // not Linux / unreadable
    if (avail < MEM_FLOOR_MB) {
      if (++lowMemReads >= 2) {
        console.error(`[cubeopt] low memory (${avail}MB < ${MEM_FLOOR_MB}MB) — dropping table to avert OOM`);
        cooldownUntil = Date.now() + COOLDOWN_MS;
        lowMemReads = 0;
        recycleChild('low_memory');
      }
    } else {
      lowMemReads = 0;
    }
  }, MEM_POLL_MS).unref();
}

export function isEnabled(): boolean {
  return ENABLED;
}

/** True only when the enabled feature has a complete static runtime contract. */
export function isConfigured(): boolean {
  return ENABLED && CONFIG_ERROR === null;
}

export function isReady(): boolean {
  return ready;
}

/** Wall time (ms) of the most recent table load (spawn→READY). 0 if never loaded. */
export function getLastLoadMs(): number {
  return lastLoadMs;
}

/** Kill the child; the 'exit' handler rejects pending + clears state, next call respawns. */
function recycleChild(reason = 'memory_arbiter'): void {
  if (child) {
    diagnosticLog('cubeopt_daemon_recycle', { reason, solverPid: child.pid,
      activeJobId: active?.id ?? null, queueDepth: queue.length }, reason !== 'idle');
    if (reason !== 'idle') void diagnostics.snapshot(reason);
    try { child.kill('SIGKILL'); } catch { /* already gone */ }
  }
}

// Memory arbiter: dropping our table (recycleChild) frees its memory for cube555. We
// count as "busy" while solving/queued AND during the multi-second cold load
// (bootPromise pending, not yet ready) — otherwise a 5x5 request racing our load
// would see inFlight()===false and evict the table we're still loading.
registerTenant({
  id: 'cubeopt',
  evict: recycleChild,
  isBusy: () => inFlight() || (bootPromise !== null && !ready),
});

/**
 * Solve one scramble to optimal. Spawns the daemon on first call. The job waits
 * its turn in the serial queue; it's rejected (without killing the daemon) if it
 * waits too long or the queue is full. Only a genuinely-hung ACTIVE solve recycles
 * the daemon. Resolves with the optimal {htm, solution}.
 */
export async function solveOptimal(scramble: string, onState?: (s: SolveState) => void, signal?: AbortSignal): Promise<SolveResult> {
  signal?.throwIfAborted();
  const id = `${nextId++}`;
  const trace = traceSolverJob(id, diagnostics.snapshot);
  lastActivity = Date.now();
  try {
    await ensureDaemon();
    signal?.throwIfAborted();
    if (!child?.stdin) throw new Error('solver stdin unavailable');
  } catch (error) { trace.finish('load_error'); throw error; }
  if (active !== null && queue.length + 1 >= MAX_QUEUE) {
    trace.finish('queue_full');
    throw new Error('Rate limit: solver busy, try again shortly');
  }
  lastActivity = Date.now();

  let cancelQueued: () => void;
  return new Promise<SolveResult>((resolveSolve, rejectSolve) => {
    const ahead = (active ? 1 : 0) + queue.length; // jobs that must finish before this one
    trace.queued(ahead);
    if (ahead > 0) { try { onState?.({ phase: 'queued', ahead }); } catch { /* ignore */ } }
    const job: Job = {
      id,
      trace,
      scramble,
      resolve: (result) => { trace.finish('success', result.htm); resolveSolve(result); },
      reject: (error) => { trace.finish('failed'); rejectSolve(error); },
      onState,
      queueTimer: null,
      solveTimer: null,
    };
    // Waited too long behind other solves → give up cleanly, don't touch the daemon.
    job.queueTimer = setTimeout(() => {
      const idx = queue.indexOf(job);
      if (idx >= 0) {
        queue.splice(idx, 1);
        trace.finish('queue_timeout');
        rejectSolve(new Error('Rate limit: solver busy (queue wait exceeded), try again shortly'));
      }
    }, QUEUE_WAIT_MS);
    queue.push(job);
    // Never kill an active blocking solve: doing so would reject other users' jobs.
    cancelQueued = () => {
      const index = queue.indexOf(job);
      if (index < 0) return;
      queue.splice(index, 1);
      if (job.queueTimer) clearTimeout(job.queueTimer);
      trace.finish('cancelled');
      rejectSolve(signal?.reason);
    };
    if (signal?.aborted) return cancelQueued();
    signal?.addEventListener('abort', cancelQueued, { once: true });
    pump();
  }).finally(() => signal?.removeEventListener('abort', cancelQueued));
}
