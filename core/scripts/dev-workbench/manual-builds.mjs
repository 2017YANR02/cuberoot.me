// Only this explicit action can dispatch a test build. No arbitrary refs, commands or paths.
import { execFile, spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { access } from 'node:fs/promises';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { promisify } from 'node:util';
import { core } from './context.mjs';
import { stopGroup, estimatedDuration } from './build-control.mjs';
import { lockPreviewResource } from '../mobile-preview-resource.mjs';
import { cliEnvironment, project } from './repository.mjs';

const execute = promisify(execFile);
const workflow = 'manual_app_build.yml';
const cloud = ['android', 'windows'];
const harmony = join(core, 'apps/harmony');
const products = new Map([
  ['ios', join(tmpdir(), 'cuberoot-mobile-ios-derived-data/Build/Products/Debug-iphonesimulator/App.app')],
  ['macos', join(core, 'apps/desktop/src-tauri/target/debug/bundle/macos/CubeRoot.app')],
  ['harmony', join(harmony, 'entry/build/default/outputs/default/entry-default-unsigned.hap')],
]);
const jobs = new Map();
let localQueue = Promise.resolve();

// Seed estimates are deliberately coarse until this checkout has successful runs.
const initialSeconds = { macos: 30, ios: 180, harmony: 120, android: 900, windows: 840 };
const timingDir = join(core, '..', '.local-data', 'dev-workbench');
const timingFile = platform => join(timingDir, 'build-times-' + platform + '.json');

function durations(platform) {
  try {
    return JSON.parse(readFileSync(timingFile(platform), 'utf8'))
      .filter(ms => Number.isFinite(ms) && ms > 0).slice(-5);
  } catch { return []; }
}

function beginTiming(job, started = Date.now()) {
  const times = durations(job.platform);
  job.started = started;
  job.samples = times.length;
  job.estimatedEnd = started + estimatedDuration(times, initialSeconds[job.platform]);
}

function recordTiming(job) {
  if (job.state !== 'success' || !job.started || job.end <= job.started) return;
  try {
    const times = [...durations(job.platform), job.end - job.started].slice(-5);
    mkdirSync(timingDir, { recursive: true, mode: 0o700 });
    writeFileSync(timingFile(job.platform), JSON.stringify(times), { mode: 0o600 });
  } catch { /* A timing cache failure must not fail a build. */ }
}

function redact(raw) {
  return raw.replace(/\x1b\[[0-9;]*m/g, '')
    .replace(/^.*(?:authorization|password|secret|token|private.key|api.key|passphrase|keystore|cookie|https?:\/\/\S+@).*$/gim, '[redacted]')
    .replace(/(?:gh[pousr]_|github_pat_)\w+/g, '[redacted]').slice(-5000);
}

async function gh(...args) {
  const { stdout } = await execute('gh', args, {
    cwd: core, timeout: 20000, env: { ...cliEnvironment(), GH_REPO: project }, maxBuffer: 2 ** 20,
  });
  return stdout;
}

async function cloudState() {
  try {
    const state = await gh('api', 'repos/' + project + '/actions/workflows/' + workflow, '--jq', '.state');
    return state.trim() === 'active' ? 'ready' : 'disabled';
  } catch (error) {
    if (error.code === 'ENOENT') return 'missing';
    if (error.code === 4 || /HTTP 401/.test(error.stderr)) return 'auth';
    return /HTTP 404/.test(error.stderr) ? 'unavailable' : 'network';
  }
}

async function remoteBuild(job) {
  const request = job.id;
  job.state = 'dispatch';
  await gh('workflow', 'run', workflow, '--ref', 'main', '-f', 'platform=' + job.platform, '-f', 'request_id=' + request);
  // Match our own dispatch even when teammates request the same platform and SHA.
  let id, errors = 0, cancellationSent = false;
  while (Date.now() - job.start < 90 * 60_000) {
    const pause = new AbortController();
    job.wake = () => pause.abort();
    if (!job.stopping || cancellationSent || !id) {
      await sleep(job.stopping ? 2000 : id ? 15000 : 4000, undefined, { signal: pause.signal })
        .catch(error => { if (error.name !== 'AbortError') throw error; });
    }
    delete job.wake;
    let run;
    try {
      if (!id) {
        const runs = JSON.parse(await gh('run', 'list', '--workflow', workflow, '--branch', 'main',
          '--json', 'databaseId,displayTitle', '--limit', '40'));
        id = runs.find(r => r.displayTitle === 'Dev ' + job.platform + ' ' + request)?.databaseId;
        if (!id) {
          if (Date.now() - job.start > 120000) break;
          continue;
        }
        job.url = 'https://github.com/' + project + '/actions/runs/' + id;
      }
      if (job.stopping && !cancellationSent) {
        try {
          await gh('run', 'cancel', String(id));
          cancellationSent = true;
        } catch {
          job.stopping = false;
          job.cancelFailed = true;
        }
      }
      run = JSON.parse(await gh('run', 'view', String(id), '--json', 'status,conclusion,jobs,headSha'));
      errors = 0;
    } catch {
      if (++errors >= 4) break;
      continue;
    }
    job.sha = run.headSha.slice(0, 8);
    const steps = run.jobs.flatMap(j => j.steps || []);
    job.step = steps.find(s => s.conclusion === 'failure' || s.status === 'in_progress')?.name;
    if (!job.started && run.status === 'in_progress') {
      const started = Date.parse(run.jobs[0]?.startedAt);
      beginTiming(job, Number.isFinite(started) ? Math.max(job.start, started) : Date.now());
    }
    if (run.status !== 'completed') {
      job.state = run.status === 'in_progress' ? 'running' : 'queued';
      continue;
    }
    if (run.conclusion === 'cancelled') {
      job.state = 'cancelled';
      return;
    }
    if (run.conclusion !== 'success') {
      job.state = 'failed';
      job.log = [run.conclusion, job.step].filter(Boolean).join('\n');
      return;
    }
    job.state = 'success';
    const artifact = await gh('api', 'repos/' + project + '/actions/runs/' + id + '/artifacts',
      '--jq', '.artifacts[] | select(.expired == false) | .id').catch(() => '');
    if (/^\d+$/.test(artifact.trim())) job.download = job.url + '/artifacts/' + artifact.trim();
    return;
  }
  // A lost connection does not mean a failed build. Never dispatch a second time.
  job.state = 'unknown';
}

function command(job, stage, executable, args, cwd = core, extra = {}) {
  if (job.stopping) throw new Error('Cancelled');
  job.state = stage;
  let tail = '';
  return new Promise((resolve, reject) => {
    const env = cliEnvironment();
    env.PATH += ':' + join(homedir(), '.cargo/bin');
    const child = spawn(executable, args, { cwd, env: { ...env, ...extra }, detached: true,
      stdio: ['ignore', 'pipe', 'pipe'] });
    const record = chunk => { tail = (tail + chunk).slice(-12000); };
    child.stdout.on('data', record);
    child.stderr.on('data', record);
    let stopping;
    job.wake = () => {
      stopping ??= stopGroup(child.pid).catch(() => {
        // Do not claim a successful cancellation or release the queue on a signal error.
        job.stopping = false;
        job.cancelFailed = true;
        stopping = undefined;
      });
    };
    const timeout = setTimeout(job.wake, 60 * 60_000);
    process.once('exit', job.wake);
    child.on('error', reject);
    child.on('close', async code => {
      clearTimeout(timeout);
      process.off('exit', job.wake);
      delete job.wake;
      await stopping;
      if (job.stopping) reject(new Error('Cancelled'));
      else if (code === 0 && !stopping) resolve();
      else reject(new Error(tail || executable + ' exited (' + code + ')'));
    });
  });
}

async function localBuild(job) {
  // Device previews also write these resources. Never block the HTTP event loop
  // while a preview holds its cross-process SQLite lock.
  const resource = { ios: 'build-mobile', harmony: 'build-harmony' }[job.platform];
  if (!resource) return buildProduct(job);
  const cache = join(core, '..', '.tmp/cache/ios-live');
  mkdirSync(cache, { recursive: true });
  while (!job.end && !job.stopping) {
    let lock;
    try { lock = lockPreviewResource(cache, resource, 0); }
    catch (error) {
      if (error.errcode !== 5) throw error;
      await sleep(400);
      continue;
    }
    try { return await buildProduct(job); }
    finally { lock.close(); }
  }
}

async function buildProduct(job) {
  beginTiming(job);
  const pnpm = (stage, app, ...args) => command(job, stage, 'pnpm', ['--filter', '@cuberoot/' + app, ...args]);
  const platform = job.platform;
  if (platform === 'macos') {
    await pnpm('running', 'desktop', 'build:mac-dev', '--no-sign');
  } else {
    await pnpm('deps', 'desktop', 'build:deps');
    if (platform === 'ios') {
      // Capacitor sync regenerates Package.swift. Protect pending edits to that file.
      await command(job, 'sync', 'git', ['diff', '--exit-code', '--name-only', 'HEAD', '--',
        'apps/mobile/ios/App/CapApp-SPM/Package.swift']);
      await pnpm('sync', 'mobile', 'cap:sync:ios');
      await command(job, 'running', process.execPath, ['scripts/mobile-ios-toolchain.mjs', 'build']);
    } else {
      const studio = process.env.DEVECO_STUDIO_HOME || '/Applications/DevEco-Studio.app/Contents';
      const bin = join(studio, 'tools/node/bin');
      await pnpm('web', 'harmony', 'build');
      await command(job, 'deps', join(bin, 'node'), [join(studio, 'tools/ohpm/bin/pm-cli.js'), 'install', '--all'], harmony);
      await command(job, 'running', join(studio, 'tools/hvigor/bin/hvigorw'),
        ['--mode', 'module', '-p', 'product=default', '-p', 'module=entry@default', '-p',
          'buildMode=debug', 'assembleHap', '--no-daemon'], harmony, {
          DEVECO_SDK_HOME: process.env.DEVECO_SDK_HOME || join(studio, 'sdk'),
          JAVA_HOME: join(studio, 'jbr/Contents/Home'), PATH: bin + ':' + cliEnvironment().PATH,
        });
    }
  }
  await access(products.get(platform));
  job.state = 'success';
}

async function run(job, build) {
  if (job.end) return; // Cancelled while still in the local queue.
  try { await build(job); }
  catch (error) {
    job.log = redact(error.stderr || error.message);
    job.state = 'failed';
  } finally {
    if (job.stopping && products.has(job.platform)) {
      job.state = 'cancelled';
      delete job.log;
    }
    delete job.wake;
    delete job.stopping;
    delete job.cancelFailed;
    job.end ??= Date.now();
    recordTiming(job);
  }
}

export async function handleBuilds(req, res) {
  const json = data => res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(data));
  const snapshot = () => json({ mac: process.platform === 'darwin', jobs: [...jobs.values()] });
  if (req.method === 'GET' && req.url === '/builds') return snapshot();
  if (req.method === 'GET' && req.url === '/builds/cloud') return json({ state: await cloudState() });
  if (req.method !== 'POST') return res.writeHead(405).end();
  // Never accept a PID or a GitHub run number from the client. A stale card
  // cannot stop a newer build, even for the same platform.
  const cancelId = /^\/builds\/cancel\/([a-f0-9-]{36})$/.exec(req.url)?.[1];
  if (cancelId) {
    const job = [...jobs.values()].find(j => j.id === cancelId);
    if (!job) return res.writeHead(404).end();
    if (!job.end && !job.stopping) {
      if (products.has(job.platform) && !job.started) {
        job.state = 'cancelled';
        job.end = Date.now();
      } else {
        job.stopping = true;
        delete job.cancelFailed;
        job.wake?.();
      }
    }
    return snapshot();
  }
  const reveal = /^\/builds\/reveal\/(ios|macos|harmony)$/.exec(req.url)?.[1];
  if (reveal && jobs.get(reveal)?.state === 'success') {
    const path = products.get(reveal);
    await access(path);
    await execute('/usr/bin/open', ['-R', path]);
    return res.writeHead(204).end();
  }
  const platforms = /^\/builds\/start\/([a-z,]{1,48})$/.exec(req.url)?.[1].split(',');
  if (!platforms || new Set(platforms).size !== platforms.length ||
    platforms.some(p => !cloud.includes(p) && !(process.platform === 'darwin' && products.has(p)))) {
    return res.writeHead(400).end();
  }
  if (platforms.some(p => jobs.has(p) && !jobs.get(p).end)) return res.writeHead(409).end();
  for (const platform of platforms) {
    const job = { id: randomUUID(), platform, start: Date.now(), state: 'queued' };
    jobs.set(platform, job);
    if (cloud.includes(platform)) void run(job, remoteBuild);
    // The three local tools write shared workspace dependencies. Run them in order.
    else localQueue = localQueue.then(() => run(job, localBuild));
  }
  return snapshot();
}
