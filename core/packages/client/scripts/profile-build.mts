import { spawnSync } from 'node:child_process';
import { appendFileSync, readFileSync } from 'node:fs';
import { performance } from 'node:perf_hooks';
import { fileURLToPath, pathToFileURL } from 'node:url';

// Read the existing build plan instead of maintaining a second command list.
// Reject shell syntax we cannot split faithfully before executing any stage.
export function buildStages(scripts: Record<string, string>, { vercel = false } = {}): string[][] {
  const expand = (script: string, expandingDeps = false): string[][] => script.split('&&').flatMap(part => {
    const command = part.trim();
    if (command === 'pnpm run build:deps' && !expandingDeps) return expand(scripts['build:deps'], true);
    if (!/^[\w@./:=+-]+(?:\s+[\w@./:=+^-]+)*$/.test(command) || command === 'pnpm run build:deps') {
      throw new Error(`Unsupported build command for profiling: ${command}`);
    }
    return [command.split(/\s+/)];
  });
  const stages = expand(scripts.build);
  if (vercel) {
    // Webpack releases each compiler worker before page generation. A single
    // Next invocation also keeps the proxy manifest and output names in sync.
    const index = stages.findIndex(parts => parts.join(' ') === 'next build');
    if (index < 0) throw new Error('Expected a next build stage for the Vercel build');
    stages[index].push('--webpack');
    // Release the application checker (including Next's generated routes)
    // before loading test fixtures. Imported application code is checked again
    // in the test program. Both processes must succeed before publication.
    const check = stages.findIndex(parts => parts.join(' ') === 'pnpm run typecheck');
    if (check < 0) throw new Error('Expected a typecheck stage for the Vercel build');
    if (scripts.typecheck === 'tsgo --noEmit') {
      const args = [...stages[check], '--singleThreaded', '--incremental', 'false', '--project'];
      stages.splice(check, 1, [...args, 'tsconfig.vercel-app.json'], [...args, 'tsconfig.vercel-tests.json']);
    }
  }
  return stages;
}

// Cumulative container peak, including other build processes and file cache.
// Read only between stages. Some build machines don't expose cgroup counters.
function logContainerPeak() {
  for (const file of ['/sys/fs/cgroup/memory.peak', '/sys/fs/cgroup/memory/memory.max_usage_in_bytes']) {
    try {
      const bytes = Number(readFileSync(file, 'utf8'));
      if (bytes > 0) {
        console.log(`[build-profile] Container peak so far: ${Math.round(bytes / 1048576)} MiB`);
        return;
      }
    } catch { /* Optional diagnostics must not fail a build. */ }
  }
}

export function profileBuild(
  stages: string[][],
  run: (command: string, args: string[]) => Pick<ReturnType<typeof spawnSync>, 'status' | 'signal' | 'error'>,
  report: (markdown: string) => void,
) {
  const started = performance.now();
  const rows = ['| Stage | Seconds | Result |', '| --- | ---: | --- |'];
  let status = 0;
  let signal: NodeJS.Signals | null = null;
  for (const [command, ...args] of stages) {
    const label = [command, ...args].join(' ');
    console.log(`[build-profile] Starting ${label}`);
    const start = performance.now();
    const result = run(command, args);
    const seconds = ((performance.now() - start) / 1000).toFixed(2);
    status = result.status ?? 1;
    signal = result.signal;
    if (result.error) console.error(result.error.message);
    rows.push(`| \`${label}\` | ${seconds} | ${signal ?? (status === 0 ? 'OK' : `exit ${status}`)} |`);
    console.log(`[build-profile] ${seconds}s: ${label}`);
    if (process.env.VERCEL === '1' && process.platform === 'linux') logContainerPeak();
    if (status !== 0 || signal) break;
  }
  rows.push(`| **Total wall time** | **${((performance.now() - started) / 1000).toFixed(2)}** | |`);
  report(`### Client build timings\n\n${rows.join('\n')}\n\n`);
  return { status, signal };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const cwd = fileURLToPath(new URL('../', import.meta.url));
  const { scripts } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  // cmd.exe treats a bare ^ as an escape; keep validated arguments literal.
  const windows = process.platform === 'win32';
  const stages = buildStages(scripts, { vercel: process.env.VERCEL === '1' });
  const result = profileBuild(stages, (command, args) => spawnSync(command, windows ? args.map(arg => `"${arg}"`) : args, {
    cwd,
    stdio: 'inherit',
    shell: windows,
    // tsgo uses Go's heap, independent of the Node heap used by Webpack.
    ...(process.env.VERCEL === '1' && command === 'pnpm' && args[1] === 'typecheck' && {
      env: { ...process.env, GOMEMLIMIT: '4500MiB', GOMAXPROCS: '4' },
    }),
  }), markdown => {
    console.log(markdown);
    if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, markdown);
  });
  if (result.signal) process.kill(process.pid, result.signal);
  else process.exitCode = result.status;
}
