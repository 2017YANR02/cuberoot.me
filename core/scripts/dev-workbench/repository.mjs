// Repository observations use the current checkout; no fetch, checkout or workflow dispatch.
import { execFile } from 'node:child_process';
import { delimiter, join } from 'node:path';
import { promisify } from 'node:util';
import { core, gitStatus } from './context.mjs';

const run = promisify(execFile);
const options = { cwd: core, windowsHide: true, timeout: 15000, maxBuffer: 12 * 1024 * 1024 };
export const project = '2017YANR02/cuberoot.me';

export async function repositoryActivity(days) {
  if (![7, 30, 90].includes(days)) throw Error('Unsupported range');
  const now = new Date();
  const first = new Date(now.getFullYear(), now.getMonth(), now.getDate() - days + 1);
  const [status, result] = await Promise.all([
    gitStatus(),
    run('git', ['log', '--no-show-signature', '--no-decorate', '--since-as-filter=' + first.toISOString(),
      '--until=' + now.toISOString(), '-z', '--format=%H%x00%ct%x00%aN%x00%s', 'HEAD'], options)
      .catch(error => {
        if (/bad revision 'HEAD'|does not have any commits yet|unknown revision/i.test(error.stderr || '')) return { stdout: '' };
        throw error;
      }),
  ]);
  const fields = result.stdout.split('\0'), commits = [];
  const daily = Array.from({ length: days }, (_, index) => {
    const day = new Date(first);
    day.setDate(day.getDate() + index);
    return { start: day.getTime(), count: 0 };
  });
  const types = {}, contributors = new Set();
  for (let index = 0; index + 3 < fields.length; index += 4) {
    const [hash, seconds, author, title] = fields.slice(index, index + 4);
    const timestamp = Number(seconds) * 1000;
    const day = daily.findLast(item => item.start <= timestamp);
    if (!day || timestamp > now.getTime()) continue;
    const prefix = /^(\w+)(?:\([^)]*\))?!?:/.exec(title)?.[1]?.toLowerCase();
    const type = prefix === 'feat' ? 'feature' : prefix === 'fix' ? 'fix' : prefix === 'docs' ? 'docs' : 'other';
    types[type] = (types[type] || 0) + 1;
    contributors.add(author);
    day.count++;
    commits.push({ hash, at: timestamp, author, title, type, day: day.start });
  }
  commits.sort((a, b) => b.at - a.at);
  return { status, daily, types, total: commits.length, authors: contributors.size, recent: commits.slice(0, 12),
    // Each chart point can show the most recent five changes that day.
    highlights: Object.fromEntries(daily.map(day => [day.start, commits.filter(c => c.day === day.start).slice(0, 5)])),
    asOf: now.getTime() };
}

// Finder and already-running Windows apps may have a shorter or older PATH than a terminal.
function cliEnvironment() {
  const env = { ...process.env, GH_PROMPT_DISABLED: '1', GH_NO_UPDATE_NOTIFIER: '1' };
  const pathKey = process.platform === 'win32'
    ? Object.keys(env).find(key => key.toUpperCase() === 'PATH') || 'PATH'
    : 'PATH';
  const paths = (env[pathKey] || '').split(delimiter).filter(Boolean);
  if (process.platform === 'darwin') {
    if (env.HOMEBREW_PREFIX) paths.push(join(env.HOMEBREW_PREFIX, 'bin'));
    paths.push('/opt/homebrew/bin', '/usr/local/bin');
  } else if (process.platform === 'win32') {
    for (const prefix of [env.ProgramW6432, env.ProgramFiles]) {
      if (prefix) paths.push(join(prefix, 'GitHub CLI'));
    }
    if (env.LOCALAPPDATA) paths.push(join(env.LOCALAPPDATA, 'Programs', 'GitHub CLI'),
      join(env.LOCALAPPDATA, 'Microsoft', 'WindowsApps'), join(env.LOCALAPPDATA, 'Microsoft', 'WinGet', 'Links'));
  }
  env[pathKey] = [...new Set(paths)].join(delimiter);
  return env;
}

let installation;
export function installGitHubCLI() {
  installation ??= ensureCLI().finally(() => { installation = null; });
  return installation;
}

async function ensureCLI() {
  const settings = { ...options, env: cliEnvironment() };
  try {
    await run('gh', ['--version'], settings);
    return { state: 'ready' };
  } catch (error) {
    if (error.code !== 'ENOENT') return { state: 'failed' };
  }
  try {
    const installSettings = { ...settings, timeout: 10 * 60000 };
    if (process.platform === 'darwin') {
      await run('brew', ['install', 'gh'], installSettings);
    } else if (process.platform === 'win32') {
      await run('winget.exe', ['install', '--id', 'GitHub.cli', '--exact', '--source', 'winget', '--disable-interactivity'], installSettings);
    } else {
      return { state: 'manual' };
    }
  } catch (error) {
    return { state: error.code === 'ENOENT' ? 'manual' : 'failed' };
  }
  try {
    await run('gh', ['--version'], settings);
    return { state: 'ready' };
  } catch {
    return { state: 'failed' };
  }
}

let ciRequest, cachedCI;
export async function ciRuns() {
  if (cachedCI && Date.now() - cachedCI.at < 60000) return cachedCI;
  ciRequest ??= run('gh', ['run', 'list', '--repo', project, '--limit', '20', '--json',
    'databaseId,workflowName,displayTitle,status,conclusion,headBranch,createdAt,updatedAt,url'], {
    ...options, env: cliEnvironment(),
  }).then(({ stdout }) => {
    cachedCI = { runs: JSON.parse(stdout), at: Date.now() };
    return cachedCI;
  }).catch(error => ({
    unavailable: error.code === 'ENOENT' ? 'missing' : error.code === 4 || /gh auth login|not logged|HTTP 401/i.test(error.stderr || '') ? 'auth' : 'network',
  })).finally(() => { ciRequest = null; });
  return ciRequest;
}
